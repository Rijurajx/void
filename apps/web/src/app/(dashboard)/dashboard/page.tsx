"use client";

import React from "react";
import Link from "next/link";
import {
  FolderKanban,
  Trophy,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  GitBranch,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-text-primary">
            Today&apos;s Command Center
          </h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            Active Workspace: Engineering · All systems operational
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/projects/new">
            <Button size="sm" variant="secondary" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </Button>
          </Link>
          <Link href="/dashboard/competitions/import">
            <Button size="sm" variant="primary" className="gap-1.5">
              <span>Import Hackathon</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Intelligence & Deadline Alerts */}
      <div className="p-4 rounded-[8px] border border-border-primary bg-surface-primary shadow-specular-top flex items-start gap-3">
        <div className="p-1.5 rounded-[4px] bg-semantic-warning/10 text-semantic-warning flex-shrink-0 mt-0.5">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div className="flex-1 text-xs">
          <div className="font-medium text-text-primary mb-0.5">
            Scheduling Conflict Detected
          </div>
          <p className="text-text-secondary leading-relaxed">
            NASA Space Apps submission deadline (Oct 06, 23:59 UTC) overlaps with your Void Core sprint review.
            Consider rebalancing dependencies or creating a submission branch early.
          </p>
        </div>
      </div>

      {/* Grid: Active Projects & Competitions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Active Projects */}
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Active Projects</h2>
            </div>
            <span className="text-xs font-mono text-text-muted">3 active</span>
          </div>

          <div className="space-y-2">
            <div className="p-3 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between">
              <div>
                <div className="font-medium text-xs text-text-primary">AntarikXplorer</div>
                <div className="text-[11px] text-text-muted font-mono mt-0.5">
                  Linked to NASA Space Apps · Direct mode
                </div>
              </div>
              <span className="text-[11px] font-mono text-semantic-success">85% done</span>
            </div>

            <div className="p-3 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between">
              <div>
                <div className="font-medium text-xs text-text-primary">Void Operating System</div>
                <div className="text-[11px] text-text-muted font-mono mt-0.5">
                  Core engine · Branching mode
                </div>
              </div>
              <span className="text-[11px] font-mono text-text-secondary">42% done</span>
            </div>
          </div>
        </div>

        {/* Competitions Overview */}
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Hackathons & Competitions</h2>
            </div>
            <span className="text-xs font-mono text-text-muted">1 building</span>
          </div>

          <div className="space-y-2">
            <div className="p-3 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between">
              <div>
                <div className="font-medium text-xs text-text-primary">NASA Space Apps 2026</div>
                <div className="text-[11px] text-text-muted font-mono mt-0.5">
                  Track: Earth Action · Team: 3 members
                </div>
              </div>
              <span className="text-[11px] font-mono text-semantic-warning flex items-center gap-1">
                <Clock className="w-3 h-3" />
                4d left
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
