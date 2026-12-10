import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "void — Personal Project & Collaboration Operating System",
  description:
    "A unified operating system for managing an individual's entire professional, technical, entrepreneurial, and competitive development lifecycle.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-canvas text-text-primary selection:bg-surface-elevated selection:text-text-primary">
        {children}
      </body>
    </html>
  );
}
