export function calculateQuotaPercent(used: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((used / total) * 100));
}

export function formatCurrencyINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatDateTime(value?: string | Date): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export function formatDateOnly(value?: string | Date): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}
