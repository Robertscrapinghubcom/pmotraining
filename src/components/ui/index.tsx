import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, LabelHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Plain server components composed from the design tokens in globals.css.
 * Interactive widgets (Tabs, Dialog, Collapsible) belong in their own
 * "use client" files — not here.
 *
 * Gotcha: `cn` is a plain joiner with no class de-duplication. Don't append a
 * second `border-*` colour to override one — use a ring or outline instead.
 */

/* ------------------------------------------------------------------ Card */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-neutral-200 bg-surface-cards shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- Badge */

const BADGE_TONES = {
  green: "bg-success-100 text-success-700",
  red: "bg-error-100 text-error-700",
  amber: "bg-warning-100 text-warning-700",
  neutral: "bg-neutral-100 text-neutral-600",
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide",
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Button */

const BUTTON_VARIANTS = {
  primary: "bg-primary-500 text-white hover:bg-primary-600",
  secondary: "bg-secondary-500 text-white hover:bg-secondary-600",
  outline:
    "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50",
  ghost: "text-neutral-700 hover:bg-neutral-100",
  danger: "bg-error-500 text-white hover:bg-error-600",
  soft: "bg-primary-50 text-primary-700 hover:bg-primary-100",
} as const;

const BUTTON_SIZES = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3.5 py-2 text-sm",
} as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;
export type ButtonSize = keyof typeof BUTTON_SIZES;

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
        "disabled:cursor-not-allowed disabled:opacity-50",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------- Input / Textarea */

const FIELD =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-secondary-300 focus:outline-none";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(FIELD, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(FIELD, "min-h-24", className)} {...props} />;
}

/* --------------------------------------------------- Label / SectionLabel */

export function Label({
  children,
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement> & { children: ReactNode }) {
  return (
    <label
      className={cn(
        "mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-500",
        className,
      )}
      {...props}
    >
      {children}
    </label>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={cn(
        "text-2xs font-bold uppercase tracking-wide text-neutral-500",
        className,
      )}
    >
      {children}
    </h2>
  );
}

/* -------------------------------------------------------------- StatCard */

export function StatCard({
  label,
  value,
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-2xs font-bold uppercase tracking-wide text-neutral-500">
            {label}
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-secondary-500">
            {value}
          </p>
        </div>
        {icon ? <span className="text-primary-500">{icon}</span> : null}
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- Avatar */

export function Avatar({
  name,
  src,
  className,
}: {
  name: string;
  src?: string;
  className?: string;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  if (src) {
    return (
      // Avatar sources are arbitrary third-party URLs, so next/image's loader
      // and remotePatterns allow-list don't buy us anything here.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn("size-8 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700",
        className,
      )}
    >
      {initials}
    </span>
  );
}

/* ----------------------------------------------------------- ProgressBar */

export function ProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full rounded-full bg-neutral-200", className)}
    >
      <div
        className="h-full rounded-full bg-primary-500 transition-[width]"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
