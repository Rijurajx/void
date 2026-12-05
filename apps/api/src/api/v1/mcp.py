import re
import secrets
import uuid
from datetime import datetime, timezone
from typing import Annotated, Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy.orm.attributes import flag_modified

from src.api.deps import (
    get_authorization_service,
    get_current_user,
    get_workspace_service,
)
from src.api.v1.researches import ensure_researches_table
from src.core.config import settings
from src.core.database import get_db
from src.models.access_grant import ResourceAccessGrant
from src.models.competition import Competition, CompetitionRound, CompetitionTrack
from src.models.project import Project
from src.models.research import Research
from src.models.task import Task, TaskAssignee
from src.models.user import User
from src.models.workspace import WorkspaceMembership
from src.schemas.competition import CompetitionCreate
from src.services.authorization_service import AuthorizationService
from src.services.competition_service import CompetitionService
from src.services.markdown_service import markdown_to_html
from src.services.workspace_service import WorkspaceService

router = APIRouter(tags=["MCP"])


def _slugify(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower().strip()).strip("-") or "item"
    return f"{base[:120]}-{uuid.uuid4().hex[:6]}"


def _parse_dt(val: Optional[str]) -> Optional[datetime]:
    if not val:
        return None
    s = val.strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    return datetime.fromisoformat(s)


def _parse_date(val: Optional[str]):
    if not val:
        return None
    return datetime.fromisoformat(val.strip()[:10]).date()


MCP_TOOLS: List[Dict[str, Any]] = [
    {
        "name": "list_workspaces",
        "description": "List all VOID workspaces the authenticated user belongs to and their role in each.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "list_workspace_members",
        "description": "List members in a workspace (to look up user_id values for assigning tasks).",
        "inputSchema": {
            "type": "object",
            "properties": {"workspace_id": {"type": "string", "description": "Workspace UUID"}},
            "required": ["workspace_id"],
        },
    },
    {
        "name": "list_projects",
        "description": "List projects accessible to the user in a workspace.",
        "inputSchema": {
            "type": "object",
            "properties": {"workspace_id": {"type": "string"}},
            "required": ["workspace_id"],
        },
    },
    {
        "name": "get_project",
        "description": "Get full details of a project including links, tech stack categories, and README.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "project_id": {"type": "string"},
            },
            "required": ["workspace_id", "project_id"],
        },
    },
    {
        "name": "create_project",
        "description": "Create a new project in a workspace (requires owner/co_owner/admin).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "name": {"type": "string"},
                "short_description": {"type": "string"},
                "purpose": {"type": "string"},
                "readme_markdown": {"type": "string"},
                "status": {"type": "string", "enum": ["planned", "active", "paused", "completed"]},
                "priority": {"type": "string", "enum": ["low", "medium", "high", "urgent"]},
                "start_date": {"type": "string", "description": "YYYY-MM-DD"},
                "target_date": {"type": "string", "description": "YYYY-MM-DD"},
                "github_links": {"type": "array", "items": {"type": "object", "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
                "deployment_links": {"type": "array", "items": {"type": "object", "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
                "docs_links": {"type": "array", "items": {"type": "object", "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
                "important_links": {"type": "array", "items": {"type": "object", "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
                "tech_stack_categories": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}, "tags": {"type": "array", "items": {"type": "string"}}}}},
            },
            "required": ["workspace_id", "name"],
        },
    },
    {
        "name": "update_project",
        "description": "Update an existing project's metadata, links, tech stack, or README.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "project_id": {"type": "string"},
                "name": {"type": "string"},
                "short_description": {"type": "string"},
                "purpose": {"type": "string"},
                "readme_markdown": {"type": "string"},
                "status": {"type": "string"},
                "priority": {"type": "string"},
                "start_date": {"type": "string"},
                "target_date": {"type": "string"},
                "github_links": {"type": "array", "items": {"type": "object"}},
                "deployment_links": {"type": "array", "items": {"type": "object"}},
                "docs_links": {"type": "array", "items": {"type": "object"}},
                "important_links": {"type": "array", "items": {"type": "object"}},
                "tech_stack_categories": {"type": "array", "items": {"type": "object"}},
            },
            "required": ["workspace_id", "project_id"],
        },
    },
    {
        "name": "list_competitions",
        "description": "List hackathons & events accessible to the user in a workspace.",
        "inputSchema": {
            "type": "object",
            "properties": {"workspace_id": {"type": "string"}},
            "required": ["workspace_id"],
        },
    },
    {
        "name": "get_competition",
        "description": "Get full details of a hackathon/event including tracks, rounds, and important links.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "competition_id": {"type": "string"},
            },
            "required": ["workspace_id", "competition_id"],
        },
    },
    {
        "name": "create_competition",
        "description": "Create a new hackathon/event with optional tracks, rounds, deadlines, and important_links.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "name": {"type": "string"},
                "organizer": {"type": "string"},
                "short_description": {"type": "string"},
                "status": {"type": "string"},
                "format": {"type": "string", "enum": ["online", "offline", "hybrid"]},
                "location": {"type": "string"},
                "prize_pool": {"type": "string"},
                "official_website": {"type": "string"},
                "registration_url": {"type": "string"},
                "submission_url": {"type": "string"},
                "submission_deadline": {"type": "string", "description": "ISO-8601 datetime"},
                "rules_summary": {"type": "string"},
                "judging_criteria": {"type": "string"},
                "important_links": {"type": "array", "items": {"type": "object", "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
                "tracks": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}, "description": {"type": "string"}, "prize_details": {"type": "string"}}}},
                "rounds": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}, "round_order": {"type": "integer"}, "deadline": {"type": "string"}, "deliverables": {"type": "string"}}}},
            },
            "required": ["workspace_id", "name"],
        },
    },
    {
        "name": "update_competition",
        "description": "Update an existing hackathon/event, add tracks/rounds, or update important_links.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "competition_id": {"type": "string"},
                "name": {"type": "string"},
                "organizer": {"type": "string"},
                "short_description": {"type": "string"},
                "status": {"type": "string"},
                "format": {"type": "string"},
                "location": {"type": "string"},
                "prize_pool": {"type": "string"},
                "official_website": {"type": "string"},
                "registration_url": {"type": "string"},
                "submission_url": {"type": "string"},
                "submission_deadline": {"type": "string"},
                "rules_summary": {"type": "string"},
                "judging_criteria": {"type": "string"},
                "important_links": {"type": "array", "items": {"type": "object"}},
                "add_tracks": {"type": "array", "items": {"type": "object"}},
                "add_rounds": {"type": "array", "items": {"type": "object"}},
            },
            "required": ["workspace_id", "competition_id"],
        },
    },
    {
        "name": "list_tasks",
        "description": "List tasks in a workspace (optionally filtered by project_id or status).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "project_id": {"type": "string"},
                "status": {"type": "string"},
            },
            "required": ["workspace_id"],
        },
    },
    {
        "name": "create_task",
        "description": "Create and optionally assign a task in a workspace/project/hackathon.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "title": {"type": "string"},
                "description": {"type": "string"},
                "project_id": {"type": "string"},
                "competition_id": {"type": "string"},
                "priority": {"type": "string", "enum": ["low", "medium", "high", "urgent"]},
                "status": {"type": "string", "enum": ["backlog", "todo", "in_progress", "blocked", "review", "done"]},
                "due_date": {"type": "string", "description": "ISO-8601 datetime"},
                "assignee_ids": {"type": "array", "items": {"type": "string"}, "description": "List of user UUIDs"},
            },
            "required": ["workspace_id", "title"],
        },
    },
    {
        "name": "update_task",
        "description": "Update a task's status, priority, title, description, due_date, or assignees.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "task_id": {"type": "string"},
                "title": {"type": "string"},
                "description": {"type": "string"},
                "status": {"type": "string"},
                "priority": {"type": "string"},
                "due_date": {"type": "string"},
                "assignee_ids": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["task_id"],
        },
    },
    {
        "name": "list_researches",
        "description": "List research papers accessible to the user in a workspace.",
        "inputSchema": {
            "type": "object",
            "properties": {"workspace_id": {"type": "string"}},
            "required": ["workspace_id"],
        },
    },
    {
        "name": "get_research",
        "description": "Get a research paper and its pages.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "research_id": {"type": "string"},
            },
            "required": ["workspace_id", "research_id"],
        },
    },
    {
        "name": "create_research",
        "description": "Create a multi-page research paper. Provide markdown or markdown_pages; VOID auto-parses Markdown into formatted Google Docs pages.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "title": {"type": "string"},
                "summary": {"type": "string"},
                "project_id": {"type": "string"},
                "competition_id": {"type": "string"},
                "markdown": {"type": "string", "description": "Single-page markdown content"},
                "markdown_pages": {
                    "type": "array",
                    "items": {"type": "object", "properties": {"title": {"type": "string"}, "markdown": {"type": "string"}}},
                },
            },
            "required": ["workspace_id", "title"],
        },
    },
    {
        "name": "update_research",
        "description": "Update/rectify an existing research paper's title, summary, links, or markdown pages.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "research_id": {"type": "string"},
                "title": {"type": "string"},
                "summary": {"type": "string"},
                "project_id": {"type": "string"},
                "competition_id": {"type": "string"},
                "markdown": {"type": "string"},
                "markdown_pages": {
                    "type": "array",
                    "items": {"type": "object", "properties": {"title": {"type": "string"}, "markdown": {"type": "string"}}},
                },
            },
            "required": ["workspace_id", "research_id"],
        },
    },
    {
        "name": "configure_share_link",
        "description": "Create, update, or inspect a shareable unique link for a project, competition (hackathon), or research paper.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace_id": {"type": "string"},
                "resource_type": {"type": "string", "enum": ["project", "competition", "research"]},
                "resource_id": {"type": "string"},
                "enabled": {"type": "boolean"},
                "visibility": {"type": "string", "enum": ["anyone", "emails"]},
                "allowed_emails": {"type": "array", "items": {"type": "string"}},
                "regenerate_token": {"type": "boolean"},
            },
            "required": ["workspace_id", "resource_type", "resource_id"],
        },
    },
]


async def _execute_tool(
    name: str,
    args: Dict[str, Any],
    user: User,
    db: AsyncSession,
    authz: AuthorizationService,
    ws_service: WorkspaceService,
) -> Any:
    if name == "list_workspaces":
        workspaces = await ws_service.get_user_workspaces(user)
        out = []
        for ws in workspaces:
            role = await authz.get_workspace_role(user.id, ws.id)
            out.append({"id": str(ws.id), "name": ws.name, "slug": ws.slug, "my_role": role})
        return out

    if name == "list_workspace_members":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="workspace.read")
        rows = (
            await db.execute(
                select(WorkspaceMembership, User)
                .join(User, User.id == WorkspaceMembership.user_id)
                .where(WorkspaceMembership.workspace_id == ws_id)
            )
        ).all()
        return [
            {"user_id": str(u.id), "display_name": u.display_name, "email": u.email, "role": m.role}
            for m, u in rows
        ]

    if name == "list_projects":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="workspace.read")
        ws_role = await authz.get_workspace_role(user.id, ws_id)
        stmt = select(Project).where(Project.workspace_id == ws_id, Project.is_deleted.is_(False))
        if ws_role not in ("owner", "co_owner", "admin"):
            stmt = stmt.join(
                ResourceAccessGrant,
                (ResourceAccessGrant.resource_id == Project.id)
                & (ResourceAccessGrant.resource_type == "project")
                & (ResourceAccessGrant.user_id == user.id),
            )
        rows = (await db.execute(stmt.order_by(Project.created_at.desc()))).scalars().all()
        return [{"id": str(p.id), "name": p.name, "status": p.status, "priority": p.priority} for p in rows]

    if name == "get_project":
        ws_id = uuid.UUID(args["workspace_id"])
        pid = uuid.UUID(args["project_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="project.read", resource_type="project", resource_id=pid)
        p = await db.get(Project, pid)
        if not p or p.is_deleted or p.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail="Project not found")
        cfv = dict(p.custom_field_values or {})
        cfv.pop("share_config", None)
        return {
            "id": str(p.id),
            "name": p.name,
            "short_description": p.short_description,
            "purpose": p.purpose,
            "readme_markdown": p.readme_markdown,
            "status": p.status,
            "priority": p.priority,
            "start_date": p.start_date.isoformat() if p.start_date else None,
            "target_date": p.target_date.isoformat() if p.target_date else None,
            "custom_field_values": cfv,
        }

    if name == "create_project":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="project.create")
        gh = args.get("github_links") or []
        dep = args.get("deployment_links") or []
        docs = args.get("docs_links") or []
        imp = args.get("important_links") or []
        cats = args.get("tech_stack_categories") or []
        p = Project(
            workspace_id=ws_id,
            name=args["name"].strip(),
            slug=_slugify(args["name"]),
            short_description=args.get("short_description"),
            purpose=args.get("purpose"),
            readme_markdown=args.get("readme_markdown"),
            status=args.get("status") or "planned",
            priority=args.get("priority") or "medium",
            start_date=_parse_date(args.get("start_date")),
            target_date=_parse_date(args.get("target_date")),
            github_url=gh[0]["url"] if gh and isinstance(gh[0], dict) else None,
            deployment_url=dep[0]["url"] if dep and isinstance(dep[0], dict) else None,
            docs_url=docs[0]["url"] if docs and isinstance(docs[0], dict) else None,
            tech_stack=", ".join(t for c in cats for t in (c.get("tags") or [])) or None,
            custom_field_values={
                "github_links": gh,
                "deployment_links": dep,
                "docs_links": docs,
                "important_links": imp,
                "tech_stack_categories": cats,
            },
            created_by=user.id,
        )
        db.add(p)
        await db.flush()
        db.add(ResourceAccessGrant(workspace_id=ws_id, user_id=user.id, resource_type="project", resource_id=p.id, role="maintainer", is_inherited=False, granted_by=user.id))
        await db.flush()
        return {"id": str(p.id), "name": p.name, "status": p.status}

    if name == "update_project":
        ws_id = uuid.UUID(args["workspace_id"])
        pid = uuid.UUID(args["project_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="project.update", resource_type="project", resource_id=pid)
        p = await db.get(Project, pid)
        if not p or p.is_deleted or p.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail="Project not found")
        for f in ("name", "short_description", "purpose", "readme_markdown", "status", "priority"):
            if f in args and args[f] is not None:
                setattr(p, f, args[f])
        if "start_date" in args:
            p.start_date = _parse_date(args.get("start_date"))
        if "target_date" in args:
            p.target_date = _parse_date(args.get("target_date"))
        cfv = dict(p.custom_field_values or {})
        for k in ("github_links", "deployment_links", "docs_links", "important_links", "tech_stack_categories"):
            if k in args and args[k] is not None:
                cfv[k] = args[k]
        p.custom_field_values = cfv
        flag_modified(p, "custom_field_values")
        await db.flush()
        return {"updated": True, "id": str(p.id), "name": p.name}

    if name == "list_competitions":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="workspace.read")
        ws_role = await authz.get_workspace_role(user.id, ws_id)
        stmt = select(Competition).where(Competition.workspace_id == ws_id, Competition.is_deleted.is_(False))
        if ws_role not in ("owner", "co_owner", "admin"):
            stmt = stmt.join(
                ResourceAccessGrant,
                (ResourceAccessGrant.resource_id == Competition.id)
                & (ResourceAccessGrant.resource_type == "competition")
                & (ResourceAccessGrant.user_id == user.id),
            )
        rows = (await db.execute(stmt.order_by(Competition.created_at.desc()))).scalars().all()
        return [{"id": str(c.id), "name": c.name, "status": c.status, "submission_deadline": c.submission_deadline.isoformat() if c.submission_deadline else None} for c in rows]

    if name == "get_competition":
        ws_id = uuid.UUID(args["workspace_id"])
        cid = uuid.UUID(args["competition_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="competition.read", resource_type="competition", resource_id=cid)
        c = (await db.execute(select(Competition).options(selectinload(Competition.tracks), selectinload(Competition.rounds)).where(Competition.id == cid, Competition.workspace_id == ws_id, Competition.is_deleted.is_(False)))).scalar_one_or_none()
        if not c:
            raise HTTPException(status_code=404, detail="Competition not found")
        cfv = dict(c.custom_field_values or {})
        cfv.pop("share_config", None)
        return {
            "id": str(c.id),
            "name": c.name,
            "organizer": c.organizer,
            "status": c.status,
            "format": c.format,
            "prize_pool": c.prize_pool,
            "submission_deadline": c.submission_deadline.isoformat() if c.submission_deadline else None,
            "short_description": c.short_description,
            "rules_summary": c.rules_summary,
            "judging_criteria": c.judging_criteria,
            "custom_field_values": cfv,
            "tracks": [{"id": str(t.id), "name": t.name, "prize_details": t.prize_details} for t in c.tracks],
            "rounds": [{"id": str(r.id), "name": r.name, "round_order": r.round_order, "deadline": r.deadline.isoformat() if r.deadline else None} for r in c.rounds],
        }

    if name == "create_competition":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="competition.create")
        comp_service = CompetitionService(db)
        payload = CompetitionCreate(
            name=args["name"].strip(),
            slug=_slugify(args["name"]),
            organizer=args.get("organizer"),
            short_description=args.get("short_description"),
            status=args.get("status") or "discovered",
            format=args.get("format") or "online",
            location=args.get("location"),
            prize_pool=args.get("prize_pool"),
            official_website=args.get("official_website"),
            registration_url=args.get("registration_url"),
            submission_url=args.get("submission_url"),
            submission_deadline=_parse_dt(args.get("submission_deadline")),
            rules_summary=args.get("rules_summary"),
            judging_criteria=args.get("judging_criteria"),
            custom_field_values={"important_links": args.get("important_links") or []},
        )
        comp = await comp_service.create_competition(workspace_id=ws_id, payload=payload, created_by=user.id)
        for tr in args.get("tracks") or []:
            if tr.get("name"):
                db.add(CompetitionTrack(competition_id=comp.id, name=tr["name"], description=tr.get("description"), prize_details=tr.get("prize_details")))
        for idx, rnd in enumerate(args.get("rounds") or []):
            if rnd.get("name"):
                db.add(CompetitionRound(competition_id=comp.id, name=rnd["name"], round_order=rnd.get("round_order") or idx + 1, deadline=_parse_dt(rnd.get("deadline")), deliverables=rnd.get("deliverables")))
        await db.flush()
        return {"id": str(comp.id), "name": comp.name, "status": comp.status}

    if name == "update_competition":
        ws_id = uuid.UUID(args["workspace_id"])
        cid = uuid.UUID(args["competition_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="competition.update", resource_type="competition", resource_id=cid)
        comp = await db.get(Competition, cid)
        if not comp or comp.is_deleted or comp.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail="Competition not found")
        for f in ("name", "organizer", "short_description", "status", "format", "location", "prize_pool", "official_website", "registration_url", "submission_url", "rules_summary", "judging_criteria"):
            if f in args and args[f] is not None:
                setattr(comp, f, args[f])
        if "submission_deadline" in args:
            comp.submission_deadline = _parse_dt(args.get("submission_deadline"))
        if "important_links" in args and args["important_links"] is not None:
            cfv = dict(comp.custom_field_values or {})
            cfv["important_links"] = args["important_links"]
            comp.custom_field_values = cfv
            flag_modified(comp, "custom_field_values")
        for tr in args.get("add_tracks") or []:
            if tr.get("name"):
                db.add(CompetitionTrack(competition_id=comp.id, name=tr["name"], description=tr.get("description"), prize_details=tr.get("prize_details")))
        for idx, rnd in enumerate(args.get("add_rounds") or []):
            if rnd.get("name"):
                db.add(CompetitionRound(competition_id=comp.id, name=rnd["name"], round_order=rnd.get("round_order") or idx + 1, deadline=_parse_dt(rnd.get("deadline")), deliverables=rnd.get("deliverables")))
        await db.flush()
        return {"updated": True, "id": str(comp.id), "name": comp.name}

    if name == "list_tasks":
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="workspace.read")
        ws_role = await authz.get_workspace_role(user.id, ws_id)
        stmt = select(Task).options(selectinload(Task.assignees)).where(Task.workspace_id == ws_id)
        if args.get("project_id"):
            stmt = stmt.where(Task.project_id == uuid.UUID(args["project_id"]))
        if args.get("status"):
            stmt = stmt.where(Task.status == args["status"])
        tasks = (await db.execute(stmt.order_by(Task.created_at.desc()))).scalars().all()
        if ws_role not in ("owner", "co_owner", "admin"):
            tasks = [t for t in tasks if any(a.user_id == user.id for a in t.assignees)]
        return [{"id": str(t.id), "title": t.title, "status": t.status, "priority": t.priority, "project_id": str(t.project_id) if t.project_id else None, "assignee_ids": [str(a.user_id) for a in t.assignees]} for t in tasks]

    if name == "create_task":
        ws_id = uuid.UUID(args["workspace_id"])
        pid = uuid.UUID(args["project_id"]) if args.get("project_id") else None
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="task.create", resource_type="project" if pid else None, resource_id=pid)
        task = Task(
            workspace_id=ws_id,
            project_id=pid,
            competition_id=uuid.UUID(args["competition_id"]) if args.get("competition_id") else None,
            title=args["title"].strip(),
            description=args.get("description"),
            status=args.get("status") or "todo",
            priority=args.get("priority") or "medium",
            due_date=_parse_dt(args.get("due_date")),
            created_by=user.id,
        )
        db.add(task)
        await db.flush()
        for uid_str in args.get("assignee_ids") or []:
            db.add(TaskAssignee(task_id=task.id, user_id=uuid.UUID(uid_str)))
        await db.flush()
        return {"id": str(task.id), "title": task.title, "status": task.status}

    if name == "update_task":
        tid = uuid.UUID(args["task_id"])
        task = await db.get(Task, tid)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        await authz.assert_capability(user=user, workspace_id=task.workspace_id, required_capability="task.update", resource_type="project" if task.project_id else None, resource_id=task.project_id)
        for f in ("title", "description", "status", "priority"):
            if f in args and args[f] is not None:
                setattr(task, f, args[f])
        if "due_date" in args:
            task.due_date = _parse_dt(args.get("due_date"))
        if "assignee_ids" in args and args["assignee_ids"] is not None:
            existing = (await db.execute(select(TaskAssignee).where(TaskAssignee.task_id == tid))).scalars().all()
            for a in existing:
                await db.delete(a)
            await db.flush()
            for uid_str in args["assignee_ids"]:
                db.add(TaskAssignee(task_id=tid, user_id=uuid.UUID(uid_str)))
        await db.flush()
        return {"updated": True, "id": str(task.id), "status": task.status}

    if name == "list_researches":
        await ensure_researches_table()
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="workspace.read")
        ws_role = await authz.get_workspace_role(user.id, ws_id)
        stmt = select(Research).where(Research.workspace_id == ws_id, Research.is_deleted.is_(False))
        if ws_role not in ("owner", "co_owner", "admin"):
            stmt = stmt.join(
                ResourceAccessGrant,
                (ResourceAccessGrant.resource_id == Research.id)
                & (ResourceAccessGrant.resource_type == "research")
                & (ResourceAccessGrant.user_id == user.id),
            )
        rows = (await db.execute(stmt.order_by(Research.updated_at.desc()))).scalars().all()
        return [{"id": str(r.id), "title": r.title, "summary": r.summary, "page_count": len(r.pages or [])} for r in rows]

    if name == "get_research":
        await ensure_researches_table()
        ws_id = uuid.UUID(args["workspace_id"])
        rid = uuid.UUID(args["research_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="research.read", resource_type="research", resource_id=rid)
        r = await db.get(Research, rid)
        if not r or r.is_deleted or r.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail="Research not found")
        return {"id": str(r.id), "title": r.title, "summary": r.summary, "project_id": str(r.project_id) if r.project_id else None, "competition_id": str(r.competition_id) if r.competition_id else None, "pages": r.pages}

    if name == "create_research":
        await ensure_researches_table()
        ws_id = uuid.UUID(args["workspace_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="research.create")
        pages = []
        if args.get("markdown_pages"):
            for idx, mp in enumerate(args["markdown_pages"]):
                pages.append({"id": f"page-{uuid.uuid4().hex[:8]}", "title": mp.get("title") or f"Page {idx + 1}", "html": markdown_to_html(mp.get("markdown") or "")})
        elif args.get("markdown"):
            pages.append({"id": f"page-{uuid.uuid4().hex[:8]}", "title": "Page 1", "html": markdown_to_html(args["markdown"])})
        else:
            pages.append({"id": f"page-{uuid.uuid4().hex[:8]}", "title": "Page 1", "html": "<p></p>"})
        r = Research(
            workspace_id=ws_id,
            project_id=uuid.UUID(args["project_id"]) if args.get("project_id") else None,
            competition_id=uuid.UUID(args["competition_id"]) if args.get("competition_id") else None,
            title=args["title"].strip(),
            slug=_slugify(args["title"]),
            summary=args.get("summary"),
            pages=pages,
            created_by=user.id,
        )
        db.add(r)
        await db.flush()
        db.add(ResourceAccessGrant(workspace_id=ws_id, user_id=user.id, resource_type="research", resource_id=r.id, role="maintainer", is_inherited=False, granted_by=user.id))
        await db.flush()
        return {"id": str(r.id), "title": r.title, "page_count": len(pages)}

    if name == "update_research":
        await ensure_researches_table()
        ws_id = uuid.UUID(args["workspace_id"])
        rid = uuid.UUID(args["research_id"])
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability="research.update", resource_type="research", resource_id=rid)
        r = await db.get(Research, rid)
        if not r or r.is_deleted or r.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail="Research not found")
        if args.get("title"):
            r.title = args["title"].strip()
        if "summary" in args:
            r.summary = args.get("summary")
        if "project_id" in args:
            r.project_id = uuid.UUID(args["project_id"]) if args.get("project_id") else None
        if "competition_id" in args:
            r.competition_id = uuid.UUID(args["competition_id"]) if args.get("competition_id") else None
        if args.get("markdown_pages"):
            r.pages = [{"id": f"page-{uuid.uuid4().hex[:8]}", "title": mp.get("title") or f"Page {idx + 1}", "html": markdown_to_html(mp.get("markdown") or "")} for idx, mp in enumerate(args["markdown_pages"])]
        elif args.get("markdown"):
            r.pages = [{"id": f"page-{uuid.uuid4().hex[:8]}", "title": "Page 1", "html": markdown_to_html(args["markdown"])}]
        await db.flush()
        return {"updated": True, "id": str(r.id), "title": r.title, "page_count": len(r.pages or [])}

    if name == "configure_share_link":
        ws_id = uuid.UUID(args["workspace_id"])
        rtype = args["resource_type"]
        rid = uuid.UUID(args["resource_id"])
        if rtype == "research":
            await ensure_researches_table()
        req_cap = "project.update" if rtype == "project" else "competition.update" if rtype == "competition" else "research.update"
        await authz.assert_capability(user=user, workspace_id=ws_id, required_capability=req_cap, resource_type=rtype, resource_id=rid)
        model = Project if rtype == "project" else Competition if rtype == "competition" else Research
        obj = await db.get(model, rid)
        if not obj or obj.is_deleted or obj.workspace_id != ws_id:
            raise HTTPException(status_code=404, detail=f"{rtype} not found")
        cfv = dict(obj.custom_field_values or {})
        existing = cfv.get("share_config") if isinstance(cfv.get("share_config"), dict) else {}
        token = existing.get("token")
        if not token or args.get("regenerate_token"):
            token = secrets.token_urlsafe(24)
        emails = [e.strip().lower() for e in (args.get("allowed_emails") if "allowed_emails" in args else existing.get("allowed_emails", [])) if e and "@" in e]
        enabled = bool(args.get("enabled", existing.get("enabled", True)))
        visibility = args.get("visibility") if args.get("visibility") in ("anyone", "emails") else existing.get("visibility", "anyone")
        cfv["share_config"] = {
            "enabled": enabled,
            "visibility": visibility,
            "allowed_emails": list(dict.fromkeys(emails)),
            "token": token,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        obj.custom_field_values = cfv
        flag_modified(obj, "custom_field_values")
        await db.flush()
        return {"enabled": enabled, "visibility": visibility, "allowed_emails": cfv["share_config"]["allowed_emails"], "share_url": f"{settings.FRONTEND_ORIGIN}/share/{token}"}

    raise HTTPException(status_code=400, detail=f"Unknown MCP tool: {name}")


@router.get("/mcp")
async def mcp_info():
    """Discovery endpoint for Streamable HTTP MCP clients."""
    return {
        "name": "void-os-mcp",
        "version": "1.0.0",
        "transport": "streamable-http",
        "tools_count": len(MCP_TOOLS),
    }


@router.post("/mcp")
async def mcp_endpoint(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    authz: Annotated[AuthorizationService, Depends(get_authorization_service)],
    ws_service: Annotated[WorkspaceService, Depends(get_workspace_service)],
):
    """Stateless Streamable HTTP MCP (JSON-RPC 2.0) endpoint authenticated per user."""
    body = await request.json()
    req_id = body.get("id")
    method = body.get("method")
    params = body.get("params") or {}

    if method == "notifications/initialized":
        return Response(status_code=status.HTTP_202_ACCEPTED)

    if method == "ping":
        return JSONResponse({"jsonrpc": "2.0", "id": req_id, "result": {}})

    if method == "initialize":
        return JSONResponse(
            {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "void-os-mcp", "version": "1.0.0"},
                },
            }
        )

    if method == "tools/list":
        return JSONResponse({"jsonrpc": "2.0", "id": req_id, "result": {"tools": MCP_TOOLS}})

    if method == "tools/call":
        tool_name = params.get("name")
        tool_args = params.get("arguments") or {}
        try:
            import json

            result = await _execute_tool(tool_name, tool_args, current_user, db, authz, ws_service)
            return JSONResponse(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": json.dumps(result, indent=2)}],
                        "isError": False,
                    },
                }
            )
        except HTTPException as exc:
            return JSONResponse(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": f"Error ({exc.status_code}): {exc.detail}"}],
                        "isError": True,
                    },
                }
            )
        except Exception as exc:
            return JSONResponse(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": f"Error: {str(exc)}"}],
                        "isError": True,
                    },
                }
            )

    return JSONResponse(
        {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }
    )
