import hashlib
import json
import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from src.models.competition import (
    Competition,
    CompetitionTrack,
    CompetitionRound,
    ProjectCompetitionRelation,
    CompetitionSubmission,
)
from src.models.project import Project
from src.models.task import Task
from src.models.access_grant import ResourceAccessGrant
from src.schemas.competition import (
    CompetitionCreate,
    SubmissionCreate,
    LinkedProjectSummary,
)
from src.services.authorization_service import AuthorizationService


def compute_snapshot_hash(payload: dict) -> str:
    """Deterministic SHA-256 hash over canonical JSON of a submission snapshot."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class CompetitionService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.authz = AuthorizationService(db)

    async def create_competition(
        self,
        workspace_id: uuid.UUID,
        payload: CompetitionCreate,
        created_by: uuid.UUID,
    ) -> Competition:
        existing = await self.db.execute(
            select(Competition).where(
                Competition.workspace_id == workspace_id,
                Competition.slug == payload.slug,
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Competition slug '{payload.slug}' already exists in this workspace",
            )

        comp = Competition(
            workspace_id=workspace_id,
            **payload.model_dump(),
            created_by=created_by,
        )
        self.db.add(comp)
        await self.db.flush()

        # Creator receives Maintainer grant
        self.db.add(
            ResourceAccessGrant(
                workspace_id=workspace_id,
                user_id=created_by,
                resource_type="competition",
                resource_id=comp.id,
                role="maintainer",
                is_inherited=False,
                granted_by=created_by,
            )
        )
        await self.db.flush()
        return comp

    async def link_project(
        self,
        competition: Competition,
        project: Project,
        inherit_permissions: bool,
        actor_id: uuid.UUID,
    ) -> ProjectCompetitionRelation:
        if competition.workspace_id != project.workspace_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot link project and competition across different workspaces",
            )

        stmt = select(ProjectCompetitionRelation).where(
            ProjectCompetitionRelation.project_id == project.id,
            ProjectCompetitionRelation.competition_id == competition.id,
        )
        existing = (await self.db.execute(stmt)).scalar_one_or_none()
        if existing:
            return existing

        link = ProjectCompetitionRelation(
            project_id=project.id,
            competition_id=competition.id,
            inherit_permissions=inherit_permissions,
        )
        self.db.add(link)
        await self.db.flush()

        if inherit_permissions:
            await self.authz.propagate_link_inheritance(
                workspace_id=competition.workspace_id,
                project_id=project.id,
                competition_id=competition.id,
                actor_id=actor_id,
            )

        return link

    async def unlink_project(self, competition_id: uuid.UUID, project_id: uuid.UUID) -> None:
        stmt = select(ProjectCompetitionRelation).where(
            ProjectCompetitionRelation.project_id == project_id,
            ProjectCompetitionRelation.competition_id == competition_id,
        )
        link = (await self.db.execute(stmt)).scalar_one_or_none()
        if not link:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Link not found")

        await self.authz.revoke_link_inheritance(project_id=project_id, competition_id=competition_id)
        await self.db.delete(link)
        await self.db.flush()

    async def get_linked_projects(self, competition_id: uuid.UUID) -> list[LinkedProjectSummary]:
        stmt = (
            select(ProjectCompetitionRelation, Project)
            .join(Project, Project.id == ProjectCompetitionRelation.project_id)
            .where(
                ProjectCompetitionRelation.competition_id == competition_id,
                Project.is_deleted.is_(False),
            )
        )
        res = await self.db.execute(stmt)
        return [
            LinkedProjectSummary(
                link_id=link.id,
                project_id=proj.id,
                project_name=proj.name,
                project_slug=proj.slug,
                project_status=proj.status,
                inherit_permissions=link.inherit_permissions,
            )
            for link, proj in res.all()
        ]

    async def create_frozen_submission(
        self,
        competition: Competition,
        payload: SubmissionCreate,
        submitted_by: uuid.UUID,
    ) -> CompetitionSubmission:
        """Create an immutable frozen submission snapshot capturing project & deliverable state."""
        project_snapshot = None
        if payload.project_id:
            project = await self.db.get(Project, payload.project_id)
            if project and project.workspace_id == competition.workspace_id:
                tasks_res = await self.db.execute(select(Task).where(Task.project_id == project.id))
                tasks = list(tasks_res.scalars().all())
                project_snapshot = {
                    "id": str(project.id),
                    "name": project.name,
                    "slug": project.slug,
                    "status": project.status,
                    "short_description": project.short_description,
                    "total_tasks": len(tasks),
                    "completed_tasks": sum(1 for t in tasks if t.status == "done"),
                }

        snapshot_payload = {
            "frozen_at": datetime.now(timezone.utc).isoformat(),
            "competition_id": str(competition.id),
            "competition_name": competition.name,
            "title": payload.title,
            "repo_url": payload.repo_url,
            "live_url": payload.live_url,
            "demo_video_url": payload.demo_video_url,
            "pitch_deck_url": payload.pitch_deck_url,
            "notes": payload.notes,
            "project_snapshot": project_snapshot,
        }
        content_hash = compute_snapshot_hash(snapshot_payload)

        submission = CompetitionSubmission(
            competition_id=competition.id,
            project_id=payload.project_id,
            title=payload.title,
            repo_url=payload.repo_url,
            live_url=payload.live_url,
            demo_video_url=payload.demo_video_url,
            pitch_deck_url=payload.pitch_deck_url,
            notes=payload.notes,
            is_frozen=True,
            snapshot_payload=snapshot_payload,
            content_hash=content_hash,
            submitted_by=submitted_by,
        )
        self.db.add(submission)
        await self.db.flush()
        return submission
