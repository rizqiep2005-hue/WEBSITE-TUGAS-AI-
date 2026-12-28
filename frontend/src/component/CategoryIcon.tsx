import {
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Gamepad2,
  HeartPulse,
  Briefcase,
  Laptop,
  Gift,
  Wallet,
  Tag,
  Home,
  GraduationCap,
  Plane,
  Smartphone,
  PiggyBank,
  Coffee,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICONS: Array<{ key: string; label: string; Icon: LucideIcon }> = [
  { key: 'utensils', label: 'Makan', Icon: Utensils },
  { key: 'coffee', label: 'Kopi', Icon: Coffee },
  { key: 'car', label: 'Transport', Icon: Car },
  { key: 'shopping-bag', label: 'Belanja', Icon: ShoppingBag },
  { key: 'receipt', label: 'Tagihan', Icon: Receipt },
  { key: 'zap', label: 'Listrik', Icon: Zap },
  { key: 'home', label: 'Rumah', Icon: Home },
  { key: 'gamepad-2', label: 'Hiburan', Icon: Gamepad2 },
  { key: 'heart-pulse', label: 'Kesehatan', Icon: HeartPulse },
  { key: 'graduation-cap', label: 'Edukasi', Icon: GraduationCap },
  { key: 'plane', label: 'Liburan', Icon: Plane },
  { key: 'smartphone', label: 'Gadget', Icon: Smartphone },
  { key: 'briefcase', label: 'Gaji', Icon: Briefcase },
  { key: 'laptop', label: 'Freelance', Icon: Laptop },
  { key: 'gift', label: 'Bonus', Icon: Gift },
  { key: 'piggy-bank', label: 'Tabungan', Icon: PiggyBank },
  { key: 'wallet', label: 'Dompet', Icon: Wallet },
  { key: 'tag', label: 'Lainnya', Icon: Tag },
];

export const CATEGORY_COLORS = [
  '#0f766e',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#f59e0b',
  '#84cc16',
  '#64748b',
];

const ICON_MAP = new Map<string, LucideIcon>(
  CATEGORY_ICONS.map((item) => [item.key, item.Icon])
);

export function CategoryIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP.get(name) ?? Tag;
  return <Icon className={className} />;
}
