/** The App Store's own price replaces these once it's on sale. */
export const PRICES = [
  { id: "forever", name: "Pay once", price: "£29.99", note: "Yours for good. No subscription." },
  { id: "year", name: "Yearly", price: "£12.99", note: "Works out at about 25p a week." },
] as const;

export const FREE = ["One big dream, with a full plan made by AI", "Your diary, wake-up list and the coach's kicks", "Drip, points, levels and every hat", "The water ritual, Daydream and Evidence"];
export const PLUS = ["As many dreams as you like, side by side", "A new AI plan for each one, up to 5 a month"];
