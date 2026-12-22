"use client"

import * as React from "react"
import { cn } from "cn"
import { Direction } from "radix-ui"
import { Drawer as DrawerPrimitive } from "vaul"

function Drawer({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}

function DrawerTrigger({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerPortal({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerClose({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/80 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function DrawerContent({
  className,
  children,
  dir,
  customWidth = false,
  ...props
}: Omit<React.ComponentProps<typeof DrawerPrimitive.Content>, "dir"> & {
  /** Направление, если отличается от Direction.Provider. Портал вне дерева с dir — задаём явно. */
  dir?: "ltr" | "rtl"
  /** Проектное: ширину боковой панели задаёт className (SideDrawer), ширина пресета не применяется. */
  customWidth?: boolean
}) {
  const direction = Direction.useDirection(dir)
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        dir={direction}
        className={cn(
          // vaul-drawer-direction — физическая сторона экрана, поэтому left-0/right-0 здесь осознанно физические.
          // eslint-disable-next-line rtl-friendly/no-physical-properties
          "group/drawer-content fixed z-50 flex h-auto flex-col bg-transparent p-4 text-sm text-popover-foreground before:absolute before:inset-2 before:-z-10 before:rounded-xl before:border before:border-border before:bg-popover data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80vh] data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh]",
          // Проектное (Кирилл 2026-11-09): data-size="tall" — нижний Drawer почти на всю высоту окна: от верхнего края
          // (safe-area или 1rem) до низа, вместо mt-24/max-h-80vh пресета. Задаёт ResponsiveDialogContent size="tall".
          // Ширина боковой панели по пресету (w-3/4, sm:max-w-sm) — если её не задаёт className (customWidth).
          !customWidth &&
            "data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=left]:sm:max-w-sm data-[vaul-drawer-direction=right]:sm:max-w-sm",
          "data-[size=tall]:data-[vaul-drawer-direction=bottom]:top-[max(calc(var(--spacing)*4),env(safe-area-inset-top))] data-[size=tall]:data-[vaul-drawer-direction=bottom]:mt-0 data-[size=tall]:data-[vaul-drawer-direction=bottom]:max-h-none",
          className
        )}
        {...props}
      >
        {/* Проектное (Кирилл 2026-11-12): ручка ближе к верхнему краю (mt-2 вместо mt-4 пресета); mb-2 возвращает
            заголовок и крестик на прежнее место, чтобы контент не поднялся к ручке. */}
        <div aria-hidden className="mx-auto mt-2 mb-2 hidden h-1.5 w-25 shrink-0 rounded-full bg-muted group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex flex-col gap-0.5 p-4 max-md:pt-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-1.5 md:text-start",
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  // DrawerPortal и DrawerOverlay — только внутри DrawerContent: Drawer подключается лениво из
  // lazy-drawer (ResponsiveDialog, SideDrawer), наружу через баррель не экспортируется (knip, бюджет первого чанка).
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
