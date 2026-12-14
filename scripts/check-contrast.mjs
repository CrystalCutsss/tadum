#!/usr/bin/env node
// Проверка контраста WCAG 2.2 AA для токенов src/styles/tokens.css в светлой и тёмной теме.
// Обязательные пары — семантические токены Tadum (статусы, прогресс лимита): при нарушении код выхода 1.
// Пары пресета shadcn только печатаются: пресет не меняется агентом (D-077), решение — за Кириллом.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { converter, parse, wcagContrast } from 'culori';

const FILE = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));
const toRgb = converter('rgb');

/** Переменные из блоков `:root {}` и `.dark {}` верхнего уровня (блоки внутри @media пропускаются). */
export function parseThemes(css) {
  const themes = { light: {}, dark: {} };
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let current = null;
  let i = 0;
  while (i < clean.length) {
    const ch = clean[i];
    if (ch === '{') {
      const start = Math.max(clean.lastIndexOf('}', i - 1), clean.lastIndexOf('{', i - 1), clean.lastIndexOf(';', i - 1));
      const selector = clean.slice(start + 1, i).trim();
      if (depth === 0 && (selector === ':root' || selector === '.dark')) current = selector === ':root' ? 'light' : 'dark';
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) current = null;
    } else if (current && depth === 1 && clean.startsWith('--', i)) {
      const end = clean.indexOf(';', i);
      const decl = clean.slice(i, end);
      const colon = decl.indexOf(':');
      themes[current][decl.slice(0, colon).trim()] = decl.slice(colon + 1).trim();
      i = end;
    }
    i += 1;
  }
  // Тёмная тема наследует всё, что не переопределено.
  themes.dark = { ...themes.light, ...themes.dark };
  return themes;
}

function resolve(vars, name, seen = new Set()) {
  const raw = vars[name];
  if (raw === undefined) throw new Error(`нет токена ${name}`);
  const m = raw.match(/^var\((--[\w-]+)\)$/);
  if (!m) return raw;
  if (seen.has(m[1])) throw new Error(`цикл в ${name}`);
  seen.add(m[1]);
  return resolve(vars, m[1], seen);
}

/** Цвет токена в sRGB; полупрозрачный — накладывается на фон. opacity — модификатор Tailwind (`/25` → 0.25). */
function color(vars, name, backdrop, opacity = 1) {
  const c = toRgb(parse(resolve(vars, name)));
  if (!c) throw new Error(`не цвет: ${name}`);
  const a = (c.alpha ?? 1) * opacity;
  if (a >= 1 || !backdrop) return c;
  return { mode: 'rgb', r: c.r * a + backdrop.r * (1 - a), g: c.g * a + backdrop.g * (1 - a), b: c.b * a + backdrop.b * (1 - a) };
}

const STATUSES = ['pending', 'received', 'rejected', 'approved'];

export const REQUIRED = [
  ...STATUSES.flatMap((s) => [
    { fg: `--status-${s}`, bg: `--status-${s}-muted`, min: 4.5, what: 'текст бейджа на его фоне' },
    { fg: `--status-${s}-foreground`, bg: `--status-${s}`, min: 4.5, what: 'текст на заливке статуса' },
    { fg: `--status-${s}`, bg: '--background', min: 4.5, what: 'статус на фоне страницы' },
    { fg: `--status-${s}`, bg: '--card', min: 4.5, what: 'статус на карточке' },
  ]),
  { fg: '--limit-fill', bg: '--limit-track', min: 3, what: 'заполнение лимита против дорожки (1.4.11)' },
  { fg: '--status-completed', bg: '--card', min: 4.5, what: 'текст завершённой сделки на карточке' },
  { fg: '--status-completed', on: ['--card'], bg: '--muted', bgOpacity: 0.5, min: 4.5, what: 'текст завершённой сделки при наведении на строку' },
  { fg: '--limit-track', bg: '--card', min: 1, what: 'дорожка видна на карточке (информативно)' },
  { fg: '--status-done', bg: '--secondary', min: 3, what: 'галочка шкалы на панели шагов (1.4.11)' },
  { fg: '--status-done', bg: '--background', min: 3, what: 'галочка шкалы на фоне страницы (1.4.11)' },
  { fg: '--primary-inverse-foreground', bg: '--primary-inverse', min: 4.5, what: 'текст белой кнопки на синей панели' },
  { fg: '--primary-inverse', bg: '--primary', min: 3, what: 'белая кнопка видна на синей панели (1.4.11)' },
  // Панель «Всё готово» — сплошной bg-metal-deep без градиента (Кирилл, 2026-11-12).
  ...['--metal-deep'].flatMap((bg) => [
    { fg: '--primary-foreground', bg, min: 4.5, what: 'текст на глубоком синем панели' },
    { fg: '--primary-inverse', bg, min: 3, what: 'белая кнопка видна на глубоком синем панели (1.4.11)' },
  ]),
  // Обводка фокуса на MetalCard (a11y-ревью TD-002, globals.css `.metal-card :focus-visible`): --primary-foreground
  // со смещением против поверхности карточки — слои основы и они же под бликом --metal-glare (1.4.11, 2.4.7).
  ...[['--metal-deep'], ['--metal-mid'], ['--metal-steel'], ['--metal-mid', '--metal-glare'], ['--metal-steel', '--metal-glare']].map(
    (on) => ({
      fg: '--primary-foreground',
      bg: on.at(-1),
      on: on.slice(0, -1),
      min: 3,
      what: `обводка фокуса на MetalCard: ${on.join(' + ')} (1.4.11)`,
    })
  ),
  // Progress tone="inverse" (TD-002, полоса лимита на MetalCard и на bg-primary): индикатор --primary-foreground
  // против дорожки --primary-foreground/25 поверх поверхности. Поверхности — слои основы MetalCard и они же
  // под рассеянным бликом --metal-glare (самые светлые точки карточки), плюс сплошной --primary.
  ...[['--primary'], ['--metal-deep'], ['--metal-mid'], ['--metal-steel'], ['--metal-mid', '--metal-glare'], ['--metal-steel', '--metal-glare']].map(
    (on) => ({
      fg: '--primary-foreground',
      bg: '--primary-foreground',
      bgOpacity: 0.25,
      on,
      min: 3,
      what: `индикатор Progress inverse против дорожки /25 на ${on.join(' + ')} (1.4.11)`,
    })
  ),
  // Стеклянная поверхность GlassBackdrop (2026-11-30): текст --on-glass / --on-glass-muted и полоса Progress inverse —
  // в верхних ≈ 60 % карточки (небо до --glass-sky-4, край пятна кобальта; с 2026-12-01 справа внизу — пятно льда,
  // его край под суммами проверен замером кадров); белая кнопка inverse и обводка фокуса — на небе и кобальте. WebGL-слой без «жидкости» (fluid=false)
  // фон не осветляет: яркость под текстом задаёт CSS-небо, замер по кадрам — docs/design/02-design-system.md.
  ...[['--glass-sky-1'], ['--glass-sky-2'], ['--glass-sky-3'], ['--glass-sky-4'], ['--glass-sky-3', '--glass-cobalt-edge']].flatMap((on) => {
    const surface = { on: on.slice(0, -1), bg: on.at(-1), bgOpacity: on.length > 1 ? 0.26 : undefined };
    const where = on.join(' + ');
    return [
      { fg: '--on-glass', ...surface, min: 4.5, what: `текст на стекле: ${where}` },
      { fg: '--on-glass-muted', ...surface, min: 4.5, what: `вторичный текст на стекле: ${where}` },
    ];
  }),
  ...['--glass-sky-1', '--glass-sky-3', '--glass-sky-4'].map((bg) => ({
    fg: '--primary-foreground',
    bg: '--primary-foreground',
    bgOpacity: 0.25,
    on: [bg],
    min: 3,
    what: `индикатор Progress inverse против дорожки /25 на ${bg} (1.4.11)`,
  })),
  ...['--glass-sky-1', '--glass-sky-3', '--glass-sky-4', '--glass-cobalt'].map((bg) => ({
    fg: '--primary-inverse',
    bg,
    min: 3,
    what: `белая кнопка inverse и обводка фокуса видны на ${bg} (1.4.11)`,
  })),
  // SpotlightCard (2026-11-30, карточки «Платежи»): белый текст и белый 85 % на тонах brand / overdue — на чистой
  // поверхности и под пиком пятна (--spotlight-light 15 % = intensity 0.1 × вспышка 1.5); белая кнопка inverse и
  // обводка фокуса (--on-spotlight) видны на тоне (1.4.11).
  ...['--spotlight-brand', '--spotlight-overdue'].flatMap((tone) =>
    [
      { on: [], bg: tone, bgOpacity: undefined, where: tone },
      { on: [tone], bg: '--spotlight-light', bgOpacity: 0.15, where: `${tone} + пятно 15 %` },
    ].flatMap(({ where, ...surface }) => [
      { fg: '--on-spotlight', ...surface, min: 4.5, what: `текст на SpotlightCard: ${where}` },
      { fg: '--on-spotlight-muted', ...surface, min: 4.5, what: `вторичный текст на SpotlightCard: ${where}` },
      { fg: '--primary-inverse', ...surface, min: 3, what: `белая кнопка inverse и обводка фокуса на ${where} (1.4.11)` },
    ])
  ),
  // RaysCard (2026-11-30, активный платёж). Низ (сумма, кнопка): слой шейдера приглушён маской --rays-mask-bottom*;
  // белый и белый 75 % (знак валюты) — на поверхности и под светлым лучом тона 45 % (яркость ≈ 0.10, замер ≤ 0.02).
  // Верх (статус, дата — обе белые, иконка — белая на bg-on-rays/10): подложки нет (Кирилл 2026-11-30), лучи
  // приглушены в самом шейдере (brightness 0.4, bloom 1 — решение Кирилла «приглушить лучи»). Замер кадров
  // (docs/design/02-design-system.md): яркость фона сверху ≤ 0.154 (brand) / 0.127 (overdue) — моделируется лучом тона
  // 60 % на поверхности (0.167 / 0.132). Белый 75 % сверху не используется.
  // Белая кнопка inverse и обводка фокуса (--on-rays) видны на поверхности (1.4.11).
  ...[
    ['--rays-surface', '--rays-brand-2'],
    ['--rays-surface-overdue', '--rays-overdue-2'],
  ].flatMap(([surface, ray]) => [
    ...[
      { on: [], bg: surface, bgOpacity: undefined, where: surface },
      { on: [surface], bg: ray, bgOpacity: 0.45, where: `${surface} + луч ${ray} 45 % (низ, под маской)` },
    ].flatMap(({ where, ...layer }) => [
      { fg: '--on-rays', ...layer, min: 4.5, what: `текст на RaysCard: ${where}` },
      { fg: '--on-rays-muted', ...layer, min: 4.5, what: `вторичный текст на RaysCard: ${where}` },
      { fg: '--primary-inverse', ...layer, min: 3, what: `белая кнопка inverse и обводка фокуса на ${where} (1.4.11)` },
    ]),
    { fg: '--on-rays', on: [surface], bg: ray, bgOpacity: 0.6, min: 4.5, what: `статус и дата на RaysCard: луч ${ray} 60 % (верх, без подложки)` },
    {
      fg: '--on-rays',
      on: [surface, [ray, 0.6]],
      bg: '--on-rays',
      bgOpacity: 0.1,
      min: 3,
      what: `иконка статуса на bg-on-rays/10 поверх луча ${ray} 60 % (верх, 1.4.11)`,
    },
  ]),
  // Серые блоки bg-secondary (2026-12-01, в тёмной теме --secondary = --muted): заголовки блоков «Платежи» и
  // «Как оформить покупку», пустое состояние платежей (--on-tile-muted), текст панелей шагов и документов заявки
  // (secondary-foreground и его /65 и /75 — вторичный текст панелей и папки документов).
  ...[
    { fg: '--foreground' },
    { fg: '--secondary-foreground' },
    { fg: '--on-tile-muted' },
    { fg: '--secondary-foreground', fgOpacity: 0.65 },
    { fg: '--secondary-foreground', fgOpacity: 0.75 },
  ].map((p) => ({ ...p, bg: '--secondary', min: 4.5, what: `текст на сером блоке bg-secondary${p.fgOpacity ? ` (/${p.fgOpacity * 100})` : ''}` })),
  { fg: '--card', bg: '--secondary', min: 1, what: 'белые карточки на сером блоке (информативно)' },
  // Плитка Tile (2026-11-30): основной и вторичный текст и цвет статуса StatusLabel на заливке и на наведении.
  ...['--tile', '--tile-hover'].flatMap((bg) =>
    ['--on-tile', '--on-tile-muted', ...STATUSES.map((s) => `--status-${s}`)].map((fg) => ({
      fg,
      bg,
      min: 4.5,
      what: `текст на плитке (${bg})`,
    }))
  ),
];

/**
 * Известные исключения: пара ниже AA, принятая решением Кирилла. Печатается, но не блокирует.
 * WhatsApp: белые иконка и текст на зелёном WhatsApp (2026-11-06; с 2026-11-11 зелёный = --status-done, ярче) — 3.67:1 вместо 4.5.
 */
export const ACCEPTED = [
  { fg: '--whatsapp-foreground', bg: '--whatsapp', min: 4.5, what: 'текст кнопки WhatsApp — белый, принято Кириллом 2026-11-06' },
];

export const PRESET = [
  { fg: '--foreground', bg: '--background', min: 4.5 },
  { fg: '--card-foreground', bg: '--card', min: 4.5 },
  { fg: '--popover-foreground', bg: '--popover', min: 4.5 },
  { fg: '--primary-foreground', bg: '--primary', min: 4.5 },
  { fg: '--secondary-foreground', bg: '--secondary', min: 4.5 },
  { fg: '--muted-foreground', bg: '--muted', min: 4.5 },
  { fg: '--muted-foreground', bg: '--background', min: 4.5 },
  { fg: '--accent-foreground', bg: '--accent', min: 4.5 },
  { fg: '--destructive', bg: '--background', min: 4.5 },
  { fg: '--ring', bg: '--background', min: 3 },
];

export function check(themes, pairs) {
  const rows = [];
  for (const [theme, vars] of Object.entries(themes)) {
    const page = color(vars, '--background');
    for (const p of pairs) {
      // on — слои поверхности под парой, снизу вверх, поверх фона страницы.
      // Слой — имя токена или [имя, непрозрачность].
      const surface = (p.on ?? []).reduce((acc, layer) => (Array.isArray(layer) ? color(vars, layer[0], acc, layer[1]) : color(vars, layer, acc)), page);
      const bg = color(vars, p.bg, surface, p.bgOpacity);
      const fg = color(vars, p.fg, bg, p.fgOpacity);
      const ratio = wcagContrast(fg, bg);
      rows.push({ theme, ...p, ratio, ok: ratio >= p.min });
    }
  }
  return rows;
}

function main() {
  const themes = parseThemes(readFileSync(FILE, 'utf8'));
  const fmt = (r) => `${r.ok ? 'ok  ' : 'FAIL'} ${r.theme.padEnd(5)} ${r.fg} на ${r.bg}${r.bgOpacity ? `/${r.bgOpacity * 100}` : ''}: ${r.ratio.toFixed(2)} (нужно ≥ ${r.min})${r.what ? ` — ${r.what}` : ''}`;
  console.log('Токены Tadum (обязательно):');
  const required = check(themes, REQUIRED);
  required.forEach((r) => console.log(`  ${fmt(r)}`));
  console.log('Принятые исключения (информативно, не блокирует):');
  check(themes, ACCEPTED).forEach((r) => console.log(`  ${fmt(r)}`));
  console.log('Пресет shadcn (информативно, не блокирует):');
  check(themes, PRESET).forEach((r) => console.log(`  ${fmt(r)}`));
  const failed = required.filter((r) => !r.ok).length;
  console.log(`check-contrast: ${failed ? `${failed} нарушений` : 'AA выполнен для токенов Tadum'} (светлая и тёмная тема)`);
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
