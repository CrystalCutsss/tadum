import { cn } from "cn"
import { lazy, Suspense, useEffect, useRef, useState, type HTMLAttributes } from "react"

import { GlBoundary, hasWebgl2, readTokenColors } from "./gl-support"

// Тёмная карточка с размытыми лучами (решение Кирилла 2026-11-30: «Активный платёж тёмный с шейдером внутри»,
// цвет шейдера — наши оттенки синего). Слои снизу вверх:
// 1. Поверхность и статичные лучи — CSS @utility rays-card (globals.css): почти чёрный с синевой (--rays-surface),
//    размытые вертикальные полосы цветов тона от верха карточки. Видно всегда, пока грузится three.js и без WebGL2.
// 2. Шейдер — React Bits Pro «Blurred Rays» (blurred-rays.tsx, three.js), React.lazy только при WebGL2: в первый
//    чанк не попадает. Цвета лучей — токены тона (--rays-1 / --rays-2: brand — кобальт и лёд, overdue —
//    тёплый красно-оранжевый), фон — токен поверхности. Когда нарисован первый кадр, статичные лучи гаснут.
//    На указатель не реагирует (interactive=false), без вступления (intro=false), скорость и мерцание как в
//    оригинале (правка Кирилла 2026-11-30: «как в React Bits»), dpr ≤ 1.5; prefers-reduced-motion — один
//    статичный кадр (компонент сам); вне экрана и в скрытой вкладке — пауза.
//    К низу (сумма, кнопка) слой шейдера приглушён маской --rays-mask-bottom*.
// 3. Содержимое (children) — поверх. Текст — text-on-rays / text-on-rays-muted, кнопка — variant="inverse".
// Лучи видны от самого верха, как в оригинале React Bits, без подложки под верхней строкой (Кирилл 2026-11-30:
// «до самого верха без обрезки», «убрать тёмную прозрачную подложку сверху»): ярче всего на ≈ 15–35 % высоты,
// к ≈ 65 % гаснут. Чтобы ядра лучей не уходили в белое, лучи приглушены в самом шейдере (brightness 0.4, bloom 1 —
// решение Кирилла 2026-11-30 «приглушить лучи»): белый текст сверху ≥ 4.5:1 (замер — docs/design/02-design-system.md).
// Карточка рассчитана на ≈ 210 × 300.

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

// Геометрия и свет лучей (цвета — из токенов). Подобраны под карточку ≈ 210 × 300: виньетка (verticalOffset,
// vignetteTop/Bottom) держит лучи от верхнего края до ≈ 65 % высоты; speed и flickerRate — умолчания оригинала.
// brightness 0.4 и bloom 1 (в оригинале 2 и 4) — минимальное приглушение, при котором белый текст сверху держит
// AA: при 0.42 — 4.79:1 в худшем кадре, при 0.45 — 4.36:1. Повышать — только с новым замером.
// Менять геометрию — перемерять зоны текста (docs/design/02-design-system.md).
const RAYS = {
  rayCount: 22,
  raySpacing: 0.3,
  rayThickness: 0.3,
  edgeSoftness: 0.6,
  horizontalScale: 4.6,
  verticalOffset: -0.76,
  vignetteTop: 1.1,
  vignetteBottom: 0.95,
  vignetteLeft: 3,
  vignetteRight: 3,
  bloom: 1,
  brightness: 0.4,
  speed: 0.5,
  flickerRate: 1,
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
      className={cn("rays-card rounded-2xl", className)}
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
