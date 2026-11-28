export type DeadlineTone = "red" | "yellow" | "green";

export interface DeadlineUrgency {
  daysLeft: number;
  label: string;
  tone: DeadlineTone;
  pillClassName: string;
}

export function getDeadlineUrgency(isoDate: string): DeadlineUrgency {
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
