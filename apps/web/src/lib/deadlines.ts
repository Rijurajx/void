import type { CSSProperties } from "react";

export type DeadlineTone = "red" | "yellow" | "green" | "ice";

export interface DeadlineUrgency {
  daysLeft: number;
  label: string;
  tone: DeadlineTone;
  pillClassName: string;
  pillStyle?: CSSProperties;
}

const FROZEN_STATUSES = new Set(["submitted", "finalist", "winner", "completed"]);

export function getDeadlineUrgency(isoDate: string, status?: string | null): DeadlineUrgency {
  if (status && FROZEN_STATUSES.has(status.toLowerCase())) {
    return {
      daysLeft: 0,
      label: "Frozen",
      tone: "ice",
      pillClassName: "border",
      pillStyle: {
        backgroundColor: "rgba(56, 189, 248, 0.16)",
        color: "#7dd3fc",
        borderColor: "rgba(56, 189, 248, 0.45)",
      },
    };
  }

  const targetMs = new Date(isoDate).getTime();
  const diffMs = targetMs - Date.now();
  const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    return {
      daysLeft,
      label: "Overdue",
      tone: "red",
      pillClassName:
        "bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30",
    };
  }

  const label = daysLeft === 0 ? "0d left" : `${daysLeft}d left`;

  if (daysLeft < 7) {
    return {
      daysLeft,
      label,
      tone: "red",
      pillClassName:
        "bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30",
    };
  }

  if (daysLeft < 14) {
    return {
      daysLeft,
      label,
      tone: "yellow",
      pillClassName:
        "bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30",
    };
  }

  return {
    daysLeft,
    label,
    tone: "green",
    pillClassName:
      "bg-semantic-success/15 text-semantic-success border border-semantic-success/30",
  };
}
