import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { T } from '../../../.storybook/t';
import { Button } from './button';
import { SideDrawer } from './side-drawer';

// Портал: одна копия на историю (как Dialog/Sheet/Drawer). Матрица AR/EN × light/dark — четыре истории
// с глобалами locale/theme; play проверяет сторону (inline-end), dir, подпись крестика и прокрутку тела.
const meta = { title: 'shared/ui/SideDrawer', component: SideDrawer } satisfies Meta<typeof SideDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ initialOpen = true }: { initialOpen?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(initialOpen);
  const [detail, setDetail] = useState(initialOpen);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <T k="nav.more" />
      </Button>
      <SideDrawer open={open} onOpenChange={setOpen} title={detail ? t('nav.documents') : t('nav.more')}
        description={t('support.cta.question')} closeLabel={t('common.close')}
        {...(detail && { backAction: { label: t('repayments.details.back'), onClick: () => setDetail(false) } })}>
        {/* Содержимое выше окна — тело должно прокручиваться, а не растягивать панель. */}
        <div className="h-svh rounded-lg border bg-muted" />
      </SideDrawer>
    </>
  );
}

const findPanel = () =>
  waitFor(
    () => {
      const el = document.querySelector<HTMLElement>('[data-slot="side-drawer-content"]');
      if (!el) throw new Error('panel not open');
      return el;
    },
    { timeout: 5000 },
  );

async function checkPanel(en: boolean, panel: HTMLElement) {
  await expect(panel).toHaveAttribute('role', 'dialog');
  await expect(panel).toHaveAttribute('dir', en ? 'ltr' : 'rtl');
  await expect(panel.getAttribute('data-mode')).toMatch(/^(drawer|sheet)$/);
  // Край inline-end (LTR — справа, RTL — слева); ждём конца анимации въезда.
  await waitFor(() => {
    const rect = panel.getBoundingClientRect();
    const edge = en ? Math.round(rect.right) === window.innerWidth : Math.round(rect.left) === 0;
    if (!edge) throw new Error('panel not at inline-end edge');
  });
  const close = within(panel).getByRole('button', { name: en ? 'Close' : 'إغلاق' });
  await waitFor(() => expect(close).toBeVisible());
  const heading = within(panel).getByRole('heading');
  const centerY = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    return rect.y + rect.height / 2;
  };
  for (const button of within(panel).getAllByRole('button')) {
    await expect(Math.abs(centerY(heading) - centerY(button))).toBeLessThan(1);
  }
  const surface = getComputedStyle(panel, '::before');
  await expect(parseFloat(surface.top)).toBeGreaterThan(0);
  await expect(parseFloat(surface.borderStartStartRadius)).toBeGreaterThan(0);
  await waitFor(() => expect(within(panel).getByRole('heading')).toHaveFocus());
  // Ширина ≤ max-w-xl (36rem) на десктопе, высота — всё окно.
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  await expect(panel.getBoundingClientRect().width).toBeLessThanOrEqual(36 * rem + 1);
  await expect(Math.round(panel.getBoundingClientRect().height)).toBe(window.innerHeight);
  const body = panel.querySelector<HTMLElement>('[data-slot="side-drawer-body"]');
  await expect(body).not.toBeNull();
  await expect(body!.scrollHeight).toBeGreaterThan(body!.clientHeight);
}

const story = (locale: 'ar' | 'en', theme: 'light' | 'dark', viewport = 'desktop1280'): Story => ({
  globals: { locale, theme, viewport: { value: viewport, isRotated: false } },
  args: { open: true, onOpenChange: () => {}, title: '', closeLabel: '' },
  render: () => <Demo />,
  play: async () => {
    // Открыта до загрузки vaul (первая история) — Sheet, иначе Drawer; проверки одинаковы для обоих.
    const panel = await findPanel();
    await checkPanel(locale === 'en', panel);
    const [back, close] = within(panel).getAllByRole('button');
    const description = panel.querySelector<HTMLElement>('[data-slot$="-description"]')!;
    const text = description.getBoundingClientRect();
    const mobile = viewport === 'mobile360';
    await expect(getComputedStyle(description.parentElement!).paddingTop).toBe(mobile ? '12px' : '16px');
    // В мобильной шапке по тексту ровняем глиф, на десктопе — кнопку целиком.
    for (const action of [back!, close!]) {
      const target = action.getBoundingClientRect();
      await expect(target.width).toBeCloseTo(32);
      await expect(target.height).toBeCloseTo(32);
      const edge = mobile ? action.querySelector('svg path')!.getBoundingClientRect() : target;
      const atLeft = (action === back) === (locale === 'en');
      await expect(Math.abs(atLeft ? edge.left - text.left : edge.right - text.right)).toBeLessThan(1);
    }
    await userEvent.click(back!);
    await expect(within(panel).getAllByRole('button')).toHaveLength(1);
  },
});

export const ArLight = story('ar', 'light');
export const EnLight = story('en', 'light');
export const ArDark = story('ar', 'dark');
export const EnDark = story('en', 'dark');
export const MobileArLight = story('ar', 'light', 'mobile360');
export const MobileEnLight = story('en', 'light', 'mobile360');
export const MobileArDark = story('ar', 'dark', 'mobile360');
export const MobileEnDark = story('en', 'dark', 'mobile360');

/** Открытие после загрузки vaul (как на экране: панель смонтирована закрытой) — режим Drawer, direction по языку. */
export const OpensAsDrawer: Story = {
  globals: { viewport: { value: 'desktop1280', isRotated: false } },
  args: { open: false, onOpenChange: () => {}, title: '', closeLabel: '' },
  render: () => <Demo initialOpen={false} />,
  play: async ({ canvasElement, globals }) => {
    const en = globals.locale === 'en';
    await import('./drawer');
    // Даём эффекту useDrawerModule применить загруженный модуль.
    await waitFor(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    const trigger = within(canvasElement).getByRole('button');
    await userEvent.click(trigger);
    const panel = await findPanel();
    await expect(panel).toHaveAttribute('data-mode', 'drawer');
    await expect(panel).toHaveAttribute('data-vaul-drawer-direction', en ? 'right' : 'left');
    await checkPanel(en, panel);
    // Фокус: при открытии — внутри панели (не на кнопке под оверлеем), Tab не выходит из панели,
    // Escape закрывает и возвращает фокус на кнопку открытия.
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    for (let step = 0; step < 3; step++) {
      await userEvent.tab();
      await expect(panel.contains(document.activeElement)).toBe(true);
    }
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('[data-slot="side-drawer-content"]')).toBeNull(), { timeout: 5000 });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  },
};
