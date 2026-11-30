import { cn } from "cn"
import { lazy, Suspense, useEffect, useRef, useState, type HTMLAttributes } from "react"

import { GlBoundary, hasWebgl2, readTokenColors } from "./gl-support"

// Тёмная карточка с размытыми лучами (решение Кирилла 2026-11-30: «Активный платёж тёмный с шейдером внутри»,
// цвет шейдера — наши оттенки синего). Слои снизу вверх:
// 1. Поверхность и статичные лучи — CSS @utility rays-card (globals.css): почти чёрный с синевой (--rays-surface),
//    размытые вертикальные полосы цветов тона в средней полосе. Видно всегда, пока грузится three.js и без WebGL2.
// 2. Шейдер — React Bits Pro «Blurred Rays» (blurred-rays.tsx, three.js), React.lazy только при WebGL2: в первый
//    чанк не попадает. Цвета лучей — токены тона (--rays-1 / --rays-2: brand — кобальт и лёд, overdue —
//    тёплый красно-оранжевый), фон — токен поверхности. Когда нарисован первый кадр, статичные лучи гаснут.
//    На указатель не реагирует (interactive=false), без вступления (intro=false), спокойная скорость, dpr ≤ 1.5;
//    prefers-reduced-motion — один статичный кадр (компонент сам); вне экрана и в скрытой вкладке — пауза.
// 3. Содержимое (children) — поверх. Текст — text-on-rays / text-on-rays-muted, кнопка — variant="inverse".
// Лучи горят в средней полосе (≈ 25–60 % высоты); верх (статус, дата) и низ (сумма, кнопка) тёмные — виньетка
// шейдера (VIGNETTE ниже), замер кадров — docs/design/02-design-system.md. Карточка рассчитана на ≈ 210 × 300.

type RaysCardTag = "div" | "article" | "section" | "li"

export type RaysCardTone = "brand" | "overdue"

export type RaysCardProps = HTMLAttributes<HTMLElement> & {
  /** Тон: brand — синие лучи (активный платёж), overdue — тёплые красно-оранжевые (просроченный). */
  tone?: RaysCardTone
  /** Тег корня. По умолчанию div. */
  as?: RaysCardTag
  /** Остановить анимацию (статичный кадр). */
  paused?: boolean | undefined
}

const BlurredRays = /* @__PURE__ */ lazy(() => import("./blurred-rays").then((module) => ({ default: module.BlurredRays })))

// Геометрия и свет лучей (цвета — из токенов). Подобраны под карточку ≈ 210 × 300 так, чтобы верхние ≈ 22 %
// и нижние ≈ 40 % оставались тёмными (белый текст ≥ 4.5:1, замер — docs/design/02-design-system.md).
const RAYS = {
  rayCount: 22,
  raySpacing: 0.3,
  rayThickness: 0.3,
  edgeSoftness: 0.6,
  horizontalScale: 4.6,
  verticalOffset: -0.28,
  vignetteTop: 0.45,
  vignetteBottom: 0.42,
  vignetteLeft: 3,
  vignetteRight: 3,
  bloom: 3,
  brightness: 1.9,
  speed: 0.25,
  flickerRate: 0.6,
} as const

type Palette = { colors: readonly [string, string]; background: string }

function RaysCard({ as: Tag = "div", tone = "brand", paused = false, className, children, ...props }: RaysCardProps) {
  const rootRef = useRef<HTMLElement | null>(null)
  const [palette, setPalette] = useState<Palette | null>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root || !hasWebgl2()) return
    // Цвета тона ставит утилита rays-card по data-tone; фон — computed background-color корня.
    const colors = readTokenColors(root, ["--rays-1", "--rays-2"])
    const [background] = readTokenColors(root, [tone === "overdue" ? "--rays-surface-overdue" : "--rays-surface"]) ?? []
    const [first, second] = colors ?? []
    if (!first || !second || !background) return
    setPalette({ colors: [first, second], background })
  }, [tone])

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        rootRef.current = node
      }}
      data-slot="rays-card"
      data-tone={tone}
      data-live={live ? "" : undefined}
      className={cn("rays-card", className)}
      {...props}
    >
      <div data-slot="rays-card-gl" aria-hidden="true">
        {palette ? (
          <GlBoundary>
            <Suspense fallback={null}>
              <BlurredRays
                {...RAYS}
                colors={palette.colors}
                backgroundColor={palette.background}
                interactive={false}
                intro={false}
                paused={paused}
                dpr={1.5}
                onReady={() => setLive(true)}
              />
            </Suspense>
          </GlBoundary>
        ) : null}
      </div>
      {children}
    </Tag>
  )
}

export { RaysCard }
