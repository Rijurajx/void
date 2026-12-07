from src.api.v1.mcp import MCP_TOOLS
from src.services.ai_usage_service import MODEL_QUOTAS, get_key_fingerprint
from src.services.oauth_service import TOOL_REQUIRED_SCOPE


def test_ai_usage_mcp_tool_registered():
    names = {t["name"] for t in MCP_TOOLS}
    assert "get_ai_usage_and_quotas" in names
    assert TOOL_REQUIRED_SCOPE.get("get_ai_usage_and_quotas") == "workspaces:read"


def test_ai_usage_model_quotas_defined():
    assert "gemini-3-flash-preview" in MODEL_QUOTAS
    assert "gemini-2.5-flash" in MODEL_QUOTAS
    assert MODEL_QUOTAS["gemini-3-flash-preview"]["free"]["rpd"] == 1500
    assert MODEL_QUOTAS["gemini-2.5-flash"]["free"]["rpd"] == 250


def test_ai_usage_key_fingerprint_never_exposes_raw_key():
    fp = get_key_fingerprint()
    assert isinstance(fp, str)
    assert len(fp) <= 16
