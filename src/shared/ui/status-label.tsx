import type { RemixiconComponentType } from "@remixicon/react"
import { cn } from "cn"
import type { ReactNode } from "react"

import { Icon } from "./icon/icon"

// Статус одним словом без заливки (2026-11-30: плитки платежей и покупок на главной клиента). На светло-серой
// плитке (--tile) заливка StatusBadge (--status-*-muted) почти совпадает с фоном плитки и не читается как бейдж,
// поэтому здесь — цветной текст с иконкой. Цвета — --status-* (AA на --tile и --tile-hover в обеих темах,
// check:contrast). Статус различим иконкой и текстом, не только цветом (WCAG 1.4.1) — иконку передаёт экран.
// Соответствие для платежей и покупок: Upcoming — pending, Overdue — rejected (тёплый, в тон SpotlightCard
// overdue), Repaying — received, Approved и Repaid — approved.

export type StatusLabelTone = "pending" | "received" | "rejected" | "approved" | "completed"

const TONE_CLASS: Record<StatusLabelTone, string> = {
  pending: "text-status-pending",
  received: "text-status-received",
  rejected: "text-status-rejected",
  approved: "text-status-approved",
  completed: "text-status-completed",
}

export type StatusLabelProps = {
  tone: StatusLabelTone
  /** Иконка статуса (Remix Icon); в RTL не зеркалится. */
  icon?: RemixiconComponentType | undefined
  /** Текст статуса — уже переведённый текст. */
  children: ReactNode
  className?: string
}

export function StatusLabel({ tone, icon, children, className }: StatusLabelProps) {
  return (
    <span data-slot="status-label" data-tone={tone} className={cn("inline-flex items-center gap-1 text-sm font-medium", TONE_CLASS[tone], className)}>
      {icon ? <Icon icon={icon} className="size-4" /> : null}
      {children}
    </span>
  )
}
