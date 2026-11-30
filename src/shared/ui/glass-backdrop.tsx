import { Component, lazy, Suspense, useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react"
import { cn } from "cn"
import { Direction } from "radix-ui"

// Tadum (решение Кирилла 2026-11-30): стеклянная поверхность — фон как у хэдера tadum.sa (тёмный верх, синие
// наклонные пластины стекла, светлое свечение снизу). Слои снизу вверх:
// 1. Небо — CSS @utility glass-backdrop (globals.css): палитра сайта из токенов --glass-*, геометрия фоновой
//    текстуры его шейдера. Видно всегда; без WebGL2, до загрузки three.js и при ошибке — это весь фон.
// 2. Рифлёное стекло — React Bits Pro «Prismatic Slats» (prismatic-slats.tsx, three.js + @react-three/fiber),
//    грузится лениво (React.lazy) только при WebGL2: в первый чанк не попадает. Фон слоя прозрачный —
//    поверх неба ложатся только швы и блики пластин. «Жидкости» за стеклом нет (fluid=false, решение Кирилла
//    2026-11-30: «убери анимацию всплесков на панелях бэкграунда»): ни всплесков автопилота, ни следов; на
//    указатель не реагирует (interactive=false). Анимация — медленный дрейф пластин и лёгкая волна их краёв.
//    Цвета палитры (--glass-cobalt, --glass-ice) компонент требует пропсом, без жидкости они не рисуются.
//    prefers-reduced-motion — один статичный кадр (компонент сам); вне экрана — пауза (IntersectionObserver
//    в компоненте); скрытая вкладка — rAF не идёт; dpr ≤ 1.5.
// 3. Содержимое (children) — поверх. Текст — text-on-glass / text-on-glass-muted, кнопка — variant="inverse".
// Пластины наклонены ~10° от вертикали, как на сайте; в RTL наклон и пятна неба зеркалятся. Ширина пластины —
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
const REED_WIDE = 104
const REED_NARROW = 80
const NARROW = 640

let webgl2: boolean | undefined
/** WebGL2 доступен (three.js r163+ требует WebGL2). Проверка один раз, контекст сразу освобождается. */
function hasWebgl2() {
  if (webgl2 !== undefined) return webgl2
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    webgl2 = Boolean(gl)
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    webgl2 = false
  }
  return webgl2
}

/** Цвет CSS (любой синтаксис) → #rrggbb через 2D-canvas: THREE.Color не разбирает rgb() без запятых и oklch. */
function toHex(value: string) {
  const probe = document.createElement("canvas")
  probe.width = 1
  probe.height = 1
  const ctx = probe.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
}

/** Ошибка WebGL (контекст не создан, шейдер не собрался) — слой стекла снимается, остаётся CSS-небо. */
class GlassBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? null : this.props.children
  }
}

type Surface = { colors: string[]; width: number; height: number }

function GlassBackdrop({ as: Tag = "div", dir, paused = false, className, children, ...props }: GlassBackdropProps) {
  const rootRef = useRef<HTMLElement | null>(null)
  const direction = Direction.useDirection(dir)
  const [surface, setSurface] = useState<Surface | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || !hasWebgl2()) return
    const style = getComputedStyle(root)
    const colors = ["--glass-cobalt", "--glass-ice"].map((name) => toHex(style.getPropertyValue(name).trim()))
    if (colors.some((color) => !color)) return
    const measure = () => {
      const width = root.offsetWidth
      const height = root.offsetHeight
      setSurface((current) =>
        current && current.width === width && current.height === height
          ? current
          : { colors: colors as string[], width, height },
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
          <GlassBoundary>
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
          </GlassBoundary>
        ) : null}
      </div>
      {children}
    </Tag>
  )
}

export { GlassBackdrop, type GlassBackdropProps }
