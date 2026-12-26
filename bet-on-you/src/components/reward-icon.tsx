import {
  Bath, Cake, Coffee, Gamepad2, Gift, Music, Pizza, ShoppingBag, Tv, type LucideIcon,
} from "lucide-react";
import type { RewardIconName } from "@/lib/types";

const ICONS: Record<RewardIconName, LucideIcon> = {
  pizza: Pizza, game: Gamepad2, tv: Tv, coffee: Coffee,
  cake: Cake, bath: Bath, shop: ShoppingBag, music: Music, gift: Gift,
};

export function RewardIcon({ name, className }: { name: RewardIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden />;
}
