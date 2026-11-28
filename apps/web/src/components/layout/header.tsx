"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ApiClient } from "@/lib/api";

export function Header() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(ApiClient.hasSession());
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full h-14 border-b border-border-subtle bg-canvas/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-4 h-4 rounded-[3px] border border-border-strong bg-text-primary flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-canvas rounded-[1px]" />
            </div>
            <span className="font-bold text-[15px] tracking-tight text-text-primary">
              void
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-[13px] text-text-secondary">
            <Link href="#features" className="hover:text-text-primary transition-colors">
              Features
            </Link>
            <Link href="#method" className="hover:text-text-primary transition-colors">
              Philosophy
            </Link>
            <Link href="#workflow" className="hover:text-text-primary transition-colors">
              Workflow
            </Link>
            <Link href="#docs" className="hover:text-text-primary transition-colors">
              Documentation
            </Link>
          </nav>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {signedIn ? (
            <Link href="/dashboard">
              <Button variant="primary" size="sm">
                Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
