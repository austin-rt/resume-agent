export interface ShownRole {
  label: string;
  start: string; // YYYY-MM
  end?: string | null; // YYYY-MM, empty for present
  fullTime: boolean;
}

export interface TimelineReport {
  ok: boolean;
  gaps: string[];
  crowded: string[];
  fullTimeOverlap: string[];
}

const toIndex = (month: string): number => {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) throw new Error(`Month must be YYYY-MM, got "${month}"`);
  return Number(match[1]) * 12 + Number(match[2]) - 1;
};

const toMonth = (index: number): string =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;

/**
 * Checks the roles a resume shows: every month from the first start to `today` is covered, no month
 * shows more than two roles, and full-time roles overlap only for a handover of up to `handoverMonths`.
 */
export function checkTimeline(roles: ShownRole[], today: string, handoverMonths = 1): TimelineReport {
  const report: TimelineReport = { ok: true, gaps: [], crowded: [], fullTimeOverlap: [] };
  if (!roles.length) return report;
  const spans = roles.map((r) => ({ ...r, s: toIndex(r.start), e: r.end ? toIndex(r.end) : toIndex(today) }));
  const first = Math.min(...spans.map((r) => r.s));
  const last = toIndex(today);
  // Two full-time roles may share up to `handoverMonths` months, as when one ends after the next starts.
  const allowed = new Set<number>();
  const fullTime = spans.filter((r) => r.fullTime);
  fullTime.forEach((a, i) =>
    fullTime.slice(i + 1).forEach((b) => {
      const from = Math.max(a.s, b.s);
      const to = Math.min(a.e, b.e);
      if (to >= from && to - from + 1 <= handoverMonths) for (let m = from; m <= to; m++) allowed.add(m);
    }),
  );
  for (let m = first; m <= last; m++) {
    const active = spans.filter((r) => r.s <= m && m <= r.e);
    if (!active.length) report.gaps.push(toMonth(m));
    if (active.length > 2) report.crowded.push(toMonth(m));
    if (active.filter((r) => r.fullTime).length > 1 && !allowed.has(m)) report.fullTimeOverlap.push(toMonth(m));
  }
  report.ok = !report.gaps.length && !report.crowded.length && !report.fullTimeOverlap.length;
  return report;
}
