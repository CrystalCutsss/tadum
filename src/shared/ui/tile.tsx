import { cn } from "cn"
import { Slot } from "radix-ui"
import type { ComponentProps } from "react"

// Нейтральная плитка (решение Кирилла 2026-11-30: неактивные платежи и все покупки на главной клиента —
// светло-серые карточки). Та же форма, что у SpotlightCard: скругление rounded-2xl и лёгкий бордер, без пятна.
// Оформление — @utility tile (globals.css), токены --tile*, --on-tile*. Кликабельная плитка — asChild с button
// или Link: наведение (--tile-hover) и фокус (кольцо пресета, как у Button) включаются только у button, a и
// role=button. Текст — text-on-tile (основной) и text-on-tile-muted (вторичный); статус — StatusLabel.

type TileProps = ComponentProps<"div"> & {
  /** Отдать оформление дочернему элементу (button, Link) — как у Button. */
  asChild?: boolean
}

function Tile({ className, asChild = false, ...props }: TileProps) {
  const Comp = asChild ? Slot.Root : "div"
  return <Comp data-slot="tile" className={cn("tile", className)} {...props} />
}

export { Tile, type TileProps }
