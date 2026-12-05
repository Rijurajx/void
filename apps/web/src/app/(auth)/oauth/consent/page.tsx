"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Lock, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { ApiClient } from "@/lib/api";

interface ScopeItem {
  id: string;
  description: string;
}

interface WorkspaceOption {
  id: string;
  name: string;
  my_role?: string;
}

interface InspectPayload {
  client_id: string;
  client_name: string;
  is_cimd: boolean;
  redirect_uri: string;
  state?: string | null;
  resource?: string | null;
  scopes: ScopeItem[];
  workspaces: WorkspaceOption[];
  user: { id: string; display_name: string; email?: string | null };
}

function ConsentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<InspectPayload | null>(null);
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const clientId = searchParams.get("client_id") || "";
  const redirectUri = searchParams.get("redirect_uri") || "";
  const codeChallenge = searchParams.get("code_challenge") || "";
  const codeChallengeMethod = searchParams.get("code_challenge_method") || "S256";
  const scope = searchParams.get("scope") || "";
  const state = searchParams.get("state") || "";
  const resource = searchParams.get("resource") || "";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!ApiClient.hasSession()) {
      ApiClient.setPostAuthRedirect(window.location.pathname + window.location.search);
      router.replace("/login");
      return;
    }

    if (!clientId || !redirectUri || !codeChallenge) {
      setError("Missing required OAuth 2.1 PKCE parameters (client_id, redirect_uri, or code_challenge).");
      setLoading(false);
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
        });
        if (scope) qs.set("scope", scope);
        if (state) qs.set("state", state);
        if (resource) qs.set("resource", resource);

        const res = await ApiClient.request<InspectPayload>(`/oauth/authorize/inspect?${qs.toString()}`);
        if (!res.success || !res.data) {
          if (res.error?.code === "HTTP_401" || res.error?.code === "401") {
            ApiClient.setPostAuthRedirect(window.location.pathname + window.location.search);
            router.replace("/login");
            return;
          }
          setError(res.error?.message || "Invalid OAuth authorization request.");
          return;
        }
        setInfo(res.data);
        setSelectedScopes(res.data.scopes.map((s) => s.id));
        if (res.data.workspaces.length === 1) {
          setSelectedWorkspaceId(res.data.workspaces[0].id);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [router, clientId, redirectUri, codeChallenge, codeChallengeMethod, scope, state, resource]);

  const toggleScope = (id: string) => {
    setSelectedScopes((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleApprove = async () => {
    if (!info || selectedScopes.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await ApiClient.request<{ redirect_to: string }>("/oauth/authorize/approve", {
        method: "POST",
        body: JSON.stringify({
          client_id: info.client_id,
          redirect_uri: info.redirect_uri,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
          scopes: selectedScopes,
          workspace_id: selectedWorkspaceId || null,
          state: state || null,
          resource: resource || null,
        }),
      });
      if (!res.success || !res.data?.redirect_to) {
        setError(res.error?.message || "Failed to authorize application.");
        return;
      }
      window.location.href = res.data.redirect_to;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeny = () => {
    if (!redirectUri) {
      router.push("/dashboard");
      return;
    }
    const sep = redirectUri.includes("?") ? "&" : "?";
    const qs = new URLSearchParams({ error: "access_denied" });
    if (state) qs.set("state", state);
    window.location.href = `${redirectUri}${sep}${qs.toString()}`;
  };

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md rounded-[14px] border border-border-primary bg-surface-primary shadow-specular-top p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-[3px] bg-text-primary flex items-center justify-center">
              <div className="w-2 h-2 bg-canvas rounded-[1px]" />
            </div>
            <span className="font-bold text-sm tracking-tight">void</span>
          </div>
          <span className="text-[11px] font-mono text-text-muted flex items-center gap-1">
            <Lock className="w-3 h-3" />
            OAuth 2.1 PKCE
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <WaveformLoader label="Verifying authorization request..." />
          </div>
        ) : error && !info ? (
          <div className="p-4 rounded-[8px] border border-semantic-danger/30 bg-semantic-danger/10 text-xs text-semantic-danger space-y-3">
            <p>{error}</p>
            <Button size="sm" variant="secondary" onClick={() => router.push("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>
        ) : info ? (
          <>
            <div className="space-y-1">
              <h1 className="text-base font-medium text-text-primary flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-semantic-success" />
                <span>Authorize {info.client_name}</span>
              </h1>
              <p className="text-xs text-text-muted">
                Signed in as{" "}
                <span className="text-text-primary font-medium">{info.user.display_name}</span>
                {info.user.email ? ` (${info.user.email})` : ""}
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-[6px] border border-semantic-danger/30 bg-semantic-danger/10 text-xs text-semantic-danger">
                {error}
              </div>
            )}

            {/* Workspace Scope Selector */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Workspace Access
              </label>
              <select
                value={selectedWorkspaceId}
                onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                className="w-full h-9 rounded-[6px] bg-surface-secondary border border-border-primary px-3 text-xs text-text-primary"
              >
                <option value="">All My Authorized Workspaces ({info.workspaces.length})</option>
                {info.workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} ({ws.my_role || "member"})
                  </option>
                ))}
              </select>
            </div>

            {/* Granular Permission Scopes */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Requested Permissions ({selectedScopes.length}/{info.scopes.length})
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {info.scopes.map((sc) => {
                  const checked = selectedScopes.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => toggleScope(sc.id)}
                      className={`w-full text-left p-2.5 rounded-[8px] border transition-colors flex items-start gap-2.5 ${
                        checked
                          ? "border-border-strong bg-surface-secondary/50"
                          : "border-border-subtle bg-surface-secondary/10 opacity-65"
                      }`}
                    >
                      <div
                        className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                          checked
                            ? "bg-text-primary border-text-primary text-canvas"
                            : "border-border-primary"
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-text-primary">{sc.id}</div>
                        <div className="text-[11px] text-text-muted">{sc.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-border-subtle flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={submitting}
                onClick={handleDeny}
                className="gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Deny</span>
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitting || selectedScopes.length === 0}
                onClick={handleApprove}
              >
                {submitting ? "Authorizing..." : `Authorize ${info.client_name}`}
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default function OAuthConsentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center">
          <WaveformLoader label="Loading authorization..." />
        </div>
      }
    >
      <ConsentContent />
    </Suspense>
  );
}
