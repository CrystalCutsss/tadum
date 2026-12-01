import { cn } from "cn"
import { useEffect, useRef, type HTMLAttributes } from "react"

// Карточка со световым пятном (решение Кирилла 2026-11-30: карточки «Платежи» на главной клиента).
// Источник: React Bits «Spotlight Card» (бесплатная часть React Bits, https://reactbits.dev, автор David Haz),
// лицензия MIT + Commons Clause. Исходник — вариант TS + Tailwind.
// Что изменено при переносе:
// - цвета поверхности, бордера, тени и пятна — токены (--spotlight-*, --on-spotlight*, tokens.css), тон — пропс
//   tone (brand — глубокий синий, overdue — тёплый кирпично-красный); палитры THEMES и пропсы theme/spotlightColor
//   убраны; классы оформления — @utility spotlight-card (globals.css), без произвольных значений в className;
// - радиус пятна — токен --spotlight-size (calc в градиенте) вместо пропса spotlightSize в px;
// - убраны форма beam, фоновый дрейф ambient (выключен по задаче) и зерно grain (по умолчанию было 0);
// - пик пятна ограничен: intensity по умолчанию 0.1, вспышка при нажатии ×1.5 (у оригинала 0.15 × 1.7) — белый
//   текст сохраняет AA под пятном (пары в check:contrast); borderGlow по умолчанию 0.5;
// - скругление — rounded-2xl, как у Card; без внутренних отступов (p-8 оригинала) — отступы задаёт экран;
// - пропс as (div, article, section, li) для семантики списка.
// Оставлено как в оригинале: следование за указателем с инерцией (smoothing), появление рядом с карточкой
// (proximity, px), вспышка при нажатии (flare), подсветка элемента с фокусом клавиатуры (:focus-visible),
// prefers-reduced-motion — без инерции, затухания и вспышки; пауза rAF, когда пятно неподвижно.

type SpotlightCardTag = "div" | "article" | "section" | "li"

export type SpotlightCardTone = "brand" | "overdue"

export type SpotlightCardProps = HTMLAttributes<HTMLElement> & {
  /** Тон поверхности: brand — глубокий синий, overdue — просроченный платёж. Текст на обоих — text-on-spotlight. */
  tone?: SpotlightCardTone
  /** Тег корня. По умолчанию div. */
  as?: SpotlightCardTag
  /** Яркость пятна, 0…1. Выше 0.1 — пересчитать контраст текста (check:contrast). */
  intensity?: number
  /** Мягкость края пятна, 0…1. */
  softness?: number
  /** Яркость свечения бордера у пятна, 0…1. */
  borderGlow?: number
  /** Расстояние до карточки (px указателя), с которого пятно начинает появляться. 0 — только над карточкой. */
  proximity?: number
  /** Инерция следования, 0…1. */
  smoothing?: number
  /** Вспышка при нажатии. */
  flare?: boolean
}

type Settings = { fill: string; edge: string; intensity: number; borderGlow: number; proximity: number; smoothing: number; flare: boolean }

const LIGHT = "var(--spotlight-light)"
const SIZE = "var(--spotlight-size)"
// Пик вспышки: яркость пятна и свечения растёт до ×(1 + FLARE_BOOST), радиус — до ×(1 + FLARE_GROW).
const FLARE_BOOST = 0.5
const FLARE_GROW = 0.2

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Ступени затухания пятна (как у оригинала): плотное ядро и мягкий гауссов край. */
const falloff = (softness: number) => {
  const soft = clamp(softness, 0, 1)
  const core = (1 - soft) ** 1.5 * 0.85
  const stop = (alpha: number, at: number) =>
    `color-mix(in srgb, ${LIGHT} ${(alpha * 100).toFixed(2)}%, transparent) ${(at * 100).toFixed(2)}%`
  const list = [stop(1, 0)]
  for (let i = 0; i <= 14; i++) {
    const t = core + ((1 - core) * i) / 14
    const g = (t - core) / (1 - core)
    const smooth = 1 - g * g * (3 - 2 * g)
    const glow = Math.exp(-4.6 * g * g) * (1 - g ** 6)
    list.push(stop(smooth + (glow - smooth) * soft, t))
  }
  return list.join(", ")
}

const gradient = (scale: number, x: number, y: number, stops: string) =>
  `radial-gradient(circle calc(${SIZE} * ${scale.toFixed(3)}) at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${stops})`

function SpotlightCard({
  children,
  className,
  tone = "brand",
  as: Tag = "div",
  intensity = 0.1,
  softness = 0.7,
  borderGlow = 0.5,
  proximity = 80,
  smoothing = 0.3,
  flare = true,
  ...props
}: SpotlightCardProps) {
  const rootRef = useRef<HTMLElement>(null)
  const lightRef = useRef<HTMLSpanElement>(null)
  const edgeRef = useRef<HTMLSpanElement>(null)
  const wakeRef = useRef<(() => void) | null>(null)
  const settings: Settings = {
    fill: falloff(softness),
    edge: falloff(1),
    intensity: clamp(intensity, 0, 1),
    borderGlow: clamp(borderGlow, 0, 1),
    proximity: Math.max(0, proximity),
    smoothing: clamp(smoothing, 0, 1),
    flare,
  }
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
    wakeRef.current?.()
  })

  useEffect(() => {
    const root = rootRef.current
    const light = lightRef.current
    const edge = edgeRef.current
    if (!root || !light || !edge) return undefined

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const state = { x: 0, y: 0, presence: 0, flare: 0, pressed: false }
    const pointer = { x: 0, y: 0, active: false }
    const drawn = { light: "", edge: "" }
    let focus: Element | null = null
    let raf = 0
    let last = 0
    let alive = true

    const paint = (s: Settings) => {
      const scale = 1 + FLARE_GROW * state.flare
      const boost = 1 + FLARE_BOOST * state.flare
      const fill = gradient(scale, state.x, state.y, s.fill)
      const rim = gradient(scale * 0.6, state.x, state.y, s.edge)
      if (fill !== drawn.light) {
        drawn.light = fill
        light.style.background = fill
      }
      if (rim !== drawn.edge) {
        drawn.edge = rim
        edge.style.background = rim
      }
      light.style.opacity = String(Math.min(1, state.presence * s.intensity * boost))
      edge.style.opacity = String(Math.min(1, state.presence * s.borderGlow * boost))
    }

    const tick = (now: number) => {
      raf = 0
      if (!alive) return
      const s = settingsRef.current
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const rect = root.getBoundingClientRect()
      let tx = state.x
      let ty = state.y
      let target = 0
      if (focus && root.contains(focus)) {
        const box = focus.getBoundingClientRect()
        tx = box.left + box.width / 2 - rect.left
        ty = box.top + box.height / 2 - rect.top
        target = 1
      } else if (pointer.active) {
        tx = pointer.x - rect.left
        ty = pointer.y - rect.top
        const gap = Math.hypot(Math.max(0, -tx, tx - rect.width), Math.max(0, -ty, ty - rect.height))
        if (gap === 0) target = 1
        else if (s.proximity > 0) target = Math.max(0, 1 - gap / s.proximity) ** 2
      }
      if (state.presence < 0.02 && target > 0) {
        state.x = tx
        state.y = ty
      }
      const follow = reduce || s.smoothing === 0 ? 1 : 1 - Math.exp(-dt / (0.015 + s.smoothing * 0.22))
      state.x += (tx - state.x) * follow
      state.y += (ty - state.y) * follow
      const fade = reduce ? 1 : 1 - Math.exp(-dt / (target > state.presence ? 0.1 : 0.32))
      state.presence += (target - state.presence) * fade
      if (Math.abs(target - state.presence) < 0.002) state.presence = target
      const press = state.pressed && s.flare && !reduce ? 1 : 0
      state.flare += (press - state.flare) * (1 - Math.exp(-dt / (press ? 0.05 : 0.28)))
      if (Math.abs(press - state.flare) < 0.002) state.flare = press
      paint(s)
      const moving = Math.abs(tx - state.x) > 0.1 || Math.abs(ty - state.y) > 0.1
      const settled = !moving && state.presence === target && state.flare === press
      if (!settled) raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (raf || !alive) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    wakeRef.current = wake

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.active = true
      if (state.presence > 0 || settingsRef.current.proximity > 0 || root.contains(event.target as Node | null)) wake()
    }
    const onOut = (event: PointerEvent) => {
      if (event.relatedTarget) return
      pointer.active = false
      wake()
    }
    const onDown = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.active = true
      state.pressed = true
      wake()
    }
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") pointer.active = false
      if (!state.pressed && event.pointerType === "mouse") return
      state.pressed = false
      wake()
    }
    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Element) || !event.target.matches(":focus-visible")) return
      focus = event.target
      wake()
    }
    const onFocusOut = (event: FocusEvent) => {
      if (root.contains(event.relatedTarget as Node | null)) return
      focus = null
      wake()
    }
    const onScroll = () => {
      if (pointer.active || state.presence > 0) wake()
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
    window.addEventListener("scroll", onScroll, { capture: true, passive: true })
    document.addEventListener("pointerout", onOut)
    root.addEventListener("pointerdown", onDown)
    root.addEventListener("focusin", onFocusIn)
    root.addEventListener("focusout", onFocusOut)
    wake()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      window.removeEventListener("scroll", onScroll, { capture: true })
      document.removeEventListener("pointerout", onOut)
      root.removeEventListener("pointerdown", onDown)
      root.removeEventListener("focusin", onFocusIn)
      root.removeEventListener("focusout", onFocusOut)
      wakeRef.current = null
    }
  }, [])

  return (
    <Tag
      // Корень — любой из тегов SpotlightCardTag; ref типизирован общим HTMLElement.
      ref={rootRef as never}
      data-slot="spotlight-card"
      data-tone={tone}
      className={cn("spotlight-card", className)}
      {...props}
    >
      <span ref={lightRef} data-slot="spotlight-card-light" aria-hidden="true" />
      {children}
      <span data-slot="spotlight-card-rim" aria-hidden="true" />
      <span ref={edgeRef} data-slot="spotlight-card-edge" aria-hidden="true" />
    </Tag>
  )
}

export { SpotlightCard }
