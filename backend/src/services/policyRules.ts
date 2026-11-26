export const AUTO_REFUND_THRESHOLD_INR = 5000;

export const RETURN_WINDOW_DAYS_BY_CATEGORY: Record<string, number> = {
  electronics: 7,
  apparel: 14,
  home_kitchen: 14,
  personal_care: 7,
  books: 7,
};

export function getReturnWindowDays(category: string): number {
  const normalized = category.trim().toLowerCase();
  return RETURN_WINDOW_DAYS_BY_CATEGORY[normalized] ?? 7;
}

export function isWithinReturnWindow(deliveryDate: Date, category: string, now = new Date()): {
  eligible: boolean;
  daysSinceDelivery: number;
  windowDays: number;
} {
  const windowDays = getReturnWindowDays(category);
  const diffMs = now.getTime() - deliveryDate.getTime();
  const daysSinceDelivery = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return {
    eligible: daysSinceDelivery <= windowDays,
    daysSinceDelivery,
    windowDays,
  };
}
