/** 端末の時刻帯での日付を「YYYY-MM-DD」で返す。 */
export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 2 つの日付（YYYY-MM-DD）の暦の上の差（日数）。later が後なら正。 */
export function daysBetween(earlier: string, later: string): number {
  const toUtcDay = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d) / 86_400_000;
  };
  return toUtcDay(later) - toUtcDay(earlier);
}
