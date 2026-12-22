const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "long" });

/** "14:05 tomorrow", or "14:05 on Friday" when it is further off. */
export function untilText(at: number, now = Date.now()): string {
  const date = new Date(at);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  if (at < midnight.getTime()) return `${clock.format(date)} today`;
  if (at < midnight.getTime() + 86_400_000) return `${clock.format(date)} tomorrow`;
  return `${clock.format(date)} on ${day.format(date)}`;
}
