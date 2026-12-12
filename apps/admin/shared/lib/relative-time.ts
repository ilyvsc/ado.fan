const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
];

const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function timeAgo(date: Date | string): string {
  const sec = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  for (const [unit, s] of UNITS) {
    if (Math.abs(sec) >= s) {
      return RTF.format(-Math.round(sec / s), unit);
    }
  }
  return RTF.format(-sec, "second");
}
