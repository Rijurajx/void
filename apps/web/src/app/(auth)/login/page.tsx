"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClient } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await ApiClient.request<{ access_token: string; refresh_token: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );

      if (res.success && res.data) {
        ApiClient.setTokens(res.data.access_token, res.data.refresh_token);
        router.push("/dashboard");
      } else {
        setError(res.error?.message || "Invalid credentials");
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
        {/* Brand */}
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
            Sign in to your account
          </h1>
          <p className="text-xs text-text-muted mt-1">
            Access your unified workspace and active projects
          </p>
        </div>

        {/* Card */}
        <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal">
          {error && (
            <div className="mb-4 p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-medium text-text-secondary">
                  Password
                </label>
              </div>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full mt-2"
            >
              {loading ? "Authenticating..." : "Sign in"}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted mt-6">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-text-primary hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
