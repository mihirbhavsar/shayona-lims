import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string | null | undefined) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(date: Date | string | null | undefined) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(value: number | string | { toString(): string } | null | undefined) {
  // Accepts plain numbers/strings as well as Prisma's Decimal type (which
  // isn't a number or string at the type level, but stringifies cleanly).
  const n = value === null || value === undefined ? 0 : Number(value.toString());
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);
}

/** Generates a sequential-looking human code, e.g. PAT-2026-000123 */
export function generateCode(prefix: string, seq: number, year = new Date().getFullYear()) {
  return `${prefix}-${year}-${String(seq).padStart(6, "0")}`;
}

export function slugToTitle(slug: string) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
