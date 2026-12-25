/** Proposed prices. The App Store's own price replaces these once it's on sale. */
export const PRICES = [
  { id: "year", name: "Yearly", price: "£12.99", per: "a year", note: "Works out at about 25p a week" },
  { id: "month", name: "Monthly", price: "£1.99", per: "a month", note: "Stop whenever you like" },
] as const;

export const FREE = ["One big dream, with its road and daily steps", "Wake-up list and your coach's kicks", "Drip, points, levels and every hat", "The water ritual, Daydream and Evidence"];
export const PLUS = ["As many dreams as you like, side by side", "Steps written by AI for your exact dream", "A coach whose words fit the task you're on"];
