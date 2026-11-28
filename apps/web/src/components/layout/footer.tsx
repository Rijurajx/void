"use client";

import React, { useState } from "react";
import Link from "next/link";
import { InfoModal } from "@/components/layout/info-modal";

export function Footer() {
  const [modal, setModal] = useState<"privacy" | "terms" | null>(null);

  return (
    <>
      <footer className="border-t border-[#1f1f22] py-10 px-4 sm:px-6 bg-[#080809]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6e727a]">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-[2px] bg-white flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-[#080809] rounded-[0.5px]" />
            </div>
            <span className="font-mono">VOID OS · Built for high-output builders</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setModal("privacy")}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setModal("terms")}
              className="hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </button>
            <a
              href="mailto:rijurajdatta8@gmail.com"
              className="hover:text-white transition-colors"
            >
              Contact
            </a>
            <Link href="/login" className="hover:text-white transition-colors">
              Sign in
            </Link>
          </div>
        </div>
      </footer>

      <InfoModal
        open={modal === "privacy"}
        onClose={() => setModal(null)}
        title="Privacy Policy"
        subtitle="VOID Operating System · Data Isolation & Security"
      >
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">1. Data We Store</h3>
          <p>
            VOID stores only the account, profile, workspace, project, task, competition, sticky
            note, and scheduling data you explicitly create or authorize inside your workspaces.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">2. Multi-Tenant &amp; CapBAC Isolation</h3>
          <p>
            Workspace data is strictly isolated per tenant and filtered by Capability-Based Access
            Control. Invited members cannot view projects, tasks, or competitions unless explicitly
            granted access.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">3. Local Chat Storage &amp; AI</h3>
          <p>
            Void Agent chat histories are stored locally in your browser&apos;s{" "}
            <code className="font-mono text-white">localStorage</code> and can be deleted at any
            time. When using Gemini models, only the prompt and selected authorized RAG context are
            sent for generation.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">4. Contact</h3>
          <p>
            For privacy or data removal inquiries, email{" "}
            <a href="mailto:rijurajdatta8@gmail.com" className="text-white underline">
              rijurajdatta8@gmail.com
            </a>
            .
          </p>
        </section>
      </InfoModal>

      <InfoModal
        open={modal === "terms"}
        onClose={() => setModal(null)}
        title="Terms & Conditions"
        subtitle="VOID Operating System · Usage Terms"
      >
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">1. Acceptable Use</h3>
          <p>
            You are responsible for the content, project documentation, and external URLs you
            submit into VOID. Do not use URL ingestion to probe internal networks or unauthorized
            endpoints.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">2. Workspace Ownership &amp; Access</h3>
          <p>
            Workspace owners control member invitations, private identities, and resource-level
            viewer/editor/maintainer grants.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">3. Service Availability</h3>
          <p>
            VOID is provided as-is for personal and team productivity, hackathon tracking, and
            project documentation. Always maintain external backups of critical repositories and
            submissions.
          </p>
        </section>
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">4. Contact</h3>
          <p>
            Questions regarding these terms can be directed to{" "}
            <a href="mailto:rijurajdatta8@gmail.com" className="text-white underline">
              rijurajdatta8@gmail.com
            </a>
            .
          </p>
        </section>
      </InfoModal>
    </>
  );
}
