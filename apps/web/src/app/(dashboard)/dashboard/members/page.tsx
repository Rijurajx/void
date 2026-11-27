"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldCheck, UserPlus, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface MemberItem {
  id: string;
  user_id: string;
  role: string;
  display_name?: string;
  email?: string;
  is_private_member: boolean;
}

interface ProvisionedResult {
  user_id: string;
  member_identifier: string;
  activation_url: string;
  expires_at: string;
}

export default function MembersPage() {
  const { activeWorkspace } = useWorkspace();
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("member");
  const [provisioning, setProvisioning] = useState(false);
  const [provisioned, setProvisioned] = useState<ProvisionedResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await ApiClient.request<MemberItem[]>(
        `/workspaces/${activeWorkspace.id}/members`
      );
      if (res.success && res.data) {
        setMembers(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !displayName.trim()) return;
    setProvisioning(true);
    setError(null);
    setProvisioned(null);

    try {
      const res = await ApiClient.request<ProvisionedResult>(
        `/workspaces/${activeWorkspace.id}/members/provision-private`,
        {
          method: "POST",
          body: JSON.stringify({
            display_name: displayName.trim(),
            role,
            expires_in_days: 7,
          }),
        }
      );

      if (res.success && res.data) {
        setProvisioned(res.data);
        setDisplayName("");
        await fetchMembers();
      } else {
        setError(res.error?.message || "Failed to provision private member");
      }
    } finally {
      setProvisioning(false);
    }
  };

  const copyLink = async () => {
    if (!provisioned) return;
    await navigator.clipboard.writeText(provisioned.activation_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border-subtle">
        <h1 className="text-xl font-medium tracking-tight text-text-primary">
          Members & Private Identities
        </h1>
        <p className="text-xs text-text-muted mt-1">
          Provision isolated workspace-scoped identities for teammates without exposing your other workspaces.
        </p>
      </div>

      {/* Provision Private Member Form */}
      <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
          <UserPlus className="w-4 h-4 text-text-secondary" />
          <span>Provision Workspace-Scoped Private Member</span>
        </div>

        {error && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleProvision} className="flex flex-col sm:flex-row gap-2">
          <Input
            required
            minLength={2}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Teammate display name (e.g. Alex Contractor)"
            className="flex-1"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
          >
            <option value="member">Member (Zero default resource access)</option>
            <option value="guest">Guest</option>
          </select>
          <Button type="submit" disabled={provisioning}>
            {provisioning ? "Generating..." : "Generate Invite Link"}
          </Button>
        </form>

        {provisioned && (
          <div className="p-3.5 rounded-[8px] border border-semantic-success/30 bg-semantic-success/5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-text-primary flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-semantic-success" />
                One-time Private Activation Link Ready ({provisioned.member_identifier})
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-primary"
              >
                {copied ? <Check className="w-3 h-3 text-semantic-success" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] text-text-secondary break-all bg-canvas p-2 rounded border border-border-subtle">
              {provisioned.activation_url}
            </div>
          </div>
        )}
      </div>

      {/* Member Roster */}
      <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
          <div className="col-span-5">Member</div>
          <div className="col-span-4">Identity Mode</div>
          <div className="col-span-3 text-right">Workspace Role</div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-text-muted">Loading members...</div>
        ) : (
          members.map((m) => (
            <div
              key={m.id}
              className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 items-center text-xs"
            >
              <div className="col-span-5 min-w-0 pr-3">
                <div className="font-medium text-text-primary truncate">
                  {m.display_name || "Unnamed User"}
                </div>
                {m.email && (
                  <div className="text-[11px] text-text-muted truncate font-mono">{m.email}</div>
                )}
              </div>
              <div className="col-span-4 font-mono text-[11px] text-text-secondary">
                {m.is_private_member ? "Private (Workspace-Scoped)" : "Standard Account"}
              </div>
              <div className="col-span-3 text-right font-mono text-[11px] capitalize text-text-primary">
                {m.role}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
