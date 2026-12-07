from cryptography.hazmat.primitives.asymmetric import ec

from src.services.push_service import (
    _build_vapid_auth_header,
    _public_b64u_from_private,
    encrypt_webpush_payload,
)


def test_webpush_rfc8291_encryption_and_vapid_header():
    # Generate a mock client subscription P-256 keypair and auth secret
    ua_priv = ec.generate_private_key(ec.SECP256R1())
    ua_pub_b64u = _public_b64u_from_private(ua_priv)
    import base64, os

    auth_b64u = base64.urlsafe_b64encode(os.urandom(16)).rstrip(b"=").decode("ascii")

    encrypted = encrypt_webpush_payload(b'{"title":"Test"}', ua_pub_b64u, auth_b64u)
    # 16 (salt) + 4 (rs) + 1 (idlen) + 65 (as_pub) + ciphertext (>16)
    assert len(encrypted) > 86
    assert encrypted[20] == 65

    srv_priv = ec.generate_private_key(ec.SECP256R1())
    srv_pub_b64u = _public_b64u_from_private(srv_priv)
    auth_hdr = _build_vapid_auth_header("https://fcm.googleapis.com/fcm/send/abc", srv_pub_b64u, srv_priv)
    assert auth_hdr.startswith("vapid t=")
    assert f", k={srv_pub_b64u}" in auth_hdr
