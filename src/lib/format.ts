const int = new Intl.NumberFormat("es", { maximumFractionDigits: 0, useGrouping: "always" });
const dec1 = new Intl.NumberFormat("es", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const compact = new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 });
const dayMonth = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", timeZone: "UTC" });
const dayMonthLong = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", timeZone: "UTC" });
const full = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const fmtInt = (n: number) => int.format(n);
export const fmt1 = (n: number) => dec1.format(n);
export const fmtCompact = (n: number) => compact.format(n);
export const fmtPct = (n: number) => `${dec1.format(n)} %`;
export const fmtDay = (iso: string) => dayMonth.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
export const fmtDayLong = (iso: string) => dayMonthLong.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
export const fmtFull = (iso: string) => full.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
/** Variación con signo explícito: «+13,7 %» / «−18,7 %» */
export const fmtDelta = (n: number | null) => (n === null ? "sin previa" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${dec1.format(Math.abs(n))} %`);
