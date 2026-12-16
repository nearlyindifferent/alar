// From src/lib/planner.ts (SLOP-02): its own copy of the day length and start-of-day maths, now imported from calendar.ts.
const DAY = 86_400_000
  const dueDay = new Date(due).setHours(0, 0, 0, 0)
  const nowDay = new Date(now).setHours(0, 0, 0, 0)
  return Math.round((dueDay - nowDay) / DAY)
