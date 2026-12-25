import { Capacitor, registerPlugin } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import type { StateStorage } from "zustand/middleware";
import type { Alert } from "./alerts";
import { play } from "./sound";
import type { WidgetDay } from "./widget";

/** True inside the iPhone app, false in a browser. */
export const isApp = () => Capacitor.isNativePlatform();

/**
 * Where the AI lives. The website serves its own; the app is bundled on the phone,
 * so it needs a server address at build time and works on templates without one.
 */
const API = process.env.NEXT_PUBLIC_API_URL ?? "";
export const aiAvailable = () => !isApp() || !!API;
export const postJson = (path: string, body: unknown) =>
  fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** iOS clears web storage when a phone runs low on space, so the app saves natively. */
export const appStorage: StateStorage = {
  getItem: async (key) => (await Preferences.get({ key })).value,
  setItem: (key, value) => Preferences.set({ key, value }),
  removeItem: (key) => Preferences.remove({ key }),
};

/** A tap for small things, a proper buzz for wins, each with its own little sound. */
export function buzz(kind: "tap" | "win") {
  play(kind);
  if (!isApp()) navigator.vibrate?.(kind === "win" ? [12, 40, 24] : 8);
  else void (kind === "win" ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light })).catch(() => {});
}

export async function askToNotify(): Promise<boolean> {
  if (isApp()) return (await LocalNotifications.requestPermissions()).display === "granted";
  return typeof Notification !== "undefined" && (await Notification.requestPermission()) === "granted";
}

/** Swaps everything waiting on the phone for this list. */
export async function setAlerts(alerts: Alert[]) {
  if ((await LocalNotifications.checkPermissions()).display !== "granted") return;
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
  if (alerts.length) {
    await LocalNotifications.schedule({
      notifications: alerts.map(({ id, title, body, at }) => ({ id, title, body, schedule: { at: new Date(at) } })),
    });
  }
}

/** Our own plugin, in `ios/App/App/WidgetPlugin.swift`. */
const Widget = registerPlugin<{ setDays(o: { json: string }): Promise<void> }>("Widget");
export const setWidget = (days: WidgetDay[]) => Widget.setDays({ json: JSON.stringify(days) });
