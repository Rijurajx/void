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
