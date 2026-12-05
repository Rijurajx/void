"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UserCircle, Save, Plus, X, CheckCircle2, Sparkles, KeyRound, Copy, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { API_BASE_URL, ApiClient } from "@/lib/api";

interface ApiTokenItem {
  id: string;
  name: string;
  token_prefix: string;
  last_used_at?: string | null;
  created_at: string;
}

function formatAccountType(provider?: string, isPrivate?: boolean): string {
  if (isPrivate || provider === "private_member") return "Workspace-Scoped Private Member";
  if (provider === "google") return "Google OAuth";
  return "Email & Password";
}

export default function ProfilePage() {
  const { user, loading, refreshWorkspaces } = useWorkspace();

  const [displayName, setDisplayName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [designation, setDesignation] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [skillsTags, setSkillsTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MCP Personal Access Tokens
  const [tokens, setTokens] = useState<ApiTokenItem[]>([]);
  const [tokenName, setTokenName] = useState("");
  const [creatingToken, setCreatingToken] = useState(false);
  const [newRawToken, setNewRawToken] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const mcpEndpointUrl = API_BASE_URL.replace(/\/api\/v1\/?$/, "/mcp");

  const loadTokens = useCallback(async () => {
    const res = await ApiClient.request<ApiTokenItem[]>("/auth/me/tokens");
    if (res.success && res.data) {
      setTokens(res.data);
    }
  }, []);

  useEffect(() => {
    if (user) loadTokens();
  }, [user, loadTokens]);

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim()) return;
    setCreatingToken(true);
    try {
      const res = await ApiClient.request<ApiTokenItem & { token: string }>("/auth/me/tokens", {
        method: "POST",
        body: JSON.stringify({ name: tokenName.trim() }),
      });
      if (res.success && res.data) {
        setNewRawToken(res.data.token);
        setTokenName("");
        await loadTokens();
      }
    } finally {
      setCreatingToken(false);
    }
  };

  const handleRevokeToken = async (id: string) => {
    await ApiClient.request(`/auth/me/tokens/${id}`, { method: "DELETE" });
    await loadTokens();
  };

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name || "");
    setOccupation(user.occupation || "");
    setCompanyName(user.company_name || "");
    setDesignation(user.designation || "");
    setLocation(user.location || "");
    setBio(user.bio || "");
    setWebsiteUrl(user.website_url || "");
    setGithubUrl(user.github_url || "");
    setLinkedinUrl(user.linkedin_url || "");
    setSkillsTags(user.skills_tags || []);
  }, [user]);

  const addTag = () => {
    const cleaned = tagInput.trim();
    if (!cleaned) return;
    if (!skillsTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setSkillsTags((prev) => [...prev, cleaned]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setSkillsTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError(null);

    try {
      const res = await ApiClient.request("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          display_name: displayName.trim(),
          occupation: occupation.trim() || null,
          company_name: companyName.trim() || null,
          designation: designation.trim() || null,
          location: location.trim() || null,
          bio: bio.trim() || null,
          website_url: websiteUrl.trim() || null,
          github_url: githubUrl.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          skills_tags: skillsTags,
        }),
      });

      if (res.success) {
        setSavedNotice(true);
        await refreshWorkspaces();
        setTimeout(() => setSavedNotice(false), 3000);
      } else {
        setError(res.error?.message || "Failed to update profile");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return <div className="text-xs font-mono text-text-muted py-8">Loading profile...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border-subtle flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-text-secondary" />
            <span>My Profile</span>
          </h1>
          <p className="text-xs text-text-muted mt-1">
            Manage your identity, career details, and opportunity discovery tags.
          </p>
        </div>
      </div>

      {/* Account Identity (Read-Only Metadata) */}
      <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
        <div className="text-xs font-medium text-text-primary mb-3">Account Identity</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-[11px] text-text-muted block mb-0.5">Registered Email</span>
            <span className="font-mono text-text-primary">
              {user.email || "No email (Private Identity)"}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-text-muted block mb-0.5">Account Type</span>
            <span className="font-mono text-text-primary">
              {formatAccountType(user.auth_provider, user.is_private_member)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-text-muted block mb-0.5">Verification Status</span>
            <span className={`font-mono ${user.is_email_verified ? "text-semantic-success" : "text-semantic-warning"}`}>
              {user.is_email_verified ? "Verified" : "Unverified"}
            </span>
          </div>
        </div>
      </div>

      {/* Editable Personal & Career Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-text-primary">Personal &amp; Career Details</div>
          {savedNotice && (
            <span className="text-xs font-mono text-semantic-success flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved to profile
            </span>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Display Name</label>
            <Input
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Occupation</label>
            <Input
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="e.g. Software Engineer, Founder, Student"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Company / Organization</label>
            <Input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Acme Labs / Independent"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Designation / Role</label>
            <Input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Principal Architect, Full-Stack Developer"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Location</label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bengaluru, India / Remote"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Portfolio / Website</label>
            <Input
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourdomain.com"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">GitHub URL</label>
            <Input
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1.5">LinkedIn URL</label>
            <Input
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-text-secondary block mb-1.5">Bio / Current Focus</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Describe what you are building, your technical focus, and the types of hackathons or roles you are interested in..."
            className="w-full rounded-[6px] bg-surface-primary border border-border-primary hover:border-border-strong px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-strong"
          />
        </div>

        {/* Skills & Opportunity Discovery Tags */}
        <div className="pt-3 border-t border-border-subtle space-y-3">
          <div>
            <div className="text-xs font-medium text-text-primary flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-semantic-accent" />
              <span>Skills, Domains &amp; Opportunity Tags</span>
            </div>
            <p className="text-[11px] text-text-muted mt-0.5">
              These tags will be used in upcoming phases by VOID AI to discover relevant hackathons, competitions, and job opportunities for you.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add tag (e.g. AI Agents, FastAPI, Next.js, SpaceTech, Web3)..."
              className="flex-1"
            />
            <Button type="button" size="md" variant="secondary" onClick={addTag} className="gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Tag</span>
            </Button>
          </div>

          {skillsTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skillsTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-border-primary bg-surface-secondary text-xs font-mono text-text-primary"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-text-muted hover:text-semantic-danger transition-colors"
                    aria-label={`Remove ${tag}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <Button type="submit" disabled={saving} className="gap-1.5">
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </Button>
        </div>
      </form>

      {/* MCP Server & Personal Access Tokens */}
      <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div>
          <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-text-secondary" />
            <span>VOID MCP Server (ChatGPT &amp; Claude Connector)</span>
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Connect ChatGPT, Claude, or Cursor to your VOID workspaces using Streamable HTTP MCP. All actions strictly respect your workspace &amp; CapBAC permissions.
          </p>
        </div>

        <div className="p-3 rounded-[8px] border border-border-subtle bg-surface-secondary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              MCP Server URL
            </div>
            <div className="text-xs font-mono text-text-primary truncate select-all">
              {mcpEndpointUrl}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(mcpEndpointUrl);
              setCopiedUrl(true);
              setTimeout(() => setCopiedUrl(false), 2000);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-semantic-success" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? "Copied" : "Copy URL"}</span>
          </button>
        </div>

        <form onSubmit={handleCreateToken} className="flex flex-col sm:flex-row gap-2">
          <Input
            required
            value={tokenName}
            onChange={(e) => setTokenName(e.target.value)}
            placeholder="Token label (e.g. Claude Desktop, ChatGPT Connector)"
            className="flex-1"
          />
          <Button type="submit" size="sm" variant="secondary" disabled={creatingToken}>
            {creatingToken ? "Generating..." : "Generate MCP Token"}
          </Button>
        </form>

        {newRawToken && (
          <div className="p-3.5 rounded-[8px] border border-semantic-success/30 bg-semantic-success/5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-text-primary">
                Copy your Bearer token now — it will not be shown again:
              </span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(newRawToken);
                  setCopiedToken(true);
                  setTimeout(() => setCopiedToken(false), 2000);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-primary bg-surface-primary hover:bg-surface-hover text-text-primary"
              >
                {copiedToken ? <Check className="w-3 h-3 text-semantic-success" /> : <Copy className="w-3 h-3" />}
                <span>{copiedToken ? "Copied" : "Copy Token"}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] text-text-secondary break-all bg-canvas p-2 rounded border border-border-subtle select-all">
              {newRawToken}
            </div>
          </div>
        )}

        {tokens.length > 0 && (
          <div className="border border-border-subtle rounded-[8px] divide-y divide-border-subtle">
            {tokens.map((t) => (
              <div key={t.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-text-primary truncate">{t.name}</div>
                  <div className="text-[11px] font-mono text-text-muted">
                    {t.token_prefix}... · Created {new Date(t.created_at).toLocaleDateString()}
                    {t.last_used_at ? ` · Last used ${new Date(t.last_used_at).toLocaleDateString()}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevokeToken(t.id)}
                  title="Revoke token"
                  className="p-1.5 rounded text-text-muted hover:text-semantic-danger transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
