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
// только на тёмном верхе карточки. История (Кирилл 2026-12-01): 0.35 «приглуши верхние блики», 0.5 «прибавь немного»,
// затем 8 сверху — «подними ещё рефлексы»: свет блика в оригинале — 0.05 от highlight, на чёрном верху при 0.5…1 линии
// едва различимы; при 8 видимая добавка на пике ≈ 0.16 sRGB — рефлексы читаются, как светлые рёбра прототипа. По высоте
// — профиль свечения рёбер прототипа (glow = (.016 + .19·sky)·… + (.062 + .15·sky)·beam): снизу ≈ 0.19 от верха,
// переход по кривой sky (как у затенения ниже), чтобы на светлом низу рёбра не светились.
const GLINT_LIGHT = 8
const GLINT_LIGHT_BOTTOM = GLINT_LIGHT * 0.19
// Затенение шва (альфа блика, 1 — как в React Bits, ≈ 28 % затемнения на пике). Профиль по высоте — как у тёмного
// волоска ребра прототипа «tadum-fluted-background» (fibre = exp(−(1 − fold)·17)·(.032 + .14·sky)): сверху сила
// SEAM_SHADE, к низу — SEAM_SHADE_BOTTOM = .032 / (.032 + .14) от неё, переход по кривой sky = 1 − smoothstep(.04, .72, y)
// (Кирилл 2026-12-01: «увеличь тени, но в нижней части прибери контраст прямо как в примере с учётом скейлинга»). Ширина
// тени — доля ширины пластины, как в прототипе: гаусс блика с шириной ≈ 0.064 пластины против 1/17 ≈ 0.059 ребра.
const SEAM_SHADE = 1
const SEAM_SHADE_BOTTOM = (0.032 / (0.032 + 0.14)) * SEAM_SHADE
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
                glintLightBottom={GLINT_LIGHT_BOTTOM}
                seamShade={SEAM_SHADE}
                seamShadeBottom={SEAM_SHADE_BOTTOM}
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
