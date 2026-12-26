export const papers = {
  Oxblood: "#721d1d", Olive: "#878361", Espresso: "#493329", Parchment: "#ede2cd",
  Blush: "#cf9b92", Evergreen: "#21463b", Ink: "#2c3949", Plum: "#613b50",
};
export const ribbons = {
  Champagne: "#c9a267", Ivory: "#f5ead3", Claret: "#77262a", Moss: "#7e835b",
  Cocoa: "#483125", Rose: "#cd9f8d", Pine: "#1d4937", Onyx: "#24221e",
};
export const patterns = ["Stars", "Dots", "Stripes", "Hearts", "Checks", "Plain"] as const;
export const bows = ["Classic", "Rosette", "Knot", "No bow"] as const;
export type Wrap = {
  paper: keyof typeof papers;
  pattern: typeof patterns[number];
  ribbon: keyof typeof ribbons;
  bow: typeof bows[number];
};
export const initialWrap: Wrap = { paper: "Oxblood", pattern: "Stars", ribbon: "Champagne", bow: "Classic" };
export const collection: Wrap[] = [
  { paper: "Evergreen", pattern: "Dots", ribbon: "Ivory", bow: "Rosette" },
  { paper: "Parchment", pattern: "Stripes", ribbon: "Claret", bow: "Classic" },
  { paper: "Ink", pattern: "Plain", ribbon: "Champagne", bow: "Classic" },
  { paper: "Blush", pattern: "Hearts", ribbon: "Pine", bow: "Rosette" },
];

export function sameWrap(a: Wrap, b: Wrap) {
  return a.paper === b.paper && a.pattern === b.pattern && a.ribbon === b.ribbon && a.bow === b.bow;
}

const tripDescription = "Two tickets. No return date.";
export const presents = [
  ["lambo", "A Lambo", "Zero to sixty in one daydream."],
  ["house", "A house", "Paid in full. Even the tiny library."],
  ["cat", "A cat", "You now work for a cat. Congratulations."],
  ["hawaii", "Trip to Hawaii", tripDescription],
  ["money", "A million bucks", "Please spend it all in one place."],
  ["sleep", "8 hours of sleep", "The real luxury. No alarms included."],
  ["moon", "The moon", "The tides are your responsibility now."],
  ["pizza", "Infinite pizza", "A fresh slice every time you blink."],
  ["coffee", "Free coffee for life", "Your barista already knows your order."],
] as const;

export type Present = typeof presents[number][0];
export type GiftBody = Wrap & { note: string; present: Present };
export type Draft = GiftBody & { to: string; from: string; private: boolean };
export type Parcel = Wrap & { id: string; to: string; private: boolean; inbox: boolean };
export type Inside = Pick<Draft, "from" | "note"> & { present: Present | "bali"; fortune: string };

export function presentDetails(id: Inside["present"]) {
  // Previously sent trips keep their destination but share the island artwork.
  if (id === "bali") return ["hawaii", "Trip to Bali", tripDescription] as const;
  return presents.find(([key]) => key === id);
}

export const handle = (name: string) => name.trim().replace(/^@/, "").toLowerCase();
export const validName = (name: string) => /^[a-z0-9_][a-z0-9_.-]{0,29}$/.test(name);
export const pathFor = (name: string) => `/@${handle(name)}`;
export const giftPath = (id: string) => `/g/${id}`;
export const pick = <T,>(values: readonly T[]): T => values[Math.floor(Math.random() * values.length)];
