"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldCheck, UserPlus, Mail, Copy, Check, Trash2, ArrowUpDown } from "lucide-react";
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

interface InviteResult {
  invitation_id: string;
  email: string;
  invitation_url: string;
  email_sent: boolean;
}

export default function MembersPage() {
  const { activeWorkspace, refreshWorkspaces } = useWorkspace();
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  // Owner self-demotion state
  const [selfDemoteOpen, setSelfDemoteOpen] = useState(false);
  const [selfDemoteRole, setSelfDemoteRole] = useState<"co_owner" | "member">("co_owner");
  const [newOwnerUserId, setNewOwnerUserId] = useState("");

  // Private Member state
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("member");
  const [provisioning, setProvisioning] = useState(false);
  const [provisioned, setProvisioned] = useState<ProvisionedResult | null>(null);
  const [copiedPrivate, setCopiedPrivate] = useState(false);
  const [privateError, setPrivateError] = useState<string | null>(null);

  // Registered User Email Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!activeWorkspace) return;
    const memEp = `/workspaces/${activeWorkspace.id}/members`;
    const cachedMem = ApiClient.getCached<MemberItem[]>(memEp);
    const cachedMe = ApiClient.getCached<{ id: string }>("/auth/me");
    if (cachedMem) {
      setMembers(cachedMem);
      if (cachedMe) setCurrentUserId(cachedMe.id);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [res, meRes] = await Promise.all([
        ApiClient.request<MemberItem[]>(memEp),
        ApiClient.request<{ id: string }>("/auth/me"),
      ]);
      if (res.success && res.data) {
        setMembers(res.data);
      }
      if (meRes.success && meRes.data) {
        setCurrentUserId(meRes.data.id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  const isOwner = activeWorkspace?.my_role === "owner";
  const canManageMembers = ["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "");

  const handleChangeRole = async (
    targetUserId: string,
    nextRole: string,
    transferOwnerId?: string
  ) => {
    if (!activeWorkspace) return;
    setBusyMemberId(targetUserId);
    setRosterError(null);
    try {
      const res = await ApiClient.request(
        `/workspaces/${activeWorkspace.id}/members/${targetUserId}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({
            role: nextRole,
            new_owner_user_id: transferOwnerId || null,
          }),
        }
      );
      if (!res.success) {
        setRosterError(res.error?.message || "Failed to update role.");
        return;
      }
      setSelfDemoteOpen(false);
      setNewOwnerUserId("");
      await Promise.all([fetchMembers(), refreshWorkspaces()]);
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRevokeMember = async (targetUserId: string) => {
    if (!activeWorkspace) return;
    setBusyMemberId(targetUserId);
    setRosterError(null);
    try {
      const res = await ApiClient.request(
        `/workspaces/${activeWorkspace.id}/members/${targetUserId}`,
        { method: "DELETE" }
      );
      if (!res.success) {
        setRosterError(res.error?.message || "Failed to revoke member.");
        return;
      }
      await fetchMembers();
    } finally {
      setBusyMemberId(null);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !displayName.trim()) return;
    setProvisioning(true);
    setPrivateError(null);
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
        setPrivateError(res.error?.message || "Failed to provision private member");
      }
    } finally {
      setProvisioning(false);
    }
  };

  const handleInviteExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !inviteEmail.trim()) return;
    setInviting(true);
    setInviteError(null);
    setInviteResult(null);

    try {
      const res = await ApiClient.request<InviteResult>(
        `/workspaces/${activeWorkspace.id}/members/invite`,
        {
          method: "POST",
          body: JSON.stringify({
            email: inviteEmail.trim(),
            role: inviteRole,
          }),
        }
      );

      if (res.success && res.data) {
        setInviteResult(res.data);
        setInviteEmail("");
      } else {
        setInviteError(res.error?.message || "Failed to send workspace invitation");
      }
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border-subtle">
        <h1 className="text-xl font-medium tracking-tight text-text-primary">
          Members & Access Invitations
        </h1>
        <p className="text-xs text-text-muted mt-1">
          New members start with zero project/competition access until you explicitly grant them Viewer or Editor roles.
        </p>
      </div>

      {/* Invite Existing Registered User by Email */}
      {canManageMembers && (
      <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
          <Mail className="w-4 h-4 text-text-secondary" />
          <span>Invite Member by Email</span>
        </div>

        {inviteError && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {inviteError}
          </div>
        )}

        <form onSubmit={handleInviteExisting} className="flex flex-col sm:flex-row gap-2">
          <Input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@example.com (works for existing or new users)"
            className="flex-1"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
          >
            <option value="member">Member (Zero default access)</option>
            <option value="co_owner">Co-Owner (Full access except delete/revoke owner)</option>
            <option value="guest">Guest</option>
          </select>
          <Button type="submit" disabled={inviting}>
            {inviting ? "Sending..." : "Send Invite Email"}
          </Button>
        </form>

        {inviteResult && (
          <div className="p-3.5 rounded-[8px] border border-semantic-success/30 bg-semantic-success/5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-text-primary flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-semantic-success" />
                {inviteResult.email_sent
                  ? `Invitation email sent to ${inviteResult.email}`
                  : `Invitation link generated for ${inviteResult.email} (share link below)`}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(inviteResult.invitation_url);
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 2000);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-primary"
              >
                {copiedInvite ? <Check className="w-3 h-3 text-semantic-success" /> : <Copy className="w-3 h-3" />}
                <span>{copiedInvite ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] text-text-secondary break-all bg-canvas p-2 rounded border border-border-subtle">
              {inviteResult.invitation_url}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Provision Private Member Form */}
      {canManageMembers && (
      <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
          <UserPlus className="w-4 h-4 text-text-secondary" />
          <span>Provision Workspace-Scoped Private Member</span>
        </div>

        {privateError && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {privateError}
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
            <option value="co_owner">Co-Owner (Full access except delete/revoke owner)</option>
            <option value="guest">Guest</option>
          </select>
          <Button type="submit" variant="secondary" disabled={provisioning}>
            {provisioning ? "Generating..." : "Generate Private Link"}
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
                onClick={async () => {
                  await navigator.clipboard.writeText(provisioned.activation_url);
                  setCopiedPrivate(true);
                  setTimeout(() => setCopiedPrivate(false), 2000);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-primary"
              >
                {copiedPrivate ? <Check className="w-3 h-3 text-semantic-success" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPrivate ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] text-text-secondary break-all bg-canvas p-2 rounded border border-border-subtle">
              {provisioned.activation_url}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Member Roster */}
      {rosterError && (
        <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
          {rosterError}
        </div>
      )}

      {isOwner && selfDemoteOpen && (
        <div className="p-4 rounded-[12px] border border-border-primary bg-surface-primary space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-primary flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-text-secondary" />
              Transfer Ownership &amp; Demote Yourself
            </span>
            <button
              type="button"
              onClick={() => setSelfDemoteOpen(false)}
              className="text-[11px] font-mono text-text-muted hover:text-text-primary"
            >
              Cancel
            </button>
          </div>
          {members.filter((m) => m.user_id !== currentUserId).length === 0 ? (
            <p className="text-xs text-text-muted">
              A workspace must always have an owner. Invite another member or co-owner before demoting yourself.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <select
                value={newOwnerUserId}
                onChange={(e) => setNewOwnerUserId(e.target.value)}
                className="h-8 flex-1 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="">Select new workspace owner...</option>
                {members
                  .filter((m) => m.user_id !== currentUserId)
                  .map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.display_name || m.email || m.user_id} ({m.role.replace("_", " ")})
                    </option>
                  ))}
              </select>
              <select
                value={selfDemoteRole}
                onChange={(e) => setSelfDemoteRole(e.target.value as "co_owner" | "member")}
                className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="co_owner">Demote self to Co-Owner</option>
                <option value="member">Demote self to Member</option>
              </select>
              <Button
                type="button"
                disabled={!newOwnerUserId || busyMemberId === currentUserId}
                onClick={() =>
                  currentUserId && handleChangeRole(currentUserId, selfDemoteRole, newOwnerUserId)
                }
              >
                {busyMemberId === currentUserId ? "Transferring..." : "Confirm Transfer"}
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
          <div className="col-span-4">Member</div>
          <div className="col-span-3">Identity Mode</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-3 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-text-muted">Loading members...</div>
        ) : (
          members.map((m) => {
            const isSelf = m.user_id === currentUserId;
            const isTargetOwner = m.role === "owner";
            const isBusy = busyMemberId === m.user_id;
            return (
              <div
                key={m.id}
                className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 items-center text-xs gap-2"
              >
                <div className="col-span-4 min-w-0 pr-2">
                  <div className="font-medium text-text-primary truncate">
                    {m.display_name || "Unnamed User"}
                    {isSelf && <span className="ml-1.5 text-[10px] font-mono text-text-muted">(you)</span>}
                  </div>
                  {m.email && (
                    <div className="text-[11px] text-text-muted truncate font-mono">{m.email}</div>
                  )}
                </div>
                <div className="col-span-3 font-mono text-[11px] text-text-secondary">
                  {m.is_private_member ? "Private (Scoped)" : "Standard"}
                </div>
                <div className="col-span-2 font-mono text-[11px] capitalize text-text-primary">
                  {m.role.replace("_", "-")}
                </div>
                <div className="col-span-3 flex items-center justify-end gap-1.5 flex-wrap">
                  {isOwner && isSelf && (
                    <button
                      type="button"
                      onClick={() => setSelfDemoteOpen((prev) => !prev)}
                      className="px-2 py-1 rounded border border-border-primary bg-surface-secondary hover:bg-surface-hover text-[11px] font-mono text-text-secondary hover:text-text-primary transition-colors"
                    >
                      Demote Self
                    </button>
                  )}
                  {isOwner && !isSelf && (
                    <>
                      <select
                        disabled={isBusy}
                        value={m.role}
                        onChange={(e) => handleChangeRole(m.user_id, e.target.value)}
                        className="h-7 rounded-[6px] bg-surface-secondary border border-border-primary px-1.5 text-[11px] font-mono text-text-primary"
                      >
                        <option value="member">Member</option>
                        <option value="co_owner">Co-Owner</option>
                        <option value="owner">Make Owner</option>
                        <option value="guest">Guest</option>
                      </select>
                    </>
                  )}
                  {canManageMembers && !isSelf && !isTargetOwner && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRevokeMember(m.user_id)}
                      title="Revoke from workspace"
                      className="p-1.5 rounded border border-border-subtle text-text-muted hover:text-semantic-danger hover:border-semantic-danger/40 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
