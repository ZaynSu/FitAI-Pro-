// 本地日期工具 — 避免 toISOString().slice(0,10) 用 UTC 导致跨天偏差
// 中国(UTC+8)用户在 0:00-7:59 local 时,toISOString 给的是前一天

/** 把任意 Date 转成本地 YYYY-MM-DD */
export function toLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 今天的本地日期 */
export function localTodayIso(): string {
  return toLocalIso(new Date());
}

/** N 天前的本地日期 */
export function localDateBefore(days: number): string {
  return toLocalIso(new Date(Date.now() - days * 86400000));
}

/** N 天后的本地日期 */
export function localDateAfter(days: number): string {
  return toLocalIso(new Date(Date.now() + days * 86400000));
}

/** 解析 YYYY-MM-DD 为本地 0:00 的 Date */
export function parseLocalIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** 当前本地周几索引(0=周一 ... 6=周日, 对齐 Python 的 weekday()) */
export function localWeekdayIdx(): number {
  return (new Date().getDay() + 6) % 7;
}

/** 周一对应日期(本地周内) */
export function localWeekStartIso(): string {
  const widx = localWeekdayIdx();
  return localDateBefore(widx);
}

/** 当前本地时间 HH:MM */
export function localTimeHM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
