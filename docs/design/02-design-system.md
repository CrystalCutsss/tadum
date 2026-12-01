# 02 · Дизайн-система Tadum

**Статус:** блок 4a, 2026-11-05; каркас кабинета — 2026-11-06 · **Основа:** пресет shadcn Кирилла (D-077), ADR-002 · **Копия:** Google Drive `Tadum/02 Дизайн-система и бренд`.

## 1. Пресет

Пресет передал Кирилл командой конструктора тем shadcn:

```bash
pnpm dlx shadcn@latest init --preset b1ZQ7Gl9c --base radix --template vite --rtl --pointer
```

Применён к уже созданному проекту без `--template` (проект собран вручную, §1.2 мастер-промпта; A-001):

```bash
pnpm dlx shadcn@4.23.0 init --preset b1ZQ7Gl9c --base radix --rtl --pointer -y --no-monorepo
```

Что задаёт пресет (расшифровка CLI):

| Параметр | Значение |
| :--- | :--- |
| Примитивы | Radix (`radix-ui`) — как требует D-003 |
| Стиль | `radix-maia` |
| Базовый цвет | `mist` (нейтральная серо-голубая шкала) |
| Тема | `blue` (`--primary` — синий, oklch 0.488 0.243 264.4) |
| Радиус | `large` (`--radius: 0.875rem`) |
| Шрифт | Geist (`@fontsource-variable/geist`, семейство `"Geist Variable"`) |
| Иконки | Remix Icon (`@remixicon/react`) |
| Меню | `menuColor: default`, `menuAccent: subtle` |
| Графики | `chartColor: blue` |
| RTL | `rtl: true` — компоненты на логических классах (`ms-/me-/start-/end-`, `rtl:`-варианты) |
| Курсор | `pointer` на кнопках |

Токены пресета (палитра `:root` и `.dark`, `--radius`) лежат в `src/styles/tokens.css` **без изменений**. Сверка: 64 строки токенов из вывода CLI побайтно совпали с файлом `docs/setup/inputs/shadcn-theme-tokens.css`, который передал Кирилл.

`components.json`: стиль `radix-maia`, `rtl: true`, алиасы `ui`/`components` → `@/shared/ui`, `utils` → `@/shared/lib/utils`, `lib` → `@/shared/lib`, `tailwind.css` → `src/styles/globals.css`. Компоненты (20 шт.) добавлены CLI в `src/shared/ui`.

2026-11-06 (каркас кабинета на блоке `sidebar-08`, решение Кирилла): `pnpm dlx shadcn@4.23.0 add sidebar breadcrumb -y` — новые `sidebar.tsx`, `breadcrumb.tsx`, хук `src/shared/lib/hooks/use-mobile.ts` (алиас `hooks`; экспорт `useIsMobile` из `@/shared/lib`). Перезапись `sheet.tsx` CLI предложил и получил отказ — проектные правки Sheet (i18n кнопки закрытия, исключение RTL) сохранены; `button`, `separator`, `tooltip`, `input`, `skeleton` совпали побайтно. Итого компонентов CLI — 22.

## 2. Файлы стилей

| Файл | Что в нём |
| :--- | :--- |
| `src/styles/tokens.css` | Часть 1 — токены пресета без изменений; часть 2 — семантические токены Tadum. Единственное место с сырыми цветами, px и мс |
| `src/styles/fonts.css` | Geist (латиница) и IBM Plex Sans Arabic 400/500/600/700 (арабский), `:lang(ar)` переключает семейство и интерлиньяж |
| `src/styles/globals.css` | Tailwind, `@theme inline` и `@layer base` от CLI; добавлены только сопоставления токенов Tadum с классами Tailwind |

## 3. Семантические токены Tadum и как они выведены

Значения выводятся из палитры пресета: оттенки (hue) и нейтральные ступени взяты из пресета, светлота подобрана так, чтобы выполнить AA.

| Токен | Светлая тема | Тёмная тема | Откуда |
| :--- | :--- | :--- | :--- |
| `--status-pending` | oklch(0.45 0.021 213.5) | oklch(0.8 0.016 213.5) | оттенок `--muted-foreground` пресета (mist 213.5), темнее/светлее для AA |
| `--status-pending-muted` | = `--muted` (0.963 0.002 197.1) | = `--muted` тёмной темы | `--muted` пресета |
| `--status-received` | = `--primary` (0.488 0.243 264.4) | oklch(0.78 0.12 258) | `--primary` пресета; в тёмной — светлый вариант того же синего |
| `--status-received-muted` | oklch(0.955 0.025 264) | oklch(0.3 0.07 264) | оттенок `--primary`, низкая насыщенность |
| `--status-rejected` | oklch(0.5 0.15 45) | oklch(0.8 0.12 60) | тёплый «внимание»: между `--destructive` (27) и янтарным; не красный error — «нужен новый файл», без вины (TOV) |
| `--status-rejected-muted` | oklch(0.962 0.03 60) | oklch(0.3 0.06 50) | тот же оттенок, фон бейджа |
| `--status-approved` | oklch(0.47 0.12 155) | oklch(0.8 0.13 155) | спокойный зелёный, светлота как у остальных статусов |
| `--status-approved-muted` | oklch(0.962 0.035 155) | oklch(0.29 0.05 155) | тот же оттенок |
| `--status-*-foreground` | светлые ступени пресета (`--primary-foreground`, `--sidebar`) | `--foreground` светлой темы (0.148) | текст на заливке статуса |
| `--limit-track` | = `--border` (0.925 0.005 214.3) | = `--muted` тёмной темы | нейтральная ступень пресета |
| `--limit-fill` | `var(--primary)` | `var(--sidebar-primary)` | синий пресета; в тёмной — более светлый синий пресета, иначе 2.0:1 к дорожке |
| `--status-done` | oklch(0.6 0.17 150) ≈ `#009B44` | = светлой | зелёный «готово» (решение Кирилла 2026-11-11): галочки пройденных шагов шкалы заявки и заливка кнопки WhatsApp — один тон. Светлее прежней галочки `--status-approved` (0.47), тон WhatsApp. Только графика (1.4.11, ≥ 3:1): на `--secondary` 3.33, на `--background` 3.67, в тёмной теме на `--background`/`--secondary`/`--card` 5.38/4.06/4.74. Текст «принято» остаётся `--status-approved` (AA). Класс — `text-status-done`, `bg-status-done` |
| `--whatsapp` | `var(--status-done)` | = светлой | зелёный WhatsApp = `--status-done` с 2026-11-11 (до этого oklch(0.65 0.17 149.7) — тон фирменного `#25D366` со светлотой 0.65). Одинаков в обеих темах (2026-11-06) |
| `--whatsapp-foreground` | oklch(1 0 0) — белый | = светлой | белый текст бренда — 3.67:1 на `--whatsapp` с 2026-11-11 (было 3.01:1 и 1.98:1 на `#25D366`; не AA); Кирилл осознанно принимает исключение (решение 2026-11-06), до этого был тёмный `--foreground` (9.94:1) |
| `--elevation-sm/md` | тени с цветом `--foreground` 6 % и 8 % | `none` (в тёмной теме — границы) | §3.3 |
| `--elevation-inset` | `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)` | = светлой | значение `shadow-sm` Tailwind/shadcn; тень контейнера контента `SidebarInset`, как в `sidebar-08` (решение Кирилла 2026-11-06). `--elevation-sm` слабее и в тёмной теме `none`, поэтому тени не было видно. Класс — `shadow-inset` |
| `--motion-fast/base/slow` | 120 / 200 / 320 ms | — | §3.3; при `prefers-reduced-motion` — 0ms |
| `--ease-standard` | cubic-bezier(0.2, 0, 0, 1) | — | §3.3 |
| `--motion-bounce` | 480 ms | — | лёгкий отскок (экран документов клиента, решение Кирилла 2026-11-10); при `prefers-reduced-motion` — 0ms, как остальные `--motion-*`. Класс — `duration-bounce` |
| `--ease-bounce` | cubic-bezier(0.34, 1.56, 0.64, 1) | — | кривая с перелётом ≈ 10 % (2026-11-10). Класс — `ease-bounce` |
| `--motion-pulse` / `--motion-pulse-rest` | 1200 / 1000 ms | — | расхождение кольца `PulseDot` и пауза (2026-11-11). Доля пульса (54.5 %) зашита в `@keyframes pulse-ring`. В reduced-motion кольцо скрыто утилитой |
| `--ease-pulse` | cubic-bezier(0, 0, 0.2, 1) | — | замедление к концу: кольцо быстро отходит от точки и мягко гаснет |
| `--text-fade-length` | 1.75rem | — | зона затухания `text-fade-end` (2026-11-11) |
| `--metal-deep` | oklch(0.22 0.09 268) | oklch(0.17 0.07 268) | глубокий тёмно-синий `MetalCard` (низ справа): тон `--primary` пресета, низкая светлота |
| `--metal-mid` | oklch(0.448 0.22 264.6) = `color-mix(in oklab, --primary 85 %, --metal-deep)` | `var(--primary)` (переобъявлен) | середина основы. В светлой — защитное притемнение под текстом (раунд 3): даёт запас контраста под большой блик. Значение вычислено заранее: сборка подставила бы браузерам без `color-mix` чистый `--primary` |
| `--metal-steel` | oklch(0.4 0.1 238) | oklch(0.4 0.1 238) | сталь/лазурь (верх слева, сторона света). В светлой 0.45 → 0.4 (раунд 3): светлый верх даёт большой блик. Заменил `--metal-tint` |
| `--metal-sheen` / `--metal-sheen-soft` | `--primary-foreground` / 8 %, 5 % | 9 %, 5 % | широкая мягкая полоса отлива 115° (пик и плечи на половине ширины). Тонкая линия шлифовки (`--metal-sheen-line*`) удалена в раунде 3 — читалась как «несколько тонких бликов» |
| `--metal-glare` / `--metal-glare-soft` | `--primary-foreground` / 18 %, 8 % | = светлой | большой рассеянный блик по верху («серое стекло», раунд 3): пик в центре эллипса, середина на 45 % радиуса, к 100 % — прозрачный |
| `--metal-glare-size` / `--metal-glare-x` / `--metal-glare-y` | 110 % 85 % / 30 % / −15 % | — | эллипс блика (доли ширины и высоты) и центр — выше верхнего края: светлее всего верх, к середине блик сходит на нет |
| `--metal-glow` | oklch(0.8 0.09 232 / 4 %) | = светлой | встречное свечение светлой лазури — в точке, зеркальной указателю (эллипс 70 % × 55 %) |
| `--metal-blob-a` / `--metal-blob-a-size` / `--metal-blob-a-x` / `--metal-blob-a-y` | лазурь oklch(0.85 0.06 236 / 5 %) / 55 % 50 % / 20 % / 75 % | = светлой | мягкое пятно фона снизу слева (раунд 3) |
| `--metal-blob-b` / `--metal-blob-b-size` / `--metal-blob-b-x` / `--metal-blob-b-y` | `--primary-foreground` / 4 % / 45 % 60 % / 85 % / 20 % | = светлой | мягкое светлое пятно сверху справа (раунд 3) |
| `--metal-smoke` / `--metal-smoke-soft` | oklch(0.14 0.07 268 / 30 %), / 20 % | oklch(0.1 0.05 268 / 40 %), / 28 % | дымчатые тёмные зоны внизу (эллипсы 70 % × 50 % у 70 % / 105 % и 50 % × 45 % у 15 % / 110 %; геометрия — в утилите). Только темнят |
| `--metal-hotspot` | `--primary-foreground` / 5 % | / 6 % | горячая точка у указателя (раунд 3: 7 → 5 %, 9 → 6 % — яркость теперь даёт большой блик) |
| `--metal-vignette` | oklch(0.14 0.07 268 / 35 %) | oklch(0.1 0.05 268 / 45 %) | затемнение к краям (только темнит, контраст не ухудшает) |
| `--metal-sheen-width` | 30 % | — | полуширина полосы отлива (доля диагонали; было 18 %) |
| `--metal-hotspot-size` | 11rem | — | радиус горячей точки (rem — одинаков у широкой и высокой карточки). Заменил `--metal-glow-radius` |
| `--metal-glare-shift` / `--metal-blob-a-shift` / `--metal-blob-b-shift` / `--metal-smoke-shift` | 0.2 / 0.35 / −0.25 / −0.15 | — | параллакс: доля смещения указателя от центра, на которую сдвигается слой (знак — направление). Встречное свечение — полный ход против указателя |
| `--metal-rim-width` | 1.5px | — | толщина кольца-обводки (и `outline` в forced-colors). Ревью Кирилла 2026-11-11: сначала вдвое тоньше (2px → 1px), затем «чуть увеличь» — 1px → 1.5px |
| `--metal-rim-light` / `--metal-rim-mid` / `--metal-rim-dark` | oklch(0.95 0.03 236 / 95 %), лазурь / 30 %, oklch(0.12 0.06 268 / 80 %) | oklch(0.88 0.05 236 / 85 %), = светлой, почти чёрный / 85 % | градиент кольца 135°: светлое сверху слева, тёмное снизу справа — объём |
| `--metal-rim-glint` / `--metal-rim-glint-size` | `--primary-foreground` (непрозрачный) / 8rem | — | искра на кольце у указателя |
| `--metal-edge` | inset 1px сверху `--primary-foreground`/22 %, снизу глубокий синий/45 % | = светлой | внутренняя кромка поверхности |
| `--metal-shadow` | две тени глубокого синего 55 % / 30 % | чёрная 70 % + синий 50 % | мягкая синяя тень |
| `--metal-tilt-max` / `--metal-perspective` | 7deg / 56.25rem | — | верхний предел наклона по оси (у оригинала 12deg — для нас много) и перспектива обёртки = дистанция взгляда шейдера (900px, как `VIEW_DISTANCE` оригинала). Карточка поворачивается целиком; сглаживание — пружина в компоненте |
| `--metal-tilt-overshoot` | 0.25rem | — | предел выхода края за ячейку при наклоне (ревью Кирилла 2026-11-11: широкая карточка вылезала на панель шагов). Компонент от размера карточки подбирает углы по осям: сначала каждую отдельно, затем общий множитель для угла (обе оси сразу) — точная проекция четырёх углов при перспективе. Маленькая карточка наклоняется до `--metal-tilt-max`, широкая меньше (651 × 278 — ≈ 2.2° / 1.0°). Углы пишутся в `--metal-tilt-x` / `--metal-tilt-y` (CSS-наклон) и передаются шейдеру — совпадают |
| `--metal-gl-highlight` | oklch(0.96 0.03 236) | — | цвет света WebGL-поверхности (полоса, ореол, ядро, свет на фаске) — почти белый с лёгким холодным оттенком |
| `--metal-gl-shine` / `--metal-gl-halo` / `--metal-gl-hotspot` | 0.45 / 0.12 / 0.15 | — | непрозрачность света одного ключевого источника: диагональной полосы софтбокса, её широкого ореола и едва заметного ядра в середине полосы (ревью Кирилла 2026-11-11: вместо блика за курсором и отдельных зон — один понятный свет). Заменили `--metal-gl-glare`, `--metal-gl-glare-size`, `--metal-gl-rest-glare` |
| `--metal-gl-bevel` / `--metal-gl-rim` | 0.28125rem / 0.9 | — | ширина фаски-кромки (4.5px; у оригинала 3px). Ревью Кирилла 2026-11-11: сначала вдвое тоньше (0.375rem → 0.1875rem), затем «чуть увеличь» — в 1.5 раза, 0.1875rem → 0.28125rem. Сила света на ней сверху слева; снизу справа фаска темнеет |
| `--metal-gl-rough` | 0.15 | — | шлифовка: слабая горизонтальная «щётка» (у оригинала 0.3). Рябь (`--metal-gl-warp`) убрана — делала свет хаотичным |
| `--metal-gl-contrast` | 4.75 | — | целевой контраст белого текста: потолок яркости поверхности = (L(`--primary-foreground`) + 0.05) / 4.75 − 0.05, запас над 4.5 на сглаживание и дизеринг. Ограничивает непрозрачность бликов (мягкое колено на 60 % допустимой), а не цвет; без зависимости от положения — без локальных затемнений |
| `--folder-back` | oklch(0.8 0.09 264) | oklch(0.74 0.11 262) | задняя стенка папки-анимации над кнопкой отправки на активной синей панели (решение Кирилла 2026-11-12). Тон синего пресета, заметно светлее `--primary`, темнее передней стенки. Непрозрачный: половина папки выступает за верх панели над фоном страницы. На `--primary` 3.6 / 3.8:1, на фоне страницы 1.9 / 8.5:1 (светлая / тёмная). Классы `bg-folder-back`, `fill-folder-back` |
| `--folder-front` | oklch(0.93 0.035 264) | oklch(0.87 0.055 262) | передняя стенка — между `--status-received-muted` и `--folder-back`; на `--primary` 5.5 / 6:1. Классы `bg-folder-front`, `fill-folder-front` |
| `--folder-paper` | oklch(0.985 0.006 264) | oklch(0.97 0.014 254.604) = `--primary-foreground` | листы без текста, почти белые в обеих темах (в тёмной не темнеют); на `--primary` 6.5 / 8.1:1. Классы `bg-folder-paper`, `fill-folder-paper`. Папка декоративная (`aria-hidden`), пары в `check:contrast` не входят |
| `--primary-inverse` / `--primary-inverse-foreground` | oklch(1 0 0) / oklch(0.148 0.004 228.8) | = светлой (в `.dark` не переобъявлены) | инверсная кнопка на синей панели («Send for review», решения Кирилла 2026-11-12): чисто белая непрозрачная заливка вместо голубоватого `--primary-foreground`, текст почти чёрный — значение `--foreground` светлой темы, одинаковое в обеих темах («шрифт кнопки Send for review сделай чёрным»). Классы `bg-primary-inverse text-primary-inverse-foreground`. Пары в `check:contrast` (обязательные): текст на заливке ≥ 4.5, заливка на `--primary` и на `--metal-deep` ≥ 3 |
| `--mask-solid` | oklch(0 0 0) | — | непрозрачный цвет для `mask-image` (маска берёт только альфу); нужен, потому что Stylelint запрещает именованные и сырые цвета вне `tokens.css` |
| `--glass-sky-1` … `--glass-sky-6` | rgb(3 5 10), rgb(5 9 19), rgb(13 27 59), rgb(32 63 124), rgb(68 118 179), rgb(134 179 219) | = светлой (в `.dark` не переобъявлены) | небо стеклянной поверхности `GlassBackdrop` (решение Кирилла 2026-11-30): палитра хэдера tadum.sa (фоновая текстура шейдера сайта, значения rgb сайта как есть), вертикальный градиент сверху вниз со стопами 22/40/57/74/89/100 %. Не выведены из пресета: это бренд-палитра сайта Tadum, совпадение с ним — требование Кирилла |
| `--glass-cobalt` · `--glass-cobalt-2` · `-3` · `-4` · `--glass-cobalt-edge` | rgb(46 81 228) · rgb(43 77 216) · rgb(38 73 192) · rgb(32 67 163) · rgb(29 60 134) | = светлой | пятно кобальта у левого нижнего края — стопы эллипса makeBackdrop() прототипа как есть (0/22/44/66/84 %; с 2026-12-01; до этого — два одинаковых пятна cobalt/cobalt-edge у обоих краёв, решение 2026-11-30) |
| `--glass-ice` · `--glass-ice-2` · `-3` · `-4` · `--glass-ice-edge` | rgb(127 187 237) · rgb(119 180 237) · rgb(105 166 231) · rgb(92 149 218) · rgb(83 136 205) | = светлой | светлое голубое пятно льда у правого нижнего края — стопы эллипса прототипа как есть (0/24/46/67/85 %); возвращено 2026-12-01 (Кирилл: «общий градиент … как в архивном файле WebGL»), 2026-11-30 было заменено кобальтом. `--glass-ice` — также второй цвет лучей `RaysCard` (`--rays-brand-2`) |
| `--glass-glow` | rgb(240 250 255) | = светлой | белое свечение под нижним краем по центру |
| `--glass-orb-ground` / `--glass-orb-pigment` / `--glass-orb-ink` | rgb(191 193 236) / rgb(19 27 147) / rgb(2 3 17) | = светлой (в `.dark` не переобъявлены) | сфера рифлёного стекла `GlassBackdrop` (2026-12-01, прототип Кирилла «tadum-fluted-background», материал «Кобальт» — палитра 0, доли 0…1 переведены в rgb): светлая сиреневая кромка и дымка, освещённый кобальт, почти чёрная тень. Не выведены из пресета — материал прототипа, как небо |
| `--glass-orb-highlight` | rgb(255 254 252) | = светлой | тёплый белый блика-«софтбокса» и ленты на макушке сферы (в шейдере приглушён ради текста: 0.5 на широкой карточке, 0.3 на узкой, §4a) |
| `--glass-flute-glow` | rgb(179 207 255) | = светлой | голубое свечение рёбер рифлёного стекла (в прототипе — константа шейдера 0.70, 0.81, 1.0) |
| `--on-glass` / `--on-glass-muted` | oklch(1 0 0) / oklch(1 0 0 / 75 %) | = светлой | текст на стекле: основной белый и вторичный белый 75 %. Классы `text-on-glass`, `text-on-glass-muted`. Белый ≥ 4.5 при яркости фона ≤ 0.183, белый 75 % — при ≤ 0.109. Замер по кадрам — §4a «Стеклянная поверхность» |
| `--rays-surface` / `--rays-surface-overdue` | oklch(0.16 0.035 265) / oklch(0.17 0.035 37) | = светлой (в `.dark` не переобъявлены) | поверхность `RaysCard` (2026-11-30, «активный платёж тёмный с шейдером»): почти чёрный с синевой — тон `--primary` пресета (265), светлота между `--glass-sky-2` и `--glass-sky-3`; overdue — тот же почти чёрный в тоне `--spotlight-overdue` (37) |
| `--rays-brand-1` / `--rays-brand-2` | `var(--glass-cobalt)` / `var(--glass-ice)` | = светлой | цвета лучей brand («наши оттенки синего», как у `GlassBackdrop`): пропс `colors` шейдера и статичных CSS-лучей |
| `--rays-overdue-1` / `--rays-overdue-2` | `var(--spotlight-overdue)` / oklch(0.72 0.16 45) | = светлой | лучи просроченного платежа: кирпично-красный `--spotlight-overdue` и светлый красно-оранжевый тона `--status-rejected` (45) |
| `--rays-border` / `--rays-blur` | oklch(1 0 0 / 8 %) / 0.75rem | = светлой | лёгкий бордер карточки; размытие статичных CSS-лучей. Тени у `RaysCard` нет (Кирилл 2026-11-30: «убери тень у карточки активного платежа»; `--rays-shadow` удалён) |
| `--rays-mask-bottom` / `-bottom-start` / `-bottom-end` | 50 % / 58 % / 72 % | = светлой | маска слоя шейдера `RaysCard` к низу (сумма, кнопка): до 58 % высоты лучи видны полностью, к 72 % и ниже — на 50 %. Подложки сверху нет: скрим верхней строки (`--rays-scrim-top*`, `--rays-scrim-side*`, `::after`) удалён по правке Кирилла 2026-11-30 «убрать тёмную прозрачную подложку сверху карточки» |
| `--on-rays` / `--on-rays-muted` | oklch(1 0 0) / oklch(1 0 0 / 75 %) | = светлой | текст на `RaysCard`: классы `text-on-rays`, `text-on-rays-muted` (и `bg-on-rays/15` — круглая подложка иконки) |

Фокус внутри `MetalCard` (a11y-ревью TD-002, WCAG 1.4.11 / 2.4.7): кольцо пресета `ring-ring/50` на синем металле почти не видно. В утилите `metal-card` (`globals.css`) любому потомку с `:focus-visible` — `outline-2 outline-offset-2 outline-solid outline-primary-foreground`; селектор `.metal-card :focus-visible` сильнее `outline-none` кнопки пресета, классы в коде не нужны. Соседний цвет обводки — поверхность карточки: пары `--primary-foreground` к `--metal-deep`, `--metal-mid`, `--metal-steel` и к ним под `--metal-glare` в `check:contrast` (обязательные, ≥ 3; худшее 5.05 — светлая, `--metal-mid` под бликом). История `MetalCard/FocusedButton`. Новых токенов нет.

Сопоставление со статусами: документы `needed`→`pending`, `uploaded`→ зелёная палитра `approved` (решение Кирилла 2026-11-10; от `accepted` отличается иконкой `RiCheckLine`), `needs a new file`→`rejected`, `accepted`→`approved`; шкала и чек-лист: `needs_attention`/`failed` = `rejected`; `supplier_view`: `applied`/`collecting_docs`→`pending`, `under_review`→`received`, `approved`/`first_purchase`→`approved`, `closed` → нейтральный `muted` (не `rejected`). Компонент — `StatusBadge` (иконка + текст + цвет).

Классы Tailwind: `bg-whatsapp`, `text-whatsapp-foreground`, `bg-status-pending-muted`, `text-status-received`, `bg-limit-fill`, `shadow-sm`, `shadow-inset`, `duration-base`, `ease-standard`, `duration-bounce`, `ease-bounce`, `animate-pulse-ring`, `text-fade-end`, `font-wordmark`, `bg-folder-back` / `bg-folder-front` / `bg-folder-paper` (и `fill-*`) и т. д.

**`BorderBeam` удалён 2026-11-12** (решение Кирилла: панель отправки в состоянии «всё готово» перекрашивается в `bg-primary` с папкой-анимацией, бегущий блик не нужен). Удалены `border-beam.tsx`, утилиты `border-beam`, `border-beam-edge`, `border-beam-glow`, `@property --beam-p`, `@keyframes border-beam`, токены `--motion-beam*`, `--beam-*`, `--mask-faint`, история `shared/ui/Motion/BorderBeam`.

**Пульсирующая точка `PulseDot`** (2026-11-11): точка `size-2` цвета статуса и кольцо того же цвета (`animate-pulse-ring`, `@keyframes pulse-ring`): кольцо стартует с прозрачностью 0.45 и масштабом 1, за `--motion-pulse` вырастает до 2.75 и гаснет до 0, затем пауза `--motion-pulse-rest`. При reduced-motion кольца нет. История — `shared/ui/Motion/PulseDot`.

**Панель «всё готово» — сплошной `bg-metal-deep`** (Кирилл, 2026-11-12: «убери градиент совсем из нижнего блока, оставь только глубокий синий»): фон панели отправки в состоянии «всё готово» — сплошной `--metal-deep` (утилита `bg-metal-deep` из `@theme`, `--color-metal-deep`), без градиента и блика; прежняя `@utility bg-metal-surface` удалена. Новых токенов нет. Текст — `text-primary-foreground`, кнопка — `bg-primary-inverse text-primary-inverse-foreground`. Пары в `check:contrast` (обязательные, обе темы): `--primary-foreground` на `--metal-deep` ≥ 4.5, `--primary-inverse` на `--metal-deep` ≥ 3 (1.4.11).

**Затухание строки `text-fade-end`** (`@utility` в `globals.css`, 2026-11-11): `white-space: nowrap; overflow: hidden` и `mask-image` — последние `--text-fade-length` уходят в прозрачность к концу строки: справа в LTR, слева в RTL (`:dir(rtl)`). Заменяет многоточие `truncate` там, где обрезка должна быть мягкой (имя компании в кнопке аккаунта сайдбара). Элементу нужна ширина контейнера (блок, grid-элемент, flex-элемент с `min-w-0`): у элемента шириной по тексту зона затухания ляжет на сам короткий текст. Полный текст — в доступном имени или подсказке, если обрезка скрывает смысл. История — `shared/ui/TextFade/FadeEnd` (play: переполнение без переноса; в EN маска `to right`, в AR — `to left`).

**Исправление 2026-11-10:** утилиты `duration-*` в Tailwind v4 берут значения из пространства `--transition-duration-*`. В `@theme` было `--duration-fast/base/slow`, поэтому `duration-fast`, `duration-base`, `duration-slow` не генерировались, и элементы шли с 150 ms по умолчанию. Теперь сопоставление — `--transition-duration-{fast,base,slow,bounce}: var(--motion-*)`; существующие вызовы получили задуманные длительности.

**Полоса прокрутки `scrollbar-none` / `scrollbar-thin`** (`@utility` в `globals.css`, 2026-11-29, TD-002 / D-105): `scrollbar-none` прячет полосу у горизонтальных scroll-snap-лент (слайдер лимитов, карточки покупок; прокрутка касанием, колёсиком/тачпадом и с клавиатуры — контейнер фокусируемый), `scrollbar-thin` — тонкая полоса `--border` на прозрачном треке; рекомендуемая связка `scrollbar-none md:scrollbar-thin` (на десктопе мышь без тачпада видит, что ленту можно прокрутить).

**Раскрытие по высоте** (`@utility` в `globals.css`, 2026-11-10, липкая панель отправки): `grid-rows-collapsed` (`grid-template-rows: 0fr`), `grid-rows-expanded` (`1fr`), `transition-grid-rows` (`transition-property: grid-template-rows`; длительность и кривая — `--tw-duration`/`--tw-ease` с откатом на значения по умолчанию Tailwind, как у встроенных `transition-*`, поэтому работают `duration-bounce ease-bounce`). Разметка: `grid grid-rows-collapsed|expanded transition-grid-rows duration-bounce ease-bounce` на обёртке, `min-h-0 overflow-hidden` на единственном дочернем элементе. Заменяют произвольные `grid-rows-[0fr]` и `transition-[grid-template-rows]`, запрещённые ESLint. При reduced-motion `--motion-bounce` = 0ms, раскрытие мгновенное.

## 4. Контраст (WCAG 2.2 AA)

`pnpm check:contrast` (`scripts/check-contrast.mjs`) считает контраст по токенам `tokens.css` в обеих темах. Результат на 2026-11-05 — **все пары Tadum проходят**, кроме принятого исключения WhatsApp (с 2026-11-06):

| Пара | Светлая | Тёмная |
| :--- | ---: | ---: |
| статус на своём `-muted` (бейдж), мин. по 4 статусам | 5.70 | 6.85 |
| `-foreground` на заливке статуса, мин. | 6.12 | 9.83 |
| статус на `--background` / `--card`, мин. | 6.40 | 8.66 |
| `--limit-fill` против `--limit-track` (нужно ≥ 3) | 5.48 | 3.98 |
| `Progress tone="inverse"`: `--primary-foreground` против дорожки `--primary-foreground/25` (нужно ≥ 3), мин. по `--primary`, `--metal-deep`/`-mid`/`-steel` и `-mid`/`-steel` под `--metal-glare` | 3.19 | 3.30 |
| `--whatsapp-foreground` на `--whatsapp` (белый; с 2026-11-11 = `--status-done`, было 3.01 и 1.98) | 3.67 | 3.67 |

Пара WhatsApp не проходит AA (нужно 4.5) и **принята как исключение** решением Кирилла 2026-11-06: белый текст — фирменный вид кнопки WhatsApp. Это осознанное отступление от A-019 только для этой пары; другие пары правило по-прежнему не ослабляют. Зелёный 2026-11-11 — баланс по просьбе Кирилла «темнее, но не слишком»: 3.0:1 при узнаваемом зелёном бренда. Сама заливка против светлого фона — 3.01:1, против тёмного фона и карточки — 6.54 и 5.76:1: граница кнопки не несёт смысла (у кнопки есть текст и иконка), 1.4.11 не требуется.

Дополнительно истории Storybook проверяются axe (`@storybook/addon-a11y`, режим `error`) в тестах `pnpm test:stories`.

### Замечания к пресету — приняты как есть

**Решение Кирилла (2026-11-05): контраст не менять нигде** — ни в пресете, ни в токенах Tadum, ни в компонентах. Значения ниже зафиксированы как известные и не считаются задачей. Скрипт и axe нашли места, где сам пресет не дотягивает до AA:

| Где | Контраст | Нужно | Статус |
| :--- | ---: | ---: | :--- |
| `--muted-foreground` на `--muted` (светлая) | 4.15 | 4.5 | принято, не менять |
| `--ring` на `--background` (светлая; фокус-рамка, к тому же `outline-ring/50`) | 2.44 | 3 | принято, не менять |
| `Button variant="destructive"` (красный текст на `destructive/10`) | 4.0 | 4.5 | принято, не менять |
| `AlertDescription` в `Alert variant="destructive"` | 4.49 | 4.5 | принято, не менять |

Истории `Button/Destructive` и `Alert/Destructive` помечены `a11y: { test: 'todo' }`: замечание видно в Storybook, тесты не падают. Остальное в пресете проходит AA. Агенты не правят контраст без нового решения Кирилла.

## 4a. Компоненты кабинета (2026-11-06)

Каркас кабинета — блок shadcn `sidebar-08` (`variant="inset"`: фон `--sidebar`, контент в контейнере с обводкой; на мобильных — Sheet по кнопке). Блок и виджет собирает `src/widgets/cabinet-shell`; в `shared/ui` — только примитивы. Токены `--sidebar*` пресета уже были, не менялись (A-019). Иконки пунктов — 20 px, как в выпадающих меню (Кирилл 2026-11-06).

**Sidebar** (`sidebar.tsx`), адаптация Tadum:

| Что | Как |
| :--- | :--- |
| Cookie `sidebar_state` | Запись убрана (D-072: хранилище только через `storage.ts`). Сохранение — у владельца: контролируемые `open` / `onOpenChange` у `SidebarProvider` (история `ControlledOpen`) |
| Сторона | `Sidebar side` — `"start"` по умолчанию (`"end"`, `"left"`, `"right"` — тоже). Физическая сторона вычисляется из `Direction.useDirection()` Radix: в RTL справа, в LTR слева; мобильный Sheet — с той же стороны и с `dir` направления. Подсказки свёрнутого меню (`SidebarMenuButton tooltip`) — со стороны end. Внутри компонента классы `left-/right-` осознанно физические (сторона уже физическая) — с `eslint-disable` и причиной |
| `SidebarRail` | Классы CLI смешивали физические и `rtl:`-инверсии — для правого сайдбара в RTL полоса вставала не туда; приведены к физическим по `data-side` |
| Строки | Нет хардкода: `Sidebar mobileTitle` (обязателен) и `mobileDescription` (необязателен; без него у Sheet нет `aria-describedby`), `SidebarTrigger aria-label` (обязателен; `children` заменяют иконку), `SidebarRail aria-label` (обязателен, дублируется в `title`) |
| Иконка | Триггер — `Icon` с `RiSideBarLine`; иконка добавлена в `mirroredIcons` (показывает сторону панели) |
| Тень `SidebarInset` | Для `inset` — `md:peer-data-[variant=inset]:shadow-inset` (токен `--elevation-inset`, как `shadow-sm` в shadcn `sidebar-08`), одинаковая в обеих темах; остальные `shadow-sm` в `sidebar.tsx` не менялись (решение Кирилла 2026-11-06) |
| Ограничение | Отступ `SidebarInset` для `inset` рассчитан на сайдбар со стороны start (`ms-0`), как в пресете |

**Breadcrumb** (`breadcrumb.tsx`): `aria-label` у `Breadcrumb` обязателен (строка из i18n); разделитель-шеврон — через `Icon` (зеркалится в RTL); у `BreadcrumbEllipsis` убран `sr-only` «More» (элемент `aria-hidden`, доступное имя даёт кнопка-обёртка).

**Button** — вариант `whatsapp` (`bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp/90`), фокус и размеры — общие пресета. Текст белый, контраст 3.01:1 (с 2026-11-11) — исключение из AA по решению Кирилла 2026-11-06 (§4). Использование: `<Button variant="whatsapp" asChild><a …><Icon icon={RiWhatsappFill} />…</a></Button>`. Повторный `shadcn add button` покажет этот вариант как отличие — не перезаписывать.

**Wordmark** — вариант `variant="dot"` (решение Кирилла 2026-11-06, логотип сайдбара): «tadum» строчными, Geist bold (700), в конце точка `text-primary dark:text-muted-foreground`. Строчные — через CSS `lowercase`, поэтому доступный текст остаётся «Tadum»; точка `aria-hidden`. Вид по умолчанию (D-052, экраны входа) не изменён. Цвет точки в тёмной теме (решение Кирилла 2026-11-06): `--primary` на `--sidebar` давал 1.96:1 — точка почти не видна, поэтому в `.dark` она светло-серая, существующий токен пресета `--muted-foreground` (новый токен не вводился): ≈7.1:1 к `--sidebar` и 8.07:1 к `--background` (`pnpm run check:contrast`). `--sidebar-foreground` не выбран — он почти белый, как само слово, и точка не читалась бы отдельным акцентом. Точка декоративная, AA для неё не требуется, но запас есть.

**ThemeToggleIcon** (`icon/theme-toggle-icon.tsx`, решение Кирилла 2026-11-06) — иконка кнопки темы, как `ModeSwitcher` на ui.shadcn.com: Tabler Icons `brightness` (MIT) — круг и половина со штриховкой. В Remix Icon такой нет; компонент имеет тип `RemixiconComponentType`, поэтому рисуется через `<Icon icon={ThemeToggleIcon} />`. Нейтральная, в `mirroredIcons` не входит.

**Скругления** — значения пресета (решение Кирилла 2026-11-06, правки радиусов откатаны), кроме двух решений Кирилла 2026-11-09:

| Что | Радиус | Где |
| :--- | :--- | :--- |
| Все кнопки портала | `rounded-lg` (= `--radius`), как кнопка «Email» блока помощи; вместо пилюли пресета `rounded-4xl` | база `buttonVariants` в `button.tsx` — единый для всех `size` (включая `xs`, `icon-*`) и вариантов; `AlertDialogAction`/`AlertDialogCancel` и крестики окон берут его через `Button`/`buttonVariants` |
| Модальные окна | `rounded-xl`, как строки-карточки документов | `DialogContent`, `AlertDialogContent`, `DrawerContent` (`before:rounded-xl`); `ResponsiveDialog` своего радиуса не задаёт и наследует их. `Sheet`, `Popover`, `DropdownMenu` — по пресету |

Повторный `shadcn add button|dialog|alert-dialog|drawer` покажет эти радиусы как отличие — не перезаписывать.

**Тени и курсор выпадающих списков** (решения Кирилла 2026-11-09, действуют всегда):

- Тосты (`sonner.tsx`, `toastOptions.classNames.toast`) используют тень выпадающих списков — `shadow-2xl ring-1 ring-foreground/5 dark:ring-foreground/10`, как `DropdownMenuContent`. Собственные тень и граница 1px sonner сняты (`shadow-2xl!`, `border-0!` перебивают селектор `[data-sonner-toast][data-styled]`); фокус клавиатуры — `focus-visible:ring-[3px] ring-ring/50`. Новых токенов нет.
- У всех пунктов выпадающих списков кабинета курсор `cursor-pointer` (`DropdownMenuItem`, `CheckboxItem`, `RadioItem`, `SubTrigger`; у неактивных остаётся `pointer-events-none`). Новые меню с пунктами (`select`, `command`, `context-menu`) при установке получают то же.

Повторный `shadcn add dropdown-menu|sonner` покажет это как отличие — не перезаписывать.

Истории: `shared/ui/Sidebar` (`Expanded`, `Collapsed`, `ControlledOpen`, `Mobile`), `shared/ui/Breadcrumb` (`Default`, `WithEllipsis`), `Button/Whatsapp`, `Wordmark/Dot`, `Icon/ThemeToggle` — в матрице AR/EN × light/dark с axe; play-тесты проверяют сторону сайдбара и Sheet по направлению, отсутствие cookie, `onOpenChange`, зеркалирование шеврона и доступный текст словесного знака.

### Экран «Ваши документы» (2026-11-09)

`pnpm dlx shadcn@4.23.0 add item collapsible empty field drawer spinner alert-dialog label` — новые `item`, `collapsible`, `empty`, `field`, `label` (нужен `field`), `drawer` (зависимость `vaul` 1.1.2), `spinner`, `alert-dialog`. Перезапись `button.tsx` и `separator.tsx` CLI предложил и получил отказ. Классы пресета новых файлов внесены в список `SHADCN_GENERATED` в `eslint.config.js` (как у остальных файлов CLI). Новых токенов нет. Адаптация:

| Компонент | Что |
| :--- | :--- |
| `cva` в `item`, `empty`, `field` | `/* @__PURE__ */` |
| `Drawer` | `vaul-drawer-direction` — физическая сторона: CLI превратил `left-0`/`right-0` в `start-0`/`end-0` (в RTL левый Drawer встал бы справа) — возвращены физические с `eslint-disable` и причиной. `DrawerContent dir` — из `Direction.useDirection()` (портал вне дерева). Ручка `w-[100px]` → `w-25` (шкала), `aria-hidden` |
| `Spinner` | `aria-label` обязателен (без хардкода «Loading»); `role="status"` — на обёртке `span`, иконка — через `Icon` (декоративная) |
| `Item`, `Empty`, `Field`, `Label`, `Collapsible`, `AlertDialog` | Без изменений: строк и физических классов нет |

**ResponsiveDialog** (`responsive-dialog.tsx`, проектный, по образцу shadcn `drawer-dialog`): меньше `md` (`useIsMobile`) — `Drawer` снизу, иначе `Dialog`. Части: `ResponsiveDialog` (`open`, `defaultOpen`, `onOpenChange`), `ResponsiveDialogTrigger`, `ResponsiveDialogContent` (`closeLabel` обязателен, `showCloseButton`, `dir`), `ResponsiveDialogHeader`, `ResponsiveDialogTitle`, `ResponsiveDialogDescription`, `ResponsiveDialogFooter`, `ResponsiveDialogClose`. Режим передаётся частям через контекст; `dir` контента — из Radix Direction; у контента `data-mode="drawer" | "dialog"`. Кнопка-крестик (`closeLabel`) — в обоих режимах, и в Drawer на телефоне (Кирилл 2026-11-09); история `ResponsiveDialog/Mobile` (viewport `mobile360`) проверяет режим `drawer` и видимость крестика. `Drawer` (vaul) подключается лениво — динамическим `import()` при первом монтировании корня на телефоне, ради бюджета первого чанка (D-054): у vaul побочный эффект при импорте (вставка CSS), и статический импорт или реэкспорт из `@/shared/ui` затягивал его в первый чанк (+15 kB gzip). Пока чанк грузится, корень — закрытый `Dialog` (триггер виден, окно не мигает), затем открывается `Drawer` с теми же `open`/`defaultOpen`; не загрузился — откат на `Dialog`. Поэтому `Drawer*` не экспортируются из `src/shared/ui/index.ts` — только `ResponsiveDialog*`; `DrawerPortal`/`DrawerOverlay` из `drawer.tsx` наружу не экспортируются.

`ResponsiveDialogContent size="tall"` (Кирилл 2026-11-09, просмотр примера документа): Drawer — от верхнего края (`max(1rem, safe-area-inset-top)`) до низа вместо `mt-24`/`max-h-[80vh]` пресета (классы под `data-size=tall` в `drawer.tsx`), Dialog — `flex flex-col max-h-9/10`; шапка фиксирована, `ResponsiveDialogBody` (`flex-1 min-h-0 overflow-y-auto`, в Drawer `px-4 pb-4`) растягивается и прокручивается. По умолчанию `size="default"` — прежнее поведение; история `ResponsiveDialog/Tall` (`mobile360`) проверяет высоту > 80% окна и прокрутку тела. Новых токенов нет.

Фокус в Drawer (a11y-ревью TD-002, WCAG 2.4.3): vaul 1.1.x по умолчанию (`autoFocus=false`) отменяет `onOpenAutoFocus` Radix Dialog, и фокус оставался на триггере под `aria-hidden`. `ResponsiveDialog` передаёт Drawer `autoFocus` (как `SideDrawer`): при открытии фокус — на первый фокусируемый элемент шторки, при закрытии Radix возвращает его на триггер. История `ResponsiveDialog/MobileFocus` (`mobile360`) проверяет фокус внутри шторки после открытия и возврат на триггер после Escape.

**SideDrawer** (`side-drawer.tsx`, проектный; Кирилл 2026-11-11 — панель «Ваши документы» на десктопе): боковая панель shadcn Drawer (vaul) от края inline-end — в LTR справа, в RTL слева. Один компонент без составных частей: `open`, `onOpenChange`, `title`, `description?` (без него нет `aria-describedby`), `closeLabel` (все строки — из i18n), `children` (тело), `className` (например, ширина), `dir?`. Физическая сторона (`direction` vaul, `side` Sheet) выводится из `Direction.useDirection()`; порталу передаётся явный `dir`. Ширина — `w-full`, на ≥ `sm` — `max-w-xl` (36rem), переопределяется `className`; высота — всё окно; шапка (заголовок, описание, `pe-12` под крестик) фиксирована, тело (`data-slot="side-drawer-body"`, `flex-1 min-h-0 overflow-y-auto`) прокручивается; крестик — ghost `icon-sm`, `RiCloseLine` через `Icon`, в углу top-end, как у `ResponsiveDialogContent`. vaul грузится лениво при монтировании — общий загрузчик `lazy-drawer.ts` (его же использует `ResponsiveDialog`); пока грузится или не загрузился — та же панель на `Sheet` с той же стороны (`data-mode="sheet" | "drawer"`). Открытая как Sheet панель остаётся Sheet до закрытия (содержимое не монтируется заново). Чтобы ширину задавал `className`, у `DrawerContent` и `SheetContent` появился проектный проп `customWidth`: с ним ширина пресета для боковых сторон (`w-3/4`, `sm:max-w-sm`) не применяется (иначе классы с `data-[…]` перебивали бы ширину по специфичности). Истории `shared/ui/SideDrawer` — `ArLight`, `EnLight`, `ArDark`, `EnDark` (портал: одна копия на историю, глобалы языка и темы; viewport `desktop1280`) и `OpensAsDrawer` (открытие после загрузки vaul): play проверяет край inline-end, `dir`, ширину ≤ 36rem, высоту окна, подпись крестика, прокрутку тела, `data-vaul-drawer-direction`; axe — без нарушений. Новых токенов нет.

**Progress** — исправлен RTL: заливка шла слева и в RTL. Сдвиг индикатора теперь по `Direction.useDirection()` (`translateX(+N%)` в RTL), заливка растёт от начала строки; `value` передаётся в Root (`aria-valuenow`). Play-тест `shared/ui/Progress/Partial`: при 30 % в AR заливка у правого края, в EN — у левого.

**Progress `tone`** (TD-002, полоса лимита на `MetalCard` главной клиента): проп `tone?: "default" | "inverse"`, по умолчанию `default` (дорожка `bg-muted`, индикатор `bg-primary` — как было). `inverse` — для синей поверхности (`MetalCard`, `bg-primary`): дорожка `bg-primary-foreground/25`, индикатор `bg-primary-foreground` — те же цвета, что у `SegmentedProgress` `inverse`. Корень получает `data-tone`. Направление заливки не менялось. Новых токенов нет. Пары в `check:contrast` (обязательные, обе темы): индикатор против дорожки /25 поверх `--primary`, `--metal-deep`, `--metal-mid`, `--metal-steel` и `--metal-mid`/`--metal-steel` под бликом `--metal-glare` — худшее 3.19 (светлая, под бликом). Для этого `check-contrast.mjs` научился накладывать слои поверхности (`on`) и модификатор прозрачности (`bgOpacity`). Запас небольшой: дорожку светлее /25 не делать, блик сильнее — пересчитать. Истории `shared/ui/Progress/Inverse` (на `bg-primary`, play: `data-tone` и различие цветов) и `InverseOnMetalCard`.

Истории: `Item`, `Collapsible`, `Empty`, `Field`, `Label`, `Spinner`, `Progress` — в матрице AR/EN × light/dark; `Drawer`, `AlertDialog`, `ResponsiveDialog` — порталы, как `Dialog`/`Sheet`, одна копия по глобалам тулбара, play проверяет `dir` контента.

### Экран документов клиента (2026-11-10)

Решения Кирилла 2026-11-10. Новые токены движения и свечения — §3. Контраст не менялся (A-019).

**Input** — размер через `cva` (`inputVariants`), проп `size`: `"default"` — прежний `h-9 px-3 py-1 text-base md:text-sm` (существующие вызовы не меняются), `"lg"` — 48 px: `h-12 px-4 py-2 text-base` (отступ и кегль как у `Button size="lg"`). Нативный атрибут `size` (ширина в символах) исключён из пропсов — как у `Button`; в проекте он не использовался. На элементе — `data-size`. Повторный `shadcn add input` покажет это как отличие — не перезаписывать. Истории `Input/Large`, `Input/Sizes`; истории `Input` переведены в матрицу AR/EN × light/dark.

**SpeechBubble** — удалён 2026-11-11: облачка подсказок Кирилл заменил; в строках документов с ошибкой вместо иконки предупреждения — `PulseDot` (§3).

### Обводка панели отправки, точка ошибки, затухание строки (2026-11-11)

Решения Кирилла 2026-11-11. Токены — §3, контраст пресета не менялся (A-019).

**BorderBeam** — удалён 2026-11-12 (§3).

**PulseDot** (`pulse-dot.tsx`, проектный): пропсы `tone?: "rejected" | "destructive"` (`rejected` по умолчанию — `bg-status-rejected`, тёплый «нужен новый файл»; `destructive` — `bg-destructive`, красный error: предупреждения автоматической проверки файла, точка в цвет текста `text-destructive`, как `FieldError`, решение Кирилла 2026-11-12), `className?`. Обёртка `relative inline-flex size-2` — размером с точку, кольцо `absolute inset-0` растёт за её пределы (до ≈ 22 px), обёртка его не обрезает. Центрирует потребитель: `flex items-center justify-center` в колонке иконки (`ItemMedia variant="icon"` — без фиксированного размера, по содержимому) или в колонке `size-10` под плиткой файла; предки не должны иметь `overflow: hidden` ближе ≈ 7 px от точки. Декоративная (`aria-hidden`): статус ошибки несёт текст строки.

### Сегментированный прогресс и папка панели отправки (2026-11-12)

Решения Кирилла 2026-11-12. Токены папки — §3, контраст пресета не менялся (A-019).

**SegmentedProgress** (`segmented-progress.tsx`, проектный): ряд сегментов — по сегменту на документ и поле CR. Пропсы `segments: readonly boolean[]` (заполнен ли сегмент, по порядку от начала строки), `tone?: "default" | "inverse"`, `className?` и атрибуты `div` (подпись — `aria-label` или `aria-labelledby`, текст значения — `aria-valuetext`, задаёт потребитель). Корень — `role="progressbar"`, `aria-valuemin=0`, `aria-valuemax` = числу сегментов, `aria-valuenow` = числу заполненных. Сегменты `h-2 flex-1 rounded-full`, зазор `gap-1` (ниже `Progress` `h-3`); цвет — `transition-colors duration-slow ease-standard`. `default`: пустой `bg-muted`, заполненный `bg-primary`; `inverse` (на `bg-primary` панели): пустой `bg-primary-foreground/25`, заполненный `bg-primary-foreground`. RTL: только flex-порядок, физических свойств нет — в AR первый сегмент справа. Истории `shared/ui/SegmentedProgress/*` (Partial с play: ARIA и порядок в AR/EN; Empty, Full, Inverse, FolderTokens — образцы цветов папки на `bg-primary` и `bg-background`).

### Металлическая карточка MetalCard (2026-11-11)

Решение Кирилла 2026-11-11. С раунда 3 ревью (Кирилл подтвердил: WebGL — основная реализация) поверхность — **WebGL2-порт React Bits «Reflective Card»** (https://reactbits.dev, репозиторий DavidHDev/react-bits, автор David Haz; лицензия MIT + Commons Clause — по описанию проекта, сверить с LICENSE.md репозитория не удалось: сеть песочницы закрыта). Атрибуция — в шапке `metal-card-gl.ts`. Камера и видео не используются (песочница просмотрщика запрещает камеру): металл отражает процедурную «комнату» и софтбоксы. CSS-слои — запасной вариант. Токены `--metal-*` — §3, контраст пресета не менялся (A-019).

**WebGL-поверхность** (`metal-card-gl.ts`, ленивый модуль — в первый чанк не попадает; новых зависимостей нет, чистый WebGL2 как у оригинала). Из оригинала взяты плита с фаской, отражение через матрицу наклона, полосы с мягким краем (erf) и шлифовка; проходы CAPTURE/BLUR, видео и камера убраны. Свет (ревью Кирилла 2026-11-11: «блик — хаотичное пятно», «на широкой карточке два несвязанных света»): **один ключевой источник сверху слева**, неподвижный в пространстве комнаты. Его отражение — одна диагональная полоса софтбокса под −35° с мягкими краями (`--metal-gl-shine`), широкий ореол той же полосы (`--metal-gl-halo`, им же чуть светлеет металл) и едва заметное ядро в её середине (`--metal-gl-hotspot`). Всё считается по отражённому лучу, поэтому при наклоне полоса скользит по плите, как отражение неподвижной лампы; за курсором ничего не ходит. Геометрия — в долях половины короткой стороны: у широкой и высокой карточки полоса одной толщины, центр в покое привязан к верхнему левому углу. Убраны блик за указателем, рябь, вторичные полосы и «комната». Основа — синий металл: градиент 330° `--metal-deep → --metal-mid → --metal-steel`. Свет ложится экранным смешением (screen) к `--metal-gl-highlight` — чистый свет поверх синего, без серого сжатия. Яркость при screen растёт линейно с непрозрачностью, поэтому потолок из `--metal-gl-contrast` ограничивает непрозрачность света: она мягко (колено на 60 %) подходит к наибольшей допустимой для данной точки. Ограничение не зависит от положения текста — без локальных затемнений. Фаска согласована с тем же светом: светлая сверху слева, тёмная снизу справа. Предел физический: при фиксированной яркости добавленный свет снижает насыщенность синего, поэтому самая яркая часть полосы светло-голубая, а не белая. Цвета токенов читаются в рантайме (2D-canvas, любой синтаксис — oklch, color-mix) и перечитываются при смене класса или стиля `<html>` (тема). Пружина наклона и указателя — как у оригинала (жёсткость 120, демпфирование 16), Вступительной анимации нет. Указатель меряется по прямоугольнику статичного корня. `prefers-reduced-motion` и сенсорные экраны (`hover: none` / `pointer: coarse`) — без наклона, один статичный кадр с полосой в положении покоя (касание не обрабатывается). Нет WebGL2, шейдер не собрался, контекст потерян или модуль не загрузился — остаются CSS-слои (атрибут `data-gl` снят).

**MetalCard** (`metal-card.tsx`, проектный): пропсы `as?: "div" | "section" | "article" | "aside" | "li"` (по умолчанию `div`), `className?` и атрибуты HTML-элемента; свои `onPointerMove`/`onPointerLeave` вызываются. Скругление `rounded-2xl` (как у `Card`), отступ по умолчанию `p-6` — переопределяется `className`. Работает в любой пропорции: ширина и высота — от раскладки (например, вертикальная ≈ 1:1.2, растянутая сеткой).

Устройство (доработки по ревью Кирилла 2026-11-11, раунд 3): корень — **статичная обёртка**: держит место, содержимое и обработчики указателя и никогда не трансформируется. Раньше наклонялся сам элемент с обработчиком — у углов его область наведения сдвигалась, карточка дёргалась и «терялась». Первый прямой ребёнок — `canvas[data-slot=metal-card-gl]` (`aria-hidden`, под содержимым); карточка поворачивается целиком: CSS-слои, canvas и содержимое (все прямые дети) — на один угол с общей перспективой обёртки, `backface-visibility: hidden`, без масштаба и `translateZ` (в покое текст чёткий). Слои (`@utility metal-card` в `globals.css`; при `data-gl` фон `::before` снят, кромка, тень и кольцо остаются):

- `::before` — поверхность. Снизу вверх: основа `linear-gradient(330deg, --metal-deep, --metal-mid 50 %, --metal-steel)` (тёмный низ справа → светлый верх слева); две дымчатые тёмные зоны `--metal-smoke`/`--metal-smoke-soft` у нижнего края; пятна фона — встречное свечение `--metal-glow` (зеркально указателю), `--metal-blob-a` снизу слева и `--metal-blob-b` сверху справа; широкая мягкая полоса отлива `--metal-sheen` (115°, позиция — среднее координат указателя); большой рассеянный блик `--metal-glare` по верху; горячая точка `--metal-hotspot` у указателя; виньетка `--metal-vignette`. Блик, пятна и дым сдвигаются за указателем каждый на свою долю (`--metal-*-shift`, разные знаки) — параллакс слоёв друг относительно друга. `box-shadow` — `--metal-edge`, `--metal-shadow`.
- `::after` — кольцо толщиной `--metal-rim-width` (1.5px): маска `content-box` ⊕ `border-box` (`mask-composite: exclude`), фон — градиент `--metal-rim-light → --metal-rim-mid → --metal-rim-dark` и искра `--metal-rim-glint` у указателя. Скругление наследуется.
- Прямые дети (`.metal-card > *`) — canvas и содержимое: тот же `rotateX/rotateY`, что у слоёв; перспектива — свойство `perspective` обёртки (общая точка схода).
- `forced-colors: active` — слои скрыты, граница `outline` системным `CanvasText`.

Наведение: на `pointerenter`/`pointermove` (только `pointerType === "mouse"`, `hover: hover`, `pointer: fine`, без reduced-motion) модуль по прямоугольнику обёртки задаёт цели пружин наклона (−1…1, без мёртвой зоны — дрожание гасит пружина) и указателя; каждый кадр пишет `--metal-rx`/`--metal-ry` и `--metal-x`/`--metal-y` (0…100 %) — их читают CSS-слои (запасной вариант) и наклон. Переходов CSS нет. На `pointerleave` цели — 0 и положение покоя (30 % / 20 %). Наклон `rotateX(ry · --metal-tilt-x) rotateY(−rx · --metal-tilt-y)` — угол под указателем выходит к зрителю; пределы осей считаются от размера карточки (`--metal-tilt-overshoot`), перелёт пружины за ±1 в наклон не попадает. Масштаба и `translateZ` при наведении нет. Вне этих условий трансформаций нет, блики статичны. Наклон — по физической позиции указателя, одинаково в RTL и LTR.

Текст: `--primary-foreground` (класс по умолчанию у карточки) без прозрачности. WebGL-поверхность: общий потолок яркости; замер в Chromium (страница `/c/documents`, персона `client_offer_pending`, ar/en × light/dark, указатель в покое и в сетке 5 × 5 по карточке, максимум яркости фона под каждой строкой текста при скрытом тексте): худший контраст 4.68:1 (мелкий и крупный текст, обе темы; диапазон 4.68–4.69). Фаска и кольцо шире с 2026-11-11 (4.5px и 1.5px): свет фаски добавляется после потолка, но только в полосе шириной `--metal-gl-bevel` у края — внутри отступа `p-6` (1.5rem), под текст не попадает; формула потолка не менялась, поэтому замер под текстом остаётся в силе (≥ 4.68:1 > 4.5). CSS-слои (запасной вариант): сумма пиков всех светлых слоёв в одной точке дала бы < 4.5, но геометрически они не совпадают, поэтому худший контраст считается по геометрии (раунд 3): сетка 25 × 25 точек карточки × положения указателя с шагом 10 % × 4 пропорции (384 × 220, 640 × 300, 280 × 336, 360 × 200), градиенты в oklab, наложение в sRGB. Белый текст: светлая — 4.82:1, тёмная — 4.88:1; без затемняющих слоёв (дым, виньетка) — 4.72 / 4.65. Худшие точки — верхняя треть у полосы отлива под краем блика. Запас под большой блик дало защитное притемнение основы в светлой теме (`--metal-mid` на 15 % к `--metal-deep`, `--metal-steel` 0.45 → 0.4) и снижение горячей точки; пик блика ограничен 18 %. Прозрачность текста (`/80`) — только для крупного текста (≥ 3:1: 3.70 светлая, 3.76 тёмная). Искра кольца лежит на обводке — под текстом не бывает. Альфы и геометрию бликов не менять без пересчёта. Истории — `shared/ui/MetalCard`: подпись «Лимит», сумма, строка текста; `as="section"`; вертикальная `Tall` в сетке рядом с блоком; `Tilted` — наведение мышью у верхнего правого угла (play отправляет `pointermove`; проверяет знак наклона и трансформацию содержимого).

### Стеклянная поверхность GlassBackdrop и кнопка inverse (2026-11-30)

Решение Кирилла 2026-11-30: блок лимита на главной клиента — в большой карточке с фоном как у хэдера tadum.sa. Порт шейдера сайта отменён тем же днём в пользу **React Bits Pro «Prismatic Slats»** (`@reactbits-starter/prismatic-slats-tw`, лицензия React Bits Pro по ключу Кирилла; зависимости `three` 0.187.0, `@react-three/fiber` 9.8.2, dev — `@types/three`).

**Слои** (`glass-backdrop.tsx`, `@utility glass-backdrop` в `globals.css`): (1) небо — CSS-градиент из `--glass-*` с геометрией фоновой текстуры сайта (вертикаль 22…100 %, эллипсы: два одинаковых пятна кобальта 76 % × 49 % на 80 % высоты у обоих нижних краёв (2 % и 98 % ширины), белое свечение 105 % × 54 % под низом по центру; до 2026-11-30 у конца строки было пятно льда 78 % × 61 % на 88 %, свечение на 46 %); видно всегда — оно же запасной вариант без WebGL2, до загрузки three.js и при ошибке WebGL (граница ошибок снимает слой); (2) `PrismaticSlats` (`prismatic-slats.tsx`) с прозрачным фоном: швы и блики пластин стекла, без «жидкости» (`fluid={false}`, см. ниже); (3) содержимое. Слой WebGL — `React.lazy`, грузится только при WebGL2; из `index.ts` экспортируется только обёртка. Небо симметрично и в RTL не меняется; зеркалится наклон пластин (угол −10° вместо 10°). Корень — `overflow: hidden`, `isolation: isolate`, `rounded-2xl` классом корня (не в утилите): `className` перекрывает скругление через `cn`, например `rounded-4xl` (история `Rounded`); фокус потомков — сплошная белая обводка со смещением (`.glass-backdrop :focus-visible`); `forced-colors` — системная граница.

**Параметры стекла** (числа геометрии и движения — в компоненте, цвета — токены): наклон 10° от вертикали; ширина пластины ≈ 104 px на карточке шире 640 px и ≈ 80 px уже (как 169 px на 1440 px у сайта); преломление 4, аберрация 0.35, мягкость 0.55, волна 0.04 × 1.2, дрейф пластин 0.5, блик 0.35, скорость 0.6 (спокойнее оригинала). **Без «жидкости»** (решение Кирилла 2026-11-30 по превью главной: «убери анимацию всплесков на панелях бэкграунда»): пропс порта `fluid={false}` — нет ни всплесков автопилота, ни следов, симуляция жидкости не считается (`autoplay={false}`); прежний пропс `wanderBand` удалён. Анимация — только медленный дрейф пластин и лёгкая волна их краёв (без жидкости кадры идут, пока дрейф или волна не нулевые). На указатель не реагирует (`interactive={false}`, слушатели не вешаются). `prefers-reduced-motion` и `paused` — один статичный кадр (`frameloop="demand"`); вне экрана — `never` (IntersectionObserver компонента); скрытая вкладка — rAF стоит; `dpr` ≤ 1.5; потеря контекста — штатная обработка three.js. Изменения порта перечислены в шапке `prismatic-slats.tsx`.

**Контраст текста** (замер 2026-11-30 после отключения «жидкости»: Chromium + SwiftShader, 30 кадров через 1.5 с, текст скрыт, края 24 px отброшены, максимум яркости фона по зоне; зоны — доля высоты сверху). Широкая 896 × 300: 0…40 % — макс. яркость 0.011, белый 17.2:1, белый 75 % 10.1:1; 40…70 % — 0.28, белый 3.18:1, 75 % 2.47:1 (до 60 % — 0.099, белый 7.07:1, 75 % 4.80:1); 70…100 % — 0.74, белый 1.33:1, 75 % 1.24:1. Телефон 360 × 380: 0…40 % — 0.010, белый 17.4:1, 75 % 10.2:1; 40…70 % — 0.28, белый 3.19:1, 75 % 2.48:1 (до 60 % — 0.097, 7.16:1 и 4.85:1); 70…100 % — 0.74, 1.32:1 и 1.24:1. Слой стекла фон больше не осветляет: те же зоны у CSS-неба без WebGL дают те же максимумы (середина раньше доходила до 0.87 и 0.32 из-за всплесков). Граница белого 4.5:1 — ≈ 65 % высоты, белого 75 % — ≈ 60 %. Правило раскладки: **текст и полоса `Progress inverse` — в верхних ≈ 60 % карточки; ниже — только белая кнопка `inverse`** (свой непрозрачный фон, текст 19:1). Текст ниже без скрима не допускается. **Перезамер 2026-11-30 после замены льда кобальтом** (расчёт CSS-неба по пикселям, те же зоны и отступы 24 px; WebGL-слой фон не осветляет, прежний расчёт сходился с кадрами: 0.092 против 0.099 в зоне 40…60 %). Широкая 896 × 300 и телефон 360 × 380 одинаково: 0…40 % — макс. яркость 0.004, белый 19.3:1, белый 75 % 10.9:1; 40…60 % — 0.041, белый 11.5:1, 75 % 7.2:1; 40…70 % — 0.109, белый 6.6:1, 75 % 4.45:1; 70…100 % — 0.47 (широкая) / 0.53 (телефон), белый 2.0 / 1.8:1. Граница белого 4.5:1 — ≈ 81 % высоты, белого 75 % — ≈ 70 % (было 65 и 60 %): яркий лёд справа был худшей точкой середины. Правило раскладки «текст в верхних ≈ 60 %» не меняется — запас под блики пластин. Нижние углы: яркость слева и справа одинакова (0.235 широкая, 0.283 телефон; раньше справа 0.53…0.56). Пары неба в `check:contrast` (обязательные): `--on-glass`, `--on-glass-muted` на `--glass-sky-1…4` и краю кобальта (худшее 6.50); `Progress inverse` на `--glass-sky-1/3/4` (худшее 4.78 ≥ 3); `--primary-inverse` (кнопка и обводка фокуса) на `--glass-sky-1/3/4` и `--glass-cobalt` (худшее 6.15 ≥ 3). На самом светлом низе (свечение по центру) белая кнопка сливается с фоном по контуру (≈ 1.2…2:1): её опознаёт тёмный текст, но лучше держать кнопку у края, на кобальте (6.15:1) — с 2026-11-30 он у обоих нижних краёв.

**Кнопка `variant="inverse"`** (`button.tsx`): белая кнопка для тёмных поверхностей (`GlassBackdrop`, `bg-metal-deep`, `bg-primary`) на токенах `--primary-inverse` / `--primary-inverse-foreground`: наведение — заливка 85 %, `aria-expanded` — так же; фокус — `outline-2 outline-offset-2 outline-primary-inverse` вместо кольца пресета (на тёмном не видно). Заменяет ручные классы `bg-primary-inverse text-primary-inverse-foreground` в `submit-bar.tsx` (замену делает владелец виджета). История `Button/Inverse` (на `bg-metal-deep` и на `GlassBackdrop`).

Истории: `shared/ui/GlassBackdrop` — `Default` (play: небо одинаково в обеих темах и в ar/en — края симметричны, canvas появился при WebGL2), `Rounded` (`className="rounded-4xl"` перекрывает скругление по умолчанию), `Wide` (≈ 896 × 300), `Phone` (360 × 380), `ReducedMotion` (статичный кадр через `paused`). Бюджет: ленивый чанк three.js + r3f ≈ 248 КБ gzip, весь JS ≈ 677,5 КБ при подключении виджетом; лимит `size-limit` для всего JS поднят Кириллом до 690 КБ (первый чанк не меняется). В `01-nfr-locale-brand.md` §2.2 пока 430 КБ (D-103) — нужна запись в журнале решений через Drive.

### Рифлёное стекло со сферой — фон GlassBackdrop (2026-12-01)

Решение Кирилла 2026-12-01: WebGL-слой `GlassBackdrop` — шейдер его прототипа «tadum-fluted-background» (одна HTML-страница, чистый WebGL1) вместо React Bits Pro «Prismatic Slats»: неподвижная кобальтовая сфера в центре, поверх — медленно движущееся рифлёное стекло (преломление, дисперсия, рассеяние, блики рёбер, зерно). Описание выше (Prismatic Slats, «Параметры стекла», замер 2026-11-30) — история; CSS-небо, токены `--glass-sky-*`, `--glass-cobalt*`, `--glass-glow`, текст и кнопка `inverse` не менялись.

**Компонент** `fluted-glass.tsx` (`FlutedGlass`, только `React.lazy` из `glass-backdrop.tsx`, в `index.ts` не экспортируется; ≈ 4,7 КБ gzip, без библиотек). `prismatic-slats.tsx` и зависимость `@react-three/fiber` удалены; `three` остаётся для `RaysCard`. Без WebGL (`hasWebgl` в `gl-support.tsx`), до загрузки и при ошибке — CSS-небо (контекст с альфой: пока кадра нет, небо видно). Перенесено как есть: шейдеры, геометрия (единица — `min(w, h)` карточки; центр сферы `((w > h ? .522 : .512)·size.x, .515·size.y)`, радиус `min(.407·size.x, .365·size.y)·sphereSize`, шаг рифления `(w > h ? .079 : .060)` (с 2026-12-01 — в px, см. «Настройки»), глубина `refraction`), ход времени `t += dt·speed` (dt ≤ 0.06 с), dpr ≤ 1.5, предел 2.7 Мп. Фон-текстура (2D-canvas 512 × 512) — те же стопы и эллипсы, что у CSS-неба, из токенов; с 2026-12-01 ровно как `makeBackdrop()` прототипа, включая лёд справа (см. «Небо как в прототипе»). Не перенесены: панель «Оптика», пауза, полноэкранный режим, выбор материалов (только «Кобальт»), зум колесом и щипком, программный 2D-рендер. На указатель не реагирует: «рука» прототипа зафиксирована в (.48, .48). `prefers-reduced-motion` — один статичный кадр (t = 0); вне экрана (IntersectionObserver), в скрытой вкладке и при `paused` кадры не идут; `webglcontextlost`/`restored`. В RTL зеркалится только слой рифления (наклон рёбер `x + y·.115` → от правого края, ход рёбер, направление преломления и дисперсии); сфера и небо — нет. Canvas — внутри `aria-hidden` слоя.

**Настройки** (панель «Оптика») — пропсы `GlassBackdrop`: `refraction` «Преломление» 0…2.4, `sphereSize` «Размер сферы» 0.55…1.55, `speed` «Скорость движения» 0.15…2.4 — диапазоны прототипа, умолчание 1. **`fluteWidth` «Ширина рифления» — своя шкала** (правка Кирилла 2026-12-01: «ещё больше рифление — сделай примерно как сейчас на проде ширину панелей»; до этого 1.5, затем 1.85 по шкале прототипа): 100 % = ширина пластины `Prismatic Slats` на проде до 2026-12-01 — период рифления **104 px** на карточке шире 640 px и **80 px** уже (константы `REED_WIDE`/`REED_NARROW`/`NARROW` прежнего `glass-backdrop.tsx`); диапазон 0.25…1.5, умолчание 1. Шаг прототипа (0.079/0.060 от меньшей стороны) был бы ≈ 3.9 по старой шкале — за пределом её 1.85, поэтому шкала переопределена: подпись «Ширина рифления, 100 % = как на проде» понятнее, чем «385 %»; 25 % ≈ шаг прототипа при его 100 %. Смещение преломления, дисперсия и рассеяние в шейдере пропорциональны периоду (как в прототипе при движении ползунка). `sphereSpan` (px, необязательный) — ширина, которую перекрывает сфера. В Storybook (`shared/ui/GlassBackdrop`) — ползунки Controls (категория «Оптика») и поле «Ширина под сферой, px». В продукте — умолчания; контраст ниже измерен только для них. Сравнение с продом — скриншоты `prod-en-1280/360` и `after4-*` (рёбра совпадают по ширине).

**Положение и размер сферы.** Верхний край — на середине карточки (правка Кирилла 2026-12-01: «смести сферу и свет ниже»): центр по вертикали — `h/2 + радиус`, по горизонтали — как в прототипе; нижняя часть уходит за нижний край карточки. **Диаметр** (правка Кирилла 2026-12-01: «ещё больше сферу — на полторы панели больше ширины прогресс-бара»): `диаметр = (sphereSpan + 1.5 · ребро) · sphereSize`, где ребро — период рифления в px (104 / 80 × `fluteWidth`). `GlassBackdrop` про прогресс-бар не знает: `LimitOverview` сообщает ширину ряда с полосой (`onTrackWidth`, ResizeObserver), `ClientHome` передаёт её в `sphereSpan`; история `LimitOverview` делает так же. Без `sphereSpan` — геометрия прототипа: `base = min(.407·size.x, .365·size.y)`, на широкой карточке `max(base, .185·size.x)` (диаметр ≥ 37 % ширины). Замер на `client_repaying`: 360 px — карточка 328, полоса 280, ребро 80, сфера 400 px (122 % ширины — ожидаемо); 768 px — карточка 472, полоса 408, ребро 80, сфера 528 px (112 %); 1280 и 1440 px — карточка 984 / 1144, полоса 448 (`max-w-md`), ребро 104, сфера 604 px (61 % / 53 % ширины). Свет сферы (блик, лента, кромка, дымка) считается от её центра и радиуса. Зона, где гаснет вертикальный сдвиг преломления (`smoothstep(.46, .84, uv.y)`), сдвинута вместе со сферой (`uDrop`); свечение рёбер у тёмного верха (`sky`) — свет неба, не сдвигается.

**Небо как в прототипе** (Кирилл 2026-12-01: «общий градиент за исключением сферы сделай таким же, как и в архивном файле WebGL»): фон-текстура и CSS-небо `@utility glass-backdrop` — ровно `makeBackdrop()`: вертикаль `--glass-sky-1…6` (22/40/57/74/89/100 %), кобальт 76 % × 49 % на (2 %, 80 %) со стопами `--glass-cobalt…-edge`, лёд 78 % × 61 % на (96 %, 88 %) со стопами `--glass-ice…-edge`, свечение `--glass-glow` 105 % × 54 % на (46 %, 118 %); прозрачности стопов — как в прототипе. Небо в RTL не зеркалится. Свечение рёбер (`--glass-flute-glow`, ≈ 0.70/0.81/1.0) и прочий свет стекла — как в прототипе.

**Читабельность.** Замер 2026-12-01 (первый вариант, сфера в центре — под суммой `text-5xl` и «Доступно»; перезамер после опускания сферы — ниже): `pnpm build` + `pnpm preview`, Chromium + SwiftShader, `?persona=client_repaying`, en/ar × 360/768/1280/1440 px (карточка 328 × 358 … 1144 × 342), текст скрыт, 16 моментов анимации t = 0…37.5 с через 2.5 с, по прямоугольникам каждой строки текста — контраст каждого пикселя фона с белым или белым 75 % (поверх фона), берётся 2-й процентиль (худшие 2 %) и худший момент. Тема не влияет (поверхность одинакова). Порог: 4.5 (мелкий), 3 (сумма 48 px).

| Элемент (порог) | Прототип как есть: худший по ширинам en / ar | После адаптации: en 360 · 768 · 1280 · 1440 | ar 360 · 768 · 1280 · 1440 |
| --- | --- | --- | --- |
| Сумма 48 px, белый (3) | 1.30 / 1.33 — не проходит везде | 4.93 · 5.17 · 5.17 · 5.15 | 5.02 · 5.14 · 5.14 · 5.14 |
| «Доступно» 16 px, белый (4.5) | 1.54 / 1.44 — не проходит с 768 px | 11.19 · 5.14 · 4.90 · 4.92 | 8.23 · 4.86 · 5.71 · 6.57 |
| Валюта у суммы 14 px, белый (4.5) | 2.38 / — (en, у края блика) | 7.50 · 6.91 · 7.83 · 9.33 | ≥ 10.6 (валюта слева от числа, вне сферы) |
| «Одобрено» белый 75 % (4.5) | 7.43 / 4.45 (ar 360, светлая кромка справа) | 9.12 · 7.43 · 7.91 · 7.93 | 5.14 · 5.70 · 7.84 · 6.96 |
| «Использовано N %» белый 75 % (4.5) | 4.54 (en 360) / 7.17 | 5.26 · 7.23 · 7.61 · 7.75 | 7.80 · 7.17 · 7.62 · 7.74 |
| Суммы «Одобрено» / «Использовано» 16 px, белый (4.5) | ≥ 6.94 / ≥ 7.04 | ≥ 8.17 | ≥ 8.46 |
| Контур белой кнопки на фоне (3, 1.4.11) | ≥ 4.82 | ≥ 4.87 | ≥ 4.82 |

Что было изменено для сферы в центре (константа `READABLE` в `fluted-glass.tsx`): блик-«софтбокс» и лента на макушке сферы — × 0.35 (в прототипе яркость под суммой и «Доступно» доходила до 0.87; при × 0.5 «Доступно» на 1280 px — 3.8:1, не проходит; при × 0.4 — 4.9 с малым запасом на 768 px); светлая сиреневая кромка (`side`) и вуаль по краю сферы — × 0.75 (на телефоне кромка справа под подписью белым 75 %: 4.45 → 5.1:1). Общего потолка яркости нет: светлый низ неба под белой кнопкой остаётся как в прототипе. **Перезамер после опускания сферы и ширины рифления 1.5** (тот же метод; макушка сферы теперь под полосой, «Одобрено» / «Использовано N %», суммами и белой кнопкой; сумма `text-5xl` и «Доступно» — над тёмным небом). Худший контраст, en 360 · 768 · 1280 · 1440 / ar 360 · 768 · 1280 · 1440:

| Элемент (порог) | en | ar |
| --- | --- | --- |
| Сумма 48 px, белый (3) | 14.79 · 15.16 · 15.18 · 15.18 | 14.77 · 15.17 · 15.17 · 15.18 |
| «Доступно», белый (4.5) | 13.27 · 13.63 · 13.63 · 13.63 | 13.24 · 13.81 · 13.83 · 13.83 |
| Валюта (у суммы и у сумм под полосой), белый (4.5) | 10.36 · 8.51 · 10.61 · 10.63 | 6.73 · 6.77 · 7.08 · 6.88 |
| Суммы «Одобрено» / «Использовано», белый (4.5) | 5.30 · 6.30 · 10.00 · 10.43 | 8.41 · 7.59 · 10.34 · 9.20 |
| «Одобрено», белый 75 % (4.5) | 8.24 · 7.49 · 7.85 · 7.85 | 8.09 · 7.56 · 7.82 · 7.91 |
| «Использовано N %», белый 75 % (4.5) | 7.78 · 7.06 · 7.44 · 7.57 | 7.64 · 6.94 · 7.47 · 7.61 |
| Индикатор `Progress inverse` против дорожки /25 (3, 1.4.11) | ≥ 6.30 | ≥ 6.30 |
| Контур белой кнопки на фоне (3, 1.4.11) | 5.06 · 5.46 · 5.97 · 6.11 | 5.18 · 7.69 · 7.08 · 6.98 |

Подбор блика после опускания: на широкой карточке (w > h) лента падает между колонками сумм — на 1280 и 1440 px проходит и без приглушения (× 1), на 768 px (472 × 342) при × 1 сумма «Одобрено» — 4.0:1, при × 0.7 — 6.0:1; на узкой (телефон 328 × 358) лента под суммой «Одобрено»: × 0.35 — 4.2:1, × 0.3 — 5.0:1. Итог: `READABLE.softbox` — **0.7 на широкой карточке, 0.3 на узкой** (лента на десктопе ярче, чем в первом варианте); кромка и дымка (`veil`) возвращены к прототипу (× 1: подписи белым 75 % ≥ 6.9). **Перезамер после увеличения сферы на широкой карточке и рифления 1.85** (тот же метод). Макушка сферы на 1280+ теперь шире промежутка между колонками и заходит под суммы: при прежнем блике 0.7 сумма «Одобрено» — 4.42 (1280) и 3.28:1 (1440), валюта ar — 4.18 / 4.37; подбор на широкой карточке: 0.45 — ≥ 5.77, **0.5 — ≥ 5.17** (выбрано), 0.3 — ≥ 6.83 (худшим становится подпись 75 %). Узкая — 0.3, как было. Худший контраст, en 360 · 768 · 1280 · 1440 / ar 360 · 768 · 1280 · 1440:

| Элемент (порог) | en | ar |
| --- | --- | --- |
| Сумма 48 px, белый (3) | 14.77 · 14.99 · 15.32 · 15.13 | 14.76 · 14.98 · 15.01 · 15.16 |
| «Доступно», белый (4.5) | 13.63 · 13.46 · 13.60 · 13.46 | 13.08 · 13.62 · 13.62 · 13.63 |
| Валюта, белый (4.5) | 11.11 · 7.86 · 10.44 · 10.48 | 6.47 · 7.37 · 5.71 · 5.92 |
| Суммы «Одобрено» / «Использовано», белый (4.5) | 5.28 · 6.61 · 6.35 · 5.17 | 8.06 · 6.90 · 7.71 · 7.18 |
| «Одобрено», белый 75 % (4.5) | 8.19 · 7.37 · 7.85 · 7.85 | 8.29 · 7.34 · 7.80 · 7.84 |
| «Использовано N %», белый 75 % (4.5) | 7.76 · 6.99 · 7.59 · 7.49 | 7.62 · 6.83 · 7.32 · 7.33 |
| Индикатор `Progress inverse` против дорожки /25 (3) | 6.59 · 6.16 · 6.43 · 6.44 | 6.61 · 6.28 · 6.47 · 6.52 |
| Контур белой кнопки (3) | 5.04 · 5.58 · 6.90 · 7.26 | 5.22 · 6.83 · 8.94 · 7.74 |

Итог `READABLE.softbox`: **0.5 на широкой карточке, 0.3 на узкой**; `veil` — 1. Пары в `check:contrast`: белый и белый 75 % на `--glass-orb-pigment` и `--glass-orb-ink`, белый на кобальте под бликом `--glass-orb-highlight` 30 % (≥ 4.5; на широкой карточке блик 0.5 под суммы целиком не попадает — проверка замером, не парой). **Перезамер 2026-12-01 после рёбер как на проде, сферы «полоса + 1.5 ребра» и неба как в прототипе.** Подписи и суммы под полосой оказались на светлом: лёд справа (даже без преломления и без сферы сумма справа на 768 px — 3.9:1), преломлённая широкими рёбрами макушка сферы, кобальт слева. Без адаптации: подпись «Одобрено» белым 75 % — до 2.2:1, суммы — до 2.39:1. Приглушение блика и кромки не помогает (блик 0 и кромка 0 — 3.9…4.0:1). Адаптация — **потолок яркости над кнопкой** (`READABLE.ceiling`, как приглушение лучей `RaysCard`): выше 66 % высоты карточки линейная яркость кадра ≤ 0.095 с мягким коленом от 60 % потолка (оттенок сохраняется), от 66 % к 95 % потолок плавно снимается — низ неба, лёд, свечение и сфера под кнопкой как в прототипе. Подбор: 0.15 → 3.8:1 (белый 75 %), 0.12 → 4.3:1, **0.095 → ≥ 4.83:1**; переход 66→82 % давал заметную «линию горизонта», 66→95 % — плавный. Блик и кромка — 0.5 / 0.3 и 1 (при блике 1 контур кнопки 1.76:1). Худший контраст (16 моментов, проверка в реальном времени на 768/1280 совпала: 4.83…5.04):

| Элемент (порог) | en 360 · 768 · 1280 · 1440 | ar 360 · 768 · 1280 · 1440 |
| --- | --- | --- |
| Сумма 48 px, белый (3) | 14.57 · 14.62 · 14.58 · 14.76 | 14.81 · 15.13 · 14.77 · 14.79 |
| «Доступно», белый (4.5) | 13.48 · 13.81 · 13.43 · 13.44 | 12.88 · 13.24 · 13.06 · 12.89 |
| Валюта, белый (4.5) | 7.16 · 6.99 · 6.98 · 7.08 | 7.13 · 7.00 · 6.97 · 6.97 |
| Суммы «Одобрено» / «Использовано», белый (4.5) | 7.18 · 6.96 · 6.96 · 6.95 | 7.32 · 7.19 · 7.07 · 7.03 |
| «Одобрено», белый 75 % (4.5) | 5.31 · 4.85 · 4.85 · 5.09 | 5.97 · 4.94 · 4.89 · 4.95 |
| «Использовано N %», белый 75 % (4.5) | 5.43 · 4.98 · 5.09 · 5.16 | 6.80 · 5.92 · 6.22 · 6.35 |
| Индикатор `Progress inverse` против дорожки /25 (3) | 5.62 · 4.94 · 5.27 · 5.32 | 6.46 · 5.82 · 6.05 · 6.08 |
| Контур белой кнопки (3, 1.4.11) | **2.57** · 3.51 · 3.17 · 3.25 | 5.14 · 3.42 · 3.19 · 3.14 |

Контур белой кнопки на телефоне в en — 2.57:1: кнопка во всю ширину, её правый край на светлом льде (в ar рифление зеркальное — 5.14). Кнопку опознаёт тёмный текст на белом (19:1), как и прежде на светлом низу неба (там было 1.2…2:1 — принято в замере 2026-11-30); решение — за Кириллом, если нужен контур ≥ 3 (варианты: потолок ниже до 85 % высоты — гасит лёд под кнопкой; тонкая обводка кнопки). Итог `READABLE`: `softbox` 0.5 / 0.3, `veil` 1, `ceiling` 0.095 от 66 % до 95 %. Скрипт замера — Playwright, временный хук времени и силы блика в шейдере (после замера удалён). Повышать `READABLE`, менять раскладку карточки лимита или умолчания «Оптики» в продукте — только с новым замером.

Истории `shared/ui/GlassBackdrop`: `Default` (ползунки «Оптика» и «Ширина под сферой, px»; play — небо одинаково в темах и в ar/en, слой `aria-hidden`, при WebGL появляется canvas `fluted-glass`), `Wide`, `Phone`, `ReducedMotion` (`paused`), `Rounded`.

### Карточка SpotlightCard, плитка Tile и StatusLabel (2026-11-30)

Решение Кирилла 2026-11-30 (редизайн карточек «Платежи» и «Покупки» на главной клиента): ховер карточки активного платежа — из React Bits «Spotlight Card»; оформление — простая плоская карточка с лёгким бордером, без металла и стекла; цвет — глубокий синий; просроченный платёж — тёплый оранжево-красный; неактивные платежи и покупки — светло-серые.

**SpotlightCard** (`spotlight-card.tsx`, `@utility spotlight-card`): порт бесплатного React Bits «Spotlight Card» (David Haz, MIT + Commons Clause), изменения — в шапке файла. Плоская поверхность тона (`tone="brand" | "overdue"`, атрибут `data-tone`), кольцо-бордер `--spotlight-border` толщиной `--surface-border-width`, тень `--spotlight-shadow`, `rounded-2xl` как у `Card`. Пятно — белое `--spotlight-light`, радиус `--spotlight-size` (15rem, у оригинала 240 px), интенсивность 0.1, свечение бордера 0.5, вспышка при нажатии ×1.5 (пик 15 %), ambient, beam и зерно убраны. Фокус клавиатуры (`:focus-visible`) внутри карточки ведёт пятно к элементу; обводка фокуса — белая сплошная со смещением. `prefers-reduced-motion` — без инерции, затухания и вспышки (как в оригинале). Отступов нет — их задаёт экран.

Токены тонов (в обеих темах одинаковы): `--spotlight-brand` `oklch(0.38 0.17 265)` — тон `--primary` пресета, светлота между `--metal-deep` (0.22) и `--chart-5` (0.424); `--spotlight-overdue` `oklch(0.45 0.155 37)` — глубокий кирпично-красный, тон между `--destructive` (27) и `--status-rejected` (45), темнее обоих. Текст — `text-on-spotlight` (белый) и `text-on-spotlight-muted` (белый 85 %).

**Tile** (`tile.tsx`, `@utility tile`): светло-серая плитка `--tile` (= `--muted`, в тёмной — `--muted` тёмной темы 0.275), бордер `--tile-border` (`--foreground` 8 % / белый 8 % — как у оригинала React Bits), `rounded-2xl`, без пятна. Кликабельная — `asChild` с `button` или `Link`: наведение `--tile-hover` (на ступень темнее; в тёмной — светлее), фокус — кольцо пресета `ring-3 ring-ring/50` + `border-ring`, как у `Button`. Текст — `text-on-tile` и `text-on-tile-muted` (`oklch(0.5 0.021 213.5)`: `--muted-foreground` пресета на `--muted` даёт 4.15 < 4.5; в тёмной — `--muted-foreground`).

**StatusLabel** (`status-label.tsx`): статус одним словом — цветной текст `--status-*` с иконкой, без заливки: заливка `StatusBadge` (`--status-*-muted`, светлота ≈ 0.96) на сером `--tile` (0.963) не видна. Соответствие: Upcoming — `pending`, Overdue — `rejected` (тёплый, в тон `--spotlight-overdue`), Repaying — `received`, Approved и Repaid — `approved`. `StatusBadge` остаётся для белых поверхностей.

**Контраст** (`check:contrast`, обязательные пары): белый на brand 10.48, под пиком пятна 7.05; белый 85 % — 8.00 / 5.61; на overdue — 8.01 / 5.86, белый 85 % — 6.18 / 4.70 (худшая пара). Белая кнопка `inverse` и обводка фокуса на обоих тонах ≥ 5.86 (нужно 3); текст кнопки 19:1 — подходит и для overdue. Плитка: `--on-tile-muted` 5.35 / 4.99 на наведении (светлая), 6.05 / 5.57 (тёмная); статусы на плитке ≥ 5.37 (светлая) и ≥ 6.77 (тёмная). Пятно ярче 0.1 (`intensity`) — только с пересчётом пар.

Истории: `shared/ui/SpotlightCard` — `Default` (карточки 176 × 288 brand и overdue; play: тоны различаются, пятно гаснет без указателя и загорается при фокусе с клавиатуры), `Row`; `shared/ui/Tile` — `Default` (плитки-кнопки со всеми статусами; play: заливка, бордер, темы различаются), `Static`.

### Тёмная карточка с лучами RaysCard (2026-11-30)

Решение Кирилла 2026-11-30 (главная клиента): «Активный платёж тёмный с шейдером внутри» — React Bits Pro «Blurred Rays», цвет шейдера — наши оттенки синего. Карточки `SpotlightCard` и `Tile` на главной больше не используются (остаются в срезе; `StatusLabel` — используется).

**RaysCard** (`rays-card.tsx`, `@utility rays-card`, экспорт из `@/shared/ui`): пропсы `tone` (`"brand"` — синие лучи, `"overdue"` — тёплые), `as` (`div` · `article` · `section` · `li`), `paused`, остальные атрибуты HTML. Поверхность `--rays-surface` (overdue — `--rays-surface-overdue`), одинакова в обеих темах; бордер `--rays-border` толщиной `--surface-border-width`, без тени, `rounded-2xl` как у `Card` — классом корня, не в утилите `rays-card`: `className` перекрывает его через `cn` (`rounded-xl` — история `RaysCard/Rounded`). Слои: статичные CSS-лучи (`::before`: размытые вертикальные полосы `--rays-1`/`--rays-2` от верха до ≈ 65 % высоты, `--rays-blur`) — видны, пока грузится three.js и без WebGL2; шейдер `BlurredRays` (`blurred-rays.tsx`, порт React Bits Pro, изменения — в шапке файла) — `React.lazy` только при WebGL2, после первого кадра карточка получает `data-live`, CSS-лучи гаснут; к низу слой шейдера приглушён маской `--rays-mask-bottom*`; содержимое — поверх. Подложки (скрима) под верхней строкой нет. Шейдер: `interactive=false`, `intro=false`, `speed` 0.5, `flickerRate` 1 (умолчания оригинала, правка Кирилла 2026-11-30: «быстрее, как в React Bits»), `dpr` 1.5, 22 луча; `prefers-reduced-motion` — один статичный кадр (как в оригинале); вне экрана и в скрытой вкладке — пауза. Обводка фокуса — белая сплошная со смещением. Общие для WebGL-поверхностей `hasWebgl2`, `readTokenColors`, `GlBoundary` вынесены в `gl-support.tsx` (их же использует `GlassBackdrop`).

**Зоны текста и контраст** (правки Кирилла 2026-11-30: «свечение до самого верха без обрезки», «убрать тёмную прозрачную подложку сверху карточки», затем «приглушить лучи»). Виньетка шейдера (`verticalOffset` −0.76, `vignetteTop` 1.1, `vignetteBottom` 0.95 — близко к умолчаниям оригинала) ведёт лучи от верхнего края: ярче всего на ≈ 15–35 % высоты, к ≈ 65 % гаснут. Подложки сверху нет — статус и дата лежат прямо на лучах, как в оригинале React Bits; обе строки белые (`text-on-rays`), иконка — белая на `bg-on-rays/10`; белый 75 % сверху не используется. Без подложки при `brightness` 1.9 и `bloom` 3 ядра лучей с bloom доходили до белого (яркость 1.0, белый 1:1), поэтому лучи приглушены в самом шейдере: **`brightness` 0.4, `bloom` 1** (в оригинале 2 и 4). Это минимальное приглушение с запасом: подбор по замеру (худший кадр, верх, brand) — 0.9 → белый 1.68:1, 0.5 → 3.77:1, 0.45 → 4.36:1, 0.42 → 4.79:1, 0.4 → 5.14:1; `bloom` на этих уровнях яркости почти не влияет (0.5…3 — одинаково). Замер итога (Chromium, SwiftShader, карточка 208 × 300, текст скрыт, 10 кадров по 0.7 с, обе темы, AR и EN; наибольшая относительная яркость фона): статус и дата (3–22 % высоты, 60 % ширины от начала строки) — 0.154 brand / 0.119 overdue, белый ≥ 5.14:1; зона иконки (последние 40 % ширины) — 0.154 / 0.127, белый ≥ 5.14:1, белая иконка на `bg-on-rays/10` ≈ 3.98:1 (1.4.11 ≥ 3); верхние 4 % — 0.076; полоса 22–40 % — 0.157; сумма (58–80 %) — 0.007, белый ≥ 18.4:1, белый 75 % ≥ 10.6:1; кнопка — 0.006. Статичный кадр (reduced motion): верх — 0.125, сумма — 0.006. CSS-лучи без WebGL — ≤ 0.069. В `check:contrast`: верх — `--on-rays` на луче тона 60 % поверх поверхности (яркость 0.167 / 0.132, с запасом к замеру): brand 4.83:1, overdue 5.77:1; иконка — `--on-rays` на `--on-rays/10` поверх того же луча: 3.98 / 4.70 (≥ 3); низ — `--on-rays`, `--on-rays-muted`, `--primary-inverse` на поверхности и под лучом тона 45 %: белый 75 % ≥ 4.81:1. Повышать `brightness` — только с новым замером.

Истории: `shared/ui/RaysCard` — `Default` (карточки платежа ≈ 210 × 300 brand и overdue: статус и дата сверху, круглая иконка в углу, сумма и белая кнопка внизу; play: поверхность одинакова в темах, тоны различаются, без тени, нет подложки `::after`, есть маска слоя шейдера к низу, CSS-лучи есть, при WebGL2 появляется canvas и `data-live`), `Row`, `ReducedMotion` (через `paused`). Бюджет: ленивый чанк шейдера ≈ 8.9 КБ gzip, `RaysCard` ≈ 0.75 КБ; с 2026-12-01 three.js нужен только `RaysCard` (`GlassBackdrop` — чистый WebGL1).

### Ввод кода ячейками CodeSlots (2026-11-11)

Решение Кирилла 2026-11-11: код OTP — 4 отдельные ячейки с анимацией по компоненту «Code Slots» (https://reactbits.dev/micro/code-slots); механика — из исходника, вид — токены shadcn. Новых токенов нет, A-019 не затронут. Зависимость — `motion` (только чанк экрана кода).

**CodeSlots** (`code-slots.tsx`, проектный): пропсы `length` (4), `value`, `defaultValue`, `onChange`, `onComplete` (один раз, когда ряд заполнен), `status` (`idle` | `error` | `success`), `disabled`, `autoFocus`, `className`, a11y скрытого поля `id`, `aria-labelledby`, `aria-describedby`, `aria-invalid` (по умолчанию `status === 'error'`), `aria-busy`, `ref` на скрытое поле; параметры движения `bounce`, `settle`, `rise`, `cascade`, а также `mask`, `caret`.

- Вид: ячейка `size-14 rounded-lg border border-input bg-input/30`, зазор `gap-3`; активная — `border-ring ring-3 ring-ring/50`; error — `border-destructive ring-destructive/20` (тёмная — `/50` и `/40`, как у `Input`); заливка заполненной ячейки — `bg-primary/10`, при error — `bg-destructive/15`; цифра `text-2xl font-semibold text-foreground tabular-nums`; каретка `bg-foreground` (`animate-caret-blink`); success — заливка ряда `bg-primary text-primary-foreground` и галочка `RiCheckLine`.
- Сдвиги каретки, подъёма цифры и галочки — в шагах `--spacing` и %, без px; пружины и задержки `motion` — константы в секундах.
- Скрытое поле: `type="text"`, `inputMode="numeric"`, `autoComplete="one-time-code"`, `pattern="[0-9]*"`, без `maxLength`; ряд всегда `dir="ltr"`. Цифры `٠–٩` и `۰–۹` приводятся к западным, вставка берёт только цифры.
- `status="error"` — «осушение» ячеек справа налево, затем компонент сам вызывает `onChange('')`; `status="success"` — заливка ряда и галочка, ввод не принимается. reduced-motion — без анимации.
- Тексты (подпись, ошибки) — в форме (`features/verify-otp`), компонент строк не содержит. Истории — `shared/ui/CodeSlots`: Empty, Typing, Keyboard, Paste, ArabicDigits, ErrorClears, Invalid, Success, Success (static), Disabled.

### Checkbox и карточка выбора (2026-11-25)

Задача Кирилла 2026-11-25: чекбокс «Join as a supplier» на экране входа, карточкой с заголовком и описанием (пример «Enable notifications» из документации shadcn). `pnpm dlx shadcn@latest add checkbox` (реестр `radix-maia`) — новый `checkbox.tsx`, внесён в `SHADCN_GENERATED` в `eslint.config.js`. Новых токенов нет, A-019 не затронут. Вариант `data-checked:` даёт `shadcn/tailwind.css`, он соответствует `data-state="checked"` у Radix.

| Что | Адаптация |
| --- | --- |
| Радиус `rounded-[6px]` пресета | `rounded-[calc(var(--radius)*0.4)]` (≈ 5.6px, от токена) |
| Зона касания `after:-inset-x-3 after:-inset-y-2` (40 × 32) | `after:-inset-3.5` — 44 × 44 вокруг квадрата 16px |
| Галочка `RiCheckLine` напрямую | через `Icon` (нейтральная, не зеркалится) |
| `FieldLabel`, выбранная карточка, светлая тема | `has-data-checked:border-primary` без заливки: заливка пресета `bg-primary/5` опускала `FieldDescription` (`muted-foreground`) до 4.26:1 < AA. Тёмная — пресет (`border-primary/20`, `bg-primary/10`), AA проходит |

Разметка карточки: `FieldLabel htmlFor={id}` > `Field orientation="horizontal"` > `Checkbox id={id} aria-labelledby={titleId} aria-describedby={hintId}` + `FieldContent` > `FieldTitle id={titleId}` + `FieldDescription id={hintId}`. Имя задаётся через `aria-labelledby`: подпись внутри `div[role=group]`, и через label axe имя не находит (`button-name`). Истории — `shared/ui/Checkbox`: Default, Checked, Disabled (axe `color-contrast` отключён: неактивный элемент, WCAG 1.4.3), Card (play: клик по описанию отмечает чекбокс), CardChecked.

### Поле с подсказками Combobox (2026-11-25)

Задача Кирилла 2026-11-25: поля Industry и City в профиле поставщика — «список + поле ввода»: пользователь печатает, под полем — подсказки, отфильтрованные по введённому; можно выбрать подсказку или оставить свой текст. Компонент проектный (`combobox.tsx`), без новых зависимостей (cmdk не нужен): `Input` + `Popover` из shared/ui. Новых токенов нет, A-019 не затронут.

**Combobox**: контролируемый — `value: string`, `onValueChange(v)`, `options: { value; label }[]` (выбор пункта ставит `label`); пробрасываются `id`, `name`, `placeholder`, `autoComplete`, `disabled`, `readOnly`, `onBlur`, `ref`, `dir`, `className`, `aria-invalid`, `aria-describedby`, `aria-label`, `aria-labelledby`, `aria-required`.

- Вид: `Input size="lg"` (48 px) + `rounded-lg`, как поля карточки компании; отступ `pe-11` под шеврон `RiArrowDownSLine` через `Icon` на стороне `end` (не зеркалится, при открытом списке повёрнут на 180°). Фокус и invalid — как у `Input`.
- Список — `PopoverContent` с `role="listbox"`, `p-1`, `max-h-72` с прокруткой, ширина `w-(--radix-popover-trigger-width)` (= ширина поля через `PopoverAnchor`), тень и скругление — пресет поповера. `dir` списка берётся из `Direction.useDirection()`: Popover Radix направление сам не ставит. Пункт — `min-h-11` (≥ 44 px), `rounded-xl px-3 py-2 text-base cursor-pointer`, активный и под указателем — `bg-accent text-accent-foreground` (как у `DropdownMenuItem`).
- Поведение — WAI-ARIA combobox (редактируемый, `aria-autocomplete="list"`, без автоподстановки): фокус всегда в поле, активный пункт — `aria-activedescendant` и `aria-selected`. Список открывают ввод, клик по полю, ↓/↑ (активен первый/последний); ↓/↑ ходят по кругу, Enter выбирает активный (без активного — не перехватывается), Escape закрывает (с `stopPropagation`, чтобы не закрыть диалог вокруг), Tab и blur закрывают. Фильтр — вхождение без учёта регистра; пустой запрос — все пункты; нет совпадений — список не показывается, `aria-expanded="false"`. `onOpenAutoFocus`/`onCloseAutoFocus` отменены, клик по полю не считается «снаружи».
- Имя списка: `aria-labelledby` или `aria-label` поля, иначе текст его `<label>` (axe `aria-input-field-name`).
- Правка Кирилла 2026-11-25 (превью «About your business»): клик по полю и по шеврону (`pointer-events-none`, клик приходится в поле) только открывает список, повторный клик его не закрывает; закрывают Escape, выбор пункта, Tab/blur и клик вне поля.
- Правка Кирилла 2026-11-25 «после выбора пункта — поле в состоянии default»: выбор кликом/тапом ставит `label`, закрывает список и снимает фокус (`input.blur()`) — рамки фокуса нет, `onBlur` поля вызывается (фича по нему сохраняет и проверяет значение). Значение и закрытие применяются через `flushSync` до blur, поэтому `event.target.value` в `onBlur` — уже выбранный `label`. Выбор клавишей Enter фокус оставляет в поле, `onBlur` не вызывается — допущение A-076: клавиатурный пользователь не теряет позицию.
- Крестик очистки: проп `clearLabel?: string` (aria-label, переводит фича). Задан — кнопка видна, пока в поле есть хотя бы один символ, и скрыта в `readOnly`/`disabled`; нажатие — `onValueChange('')`, активный пункт сброшен, фокус остаётся в поле. Правка Кирилла 2026-11-25: список после крестика не убирается — открытый остаётся открытым, закрытый (например, после Escape) открывается со всеми пунктами (пустой запрос); прочее поведение прежнее. Blur нет — `onMouseDown` крестика с `preventDefault`; «кликом снаружи» Popover его не считает — крестик внутри `PopoverAnchor` (`anchorRef`), как и поле. Стоит на стороне `end` перед шевроном (`end-11`), отступ поля с крестиком — `pe-20` вместо `pe-11`.
- Строк в компоненте нет: подсказки и подписи даёт вызывающий код. Истории — `shared/ui/Combobox`: Empty, WithValue, Open, NoMatches, CustomText, Keyboard, KeyboardArabic, Click, ReclickKeepsOpen, Clearable, ClearReopensList, ClearableArabic, ClearableReadOnly, Invalid, Disabled (play-тесты клавиатуры и клика; размеры — через `offsetWidth/offsetHeight`, потому что на входе список масштабируется `zoom-in-95`). Ограничение матрицы: список в портале `body`, поэтому в тёмных панелях историй он рисуется в светлой теме (в приложении тема стоит на `html`).

### Поле с крестиком очистки ClearableInput (2026-11-25)

Правка Кирилла 2026-11-25: поля CR и Email в «About your business» — крестик очистки, как только в поле есть символ. Отдельный компонент `clearable-input.tsx` (не проп `Input`, чтобы не менять существующие вызовы). Новых токенов нет, A-019 не затронут.

**ClearableInput**: пропсы `Input` (включая `size`) плюс `clearLabel: string` (aria-label крестика, переводит фича) и `onClear: () => void`; `ref` указывает на `<input>`. Работает и с контролируемым (`value`), и с неконтролируемым (`defaultValue`, крестик сам очищает DOM-значение) полем.

- Крестик виден при непустом значении, скрыт при пустом и в `readOnly`/`disabled`; нажатие вызывает `onClear` и возвращает фокус в поле. Отступ поля с крестиком — `pe-11`, кнопка — `end-2`.
- `dir` поля ставится и на обёртку: у `dir="ltr"` (CR, email) крестик на стороне `end` самого поля — справа и в арабском интерфейсе.
- Кнопка (общая с Combobox, `clear-button.tsx`, наружу не экспортируется): `type="button"`, `Icon` `RiCloseLine` (нейтральная, не зеркалится), видимая часть `size-8 rounded-full`, зона касания 44 px — псевдоэлемент `after:-inset-1.5`; `text-muted-foreground`, hover и фокус — `text-foreground`, фокус — `ring-3 ring-ring/50`. `onMouseDown` с `preventDefault`: фокус не уходит из поля, blur-сохранение не срабатывает раньше времени.
- Истории — `shared/ui/ClearableInput`: Empty, WithValue, LtrFieldInArabic, ArabicText, Uncontrolled, ReadOnly, Disabled (play-тесты: появление крестика, очистка и фокус, сторона `end`, зона касания).

## 5. Шрифты

Латиница — Geist из пресета (совпадает с D-004), арабский — всегда IBM Plex Sans Arabic. Фактические имена семейств пакетов: `"Geist Variable"` и `"IBM Plex Sans Arabic"` (A-016). `:lang(ar)` — интерлиньяж тела 1.625, заголовков 1.3. Словесный знак `Wordmark` — всегда Geist латиницей: по умолчанию 600 «Tadum» (D-052), в сайдбаре — `variant="dot"`, 700 «tadum.» (§4a). Тест истории `shared/ui/Typography/Fonts` проверяет `document.fonts.check` для обоих семейств и что арабский текст не падает в системный шрифт.

## 6. Иконки

Пресет задаёт Remix Icon вместо `lucide-react` из `01-nfr-locale-brand.md` §3.1 и ADR-002 — по D-077 действует пресет (A-015). Обёртка `Icon` (`src/shared/ui/icon/`): в RTL зеркалятся только иконки из списка `mirroredIcons` (стрелки, шевроны, назад/вперёд, вход/выход, отправка); тест истории `shared/ui/Icon` проверяет, что в `ar` стрелка и шеврон зеркалятся, а часы — нет. Исключение из Remix — `ThemeToggleIcon` (Tabler `brightness`, MIT, §4a) с той же сигнатурой props.

## 7. Тема

`src/shared/lib/theme.tsx`: `system | light | dark`, по умолчанию `light` — всегда светлая, даже при тёмной теме системы (Кирилл 2026-11-11, A-062; раньше `system` по D-025), хранение — `storage('theme')`, класс `.dark` на `<html>`, `<meta name="theme-color">` для обеих тем (`#ffffff` / `#090b0c` = `--background` пресета). Вспышки нет: `index.html` ставит `.dark` до загрузки бандла.

Кнопка темы в шапке кабинета (Кирилл 2026-11-06): `ThemeToggle` (`widgets/theme-switch`) — ghost-кнопка с `ThemeToggleIcon`, как ModeSwitcher на ui.shadcn.com: светлая ↔ тёмная от видимой темы; стоит в конце шапки после переключателя языка, через вертикальный `Separator`. Выбор «Как в системе» — в настройках (`ThemeSwitch`). Кнопки блока помощи «Have a question?» (`SupportCard`) — `rounded-lg`; с 2026-11-09 это радиус всех кнопок (§4a, «Скругления»).

## 8. Запрет сырых значений

- ESLint (`no-restricted-syntax`): в `className` — hex, `rgb()/hsl()/oklch()`, `px`, `ms`, произвольные значения `[..]`; в `style` — цвета, px, мс и числа. Не применяется к 22 файлам shadcn, которые записал CLI (классы — часть пресета).
- ESLint `rtl-friendly/no-physical-properties`: только логические классы.
- Stylelint: hex и цветовые функции запрещены во всех CSS, кроме `tokens.css`.

## 9. Скриншоты

Экран входа и карточки в AR/EN × light/dark — после блока 6d.

## 10. Как менять

Новый пресет — от Кирилла; коммит `design: apply preset …` через субагента `design-system-owner` (появится в блоке 8a): перезапуск `shadcn init` с новым пресетом, перенос токенов в часть 1 `tokens.css`, `pnpm check:contrast`, обновление этого документа.
