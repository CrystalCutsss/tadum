import { lazy, Suspense, useEffect, useRef, useState, type HTMLAttributes } from "react"
import { cn } from "cn"
import { Direction } from "radix-ui"

import { GlBoundary, hasWebgl2, readTokenColors } from "./gl-support"

// Tadum (решение Кирилла 2026-11-30): стеклянная поверхность — фон как у хэдера tadum.sa (тёмный верх, синие
// наклонные пластины стекла, светлое свечение снизу). Слои снизу вверх:
// 1. Небо — CSS @utility glass-backdrop (globals.css): палитра сайта из токенов --glass-*, геометрия фоновой
//    текстуры его шейдера. Видно всегда; без WebGL2, до загрузки three.js и при ошибке — это весь фон.
// 2. Рифлёное стекло — React Bits Pro «Prismatic Slats» (prismatic-slats.tsx, three.js + @react-three/fiber),
//    грузится лениво (React.lazy) только при WebGL2: в первый чанк не попадает. Фон слоя прозрачный —
//    поверх неба ложатся только швы и блики пластин. «Жидкости» за стеклом нет (fluid=false, решение Кирилла
//    2026-11-30: «убери анимацию всплесков на панелях бэкграунда»): ни всплесков автопилота, ни следов; на
//    указатель не реагирует (interactive=false). Анимация — медленный дрейф пластин и лёгкая волна их краёв.
//    Цвета палитры компонент требует пропсом (оба — --glass-cobalt, как пятна у нижних краёв неба; без жидкости
//    они не рисуются).
//    prefers-reduced-motion — один статичный кадр (компонент сам); вне экрана — пауза (IntersectionObserver
//    в компоненте); скрытая вкладка — rAF не идёт; dpr ≤ 1.5.
// 3. Содержимое (children) — поверх. Текст — text-on-glass / text-on-glass-muted, кнопка — variant="inverse".
// Скругление по умолчанию — rounded-2xl классом корня: className перекрывает его через cn (например rounded-4xl).
// Пластины наклонены ~10° от вертикали, как на сайте; в RTL наклон зеркалится (небо — нет). Ширина пластины —
// как на сайте в пропорции к ширине экрана (≈ 104 px на широкой карточке, ≈ 80 px на телефоне).

type GlassBackdropTag = "div" | "section" | "article" | "aside"

type GlassBackdropProps = HTMLAttributes<HTMLElement> & {
  /** Тег корня. По умолчанию div. */
  as?: GlassBackdropTag
  /** Направление, если отличается от Direction.Provider: зеркалит наклон пластин. */
  dir?: "ltr" | "rtl"
  /** Остановить анимацию (статичный кадр). */
  paused?: boolean
}

const PrismaticSlats = /* @__PURE__ */ lazy(() => import("./prismatic-slats").then((module) => ({ default: module.PrismaticSlats })))

// Параметры стекла (геометрия и движение; цвета — из токенов). Подобраны по скриншоту хэдера tadum.sa.
const ANGLE = 10
// Свет блика шва пластины (множитель, 1 — как в React Bits). При прозрачном фоне блик — светлая линия шва, заметная
// только на тёмном верхе карточки (на светлом низу шов затеняет альфа, она не меняется). 0.35 — видимая добавка
// света вдвое слабее (sRGB: 0.141 → 0.070 на пике, решение Кирилла 2026-12-01 «приглуши верхние блики панелей»);
// затем 0.5 — чуть ярче (sRGB-пик 0.091, ≈ 65 % оригинала; Кирилл 2026-12-01 «прибавь немного яркость рефлексов в
// верхней части панелей»).
const GLINT_LIGHT = 0.5
// Затенение шва (альфа блика, 1 — как в React Bits): на светлом низу неба шов — тёмная полоса до ≈ 28 % затемнения.
// В прототипе Кирилла рёбра внизу дают лишь тонкие тёмные волоски (Кирилл 2026-12-01: «приглуши тени в нижней части от
// панелей»). 0.25 — швы внизу почти не видны, как волоски рёбер прототипа; свет верхних бликов (GLINT_LIGHT) не меняется.
const SEAM_SHADE = 0.25
const REED_WIDE = 104
const REED_NARROW = 80
const NARROW = 640

type Surface = { colors: string[]; width: number; height: number }

function GlassBackdrop({ as: Tag = "div", dir, paused = false, className, children, ...props }: GlassBackdropProps) {
  const rootRef = useRef<HTMLElement | null>(null)
  const direction = Direction.useDirection(dir)
  const [surface, setSurface] = useState<Surface | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || !hasWebgl2()) return
    const colors = readTokenColors(root, ["--glass-cobalt", "--glass-cobalt"])
    if (!colors) return
    const measure = () => {
      const width = root.offsetWidth
      const height = root.offsetHeight
      setSurface((current) =>
        current && current.width === width && current.height === height
          ? current
          : { colors, width, height },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  // Число пластин — от длинной стороны (так считает ширину пластины компонент), ширина пластины — по ширине.
  const reed = surface && surface.width < NARROW ? REED_NARROW : REED_WIDE
  const flutes = surface ? Math.max(3, Math.max(surface.width, surface.height) / reed) : 0

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        rootRef.current = node
      }}
      data-slot="glass-backdrop"
      dir={dir}
      className={cn("glass-backdrop rounded-2xl", className)}
      {...props}
    >
      <div data-slot="glass-backdrop-gl" aria-hidden="true">
        {surface && surface.width > 0 && surface.height > 0 ? (
          <GlBoundary>
            <Suspense fallback={null}>
              <PrismaticSlats
                className="size-full"
                backgroundColor="transparent"
                colors={surface.colors}
                angle={direction === "rtl" ? -ANGLE : ANGLE}
                flutes={flutes}
                texture={0}
                refraction={4}
                aberration={0.35}
                softness={0.55}
                wave={0.04}
                waveFrequency={1.2}
                drift={0.5}
                highlight={0.35}
                highlightSoftness={0.35}
                glintLight={GLINT_LIGHT}
                seamShade={SEAM_SHADE}
                lightAngle={-90}
                fluid={false}
                autoplay={false}
                interactive={false}
                grain={0.04}
                speed={0.6}
                paused={paused}
                dpr={1.5}
              />
            </Suspense>
          </GlBoundary>
        ) : null}
      </div>
      {children}
    </Tag>
  )
}

export { GlassBackdrop, type GlassBackdropProps }
