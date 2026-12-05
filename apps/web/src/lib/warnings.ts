export interface ConflictWarningItem {
  kind: string;
  severity: string;
  title: string;
  description: string;
}

export function getConflictKey(c: ConflictWarningItem): string {
  return `${c.kind}::${c.title}::${c.description}`;
}

function storageKey(workspaceId: string): string {
  return `void_dismissed_warnings:${workspaceId}`;
}

export function getDismissedWarningKeys(workspaceId: string): Set<string> {
  if (typeof window === "undefined" || !workspaceId) return new Set();
  try {
    const raw = localStorage.getItem(storageKey(workspaceId));
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export function dismissWarningKeys(workspaceId: string, keys: string[]): Set<string> {
  const current = getDismissedWarningKeys(workspaceId);
  keys.forEach((k) => current.add(k));
  if (typeof window !== "undefined" && workspaceId) {
    try {
      localStorage.setItem(storageKey(workspaceId), JSON.stringify(Array.from(current)));
    } catch {
      // Ignore storage quota errors
    }
  }
  return current;
}
