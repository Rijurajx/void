import katex from "katex";
import hljs from "highlight.js";

let mermaidInitialized = false;

export async function enhanceMarkdownContainer(container: HTMLElement | null): Promise<void> {
  if (!container || typeof window === "undefined") return;

  // 1. Render LaTeX math elements (from markdown-it-py or remark-math)
  const mathInlineEls = container.querySelectorAll(
    "span.math.inline, span.math-inline, code.language-math.math-inline"
  );
  mathInlineEls.forEach((el) => {
    const htmlEl = el as HTMLElement;
    if (htmlEl.dataset.katexRendered === "1") return;
    const tex = htmlEl.getAttribute("data-latex") || htmlEl.textContent || "";
    if (!tex.trim()) return;
    htmlEl.setAttribute("data-latex", tex);
    try {
      katex.render(tex, htmlEl, { displayMode: false, throwOnError: false });
      htmlEl.dataset.katexRendered = "1";
    } catch {
      // Leave raw tex fallback
    }
  });

  const mathBlockEls = container.querySelectorAll(
    "div.math.block, div.math-display, code.language-math.math-display"
  );
  mathBlockEls.forEach((el) => {
    const htmlEl = el as HTMLElement;
    if (htmlEl.dataset.katexRendered === "1") return;
    const tex = htmlEl.getAttribute("data-latex") || htmlEl.textContent || "";
    if (!tex.trim()) return;
    const target =
      htmlEl.tagName === "CODE" && htmlEl.parentElement?.tagName === "PRE"
        ? htmlEl.parentElement
        : htmlEl;
    target.setAttribute("data-latex", tex);
    target.classList.add("void-math-block");
    try {
      katex.render(tex, target, { displayMode: true, throwOnError: false });
      target.dataset.katexRendered = "1";
    } catch {
      // Leave raw tex fallback
    }
  });

  // 2. Render Mermaid diagrams
  const mermaidBlocks = container.querySelectorAll("pre > code.language-mermaid");
  if (mermaidBlocks.length > 0) {
    try {
      const mermaidMod = await import("mermaid");
      const mermaid = mermaidMod.default;
      if (!mermaidInitialized) {
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          themeVariables: {
            darkMode: true,
            background: "#0d0d0f",
            primaryColor: "#18181b",
            primaryTextColor: "#f4f4f5",
            primaryBorderColor: "#3f3f46",
            lineColor: "#71717a",
            secondaryColor: "#141416",
            tertiaryColor: "#101011",
            fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
          },
          securityLevel: "strict",
        });
        mermaidInitialized = true;
      }

      for (let i = 0; i < mermaidBlocks.length; i++) {
        const codeEl = mermaidBlocks[i] as HTMLElement;
        const preEl = codeEl.parentElement;
        if (!preEl || preEl.dataset.mermaidRendered === "1") continue;
        const source = codeEl.textContent || "";
        if (!source.trim()) continue;
        try {
          const id = `void-mermaid-${Date.now().toString(36)}-${i}`;
          const { svg } = await mermaid.render(id, source);
          const wrapper = document.createElement("div");
          wrapper.className =
            "void-mermaid my-3 p-4 rounded-[8px] border border-[#272729] bg-[#0d0d0f] overflow-x-auto flex justify-center";
          wrapper.innerHTML = svg;
          preEl.replaceWith(wrapper);
        } catch {
          preEl.dataset.mermaidRendered = "1";
        }
      }
    } catch {
      // Keep code block fallback if mermaid fails to load
    }
  }

  // 3. Syntax highlight remaining code blocks
  const codeBlocks = container.querySelectorAll("pre > code:not(.language-mermaid)");
  codeBlocks.forEach((el) => {
    const codeEl = el as HTMLElement;
    if (codeEl.dataset.highlighted === "yes" || codeEl.classList.contains("hljs")) return;
    const hasLang = Array.from(codeEl.classList).some((c) => c.startsWith("language-"));
    if (hasLang) {
      try {
        hljs.highlightElement(codeEl);
      } catch {
        // ignore unknown language
      }
    }
  });
}
