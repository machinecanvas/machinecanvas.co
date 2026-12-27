import type { DateKey } from "./types";

/** Who signed up. In the preview it stays on the device, and no email is sent or checked. */
export interface Account {
  name: string;
  email: string;
  on: DateKey;
  /** Proves to the server who they are. Only there once their email has been checked. */
  token?: string;
}

export const emailLooksRight = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text.trim());

/** Anyone can look at the list, so it only ever shows a first name. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0];
