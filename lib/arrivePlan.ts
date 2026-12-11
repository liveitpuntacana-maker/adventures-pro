/** Choices for the public Arrive Before You Arrive form. Emails use the English labels. */

export const ARRIVE_PROGRAMS = ["couple", "family", "own", "golf", "wellness", "nature", "water"] as const;
export const ARRIVE_HOTELS = ["none", "beach", "allInclusive", "boutique", "villa", "alreadyBooked"] as const;
export const ARRIVE_BUDGETS = ["under500", "500to1000", "1000to2500", "2500to5000", "over5000", "discuss"] as const;
export const ARRIVE_SOURCES = ["google", "instagram", "facebook", "youtube", "friend", "other"] as const;
export const ARRIVE_SERVICES = ["transport", "hotel", "activities", "events", "tours", "onSite"] as const;

export type ArriveProgram = (typeof ARRIVE_PROGRAMS)[number];
export type ArriveHotel = (typeof ARRIVE_HOTELS)[number];
export type ArriveBudget = (typeof ARRIVE_BUDGETS)[number];
export type ArriveSource = (typeof ARRIVE_SOURCES)[number];
export type ArriveService = (typeof ARRIVE_SERVICES)[number];

const PROGRAM_LABELS: Record<ArriveProgram, string> = {
  couple: "Couple's getaway",
  family: "Family holiday",
  own: "A trip of my own",
  golf: "Golf",
  wellness: "Wellness and spa",
  nature: "Nature and birding",
  water: "Adventure and water",
};

const HOTEL_LABELS: Record<ArriveHotel, string> = {
  none: "No preference",
  beach: "Beachfront hotel",
  allInclusive: "All-inclusive resort",
  boutique: "Boutique hotel",
  villa: "Villa",
  alreadyBooked: "I already have a hotel",
};

const BUDGET_LABELS: Record<ArriveBudget, string> = {
  under500: "Under $500",
  "500to1000": "$500 – $1,000",
  "1000to2500": "$1,000 – $2,500",
  "2500to5000": "$2,500 – $5,000",
  over5000: "Over $5,000",
  discuss: "I'd rather discuss it",
};

const SOURCE_LABELS: Record<ArriveSource, string> = {
  google: "Google",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  friend: "A friend or relative",
  other: "Other",
};

const SERVICE_LABELS: Record<ArriveService, string> = {
  transport: "Transport",
  hotel: "Hotel",
  activities: "Activities",
  events: "Events",
  tours: "Tours",
  onSite: "On-site support",
};

function isListed<T extends string>(value: string, list: readonly T[]): value is T {
  return (list as readonly string[]).includes(value);
}

export function arriveProgramLabel(value: string): string | null {
  return isListed(value, ARRIVE_PROGRAMS) ? PROGRAM_LABELS[value] : null;
}

export function arriveHotelLabel(value: string): string | null {
  return isListed(value, ARRIVE_HOTELS) ? HOTEL_LABELS[value] : null;
}

export function arriveBudgetLabel(value: string): string | null {
  return isListed(value, ARRIVE_BUDGETS) ? BUDGET_LABELS[value] : null;
}

export function arriveSourceLabel(value: string): string | null {
  return isListed(value, ARRIVE_SOURCES) ? SOURCE_LABELS[value] : null;
}

export function arriveServiceLabel(value: string): string | null {
  return isListed(value, ARRIVE_SERVICES) ? SERVICE_LABELS[value] : null;
}
