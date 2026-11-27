"use client";

import React, { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ApiClient } from "@/lib/api";
import { Loader2 } from "lucide-react";

function OAuthCallbackHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const accessToken = searchParams.get("access_token");
    const refreshToken = searchParams.get("refresh_token");
    const hasWorkspace = searchParams.get("has_workspace") === "true";

    if (accessToken && refreshToken) {
      ApiClient.setTokens(accessToken, refreshToken);
      const pendingRedirect =
        typeof window !== "undefined" ? localStorage.getItem("void_post_auth_redirect") : null;
      if (pendingRedirect) {
        localStorage.removeItem("void_post_auth_redirect");
        router.replace(pendingRedirect);
      } else {
        router.replace(hasWorkspace ? "/dashboard" : "/onboarding/workspace");
      }
    } else {
      router.replace("/login?error=oauth_missing_tokens");
    }
  }, [searchParams, router]);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Loader2 className="w-5 h-5 text-text-primary animate-spin" />
      <p className="text-xs text-text-muted font-mono">Completing Google sign-in...</p>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4">
      <Suspense fallback={<div className="text-xs text-text-muted font-mono">Authenticating...</div>}>
        <OAuthCallbackHandler />
      </Suspense>
    </div>
  );
}
