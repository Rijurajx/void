import logging
import smtplib
from email.message import EmailMessage
import httpx
from src.core.config import settings

logger = logging.getLogger("void.email")


class EmailService:
    """Dispatches transactional emails via Resend API, SMTP, or local dev console."""

    @staticmethod
    async def _send_email(to_email: str, subject: str, text_body: str, html_body: str, dev_label: str, dev_url: str) -> bool:
        """Send email via Resend/SMTP if configured; otherwise print link to console. Returns True if sent remotely."""
        if settings.RESEND_API_KEY:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                    json={
                        "from": settings.SMTP_FROM_EMAIL,
                        "to": [to_email],
                        "subject": subject,
                        "html": html_body,
                    },
                )
                resp.raise_for_status()
            return True

        if settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.SMTP_FROM_EMAIL
            msg["To"] = to_email
            msg.set_content(text_body)
            msg.add_alternative(html_body, subtype="html")

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
            return True

        logger.warning(f"\n{'=' * 72}\n[{dev_label}] To: {to_email}\nLink: {dev_url}\n{'=' * 72}")
        print(f"\n{'=' * 72}\n[{dev_label}] To: {to_email}\nLink: {dev_url}\n{'=' * 72}", flush=True)
        return False

    @staticmethod
    async def send_verification_email(to_email: str, display_name: str, verification_url: str) -> None:
        subject = "Verify your email for void"
        html_body = f"""
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #080809; color: #F4F4F5; padding: 32px; border-radius: 8px;">
          <h2 style="margin-top: 0; font-weight: 500;">Verify your email address</h2>
          <p style="color: #A1A1A5; font-size: 14px; line-height: 1.6;">
            Hi {display_name},<br><br>
            Confirm your email address to activate your <strong>void</strong> account and create your first workspace.
          </p>
          <a href="{verification_url}" style="display: inline-block; margin: 16px 0; padding: 10px 18px; background: #F4F4F5; color: #09090B; text-decoration: none; font-weight: 500; font-size: 13px; border-radius: 6px;">
            Verify email address
          </a>
        </div>
        """
        await EmailService._send_email(
            to_email=to_email,
            subject=subject,
            text_body=f"Hi {display_name},\n\nVerify your void account: {verification_url}\n",
            html_body=html_body,
            dev_label="DEV EMAIL VERIFICATION",
            dev_url=verification_url,
        )

    @staticmethod
    async def send_workspace_invitation_email(
        to_email: str,
        workspace_name: str,
        inviter_name: str,
        invitation_url: str,
    ) -> bool:
        subject = f"{inviter_name} invited you to join {workspace_name} on void"
        html_body = f"""
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #080809; color: #F4F4F5; padding: 32px; border-radius: 8px;">
          <h2 style="margin-top: 0; font-weight: 500;">Workspace Invitation</h2>
          <p style="color: #A1A1A5; font-size: 14px; line-height: 1.6;">
            <strong>{inviter_name}</strong> invited you to collaborate in the <strong>{workspace_name}</strong> workspace on <strong>void</strong>.
          </p>
          <a href="{invitation_url}" style="display: inline-block; margin: 16px 0; padding: 10px 18px; background: #F4F4F5; color: #09090B; text-decoration: none; font-weight: 500; font-size: 13px; border-radius: 6px;">
            Accept &amp; Join Workspace
          </a>
          <p style="color: #71717A; font-size: 12px; margin-top: 24px;">
            Or open this link: <span style="color: #A1A1A5;">{invitation_url}</span>
          </p>
        </div>
        """
        return await EmailService._send_email(
            to_email=to_email,
            subject=subject,
            text_body=f"{inviter_name} invited you to join {workspace_name} on void.\n\nAccept here: {invitation_url}\n",
            html_body=html_body,
            dev_label="WORKSPACE INVITATION",
            dev_url=invitation_url,
        )
