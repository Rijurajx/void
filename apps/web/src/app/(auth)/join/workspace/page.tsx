"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ApiClient, API_BASE_URL } from "@/lib/api";
import { CheckCircle2, XCircle, Loader2, Layers, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface InspectData {
  workspace_id: string;
  workspace_name: string;
  inviter_name: string;
  invited_email: string;
  role: string;
  status: "valid" | "expired" | "accepted" | "declined";
  user_exists: boolean;
}

interface MeData {
  id: string;
  email?: string;
  display_name: string;
}

function JoinWorkspaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<InspectData | null>(null);
  const [me, setMe] = useState<MeData | null>(null);
  const [actionState, setActionState] = useState<"idle" | "accepting" | "declining" | "accepted" | "declined">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setErrorMessage("Missing invitation token in URL.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [inspectRes, meRes] = await Promise.all([
          ApiClient.request<InspectData>(`/workspaces/invitations/inspect?token=${encodeURIComponent(token!)}`),
          ApiClient.request<MeData>("/auth/me"),
        ]);

        if (cancelled) return;

        if (!inspectRes.success || !inspectRes.data) {
          setErrorMessage(inspectRes.error?.message || "Invitation not found or invalid.");
          setLoading(false);
          return;
        }

        setInvite(inspectRes.data);
        if (meRes.success && meRes.data) {
          setMe(meRes.data);
        } else {
          setMe(null);
        }
      } catch (err: any) {
        if (!cancelled) setErrorMessage(err.message || "Failed to load invitation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const setPostAuthRedirect = () => {
    if (typeof window !== "undefined" && token) {
      localStorage.setItem("void_post_auth_redirect", `/join/workspace?token=${encodeURIComponent(token)}`);
    }
  };

  const handleAccept = async () => {
    if (!token) return;
    setActionState("accepting");
    setErrorMessage(null);
    const res = await ApiClient.request<{ workspace_id: string }>("/workspaces/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    if (res.success && res.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem("void_active_workspace", res.data.workspace_id);
        localStorage.removeItem("void_post_auth_redirect");
      }
      setActionState("accepted");
      setTimeout(() => router.push("/dashboard"), 800);
    } else {
      setActionState("idle");
      setErrorMessage(res.error?.message || "Failed to accept invitation.");
    }
  };

  const handleDecline = async () => {
    if (!token) return;
    setActionState("declining");
    setErrorMessage(null);
    const res = await ApiClient.request("/workspaces/invitations/decline", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    if (res.success) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("void_post_auth_redirect");
      }
      setActionState("declined");
    } else {
      setActionState("idle");
      setErrorMessage(res.error?.message || "Failed to decline invitation.");
    }
  };

  const handleSwitchAccount = () => {
    setPostAuthRedirect();
    ApiClient.clearTokens();
    setMe(null);
  };

  if (loading) {
    return (
      <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
        <Loader2 className="w-5 h-5 text-text-primary animate-spin mx-auto mb-3" />
        <p className="text-xs font-mono text-text-muted">Loading workspace invitation...</p>
      </div>
    );
  }

  if (errorMessage && !invite) {
    return (
      <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
        <XCircle className="w-6 h-6 text-semantic-danger mx-auto mb-3" />
        <h1 className="text-base font-medium text-text-primary mb-1">Invalid Invitation</h1>
        <p className="text-xs text-text-secondary mb-5">{errorMessage}</p>
        <Link href="/login">
          <Button variant="secondary" className="w-full">Go to sign in</Button>
        </Link>
      </div>
    );
  }

  if (!invite) return null;

  if (actionState === "accepted" || invite.status === "accepted") {
    return (
      <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
        <CheckCircle2 className="w-6 h-6 text-semantic-success mx-auto mb-3" />
        <h1 className="text-base font-medium text-text-primary mb-1">
          Joined {invite.workspace_name}
        </h1>
        <p className="text-xs text-text-secondary mb-5">
          {actionState === "accepted" ? "Taking you to your workspace dashboard..." : "This invitation has already been accepted."}
        </p>
        <Link href="/dashboard">
          <Button variant="primary" className="w-full">Open Dashboard</Button>
        </Link>
      </div>
    );
  }

  if (actionState === "declined" || invite.status === "declined") {
    return (
      <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
        <XCircle className="w-6 h-6 text-text-muted mx-auto mb-3" />
        <h1 className="text-base font-medium text-text-primary mb-1">Invitation Declined</h1>
        <p className="text-xs text-text-secondary mb-5">
          You declined the invitation to join {invite.workspace_name}.
        </p>
        <Link href="/">
          <Button variant="secondary" className="w-full">Return home</Button>
        </Link>
      </div>
    );
  }

  if (invite.status === "expired") {
    return (
      <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
        <XCircle className="w-6 h-6 text-semantic-warning mx-auto mb-3" />
        <h1 className="text-base font-medium text-text-primary mb-1">Invitation Expired</h1>
        <p className="text-xs text-text-secondary">
          Ask {invite.inviter_name} to send a new invitation link.
        </p>
      </div>
    );
  }

  const isCorrectUser = me && me.email && me.email.toLowerCase() === invite.invited_email.toLowerCase();

  return (
    <div className="w-full max-w-md p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal space-y-5">
      <div className="flex flex-col items-center text-center">
        <div className="w-10 h-10 rounded-[8px] border border-border-strong bg-surface-secondary flex items-center justify-center mb-3 shadow-specular-top">
          <Layers className="w-5 h-5 text-text-primary" />
        </div>
        <h1 className="text-lg font-medium tracking-tight text-text-primary">
          Workspace Invitation
        </h1>
        <p className="text-xs text-text-secondary mt-1 leading-relaxed">
          <span className="text-text-primary font-medium">{invite.inviter_name}</span> invited{" "}
          <span className="font-mono text-text-primary">{invite.invited_email}</span> to join{" "}
          <span className="text-text-primary font-medium">{invite.workspace_name}</span> as{" "}
          <span className="font-mono capitalize text-text-primary">{invite.role}</span>.
        </p>
      </div>

      {errorMessage && (
        <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
          {errorMessage}
        </div>
      )}

      {/* Case 1: Logged in as the invited user -> Accept / Deny modal */}
      {isCorrectUser ? (
        <div className="space-y-2.5 pt-2 border-t border-border-subtle">
          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={actionState !== "idle"}
            onClick={handleAccept}
          >
            {actionState === "accepting" ? "Joining workspace..." : `Accept & Join ${invite.workspace_name}`}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={actionState !== "idle"}
            onClick={handleDecline}
          >
            {actionState === "declining" ? "Declining..." : "Deny Invitation"}
          </Button>
        </div>
      ) : me ? (
        /* Case 2: Logged in as a DIFFERENT email */
        <div className="space-y-3 pt-2 border-t border-border-subtle text-center">
          <p className="text-xs text-text-secondary">
            You are currently signed in as <span className="font-mono text-text-primary">{me.email}</span>.
            Sign out to continue as <span className="font-mono text-text-primary">{invite.invited_email}</span>.
          </p>
          <Button type="button" variant="secondary" className="w-full gap-2" onClick={handleSwitchAccount}>
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch account</span>
          </Button>
        </div>
      ) : (
        /* Case 3: Not logged in -> prompt Sign in or Create Account (skipping workspace creation) */
        <div className="space-y-3 pt-2 border-t border-border-subtle">
          <p className="text-xs text-text-muted text-center">
            {invite.user_exists
              ? "Sign in with your account to accept or deny this invitation."
              : "Create your void account to accept or deny this invitation (you'll skip workspace setup)."}
          </p>

          <a
            href={`${API_BASE_URL}/auth/google/login`}
            onClick={setPostAuthRedirect}
            className="w-full h-9 px-3.5 rounded-[6px] bg-surface-secondary border border-border-primary hover:bg-surface-hover hover:border-border-strong text-[13px] font-medium text-text-primary flex items-center justify-center gap-2 transition-colors shadow-specular-top"
          >
            <span>Continue with Google</span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/login?email=${encodeURIComponent(invite.invited_email)}`}
              onClick={setPostAuthRedirect}
            >
              <Button variant={invite.user_exists ? "primary" : "secondary"} className="w-full">
                Sign in
              </Button>
            </Link>
            <Link
              href={`/register?email=${encodeURIComponent(invite.invited_email)}`}
              onClick={setPostAuthRedirect}
            >
              <Button variant={invite.user_exists ? "secondary" : "primary"} className="w-full">
                Create account
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function JoinWorkspacePage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4">
      <Suspense fallback={<div className="text-xs text-text-muted font-mono">Loading invitation...</div>}>
        <JoinWorkspaceContent />
      </Suspense>
    </div>
  );
}
