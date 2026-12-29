/** The `estudio-belleza` LiveStore's data (version 1), as `useStore('estudio-belleza')` returns it. */
export interface EstudioBellezaStore {
  about: string | null;
  absences: Record<string, { end: string | null; from: string | null; member: string | null; reason: string | null; start: string | null; to: string | null }>;
  address: string | null;
  agenda: Record<string, { date: string | null; duration: number | null; member: string | null; start: number | null }>;
  area: string | null;
  buffer: number | null;
  clientUrl: string | null;
  closures: Record<string, { date: string | null; note: string | null }>;
  coupons: Record<string, { active: "yes" | "no" | null; amount: number | null; code: string | null; kind: "percent" | "fixed" | null; maxUses: number | null; note: string | null; percent: number | null; services: string | null; until: string | null }>;
  decisions: Record<string, { items: string | null }>;
  deposit: string | null;
  directions: string | null;
  faqs: Record<string, { a: string | null; q: string | null }>;
  giftLeftover: "keep" | "once" | null;
  holidays: Record<string, { name: string | null; open: "yes" | "no" | null; removed: "yes" | "no" | null }>;
  hours: Record<string, { end: string | null; member: string | null; start: string | null; weekday: number | null }>;
  instagram: string | null;
  maxPerDay: number | null;
  name: string | null;
  notice: number | null;
  packages: Record<string, { description: string | null; kind: "pack" | "gift" | null; name: string | null; price: number | null }>;
  payLink: string | null;
  payments: Record<string, { name: string | null; percent: number | null }>;
  policies: Record<string, { text: string | null; title: string | null }>;
  promos: Record<string, { from: string | null; service: string | null; text: string | null; title: string | null; until: string | null }>;
  requests: Record<string, { birthday: string | null; busy: string | null; list: string | null; name: string | null; phone: string | null }>;
  reviews: Record<string, { name: string | null; service: string | null; stars: number | null; text: string | null }>;
  services: Record<string, { active: "yes" | "no" | null; category: "masajes" | "unas" | "faciales" | "depilacion" | "pestanas" | null; description: string | null; duration: number | null; from: "yes" | "no" | null; name: string | null; photo: string | null; popular: "yes" | "no" | null; price: number | null; sale: number | null; saleUntil: string | null; staff: string | null }>;
  tagline: string | null;
  team: Record<string, { bio: string | null; categories: string | null; name: string | null; role: string | null }>;
  whatsapp: string | null;
}
