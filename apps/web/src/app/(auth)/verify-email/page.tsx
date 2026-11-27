"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ApiClient } from "@/lib/api";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryToken = searchParams.get("token");

  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    const hashParams = new URLSearchParams(hash);
    const supabaseAccessToken = hashParams.get("access_token");
    const hashError = hashParams.get("error_description") || hashParams.get("error");

    if (hashError) {
      setStatus("error");
      setErrorMessage(hashError);
      return;
    }

    if (!supabaseAccessToken && !queryToken) {
      setStatus("error");
      setErrorMessage("Missing verification token in URL.");
      return;
    }

    let cancelled = false;
    async function verify() {
      try {
        const res = await ApiClient.request<{
          access_token: string;
          refresh_token: string;
          has_workspace: boolean;
        }>("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify(
            supabaseAccessToken
              ? { supabase_access_token: supabaseAccessToken }
              : { token: queryToken }
          ),
        });

        if (cancelled) return;

        if (res.success && res.data) {
          ApiClient.setTokens(res.data.access_token, res.data.refresh_token);
          setStatus("success");
          const pendingRedirect =
            typeof window !== "undefined" ? localStorage.getItem("void_post_auth_redirect") : null;
          setTimeout(() => {
            if (pendingRedirect) {
              localStorage.removeItem("void_post_auth_redirect");
              router.push(pendingRedirect);
            } else {
              router.push(res.data!.has_workspace ? "/dashboard" : "/onboarding/workspace");
            }
          }, 900);
        } else {
          setStatus("error");
          setErrorMessage(res.error?.message || "Verification failed or link expired.");
        }
      } catch (err: any) {
        if (!cancelled) {
          setStatus("error");
          setErrorMessage(err.message || "Unable to verify email.");
        }
      }
    }

    verify();
    return () => {
      cancelled = true;
    };
  }, [queryToken, router]);

  return (
    <div className="w-full max-w-sm p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal text-center">
      {status === "verifying" && (
        <>
          <Loader2 className="w-6 h-6 text-text-primary animate-spin mx-auto mb-4" />
          <h1 className="text-lg font-medium text-text-primary mb-1">Verifying your email</h1>
          <p className="text-xs text-text-muted">Confirming your account credentials...</p>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle2 className="w-6 h-6 text-semantic-success mx-auto mb-4" />
          <h1 className="text-lg font-medium text-text-primary mb-1">Email verified</h1>
          <p className="text-xs text-text-secondary">
            Redirecting you to create your workspace...
          </p>
        </>
      )}

      {status === "error" && (
        <>
          <XCircle className="w-6 h-6 text-semantic-danger mx-auto mb-4" />
          <h1 className="text-lg font-medium text-text-primary mb-2">Verification failed</h1>
          <p className="text-xs text-text-secondary mb-5">{errorMessage}</p>
          <Link href="/login">
            <Button variant="secondary" className="w-full">
              Return to sign in
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4">
      <Suspense fallback={<div className="text-xs text-text-muted font-mono">Loading verification...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
