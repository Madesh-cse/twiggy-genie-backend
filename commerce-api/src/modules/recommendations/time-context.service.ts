export type MealPeriod =| "breakfast"| "brunch"| "lunch"| "evening_snacks"| "dinner"| "late_night";

export interface TimeContext {
  timezone: string;
  localTime: string;
  hour: number;
  dayOfWeek: string;
  mealPeriod: MealPeriod;
  greeting: string;
}

const TIMEZONE = "Asia/Kolkata";

function getMealPeriod(hour: number): MealPeriod {
  if (hour >= 5 && hour < 10) return "breakfast";
  if (hour >= 10 && hour < 12) return "brunch";
  if (hour >= 12 && hour < 15) return "lunch";
  if (hour >= 15 && hour < 18) return "evening_snacks";
  if (hour >= 18 && hour < 22) return "dinner";

  return "late_night";
}

function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";

  return "Hope you're having a good night";
}

export function getTimeContext(
  date: Date = new Date()
): TimeContext {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const hour = Number(
    parts.find((part) => part.type === "hour")?.value ?? 0
  );

  const localTime = parts
    .map((part) => part.value)
    .join("");

  const dayOfWeek = new Intl.DateTimeFormat("en-IN", {
    timeZone: TIMEZONE,
    weekday: "long",
  }).format(date);

  return {
    timezone: TIMEZONE,
    localTime,
    hour,
    dayOfWeek,
    mealPeriod: getMealPeriod(hour),
    greeting: getGreeting(hour),
  };
}
