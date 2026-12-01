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
// Настройки «Оптики» прототипа — пропсы fluteWidth, refraction, sphereSize, speed (умолчание 1 = 100 %, 1×; ширина
// рифления — 1.85, правка Кирилла 2026-12-01); сфера ниже, чем в прототипе: верхний край — на середине карточки,
// на широкой карточке диаметр ≥ 37 % ширины;
// в Storybook — ползунки. В RTL зеркалится только слой рифления (наклон и ход рёбер), сфера и небо — нет.
// Скругление по умолчанию — rounded-2xl классом корня: className перекрывает его через cn (например rounded-4xl).

type GlassBackdropTag = "div" | "section" | "article" | "aside"

type GlassBackdropProps = HTMLAttributes<HTMLElement> & {
  /** Тег корня. По умолчанию div. */
  as?: GlassBackdropTag
  /** Направление, если отличается от Direction.Provider: зеркалит слой рифления. */
  dir?: "ltr" | "rtl"
  /** Остановить анимацию (статичный кадр). */
  paused?: boolean
  /** «Ширина рифления»: 0.45…1.85, по умолчанию 1.85 (185 %, Кирилл 2026-12-01: «увеличь рифление до 185»). */
  fluteWidth?: number
  /** «Преломление»: 0…2.4, по умолчанию 1 (100 %). */
  refraction?: number
  /** «Размер сферы»: 0.55…1.55, по умолчанию 1 (100 %). */
  sphereSize?: number
  /** «Скорость движения»: 0.15…2.4, по умолчанию 1 (1×). */
  speed?: number
}

const FlutedGlass = /* @__PURE__ */ lazy(() => import("./fluted-glass").then((module) => ({ default: module.FlutedGlass })))

function GlassBackdrop({
  as: Tag = "div",
  dir,
  paused = false,
  fluteWidth = 1.85,
  refraction = 1,
  sphereSize = 1,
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
