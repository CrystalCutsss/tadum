// Бюджеты размера (01-nfr-locale-brand.md §2.2, D-054; лимиты JS: первый чанк 210 КБ (D-095), весь JS 430 КБ (D-103, Кирилл 2026-11-27), с 2026-11-30 — 690 КБ: ленивый чанк three.js + @react-three/fiber
// для GlassBackdrop (React Bits Prismatic Slats) ≈ 248 КБ gzip, всего ≈ 677,5 КБ; бюджет поднял Кирилл 2026-11-30). С 2026-12-01 GlassBackdrop —
// чистый WebGL1 (fluted-glass ≈ 4,7 КБ gzip), @react-three/fiber удалён; three.js остаётся только в ленивом чанке RaysCard; весь JS ≈ 566 КБ.
// помечен allow_failure / continue-on-error; с v2 — блокирует merge.
const { readFileSync } = require('node:fs');

const html = readFileSync('dist/index.html', 'utf8');
const asset = (href) => `dist/assets/${href.split('/assets/')[1]}`;
// Первый чанк — входной скрипт dist/index.html и его modulepreload (как в scripts/check-first-chunk.mjs).
const firstChunk = [...html.matchAll(/<(?:script[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="([^"]+\.js)"/g)].map((m) => asset(m[1]));

module.exports = [
  { name: 'Первый JS-чанк (оболочка + маршрут)', path: firstChunk, limit: '210 kB', gzip: true },
  // Весь JS считаем вместе с демо-панелью и моком — строже бюджета, который их исключает.
  { name: 'Весь JS приложения', path: 'dist/assets/*.js', limit: '690 kB', gzip: true },
  // Первый экран: основное начертание 400 текущего языка (woff2 уже сжаты).
  { name: 'Шрифт первого экрана — AR', path: 'dist/assets/ibm-plex-sans-arabic-arabic-400-normal-*.woff2', limit: '120 kB', brotli: false, gzip: false },
  { name: 'Шрифт первого экрана — EN', path: 'dist/assets/geist-latin-wght-normal-*.woff2', limit: '120 kB', brotli: false, gzip: false },
];
