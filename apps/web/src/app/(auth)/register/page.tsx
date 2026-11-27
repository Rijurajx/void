"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClient } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const regRes = await ApiClient.request<{ id: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          display_name: displayName,
          email,
          password,
        }),
      });

      if (!regRes.success) {
        setError(regRes.error?.message || "Registration failed");
        setLoading(false);
        return;
      }

      // Automatically login on successful register
      const loginRes = await ApiClient.request<{ access_token: string; refresh_token: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );

      if (loginRes.success && loginRes.data) {
        ApiClient.setTokens(loginRes.data.access_token, loginRes.data.refresh_token);
        router.push("/dashboard");
      } else {
        router.push("/login");
      }
    } catch (err: any) {
      setError(err.message || "Failed to communicate with API server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Link href="/" className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-[3px] border border-border-strong bg-text-primary flex items-center justify-center">
              <div className="w-2 h-2 bg-canvas rounded-[1px]" />
            </div>
            <span className="font-bold text-lg tracking-tight text-text-primary">
              void
            </span>
          </Link>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">
            Create your workspace
          </h1>
          <p className="text-xs text-text-muted mt-1">
            Build projects and organize hackathons with precision
          </p>
        </div>

        <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal">
          {error && (
            <div className="mb-4 p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-text-secondary block mb-1.5">
                Display name
              </label>
              <Input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Riju Raj"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-text-secondary block mb-1.5">
                Email address
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-text-secondary block mb-1.5">
                Password
              </label>
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full mt-2"
            >
              {loading ? "Creating account..." : "Get started"}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
