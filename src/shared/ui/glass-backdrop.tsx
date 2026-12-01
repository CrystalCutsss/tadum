import { type HTMLAttributes } from "react"
import { cn } from "cn"

// Tadum: стеклянная поверхность (блок лимита на главной клиента). С 2026-12-01 — только градиент (Кирилл: «убери вообще
// анимацию и панели, оставь только градиент»): CSS @utility glass-backdrop (globals.css) — небо прототипа Кирилла
// «tadum-fluted-background» (makeBackdrop(): вертикаль --glass-sky-1…6, кобальт у левого нижнего края, лёд у правого
// на 92 % высоты, белое свечение снизу), цвета — токены --glass-*. Без WebGL и анимации (пластины React Bits
// «Prismatic Slats» сняты), поэтому одинаково при prefers-reduced-motion. Небо в RTL не зеркалится.
// Содержимое (children) — поверх. Текст — text-on-glass / text-on-glass-muted, кнопка — variant="inverse".
// Скругление по умолчанию — rounded-2xl классом корня: className перекрывает его через cn (например rounded-4xl).

type GlassBackdropTag = "div" | "section" | "article" | "aside"

type GlassBackdropProps = HTMLAttributes<HTMLElement> & {
  /** Тег корня. По умолчанию div. */
  as?: GlassBackdropTag
}

function GlassBackdrop({ as: Tag = "div", className, ...props }: GlassBackdropProps) {
  return <Tag data-slot="glass-backdrop" className={cn("glass-backdrop rounded-2xl", className)} {...props} />
}

export { GlassBackdrop, type GlassBackdropProps }
