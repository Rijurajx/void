import uuid
from datetime import datetime, timedelta, timezone

from src.models.chat import ChatPresence
from src.services.chat_service import ChatService, _serialize_presence


def test_chat_service_methods_attached():
    for method in (
        "upload_attachment",
        "get_attachment",
        "mute_thread",
        "clear_thread_messages",
        "delete_thread",
        "mute_user",
        "get_context_options",
    ):
        assert hasattr(ChatService, method)


def test_chat_presence_privacy_controls():
    now = datetime.now(timezone.utc)
    uid = uuid.uuid4()

    # Visible online + last seen
    p_visible = ChatPresence(
        user_id=uid,
        last_seen_at=now - timedelta(seconds=10),
        show_online_status=True,
        show_last_seen=True,
    )
    is_online, last_seen, hidden = _serialize_presence(p_visible, now)
    assert is_online is True
    assert last_seen is not None
    assert hidden is False

    # Hidden online & last seen
    p_hidden = ChatPresence(
        user_id=uid,
        last_seen_at=now - timedelta(seconds=5),
        show_online_status=False,
        show_last_seen=False,
    )
    is_online, last_seen, hidden = _serialize_presence(p_hidden, now)
    assert is_online is None
    assert last_seen is None
    assert hidden is True

    # Offline > 45s with last seen visible
    p_offline = ChatPresence(
        user_id=uid,
        last_seen_at=now - timedelta(minutes=5),
        show_online_status=True,
        show_last_seen=True,
    )
    is_online, last_seen, hidden = _serialize_presence(p_offline, now)
    assert is_online is False
    assert last_seen is not None
    assert hidden is False
