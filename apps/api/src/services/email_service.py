import logging
import smtplib
from email.message import EmailMessage
import httpx
from src.core.config import settings

logger = logging.getLogger("void.email")


class EmailService:
    """Dispatches transactional verification emails via Resend API, SMTP, or local dev console."""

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
          <p style="color: #71717A; font-size: 12px; margin-top: 24px;">
            Or copy and paste this link into your browser:<br>
            <span style="color: #A1A1A5;">{verification_url}</span>
          </p>
        </div>
        """

        # 1. Resend API if configured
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
            return

        # 2. Standard SMTP if configured
        if settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.SMTP_FROM_EMAIL
            msg["To"] = to_email
            msg.set_content(f"Hi {display_name},\n\nVerify your void account: {verification_url}\n")
            msg.add_alternative(html_body, subtype="html")

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
            return

        # 3. Development fallback: print verification URL to server console
        logger.warning(
            "\n" + "=" * 72 +
            f"\n[DEV EMAIL VERIFICATION] To: {to_email}\n"
            f"Verification Link: {verification_url}\n" +
            "=" * 72
        )
        print(
            "\n" + "=" * 72 +
            f"\n[DEV EMAIL VERIFICATION] To: {to_email}\n"
            f"Verification Link: {verification_url}\n" +
            "=" * 72,
            flush=True
        )
