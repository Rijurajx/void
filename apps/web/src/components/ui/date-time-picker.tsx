"use client";

import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface DateTimePickerProps {
  value?: string; // ISO string or empty
  onChange: (isoValue: string) => void;
  placeholder?: string;
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Select date & time",
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = value ? new Date(value) : null;
  const isValidDate = parsed && !isNaN(parsed.getTime());

  const now = new Date();
  const [viewYear, setViewYear] = useState(isValidDate ? parsed.getFullYear() : now.getFullYear());
  const [viewMonth, setViewMonth] = useState(isValidDate ? parsed.getMonth() : now.getMonth());

  // Selected date & time state (local)
  const [selectedDate, setSelectedDate] = useState<{ y: number; m: number; d: number } | null>(
    isValidDate
      ? { y: parsed.getFullYear(), m: parsed.getMonth(), d: parsed.getDate() }
      : null
  );
  const [hour12, setHour12] = useState<number>(() => {
    if (!isValidDate) return 11;
    const h = parsed.getHours() % 12;
    return h === 0 ? 12 : h;
  });
  const [minute, setMinute] = useState<number>(() => (isValidDate ? parsed.getMinutes() : 59));
  const [ampm, setAmpm] = useState<"AM" | "PM">(() => {
    if (!isValidDate) return "PM";
    return parsed.getHours() >= 12 ? "PM" : "AM";
  });

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setSelectedDate({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate() });
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
        const h = d.getHours() % 12;
        setHour12(h === 0 ? 12 : h);
        setMinute(d.getMinutes());
        setAmpm(d.getHours() >= 12 ? "PM" : "AM");
      }
    } else {
      setSelectedDate(null);
    }
  }, [value]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const emitDateTime = (
    dateObj: { y: number; m: number; d: number },
    h12: number,
    min: number,
    period: "AM" | "PM"
  ) => {
    let h24 = h12 % 12;
    if (period === "PM") h24 += 12;
    const dt = new Date(dateObj.y, dateObj.m, dateObj.d, h24, min, 0, 0);
    onChange(dt.toISOString());
  };

  const handleDayClick = (day: number) => {
    const next = { y: viewYear, m: viewMonth, d: day };
    setSelectedDate(next);
    emitDateTime(next, hour12, minute, ampm);
  };

  const handleTimeChange = (nextH: number, nextM: number, nextP: "AM" | "PM") => {
    setHour12(nextH);
    setMinute(nextM);
    setAmpm(nextP);
    const targetDate = selectedDate || { y: viewYear, m: viewMonth, d: now.getDate() };
    if (!selectedDate) setSelectedDate(targetDate);
    emitDateTime(targetDate, nextH, nextM, nextP);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedDate(null);
    onChange("");
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const displayLabel = isValidDate
    ? parsed.toLocaleString(undefined, {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "w-full h-8 px-2.5 rounded-[6px] bg-surface-primary border border-border-primary hover:border-border-strong text-xs flex items-center justify-between gap-2 transition-colors shadow-specular-top",
          displayLabel ? "text-text-primary" : "text-text-muted"
        )}
      >
        <span className="flex items-center gap-2 truncate font-mono text-[11px] tabular-nums">
          <CalendarIcon className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
          <span className="truncate">{displayLabel || placeholder}</span>
        </span>
        {displayLabel && (
          <span
            onClick={handleClear}
            role="button"
            tabIndex={0}
            aria-label="Clear deadline"
            className="text-text-muted hover:text-text-primary p-0.5 rounded"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 sm:left-0 mt-1.5 w-[290px] rounded-[10px] border border-border-primary bg-surface-elevated shadow-elevation-modal p-3 z-50 space-y-3">
          {/* Month Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded-[4px] hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-text-primary">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded-[4px] hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[10px] font-mono text-text-muted py-1">
                {wd}
              </div>
            ))}

            {/* Blank offsets */}
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}

            {/* Day buttons */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isSelected =
                selectedDate?.y === viewYear &&
                selectedDate?.m === viewMonth &&
                selectedDate?.d === day;
              const isToday =
                now.getFullYear() === viewYear &&
                now.getMonth() === viewMonth &&
                now.getDate() === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  className={cn(
                    "h-7 rounded-[4px] text-xs font-mono tabular-nums transition-colors",
                    isSelected
                      ? "bg-text-primary text-canvas font-medium"
                      : isToday
                      ? "border border-border-strong text-text-primary hover:bg-surface-hover"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Time Clock Selector */}
          <div className="pt-2.5 border-t border-border-subtle space-y-2">
            <div className="flex items-center justify-between text-[11px] text-text-muted font-mono">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span>Time</span>
              </span>
              <span>Local</span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Hour */}
              <select
                value={hour12}
                onChange={(e) => handleTimeChange(Number(e.target.value), minute, ampm)}
                className="flex-1 h-7 rounded-[4px] bg-surface-primary border border-border-primary px-1.5 text-xs font-mono text-text-primary tabular-nums"
              >
                {Array.from({ length: 12 }).map((_, i) => {
                  const h = i + 1;
                  return (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}
                    </option>
                  );
                })}
              </select>

              <span className="text-text-muted font-mono text-xs">:</span>

              {/* Minute */}
              <select
                value={minute}
                onChange={(e) => handleTimeChange(hour12, Number(e.target.value), ampm)}
                className="flex-1 h-7 rounded-[4px] bg-surface-primary border border-border-primary px-1.5 text-xs font-mono text-text-primary tabular-nums"
              >
                {Array.from({ length: 60 }).map((_, m) => (
                  <option key={m} value={m}>
                    {String(m).padStart(2, "0")}
                  </option>
                ))}
              </select>

              {/* AM / PM */}
              <div className="flex rounded-[4px] border border-border-primary overflow-hidden">
                {(["AM", "PM"] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => handleTimeChange(hour12, minute, period)}
                    className={cn(
                      "px-2 h-7 text-[11px] font-mono transition-colors",
                      ampm === period
                        ? "bg-text-primary text-canvas font-medium"
                        : "bg-surface-primary text-text-secondary hover:bg-surface-hover"
                    )}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
