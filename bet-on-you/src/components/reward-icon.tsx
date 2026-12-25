import {
  Bath, Beer, Cake, Coffee, Gamepad2, Gift, Leaf, Music, Pizza, ShoppingBag, Tv, Wine, type LucideIcon,
} from "lucide-react";
import type { RewardIconName } from "@/lib/types";

const ICONS: Record<RewardIconName, LucideIcon> = {
  leaf: Leaf, beer: Beer, wine: Wine, pizza: Pizza, game: Gamepad2, tv: Tv, coffee: Coffee,
  cake: Cake, bath: Bath, shop: ShoppingBag, music: Music, gift: Gift,
};

export function RewardIcon({ name, className }: { name: RewardIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden />;
}
