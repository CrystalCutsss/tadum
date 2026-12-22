import * as React from "react"
import { cn } from "cn"
import { Direction } from "radix-ui"
import { RiArrowLeftLine, RiCloseLine } from "@remixicon/react"

import { Button } from "@/shared/ui/button"
import { Icon } from "@/shared/ui/icon/icon"
import { useDrawerModule } from "@/shared/ui/lazy-drawer"
import { useDialogTitleFocus } from "@/shared/ui/use-dialog-title-focus"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet"

// Проектный примитив (Кирилл 2026-11-11): боковая панель — shadcn Drawer (vaul) от края inline-end
// (в LTR справа, в RTL слева). Сторона экрана физическая, поэтому выводится из Radix Direction.
// vaul грузится лениво (lazy-drawer.ts, бюджет первого чанка D-054) при монтировании; пока грузится или
// не загрузился — та же панель на Sheet (Radix Dialog) с той же стороны, окно всегда рабочее.
// Открытая как Sheet панель не переключается на Drawer до закрытия — иначе содержимое смонтируется заново.

type DrawerBackAction = { label: string; onClick: () => void }

function DrawerHeadingRow({ children, backAction, closeLabel, onClose }: {
  children: React.ReactNode
  backAction?: DrawerBackAction
  closeLabel: string
  onClose: () => void
}) {
  return (
    <div className="flex items-center gap-2 text-start">
      {backAction && (
        <Button type="button" variant="ghost" size="icon-sm" aria-label={backAction.label} className="max-md:-ms-2.5" onClick={backAction.onClick}>
          <Icon icon={RiArrowLeftLine} />
        </Button>
      )}
      {children}
      <Button type="button" variant="ghost" size="icon-sm" aria-label={closeLabel} className="ms-auto max-md:-me-2.5" onClick={onClose}>
        <Icon icon={RiCloseLine} />
      </Button>
    </div>
  )
}

type SideDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Заголовок панели — строка из i18n. */
  title: string
  /** Описание под заголовком — строка из i18n; без него у окна нет aria-describedby. */
  description?: string
  /** Подпись кнопки закрытия для скринридера — строка из i18n. */
  closeLabel: string
  backAction?: DrawerBackAction
  /** Тело панели: занимает высоту под шапкой и прокручивается. */
  children?: React.ReactNode
  /** Классы контента, например ширина: по умолчанию w-full, на ≥ sm max-w-xl. */
  className?: string
  /** Направление, если отличается от Direction.Provider (портал вне дерева с dir). */
  dir?: "ltr" | "rtl"
}

function SideDrawer({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  backAction,
  children,
  className,
  dir,
}: SideDrawerProps) {
  const direction = Direction.useDirection(dir)
  const side = direction === "rtl" ? "left" : "right"
  const mod = useDrawerModule(true)
  const loaded = mod === "pending" || mod === "failed" ? null : mod
  // Сессия на Sheet: открыли до загрузки vaul — Sheet остаётся до закрытия.
  const [sheetSession, setSheetSession] = React.useState(open && !loaded)
  if (open && !loaded && !sheetSession) setSheetSession(true)
  if (!open && sheetSession) setSheetSession(false)
  const drawer = sheetSession ? null : loaded

  const contentClass = cn("w-full sm:max-w-xl", className)
  const describedBy = description ? {} : { "aria-describedby": undefined }
  const { titleProps, focusProps } = useDialogTitleFocus()
  const heading = (Title: typeof SheetTitle) => (
    <DrawerHeadingRow {...(backAction && { backAction })} closeLabel={closeLabel} onClose={() => onOpenChange(false)}>
      <Title {...titleProps}>{title}</Title>
    </DrawerHeadingRow>
  )

  if (drawer) {
    const { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } =
      drawer
    return (
      <Drawer open={open} onOpenChange={onOpenChange} direction={side} autoFocus>
        <DrawerContent
          data-slot="side-drawer-content"
          data-mode="drawer"
          dir={direction}
          customWidth
          className={contentClass}
          {...focusProps}
          {...describedBy}
        >
          <DrawerHeader>
            {heading(DrawerTitle)}
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          <div data-slot="side-drawer-body" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    )
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        data-slot="side-drawer-content"
        data-mode="sheet"
        side={side}
        dir={direction}
        showCloseButton={false}
        customWidth
        className={cn("border-0! bg-transparent p-4 shadow-none before:absolute before:inset-2 before:-z-10 before:rounded-xl before:border before:border-border before:bg-popover", contentClass)}
        {...focusProps}
        {...describedBy}
      >
        <SheetHeader className="gap-0.5 p-4 max-md:pt-3 md:gap-1.5">
          {heading(SheetTitle)}
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div data-slot="side-drawer-body" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export { DrawerHeadingRow, SideDrawer, type DrawerBackAction, type SideDrawerProps }
