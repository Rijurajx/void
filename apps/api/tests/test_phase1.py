import uuid
import pytest
from pydantic import ValidationError
from src.core.security import (
    hash_password,
    verify_password,
    generate_secure_token,
    hash_token_sha256,
    create_access_token,
    decode_token,
)
from src.schemas.auth import RegisterRequest
from src.services.authorization_service import ROLE_CAPABILITIES, RESOURCE_ROLE_CAPABILITIES
from src.services.task_service import detect_dependency_cycle
from src.services.competition_service import compute_snapshot_hash


def test_argon2id_password_hashing():
    """Verify that password hashing uses memory-hard Argon2id and validates correctly."""
    raw_pass = "SuperSecretPassword123!"
    hashed = hash_password(raw_pass)

    assert hashed.startswith("$argon2id$")
    assert verify_password(raw_pass, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_jwt_claims_and_private_member_isolation():
    """Verify that JWT tokens encode and decode subject, expiry, and private member claims."""
    user_id = uuid.uuid4()
    workspace_id = uuid.uuid4()

    # Standard User Token
    std_token = create_access_token(
        subject=str(user_id),
        scoped_workspace_id=None,
        is_private_member=False
    )
    std_payload = decode_token(std_token)
    assert std_payload["sub"] == str(user_id)
    assert std_payload["is_private"] is False
    assert std_payload["scoped_workspace_id"] is None

    # Workspace-Scoped Private Member Token
    priv_token = create_access_token(
        subject=str(user_id),
        scoped_workspace_id=str(workspace_id),
        is_private_member=True
    )
    priv_payload = decode_token(priv_token)
    assert priv_payload["sub"] == str(user_id)
    assert priv_payload["is_private"] is True
    assert priv_payload["scoped_workspace_id"] == str(workspace_id)


def test_private_member_invitation_secret_entropy():
    """Verify high entropy tokens for private member invitation secrets."""
    token1 = generate_secure_token(24)
    token2 = generate_secure_token(24)
    assert len(token1) >= 24
    assert token1 != token2


def test_capbac_role_capability_mappings():
    """Verify CapBAC capability mappings for workspace and resource roles."""
    # Owner must have administrative and project capabilities
    owner_caps = ROLE_CAPABILITIES["owner"]
    assert "workspace.manage_members" in owner_caps
    assert "project.create" in owner_caps
    assert "branch.merge" in owner_caps

    # Member has read capabilities, not admin
    member_caps = ROLE_CAPABILITIES["member"]
    assert "workspace.read" in member_caps
    assert "workspace.manage_members" not in member_caps

    # Contributor resource role
    contributor_caps = RESOURCE_ROLE_CAPABILITIES["contributor"]
    assert "project.read" in contributor_caps
    assert "task.create" in contributor_caps
    assert "branch.merge" not in contributor_caps  # Only Maintainer can merge


def test_register_request_confirm_password_validation():
    """Verify RegisterRequest rejects mismatched passwords and accepts matching ones."""
    with pytest.raises(ValidationError):
        RegisterRequest(
            email="dev@example.com",
            password="StrongPassword123!",
            confirm_password="DifferentPassword123!",
            display_name="Developer",
        )

    valid = RegisterRequest(
        email="dev@example.com",
        password="StrongPassword123!",
        confirm_password="StrongPassword123!",
        display_name="Developer",
    )
    assert valid.password == valid.confirm_password


def test_email_verification_token_sha256_hashing():
    """Verify deterministic SHA-256 hashing for verification tokens."""
    token = generate_secure_token(32)
    h1 = hash_token_sha256(token)
    h2 = hash_token_sha256(token)
    assert len(h1) == 64
    assert h1 == h2
    assert h1 != token


def test_task_dependency_cycle_detection():
    """Verify DAG circular dependency detection rejects loops and permits valid chains."""
    t1, t2, t3 = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()

    # Self-dependency
    assert detect_dependency_cycle([], t1, t1) is True

    # Existing: t2 depends on t1, t3 depends on t2 (t2 -> t1, t3 -> t2)
    edges = [(t2, t1), (t3, t2)]

    # Adding t1 depends on t3 (t1 -> t3) forms cycle: t1 -> t3 -> t2 -> t1
    assert detect_dependency_cycle(edges, t1, t3) is True

    # Adding t3 depends on t1 (t3 -> t1) is valid (no cycle)
    assert detect_dependency_cycle(edges, t3, t1) is False


def test_frozen_submission_snapshot_hash_immutability():
    """Verify frozen submission snapshots produce deterministic SHA-256 content hashes."""
    snap1 = {"title": "Final MVP", "repo_url": "https://github.com/test/repo", "total_tasks": 5}
    snap2 = {"total_tasks": 5, "repo_url": "https://github.com/test/repo", "title": "Final MVP"}
    snap3 = {"title": "Final MVP v2", "repo_url": "https://github.com/test/repo", "total_tasks": 5}

    h1 = compute_snapshot_hash(snap1)
    h2 = compute_snapshot_hash(snap2)
    h3 = compute_snapshot_hash(snap3)

    assert len(h1) == 64
    assert h1 == h2  # Key order independent
    assert h1 != h3  # Any content mutation changes hash


def test_member_isolation_and_viewer_editor_roles():
    """Verify workspace members have zero implicit project/task read, and viewer vs editor capabilities."""
    member_caps = ROLE_CAPABILITIES["member"]
    assert "project.read" not in member_caps
    assert "task.read" not in member_caps
    assert "competition.read" not in member_caps

    viewer_caps = RESOURCE_ROLE_CAPABILITIES["viewer"]
    assert "project.read" in viewer_caps
    assert "task.read" in viewer_caps
    assert "project.update" not in viewer_caps
    assert "task.update" not in viewer_caps
    assert "task.create" not in viewer_caps

    editor_caps = RESOURCE_ROLE_CAPABILITIES["editor"]
    assert "project.read" in editor_caps
    assert "project.update" in editor_caps
    assert "task.create" in editor_caps
    assert "task.update" in editor_caps
    assert "competition.update" in editor_caps


def test_scheduling_conflict_detection():
    """Verify overlapping hackathons, 48h deadline spikes, and overdue tasks are detected."""
    from datetime import datetime, timedelta, timezone
    from types import SimpleNamespace
    from src.services.scheduling_service import detect_conflicts_from_items

    now = datetime(2026, 11, 27, 12, 0, tzinfo=timezone.utc)
    c1 = SimpleNamespace(
        id=uuid.uuid4(),
        name="Hack Alpha",
        competition_start_at=now + timedelta(days=2),
        competition_end_at=now + timedelta(days=4),
        submission_deadline=now + timedelta(days=4, hours=2),
        registration_deadline=None,
    )
    c2 = SimpleNamespace(
        id=uuid.uuid4(),
        name="Hack Beta",
        competition_start_at=now + timedelta(days=3),
        competition_end_at=now + timedelta(days=5),
        submission_deadline=now + timedelta(days=4, hours=10),
        registration_deadline=None,
    )
    overdue_task = SimpleNamespace(
        id=uuid.uuid4(),
        title="Fix auth edge case",
        due_date=now - timedelta(hours=30),
        status="in_progress",
        priority="high",
    )

    warnings = detect_conflicts_from_items(
        competitions=[c1, c2],
        rounds=[],
        tasks=[overdue_task],
        now=now,
    )
    kinds = {w.kind for w in warnings}
    assert "overlapping_hackathons" in kinds
    assert "overdue_task" in kinds
    assert "deadline_spike" in kinds


def test_reminder_idempotency_key_determinism():
    """Verify identical reminder inputs produce identical deterministic SHA-256 keys."""
    from datetime import datetime, timezone
    from src.services.scheduling_service import build_reminder_idempotency_key

    uid = uuid.uuid4()
    tid = uuid.uuid4()
    dt = datetime(2026, 12, 1, 9, 30, 0, tzinfo=timezone.utc)

    k1 = build_reminder_idempotency_key(uid, "competition", tid, dt, "in_app")
    k2 = build_reminder_idempotency_key(uid, "competition", tid, dt, "in_app")
    k3 = build_reminder_idempotency_key(uid, "competition", tid, dt.replace(minute=31), "in_app")

    assert k1.startswith("rem:")
    assert k1 == k2
    assert k1 != k3


def test_ssrf_url_guard_and_html_extraction():
    """Verify SSRF guard blocks private/loopback/metadata targets and extracts clean HTML facts."""
    import pytest
    from fastapi import HTTPException
    from src.services.ingestion_service import (
        validate_public_url,
        extract_text_from_html,
        _heuristic_extract_facts,
    )

    for bad_url in [
        "http://127.0.0.1:8000/admin",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://localhost:3000",
        "file:///etc/passwd",
    ]:
        with pytest.raises(HTTPException):
            validate_public_url(bad_url)

    raw_html = (
        "<html><head><title>Global AI Hack 2026</title>"
        '<meta name="description" content="Build autonomous developer agents.">'
        "</head><body><script>alert(1)</script>"
        "<p>Organized by Open Builders</p>"
        "<p>Prize Pool: $50,000 in prizes</p>"
        "<p>Submission Deadline: 2026-12-15</p>"
        "</body></html>"
    )
    text, meta = extract_text_from_html(raw_html)
    assert "alert(1)" not in text
    assert meta["title"] == "Global AI Hack 2026"
    facts = _heuristic_extract_facts(text, meta, "https://example.com")
    fields = {f["target_field"]: f["extracted_value"] for f in facts}
    assert fields["name"] == "Global AI Hack 2026"
    assert fields["organizer"] == "Open Builders"
    assert "$50,000" in fields["prize_pool"]
    assert fields["submission_deadline"].startswith("2026-12-15")


def test_void_agent_hmac_gate_token_binding():
    """Verify Void Agent HMAC tokens bind strictly to user_id and VOID_AGENT_PASSWORD."""
    from src.core.config import settings
    from src.services.ai_gate_service import issue_void_agent_token, verify_void_agent_token

    original_pw = settings.VOID_AGENT_PASSWORD
    try:
        settings.VOID_AGENT_PASSWORD = "super-secret-password"
        u1 = str(uuid.uuid4())
        u2 = str(uuid.uuid4())
        tok = issue_void_agent_token(u1)

        assert verify_void_agent_token(tok, u1) is True
        assert verify_void_agent_token(tok, u2) is False
        assert verify_void_agent_token("tampered.token.here", u1) is False

        # Rotating password in .env invalidates all prior tokens immediately
        settings.VOID_AGENT_PASSWORD = "rotated-password"
        assert verify_void_agent_token(tok, u1) is False
    finally:
        settings.VOID_AGENT_PASSWORD = original_pw


def test_co_owner_and_member_role_capabilities():
    """Verify co_owner has full owner capabilities except workspace.delete, and member has no delete/revoke."""
    from src.schemas.workspace import WorkspaceInviteRequest, WorkspaceMemberRoleUpdate
    from src.schemas.auth import PrivateMemberProvisionRequest

    owner_caps = ROLE_CAPABILITIES["owner"]
    co_owner_caps = ROLE_CAPABILITIES["co_owner"]
    member_caps = ROLE_CAPABILITIES["member"]

    assert "workspace.delete" in owner_caps
    assert "workspace.delete" not in co_owner_caps
    assert co_owner_caps == owner_caps - {"workspace.delete"}

    for cap in ("workspace.delete", "project.delete", "competition.delete", "workspace.manage_members"):
        assert cap not in member_caps

    # Invites/private provisioning accept co_owner and reject owner
    assert WorkspaceInviteRequest(email="co@example.com", role="co_owner").role == "co_owner"
    assert PrivateMemberProvisionRequest(display_name="Co Owner", role="co_owner").role == "co_owner"
    with pytest.raises(ValidationError):
        WorkspaceInviteRequest(email="o@example.com", role="owner")
    with pytest.raises(ValidationError):
        PrivateMemberProvisionRequest(display_name="Owner", role="owner")

    # Role update schema accepts owner transfer payload
    upd = WorkspaceMemberRoleUpdate(role="co_owner", new_owner_user_id=uuid.uuid4())
    assert upd.role == "co_owner" and upd.new_owner_user_id is not None


def test_mcp_tools_and_markdown_service():
    """Verify MCP tool catalog registration and Markdown-to-HTML conversion."""
    from src.api.v1.mcp import MCP_TOOLS
    from src.services.markdown_service import markdown_to_html

    tool_names = {t["name"] for t in MCP_TOOLS}
    for expected in (
        "list_workspaces",
        "create_project",
        "create_competition",
        "create_task",
        "create_research",
        "configure_share_link",
    ):
        assert expected in tool_names

    html_out = markdown_to_html("# Title\n\n- **Bold** item\n- `code`")
    assert "<h1>Title</h1>" in html_out
    assert "<strong>Bold</strong>" in html_out
    assert "<code>code</code>" in html_out
