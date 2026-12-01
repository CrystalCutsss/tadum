import type { Meta, StoryObj } from '@storybook/react-vite';
import { useTranslation } from 'react-i18next';
import { expect, waitFor } from 'storybook/test';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { formatMoney, type Language } from '../i18n';
import { Button } from './button';
import { GlassBackdrop } from './glass-backdrop';
import { Ltr } from './ltr';
import { Progress } from './progress';

// Настройки панели «Оптика» прототипа Кирилла (2026-12-01), умолчания 1 (100 %, 1×). Преломление, размер сферы и
// скорость — диапазоны прототипа; ширина рифления — своя шкала: 100 % = ширина пластин прода до 2026-12-01.
const optic = (name: string, { min, max, step }: { min: number; max: number; step: number }, description: string) => ({
  name,
  description,
  control: { type: 'range' as const, min, max, step },
  table: { category: 'Оптика' },
});

const meta = {
  title: 'shared/ui/GlassBackdrop',
  component: GlassBackdrop,
  ...matrix,
  args: { fluteWidth: 1, refraction: 1, sphereSize: 1, speed: 1, paused: false },
  argTypes: {
    fluteWidth: optic('Ширина рифления', { min: 0.25, max: 1.5, step: 0.01 }, '100 % — ребро как пластина на проде до 2026-12-01: 104 px, на карточке уже 640 px — 80 px; 25 % ≈ шаг прототипа.'),
    refraction: optic('Преломление', { min: 0, max: 2.4, step: 0.01 }, 'Глубина преломления, 1 = 100 %.'),
    sphereSize: optic('Размер сферы', { min: 0.55, max: 1.55, step: 0.01 }, 'Множитель радиуса сферы, 1 = 100 %.'),
    speed: optic('Скорость движения', { min: 0.15, max: 2.4, step: 0.05 }, 'Множитель хода анимации, 1 = 1×.'),
    sphereSpan: {
      name: 'Ширина под сферой, px',
      description: 'Диаметр сферы = это значение + 1.5 ребра. Пусто — геометрия прототипа. Карточка лимита передаёт ширину ряда с полосой прогресса.',
      control: { type: 'number' as const, min: 0, step: 8 },
      table: { category: 'Оптика' },
    },
    paused: { control: 'boolean' },
    as: { control: false },
    dir: { control: false },
  },
} satisfies Meta<typeof GlassBackdrop>;
export default meta;
type Story = StoryObj<typeof meta>;

function Amount() {
  const { i18n } = useTranslation();
  return <Ltr>{formatMoney(150000, i18n.language as Language)}</Ltr>;
}

/** Содержимое как у блока лимита: подпись (muted), сумма, строка (muted), полоса inverse, белая кнопка внизу. */
function LimitContent() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-on-glass-muted">
          <T k="application.limit_label" />
        </p>
        <p className="text-3xl font-semibold text-on-glass">
          <Amount />
        </p>
        <p className="text-sm text-on-glass-muted">
          <T k="application.signing.info" />
        </p>
      </div>
      <Progress tone="inverse" value={35} aria-label="progress" />
      <div className="mt-auto">
        <Button variant="inverse" size="lg">
          <T k="home.purchase.cta" />
        </Button>
      </div>
    </div>
  );
}

/**
 * Стеклянная поверхность в матрице: небо (CSS) всегда, при WebGL — рифлёное стекло со сферой (прототип Кирилла
 * 2026-12-01, лениво): неподвижная кобальтовая сфера в центре, медленно движущиеся рёбра стекла. На указатель не
 * реагирует. Одинаково тёмная в светлой и тёмной теме; небо как в прототипе: кобальт у левого нижнего края, лёд у
 * правого, белое свечение снизу; в RTL зеркалится только рифление. Ползунки «Оптика» (Controls): ширина рифления
 * (100 % — как пластины прода до 2026-12-01), преломление, размер сферы, скорость, ширина под сферой.
 */
export const Default: Story = {
  render: (args) => (
    <GlassBackdrop {...args} className="min-h-80 p-6">
      <LimitContent />
    </GlassBackdrop>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-slot="glass-backdrop"]');
    await expect(cards).toHaveLength(4);
    const [light, lightEn, dark] = cards;
    // Небо — CSS-градиент, одинаковый в обеих темах.
    await expect(getComputedStyle(light!).backgroundImage).toContain('linear-gradient');
    await expect(getComputedStyle(light!).backgroundImage).toBe(getComputedStyle(dark!).backgroundImage);
    // Небо не зеркалится (как в прототипе): в RTL и LTR одно небо.
    await expect(getComputedStyle(light!).backgroundImage).toBe(getComputedStyle(lightEn!).backgroundImage);
    await expect(getComputedStyle(light!).overflow).toBe('hidden');
    // Слой WebGL декоративный: скрыт от вспомогательных технологий.
    await expect(light!.querySelector('[data-slot="glass-backdrop-gl"]')!.getAttribute('aria-hidden')).toBe('true');
    if (document.createElement('canvas').getContext('webgl')) {
      // Шейдер грузится лениво; после загрузки в слое появляется canvas рифлёного стекла.
      await waitFor(() => expect(light!.querySelector('[data-slot="glass-backdrop-gl"] [data-slot="fluted-glass"]')).not.toBeNull(), { timeout: 10000 });
    }
  },
};

/** Широкая карточка ≈ 896 × 300 (десктоп, блок лимита на главной). */
export const Wide: Story = {
  render: (args) => (
    <GlassBackdrop {...args} className="h-75 w-full max-w-224 p-8">
      <LimitContent />
    </GlassBackdrop>
  ),
};

/** Карточка телефона ≈ 360 × 380: сфера во всю ширину, рёбра уже (шаг 0.060 вместо 0.079 у широкой). */
export const Phone: Story = {
  render: (args) => (
    <GlassBackdrop {...args} className="h-95 w-90 p-5">
      <LimitContent />
    </GlassBackdrop>
  ),
};

/**
 * Статичный кадр — так выглядит поверхность при prefers-reduced-motion (компонент сам останавливает анимацию
 * и рисует один кадр); здесь — через paused.
 */
export const ReducedMotion: Story = {
  args: { paused: true },
  render: (args) => (
    <GlassBackdrop {...args} className="min-h-80 p-6">
      <LimitContent />
    </GlassBackdrop>
  ),
};

/**
 * Скругление перекрывается className (cn): внешняя карточка блока лимита — rounded-4xl вместо rounded-2xl
 * по умолчанию.
 */
export const Rounded: Story = {
  render: () => (
    <GlassBackdrop className="min-h-80 rounded-4xl p-6">
      <LimitContent />
    </GlassBackdrop>
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('[data-slot="glass-backdrop"]')!;
    await expect(card.className).toContain('rounded-4xl');
    await expect(card.className).not.toContain('rounded-2xl');
    const probe = document.createElement('div');
    probe.className = 'rounded-4xl';
    card.parentElement!.append(probe);
    await expect(getComputedStyle(card).borderStartStartRadius).toBe(getComputedStyle(probe).borderStartStartRadius);
    probe.remove();
  },
};
