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

const meta = { title: 'shared/ui/GlassBackdrop', component: GlassBackdrop, ...matrix } satisfies Meta<typeof GlassBackdrop>;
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
 * Стеклянная поверхность в матрице: небо (CSS) всегда, рифлёное стекло (WebGL, лениво) — при WebGL2: швы и блики
 * пластин, медленный дрейф, без «жидкости» и всплесков (fluid=false). На указатель не реагирует. Одинаково тёмная в светлой и тёмной теме; небо как в прототипе (2026-12-01): кобальт у левого нижнего края, лёд у правого, светлое свечение по
 * центру низа; в RTL зеркалится только наклон пластин.
 */
export const Default: Story = {
  render: () => (
    <GlassBackdrop className="min-h-80 p-6">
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
    // Небо не зеркалится (кобальт слева, лёд справа — как в прототипе): в RTL и LTR одно небо.
    await expect(getComputedStyle(light!).backgroundImage).toBe(getComputedStyle(lightEn!).backgroundImage);
    await expect(getComputedStyle(light!).overflow).toBe('hidden');
    if (document.createElement('canvas').getContext('webgl2')) {
      // three.js грузится лениво; после загрузки в слое появляется canvas.
      await waitFor(() => expect(light!.querySelector('[data-slot="glass-backdrop-gl"] canvas')).not.toBeNull(), { timeout: 10000 });
    }
  },
};

/** Широкая карточка ≈ 896 × 300 (десктоп, блок лимита на главной). */
export const Wide: Story = {
  render: () => (
    <GlassBackdrop className="h-75 w-full max-w-224 p-8">
      <LimitContent />
    </GlassBackdrop>
  ),
};

/** Карточка телефона ≈ 360 × 380. */
export const Phone: Story = {
  render: () => (
    <GlassBackdrop className="h-95 w-90 p-5">
      <LimitContent />
    </GlassBackdrop>
  ),
};

/**
 * Статичный кадр — так выглядит поверхность при prefers-reduced-motion (компонент сам останавливает анимацию
 * и рисует один кадр); здесь — через paused.
 */
export const ReducedMotion: Story = {
  render: () => (
    <GlassBackdrop paused className="min-h-80 p-6">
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
