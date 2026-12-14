/** The `cafe-brunch-orders` LiveStore's data (version 1), as `useStore('cafe-brunch-orders')` returns it. */
export interface CafeBrunchOrdersStore {
  guests: Record<string, { at: string | null; cup: string | null; diet: string | null; drink: "espresso" | "flatwhite" | "cappuccino" | "matcha" | "chai" | "juice" | null; friends: number | null; milk: "whole" | "oat" | "none" | null; name: string | null; note: string | null; pastry: "croissant" | "cinnamon" | "banana" | "scone" | "toast" | null; rsvp: "yes" | "maybe" | "no" | null }>;
  invited: Record<string, { name: string | null }>;
}
