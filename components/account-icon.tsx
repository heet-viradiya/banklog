import React from "react"
import {
  Landmark,
  Wallet,
  Smartphone,
  Coins,
  PiggyBank,
  CreditCard,
  Building2,
  CircleDollarSign,
  type LucideIcon,
} from "lucide-react"

const iconMap: Record<string, LucideIcon> = {
  landmark: Landmark,
  wallet: Wallet,
  smartphone: Smartphone,
  coins: Coins,
  "piggy-bank": PiggyBank,
  "credit-card": CreditCard,
  "building-2": Building2,
  "circle-dollar-sign": CircleDollarSign,
}

export function getAccountIconComponent(iconName?: string): LucideIcon {
  if (!iconName) return Landmark
  return iconMap[iconName] || Landmark
}

export function AccountIcon({
  icon,
  color,
  className = "size-5",
}: {
  icon?: string
  color?: string
  className?: string
}) {
  const IconComponent = getAccountIconComponent(icon)

  return (
    <div
      className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
      style={{ backgroundColor: color || "#2563eb" }}
    >
      <IconComponent className={className} />
    </div>
  )
}
