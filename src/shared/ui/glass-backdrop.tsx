import { lazy, Suspense, useState, type HTMLAttributes } from "react"
import { cn } from "cn"
import { Direction } from "radix-ui"

import { GlBoundary, hasWebgl } from "./gl-support"

// Tadum: стеклянная поверхность (блок лимита на главной клиента). С 2026-12-01 фон — прототип Кирилла
// «tadum-fluted-background»: неподвижная кобальтовая сфера в центре за медленно движущимся рифлёным стеклом
// (вместо React Bits Pro «Prismatic Slats»). Слои снизу вверх:
// 1. Небо — CSS @utility glass-backdrop (globals.css): палитра --glass-*, геометрия фоновой текстуры шейдера.
//    Видно всегда; без WebGL, до загрузки слоя и при ошибке — это весь фон.
// 2. Рифлёное стекло со сферой — FlutedGlass (fluted-glass.tsx, чистый WebGL1 без библиотек), грузится лениво
//    (React.lazy) только при WebGL: в первый чанк не попадает. Рисует то же небо, сферу и стекло поверх;
//    на указатель не реагирует (решение Кирилла 2026-11-30: только лёгкая цикличная анимация). Светлые части
//    сферы приглушены ради белого текста поверх неё (fluted-glass.tsx, READABLE; замер — 02-design-system.md §4a).
//    prefers-reduced-motion — один статичный кадр; вне экрана и в скрытой вкладке — пауза; dpr ≤ 1.5.
// 3. Содержимое (children) — поверх. Текст — text-on-glass / text-on-glass-muted, кнопка — variant="inverse".
// Настройки «Оптики» — пропсы fluteWidth, refraction, sphereSize, speed (умолчание 1 = 100 %, 1×; у ширины рифления
// 100 % — ширина пластин прода до 2026-12-01: ребро 104 px, на карточке уже 640 px — 80 px); в Storybook — ползунки.
// Сфера ниже, чем в прототипе: верхний край — на середине карточки. Диаметр задаёт потребитель через sphereSpan
// (ширина элемента, который сфера перекрывает, + 1.5 ребра; карточка лимита передаёт ширину ряда с полосой
// прогресса — Кирилл 2026-12-01); без sphereSpan — геометрия прототипа. В RTL зеркалится только слой рифления (наклон и ход рёбер), сфера и небо — нет.
// Скругление по умолчанию — rounded-2xl классом корня: className перекрывает его через cn (например rounded-4xl).

type GlassBackdropTag = "div" | "section" | "article" | "aside"

type GlassBackdropProps = HTMLAttributes<HTMLElement> & {
  /** Тег корня. По умолчанию div. */
  as?: GlassBackdropTag
  /** Направление, если отличается от Direction.Provider: зеркалит слой рифления. */
  dir?: "ltr" | "rtl"
  /** Остановить анимацию (статичный кадр). */
  paused?: boolean
  /** «Ширина рифления»: 0.25…1.5, по умолчанию 1 — ребро как пластина на проде до 2026-12-01 (104 px; на карточке
   *  уже 640 px — 80 px). Кирилл 2026-12-01: «сделай примерно как сейчас на проде ширину панелей». */
  fluteWidth?: number
  /** «Преломление»: 0…2.4, по умолчанию 1 (100 %). */
  refraction?: number
  /** «Размер сферы»: 0.55…1.55, по умолчанию 1 (100 %). */
  sphereSize?: number
  /** Ширина (px), которую перекрывает сфера: диаметр = sphereSpan + 1.5 ребра (× sphereSize). Не задана —
   *  геометрия прототипа (на широкой карточке диаметр ≥ 37 % ширины). */
  sphereSpan?: number | undefined
  /** «Скорость движения»: 0.15…2.4, по умолчанию 1 (1×). */
  speed?: number
}

const FlutedGlass = /* @__PURE__ */ lazy(() => import("./fluted-glass").then((module) => ({ default: module.FlutedGlass })))

function GlassBackdrop({
  as: Tag = "div",
  dir,
  paused = false,
  fluteWidth = 1,
  refraction = 1,
  sphereSize = 1,
  sphereSpan,
  speed = 1,
  className,
  children,
  ...props
}: GlassBackdropProps) {
  const direction = Direction.useDirection(dir)
  // Проверка WebGL — один раз на экземпляр (результат кэширует gl-support).
  const [webgl] = useState(hasWebgl)

  return (
    <Tag data-slot="glass-backdrop" dir={dir} className={cn("glass-backdrop rounded-2xl", className)} {...props}>
      <div data-slot="glass-backdrop-gl" aria-hidden="true">
        {webgl ? (
          <GlBoundary>
            <Suspense fallback={null}>
              <FlutedGlass
                fluteWidth={fluteWidth}
                refraction={refraction}
                sphereSize={sphereSize}
                sphereSpan={sphereSpan}
                speed={speed}
                mirrored={direction === "rtl"}
                paused={paused}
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
