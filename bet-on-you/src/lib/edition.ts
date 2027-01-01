/**
 * Whether this build has the People list, pots, accounts and prices. Version 1 doesn't.
 * Their screens are `page.people.tsx`, which next.config.ts leaves out of the app entirely.
 */
export const PEOPLE = process.env.NEXT_PUBLIC_PEOPLE === "1";
