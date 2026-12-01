// Размытые лучи. Источник — React Bits Pro, компонент blurred-rays (вариант Tailwind, реестр
// @reactbits-starter/blurred-rays-tw, https://pro.reactbits.dev/docs/components/blurred-rays); лицензия React Bits
// Pro по ключу Кирилла (решение Кирилла 2026-11-30). Зависимость — three (без @react-three/fiber).
// Модуль тяжёлый (three.js): грузится только лениво из rays-card.tsx и в первый чанк не попадает; из index.ts
// среза не экспортируется.
// Изменено под Tadum:
// - импорт cn — алиас проекта; убрана директива "use client" (не Next.js);
// - нет сырых цветов: цвета лучей (colors) и фона (backgroundColor) обязательны — RaysCard читает их из токенов
//   --rays-*; чтение фона страницы по DOM (readPage, toRgb с hex-заглушкой) убрано, прозрачный фон считается тёмным;
// - умолчания под карточку: interactive=false (на указатель не реагирует), intro=false, dpr=1.5 (speed — 0.5, как в оригинале);
//   powerPreference "low-power" (фон карточки, не главный экран игры);
// - пропс onReady — первый кадр нарисован (RaysCard гасит статичный CSS-кадр);
// - убраны императивный ref (wave, replay), children и экспорт по умолчанию — содержимое кладёт RaysCard;
// - типы под noUncheckedIndexedAccess.
// Оставлено как в оригинале: шейдеры, bloom, prefers-reduced-motion — один статичный кадр, пауза вне экрана
// (IntersectionObserver) и в скрытой вкладке, восстановление после потери контекста.

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import * as THREE from "three";
import { cn } from "cn";

interface BlurredRaysProps {
  width?: string | number;
  height?: string | number;
  className?: string;
  style?: CSSProperties;
  colors: readonly [string, string];
  backgroundColor: string;
  speed?: number;
  flickerRate?: number;
  rayCount?: number;
  raySpacing?: number;
  rayThickness?: number;
  edgeSoftness?: number;
  widthPulse?: number;
  widthBase?: number;
  horizontalScale?: number;
  verticalOffset?: number;
  originX?: number;
  colorShiftR?: number;
  colorShiftG?: number;
  colorShiftB?: number;
  vignetteTop?: number;
  vignetteBottom?: number;
  vignetteLeft?: number;
  vignetteRight?: number;
  depth?: number;
  bloom?: number;
  brightness?: number;
  opacity?: number;
  parallax?: number;
  waveStrength?: number;
  interactive?: boolean;
  cursorInteraction?: boolean;
  intro?: boolean;
  paused?: boolean;
  dpr?: number;
  /** Первый кадр нарисован. */
  onReady?: () => void;
}

interface Settings {
  colors: readonly [string, string] | null;
  backgroundColor: string;
  speed: number;
  flickerRate: number;
  rayCount: number;
  raySpacing: number;
  rayThickness: number;
  edgeSoftness: number;
  widthPulse: number;
  widthBase: number;
  horizontalScale: number;
  verticalOffset: number;
  originX: number;
  colorShiftR: number;
  colorShiftG: number;
  colorShiftB: number;
  vignetteTop: number;
  vignetteBottom: number;
  vignetteLeft: number;
  vignetteRight: number;
  depth: number;
  bloom: number;
  brightness: number;
  opacity: number;
  parallax: number;
  waveStrength: number;
  interactive: boolean;
  cursorInteraction: boolean;
  intro: boolean;
  paused: boolean;
  dpr: number;
  reduced: boolean;
}

interface Controller {
  sync: () => void;
  destroy: () => void;
}

interface Wave {
  x: number;
  age: number;
  strength: number;
}

type Vec3 = [number, number, number];

const MAX_RAYS = 128;
const MAX_WAVES = 8;
const WAVE_LIFE = 1.5;
const WAVE_PACE = 0.55;
const INTRO_FADE = 0.9;
const CHROMA_PACE = 0.32;
const START = 2.4;
const GAIN = 10;
const TAU = Math.PI * 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const finite = (value: number, fallback: number) =>
  Number.isFinite(value) ? value : fallback;
const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const soften = (value: number, ceiling: number) => {
  const knee = ceiling * 0.6;
  if (value <= knee) return value;
  return knee + (ceiling - knee) * Math.tanh((value - knee) / (ceiling - knee));
};

const f32 = Math.fround;
const fract32 = (value: number) => f32(value - Math.floor(value));
const prng = (x: number, y: number) => {
  let a = fract32(f32(f32(x) * f32(198.75)));
  let b = fract32(f32(f32(y) * f32(743.26)));
  const lift = f32(f32(a * f32(a + f32(67.41))) + f32(b * f32(b + f32(67.41))));
  a = f32(a + lift);
  b = f32(b + lift);
  return fract32(f32(a * b));
};
const pulseRate = (id: number) => id * prng(f32(id * f32(341.7)), f32(id * f32(527.3)));
const scatter = (n: number, salt: number) => {
  const value = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const WIDTH_RATE = Array.from({ length: MAX_RAYS }, (_, n) => prng(n * 2, 382.91));
const FLICKER = Array.from({ length: MAX_RAYS }, (_, n) =>
  pulseRate(f32(2 + f32(f32(n * 2) * f32(0.02)))),
);
const CHROMA = [pulseRate(4), pulseRate(5), pulseRate(6)] as const;
const LAYER = Array.from({ length: MAX_RAYS }, (_, n) => Math.floor(scatter(n, 1) * 3) / 2);
const ORDER = Array.from({ length: MAX_RAYS }, (_, n) => (n * 0.6180339887 + 0.31) % 1);
const DETUNE = Array.from({ length: MAX_RAYS }, (_, n) => scatter(n, 2));

const scratchColor = new THREE.Color();

const parseColor = (value: string | undefined): Vec3 | null => {
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (!text || text === "transparent" || text === "none" || text === "auto") return null;
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(text);
  if (rgba) {
    const parts = (rgba[1] ?? "").split(/[\s,/]+/).filter(Boolean).map((part) => Number.parseFloat(part));
    const alpha = parts[3];
    if (alpha !== undefined && Number.isFinite(alpha) && alpha <= 0.05) return null;
    return [(parts[0] ?? 0) / 255, (parts[1] ?? 0) / 255, (parts[2] ?? 0) / 255];
  }
  try {
    scratchColor.setStyle(text, THREE.NoColorSpace);
  } catch {
    return null;
  }
  return [scratchColor.r, scratchColor.g, scratchColor.b];
};

const luminance = ([r, g, b]: Vec3) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

const toLch = ([r, g, b]: Vec3): Vec3 => {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
};

const fits = (L: number, C: number, h: number) => {
  const A = C * Math.cos(h);
  const B = C * Math.sin(h);
  const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005;
};

const maxChroma = (L: number, h: number) => {
  let low = 0;
  let high = 0.4;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    if (fits(L, mid, h)) low = mid;
    else high = mid;
  }
  return low;
};

const cusp = (h: number) => {
  let bestL = 0.6;
  let bestC = -1;
  for (let L = 0.3; L <= 0.97; L += 0.03) {
    const c = maxChroma(L, h);
    if (c > bestC) {
      bestC = c;
      bestL = L;
    }
  }
  return bestL;
};

const shades = new Map<string, Vec3>();

const spectrumShade = (hue: number, ink: boolean, body: boolean): Vec3 => {
  const degree = (((Math.round((hue * 180) / Math.PI) % 360) + 360) % 360);
  const key = `${ink ? 1 : 0}${body ? 1 : 0}${degree}`;
  const cached = shades.get(key);
  if (cached) return cached;
  const h = (degree * Math.PI) / 180;
  const top = cusp(h);
  const warmth = Math.exp(-Math.pow(wrapAngle(h - 1.2) / 0.6, 2));
  const gold = Math.exp(-Math.pow(wrapAngle(h - 1.38) / 0.3, 2));
  let L: number;
  let C: number;
  if (ink) {
    L = body
      ? clamp(top - 0.08, 0.4, 0.58 + 0.12 * warmth + 0.06 * gold)
      : clamp(top, 0.48, 0.68 + 0.06 * warmth + 0.05 * gold);
    C = maxChroma(L, h) * (body ? 0.94 : 0.86);
  } else if (body) {
    L = top + (0.94 - top) * 0.18;
    C = maxChroma(L, h) * 0.94;
  } else {
    L = top;
    C = maxChroma(L, h) * 0.95;
  }
  const shade: Vec3 = [L, C, h];
  shades.set(key, shade);
  return shade;
};

const steer = (hue: number, side: number): [number, number] => {
  const offset = wrapAngle(hue - 2.04);
  const next = offset < -0.1 ? -1 : offset > 0.1 ? 1 : side;
  if (next < 0) return [hue - 0.75 * Math.exp(-Math.pow(offset / 0.42, 2)), next];
  return [hue + 0.62 * Math.exp(-Math.pow(offset / 0.36, 2)), next];
};

const glide = (hue: number) => {
  const offset = wrapAngle(hue - 2.04);
  const reach = Math.abs(offset) / 0.12;
  return hue + Math.sign(offset) * 0.32 * reach * Math.E * Math.exp(-reach);
};

const deepen = ([L, C, h]: Vec3, partner: Vec3): Vec3 => {
  if (C < 0.015 && partner[1] < 0.015) return [clamp(L * 0.6, 0.25, 0.45), C, h];
  const hue = C < 0.015 ? partner[2] : h;
  const warmth = Math.exp(-Math.pow(wrapAngle(hue - 1.2) / 0.6, 2));
  const lightness = clamp(L * 0.82, 0.38, 0.64 + 0.08 * warmth);
  return [lightness, Math.min(Math.max(C, 0.11), maxChroma(lightness, hue)), hue];
};

const borrowHue = (own: Vec3, partner: Vec3): Vec3 =>
  own[1] < 0.015 && partner[1] >= 0.015 ? [own[0], own[1], partner[2]] : own;

const tintAt = (level: number, chroma: Vec3): Vec3 | null => {
  const r = Math.max(level - chroma[0], 0);
  const g = Math.max(level - chroma[1], 0);
  const b = Math.max(level - chroma[2], 0);
  const peak = Math.max(r, g, b);
  if (peak <= 0.0001) return null;
  return [r / peak, g / peak, b / peak];
};

const subscribeToMotion = (notify: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

const readMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const passVertex = `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const sceneFragment = `
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform int uCount;
uniform vec4 uBeams[${MAX_RAYS}];
uniform vec4 uLayers[${MAX_RAYS / 4}];
uniform float uScaleX;
uniform float uShiftY;
uniform vec4 uMask;
uniform float uThreshold;
uniform float uGain;
uniform float uKnee;
uniform float uCore;
uniform float uDome;
uniform float uSoften;
uniform float uSpectral;
uniform float uToneTime;
uniform float uWave;
uniform float uNormalize;
uniform vec3 uHeat;
uniform vec3 uLchA;
uniform vec3 uLchB;
in vec2 vUv;
out vec4 fragColor;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

vec3 linearFromLch(vec3 lch) {
  vec3 lab = vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z));
  vec3 lms = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.291485548) * lab;
  lms = lms * lms * lms;
  return mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.707614701) * lms;
}

vec3 blend(float t) {
  float turn = uLchB.z - uLchA.z;
  turn -= TAU * floor((turn + PI) / TAU);
  return vec3(mix(uLchA.x, uLchB.x, t), mix(uLchA.y, uLchB.y, t), uLchA.z + turn * t);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  p.x *= uScaleX;
  p.y += uShiftY;
  float pixel = uScaleX / uRes.y;
  float rays = 0.0;
  float swell = 0.0;
  float tone = 0.0;
  for (int i = 0; i < ${MAX_RAYS}; i++) {
    if (i >= uCount) break;
    vec4 beam = uBeams[i];
    float reach = max(beam.y, pixel * 2.0);
    float d = abs(p.x - beam.x);
    if (beam.z <= 0.0 || d >= reach) continue;
    float z = uLayers[i >> 2][i & 3];
    float u = d / reach;
    float band = 1.0 - smoothstep(min(uCore * (1.0 - uSoften * (1.0 - z)), 0.98), 1.0, u);
    float profile = band * (1.0 - uDome * u * u);
    float shape = profile * beam.z;
    rays += shape;
    swell += profile * beam.w;
    if (uSpectral < 0.5) {
      float index = float(i);
      float seed = fract(sin(index * 127.1 + 935.1) * 43758.5453);
      float pace = fract(sin(index * 269.5 + 1246.4) * 43758.5453);
      tone += shape * (0.5 + 0.5 * sin(TAU * seed + uToneTime * (0.6 + 0.8 * pace)));
    }
  }
  float mask = smoothstep(-uMask.y, 0.0, p.y)
    * (1.0 - smoothstep(-uMask.x, 0.0, p.y))
    * smoothstep(-uMask.z, 1.0, p.x)
    * (1.0 - smoothstep(-1.0, uMask.w, p.x));
  float lift = max(rays - uThreshold, 0.0);
  float signal = lift < 2.0 * uKnee ? lift * lift / (4.0 * uKnee) : lift - uKnee;
  float base = signal * mask * uGain;
  float intensity = pow(base + swell * uWave * mask * uGain / (1.0 + base), 2.2);
  float total = max(rays, 0.0001);
  float m = mix(tone / total, 1.0 - exp(-intensity * 0.6), uSpectral);
  vec3 lch = blend(clamp(m, 0.0, 1.0));
  vec3 color = max(linearFromLch(lch), 0.0);
  float peak = max(max(color.r, color.g), max(color.b, 0.0001));
  color /= mix(1.0, peak, uNormalize);
  color = mix(color, vec3(1.0), smoothstep(uHeat.x, uHeat.y, intensity) * uHeat.z);
  fragColor = vec4(color * intensity, intensity);
}
`;

const downFragment = `
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uThreshold;
in vec2 vUv;
out vec4 fragColor;
vec4 tap(vec2 d) { return texture(uSource, vUv + d * uTexel); }
void main() {
  vec4 color = tap(vec2(0.0)) * 0.125
    + (tap(vec2(-2.0, 2.0)) + tap(vec2(2.0, 2.0)) + tap(vec2(-2.0, -2.0)) + tap(vec2(2.0, -2.0))) * 0.03125
    + (tap(vec2(0.0, 2.0)) + tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0))) * 0.0625
    + (tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)) + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))) * 0.125;
  if (uThreshold > 0.0) {
    float peak = color.a;
    float knee = uThreshold * 0.6;
    float soft = clamp(peak - uThreshold + knee, 0.0, 2.0 * knee);
    soft = soft * soft / (4.0 * knee + 0.00001);
    color *= max(soft, peak - uThreshold) / max(peak, 0.00001);
  }
  fragColor = color;
}
`;

const upFragment = `
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 fragColor;
vec4 tap(vec2 d) { return texture(uSource, vUv + d * uTexel); }
void main() {
  vec4 color = tap(vec2(0.0)) * 4.0
    + (tap(vec2(-1.0, 0.0)) + tap(vec2(1.0, 0.0)) + tap(vec2(0.0, -1.0)) + tap(vec2(0.0, 1.0))) * 2.0
    + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  fragColor = color / 16.0;
}
`;

const compositeFragment = `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uInk;
uniform float uCover;
uniform float uOpacity;
uniform float uExposure;
in vec2 vUv;
out vec4 fragColor;

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 warmFalloff(vec3 rgb) {
  vec3 lms = mat3(0.4122214708, 0.2119034982, 0.0883024619, 0.5363325363, 0.6806995451, 0.2817188376, 0.0514459929, 0.1073969566, 0.6299787005) * rgb;
  lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
  vec3 lab = mat3(0.2104542553, 1.9779984951, 0.0259040371, 0.793617785, -2.428592205, 0.7827717662, -0.0040720468, 0.4505937099, -0.808675766) * lms;
  float chroma = length(lab.yz);
  float hue = atan(lab.z, lab.y);
  float offset = hue - 1.8;
  offset -= 6.28318530718 * floor((offset + 3.14159265359) / 6.28318530718);
  hue -= 0.6 * exp(-offset * offset / 0.16) * (1.0 - smoothstep(0.3, 1.05, lab.x));
  lab = vec3(lab.x, chroma * cos(hue), chroma * sin(hue));
  vec3 back = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.291485548) * lab;
  back = back * back * back;
  return max(mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.707614701) * back, 0.0);
}

void main() {
  vec4 emission = max(texture(uScene, vUv) + texture(uBloom, vUv) * uBloomStrength, 0.0);
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  vec4 color;
  if (uInk > 0.5) {
    vec3 ink = encode(emission.rgb / max(emission.a, 0.0001));
    float cover = 1.0 - exp(-pow(emission.a, 0.4545) * uCover);
    color = vec4(ink, cover * cover * (3.0 - 2.0 * cover));
  } else {
    vec3 light = encode(1.0 - exp(-warmFalloff(emission.rgb) * uExposure));
    float alpha = max(light.r, max(light.g, light.b));
    color = vec4(light / max(alpha, 0.0001), alpha);
  }
  float alive = step(0.004, color.a);
  color.rgb += noise / 255.0;
  color.a = (color.a + noise * alive / 255.0) * uOpacity;
  fragColor = clamp(color, 0.0, 1.0);
}
`;

function createRays(
  root: HTMLDivElement,
  stage: HTMLDivElement,
  settingsRef: { current: Settings },
  onFrame: () => void,
): Controller | null {
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  const canvas = doc.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
  } catch {
    return null;
  }
  renderer.setClearColor(new THREE.Color(0, 0, 0), 0);
  renderer.autoClear = false;
  stage.appendChild(canvas);

  const settings = () => settingsRef.current;
  const floatTargets =
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float");
  const targetType = floatTargets ? THREE.HalfFloatType : THREE.UnsignedByteType;

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  const passScene = new THREE.Scene();
  const pass = new THREE.Mesh(geometry);
  pass.frustumCulled = false;
  passScene.add(pass);

  const passMaterial = (
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform>,
    additive = false,
  ) => {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: passVertex,
      fragmentShader,
      uniforms,
      blending: additive ? THREE.CustomBlending : THREE.NoBlending,
      transparent: additive,
      depthTest: false,
      depthWrite: false,
    });
    if (additive) {
      material.blendEquation = THREE.AddEquation;
      material.blendSrc = THREE.OneFactor;
      material.blendDst = THREE.OneFactor;
      material.blendSrcAlpha = THREE.OneFactor;
      material.blendDstAlpha = THREE.OneFactor;
    }
    return material;
  };

  const beamSlots = Array.from({ length: MAX_RAYS }, () => new THREE.Vector4());
  const layerSlots = Array.from({ length: MAX_RAYS / 4 }, () => new THREE.Vector4());
  const sceneUniforms = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uCount: { value: 0 },
    uBeams: { value: beamSlots },
    uLayers: { value: layerSlots },
    uScaleX: { value: 4.6 },
    uShiftY: { value: -0.5 },
    uMask: { value: new THREE.Vector4(1.3, 0.95, 3, 3) },
    uThreshold: { value: 0.2 },
    uGain: { value: 24 },
    uKnee: { value: 0.06 },
    uCore: { value: 0.35 },
    uDome: { value: 0.4 },
    uSoften: { value: 0.55 },
    uSpectral: { value: 1 },
    uToneTime: { value: 0 },
    uWave: { value: 1.2 },
    uNormalize: { value: 1 },
    uHeat: { value: new THREE.Vector3(2.2, 10.5, 0.85) },
    uLchA: { value: new THREE.Vector3(0.8, 0.2, 2.4) },
    uLchB: { value: new THREE.Vector3(0.9, 0.12, 1.9) },
  };
  const sceneMaterial = passMaterial(sceneFragment, sceneUniforms);

  const target = () =>
    new THREE.WebGLRenderTarget(1, 1, {
      type: targetType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
    });
  const sceneTarget = target();
  const firstBloom = target();
  const bloomTargets = [firstBloom, ...Array.from({ length: 4 }, target)];
  const downUniforms = {
    uSource: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2() },
    uThreshold: { value: 0 },
  };
  const downMaterial = passMaterial(downFragment, downUniforms);
  const upUniforms = { uSource: { value: null as THREE.Texture | null }, uTexel: { value: new THREE.Vector2() } };
  const upMaterial = passMaterial(upFragment, upUniforms, true);
  const compositeUniforms = {
    uScene: { value: sceneTarget.texture },
    uBloom: { value: firstBloom.texture },
    uBloomStrength: { value: 0.1 },
    uInk: { value: 0 },
    uCover: { value: 1.5 },
    uOpacity: { value: 1 },
    uExposure: { value: 1.45 },
  };
  const compositeMaterial = passMaterial(compositeFragment, compositeUniforms);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let sized = false;
  let colorKey = "";
  let ink = false;
  let palette = false;
  let backgroundAt = -10;
  let clock = 0;
  let flickerPhase = 0;
  let chromaPhase = 0;
  let step = 1 / 60;
  let hueA = 0;
  let hueB = 0;
  let side = 1;
  let vivid = 1;
  let huesReady = false;
  let springX = 0;
  let springV = 0;
  let pointerX = 0;
  let introTime = 0;
  let introOn = false;
  let raf = 0;
  let last = 0;
  let visible = false;
  let destroyed = false;
  let lost = false;
  const waves: Wave[] = [];
  const paletteLight: [Vec3, Vec3] = [
    [0.5, 0.2, 4.6],
    [0.8, 0.15, 5.6],
  ];
  const paletteInk: [Vec3, Vec3] = [
    [0.45, 0.2, 4.6],
    [0.6, 0.15, 5.6],
  ];

  const syncColors = () => {
    const s = settings();
    const page = parseColor(s.backgroundColor) ?? ([0.04, 0.04, 0.04] as Vec3);
    const first = s.colors ? parseColor(s.colors[0]) : null;
    const second = s.colors ? parseColor(s.colors[1]) : null;
    const nextInk = luminance(page) > 0.55;
    const nextPalette = !!first && !!second;
    const key = [nextInk, nextPalette, s.colors?.[0], s.colors?.[1]].join("|");
    if (key === colorKey) return;
    colorKey = key;
    ink = nextInk;
    palette = nextPalette;
    if (first && second) {
      const a = toLch(first);
      const b = toLch(second);
      paletteLight[0] = borrowHue(a, b);
      paletteLight[1] = borrowHue(b, a);
      paletteInk[0] = deepen(a, b);
      paletteInk[1] = deepen(b, a);
    }
    compositeUniforms.uInk.value = ink ? 1 : 0;
  };

  const applySize = () => {
    const scale = dpr > 1.4 ? 0.5 : 1;
    const deviceW = Math.max(1, Math.round(width * dpr * scale));
    const deviceH = Math.max(1, Math.round(height * dpr * scale));
    sceneTarget.setSize(deviceW, deviceH);
    sceneUniforms.uRes.value.set(deviceW, deviceH);
    let w = deviceW;
    let h = deviceH;
    for (const bloomTarget of bloomTargets) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      bloomTarget.setSize(w, h);
    }
  };

  const readSize = () => {
    const s = settings();
    const nextWidth = Math.round(root.clientWidth);
    const nextHeight = Math.round(root.clientHeight);
    if (nextWidth < 2 || nextHeight < 2) {
      sized = false;
      return false;
    }
    const nextDpr = Math.min(view.devicePixelRatio || 1, clamp(finite(s.dpr, 2), 0.5, 3));
    if (sized && nextWidth === width && nextHeight === height && nextDpr === dpr) return false;
    sized = true;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    applySize();
    return true;
  };

  const span = () => {
    const s = settings();
    return (width / Math.max(height, 1)) * clamp(finite(s.horizontalScale, 4.6), 0.1, 40);
  };

  const introLength = (count: number) => Math.min(0.055 * count, 1.6) + INTRO_FADE;

  const waveEnergy = (x: number, pace: number, reach: number) => {
    let energy = 0;
    for (const wave of waves) {
      const distance = Math.abs(x - wave.x);
      const local = wave.age - distance / pace;
      if (local <= 0 || local >= WAVE_LIFE) continue;
      const rise = smooth(local / 0.18);
      const tail = 1 - smooth((local - 0.35) / (WAVE_LIFE - 0.35));
      energy += wave.strength * rise * tail * Math.exp(-local / 0.38) * Math.exp(-distance / reach);
    }
    return energy;
  };

  const applyBeams = (s: Settings) => {
    const count = clamp(Math.round(finite(s.rayCount, 25)), 1, MAX_RAYS);
    const field = span();
    const gap = finite(s.raySpacing, 0.27);
    const thick = Math.max(finite(s.rayThickness, 0.35), 0);
    const soft = Math.max(finite(s.edgeSoftness, 0.65), 0);
    const reach = thick + soft;
    const swellAmount = finite(s.widthPulse, 0.1);
    const swellBase = finite(s.widthBase, 0.3);
    const origin = finite(s.originX, 0);
    const layering = clamp(finite(s.depth, 1), 0, 2);
    const parallax = s.interactive && !s.reduced ? clamp(finite(s.parallax, 1), 0, 3) : 0;
    const follow = s.cursorInteraction && !s.reduced ? springX * 2 : 0;
    const rate = clamp(finite(s.flickerRate, 1), 0, 10);
    const t = s.reduced ? START : clock;
    const phase = s.reduced ? START * rate : flickerPhase;
    const tonePhase = s.reduced ? START * rate * CHROMA_PACE : chromaPhase;
    const pace = WAVE_PACE * field;
    const spread = Math.min(0.055 * count, 1.6);
    const fading = introOn && s.intro && !s.reduced;
    const mid = count * 0.5;
    for (let n = 0; n < count; n++) {
      const z = LAYER[n] ?? 0;
      const swell = Math.sin(t * (WIDTH_RATE[n] ?? 0)) * swellAmount + swellBase;
      const flick = phase * (FLICKER[n] ?? 0);
      const pulse = clamp(
        0.5 + 0.5 * (0.78 * Math.sin(flick) + 0.22 * Math.sin(flick * 1.618 + TAU * (DETUNE[n] ?? 0))),
        0,
        1,
      );
      const near = 0.5 + (z - 0.5) * Math.min(layering, 1);
      const x =
        (n - mid) * gap +
        origin +
        follow -
        springX * parallax * 0.05 * field * (near * 1.25 - 0.25);
      const lift = 1 - Math.exp(-waveEnergy(x, pace, field * 0.8));
      const fade = fading ? smooth((introTime - (ORDER[n] ?? 0) * spread) / INTRO_FADE) : 1;
      const size = Math.max(1 + layering * (0.1 - 0.18 * z), 0.2);
      const glow = Math.max(1 + layering * (0.55 * z - 0.45), 0.05);
      beamSlots[n]?.set(
        x,
        Math.max(reach * swell, 0) * size * (1 + 0.12 * lift),
        pulse * glow * fade,
        lift * fade,
      );
      layerSlots[n >> 2]?.setComponent(n & 3, z);
    }
    sceneUniforms.uCount.value = count;
    sceneUniforms.uToneTime.value = tonePhase * 0.45;
    sceneUniforms.uCore.value = clamp(thick / Math.max(reach, 0.0001), 0.05, 1);
    sceneUniforms.uSoften.value = 0.55 * Math.min(layering, 1);
  };

  const applyColors = (s: Settings) => {
    const rate = clamp(finite(s.flickerRate, 1), 0, 10);
    const phase = s.reduced ? START * rate * CHROMA_PACE : chromaPhase;
    const chroma: Vec3 = [
      clamp(0.5 + 0.5 * Math.sin(phase * CHROMA[0]), 0, 1) * Math.max(finite(s.colorShiftR, 1), 0),
      clamp(0.5 + 0.5 * Math.sin(phase * CHROMA[1]), 0, 1) * Math.max(finite(s.colorShiftG, 1), 0),
      clamp(0.5 + 0.5 * Math.sin(phase * CHROMA[2]), 0, 1) * Math.max(finite(s.colorShiftB, 1), 0),
    ];
    const low = Math.min(chroma[0], chroma[1], chroma[2]);
    sceneUniforms.uThreshold.value = 0.2 + 0.5 * Math.min(low, 1.5);
    sceneUniforms.uSpectral.value = palette ? 0 : 1;
    sceneUniforms.uNormalize.value = ink ? 0 : 1;
    sceneUniforms.uHeat.value.set(2.2, 10.5, ink ? 0 : 0.85);
    if (palette) {
      const [a, b] = ink ? paletteInk : paletteLight;
      sceneUniforms.uLchA.value.set(a[0], a[1], a[2]);
      sceneUniforms.uLchB.value.set(b[0], b[1], b[2]);
      return;
    }
    const edge = tintAt(low + 0.1, chroma);
    const body = tintAt(low + 0.38, chroma);
    const edgeLch = edge ? toLch(edge) : null;
    const bodyLch = body ? toLch(body) : null;
    const snap = s.reduced || !huesReady;
    const follow = snap ? 1 : 1 - Math.exp(-step / 0.45);
    const limit = snap ? Math.PI : step * 0.9;
    if (edgeLch) {
      const weight = snap ? 1 : smooth((edgeLch[1] - 0.015) / 0.05);
      const [target, next] = steer(edgeLch[2], side);
      side = next;
      hueA += clamp(wrapAngle(target - hueA) * follow * weight, -limit, limit);
    }
    if (bodyLch) {
      const weight = snap ? 1 : smooth((bodyLch[1] - 0.015) / 0.05);
      const [target] = steer(bodyLch[2], side);
      hueB += clamp(wrapAngle(target - hueB) * follow * weight, -limit, limit);
    }
    const colorful = edgeLch ? smooth((edgeLch[1] - 0.01) / 0.08) : 0;
    vivid += (colorful - vivid) * follow;
    huesReady = true;
    const edgeHue = glide(hueA);
    const a = spectrumShade(edgeHue, ink, false);
    const b = spectrumShade(ink ? edgeHue : glide(hueB), ink, true);
    const saturation = ink ? Math.max(vivid, 0.15) : vivid;
    sceneUniforms.uLchA.value.set(a[0], a[1] * saturation, a[2]);
    sceneUniforms.uLchB.value.set(b[0], b[1] * saturation, b[2]);
  };

  const render = () => {
    if (!sized) return;
    const s = settings();
    if (performance.now() - backgroundAt > 1000) {
      backgroundAt = performance.now();
      syncColors();
    }
    applyBeams(s);
    applyColors(s);
    sceneUniforms.uScaleX.value = clamp(finite(s.horizontalScale, 4.6), 0.1, 40);
    sceneUniforms.uShiftY.value = finite(s.verticalOffset, -0.5);
    sceneUniforms.uMask.value.set(
      Math.max(finite(s.vignetteTop, 1.3), 0.001),
      Math.max(finite(s.vignetteBottom, 0.95), 0.001),
      clamp(finite(s.vignetteLeft, 3), 0, 40),
      clamp(finite(s.vignetteRight, 3), 0, 40),
    );
    sceneUniforms.uGain.value = clamp(finite(s.brightness, 2), 0, 10) * GAIN;
    pass.material = sceneMaterial;
    renderer.setRenderTarget(sceneTarget);
    renderer.render(passScene, camera);
    const bloom = (clamp(finite(s.bloom, 4), 0, 10) / 4) * (ink ? 0.45 : 1);
    if (bloom > 0.001) {
      let source: THREE.WebGLRenderTarget = sceneTarget;
      pass.material = downMaterial;
      for (const bloomTarget of bloomTargets) {
        downUniforms.uThreshold.value = source === sceneTarget ? 0.7 : 0;
        downUniforms.uSource.value = source.texture;
        downUniforms.uTexel.value.set(1 / source.width, 1 / source.height);
        renderer.setRenderTarget(bloomTarget);
        renderer.render(passScene, camera);
        source = bloomTarget;
      }
      pass.material = upMaterial;
      for (let i = bloomTargets.length - 1; i > 0; i--) {
        const from = bloomTargets[i];
        const to = bloomTargets[i - 1];
        if (!from || !to) continue;
        upUniforms.uSource.value = from.texture;
        upUniforms.uTexel.value.set(1 / from.width, 1 / from.height);
        renderer.setRenderTarget(to);
        renderer.render(passScene, camera);
      }
    }
    compositeUniforms.uBloomStrength.value = (bloom * 0.5) / bloomTargets.length;
    compositeUniforms.uOpacity.value = clamp(finite(s.opacity, 1), 0, 1);
    pass.material = compositeMaterial;
    renderer.setRenderTarget(null);
    renderer.render(passScene, camera);
    onFrame();
  };

  const schedule = () => {
    if (destroyed || lost || !visible || raf) return;
    raf = requestAnimationFrame(frame);
  };

  const frame = (now: number) => {
    raf = 0;
    if (destroyed || lost) return;
    const s = settings();
    const dt = last && now - last < 100 ? Math.min(Math.max((now - last) / 1000, 0), 0.05) : 1 / 60;
    last = now;
    step = dt;
    const moving = !s.reduced && !s.paused;
    if (moving) {
      const speed = clamp(finite(s.speed, 0.5), 0, 5);
      const rate = clamp(finite(s.flickerRate, 1), 0, 10);
      clock += dt * speed;
      flickerPhase += dt * soften(speed * rate, 2);
      chromaPhase += dt * soften(speed * rate, 1) * CHROMA_PACE;
    }
    const count = clamp(Math.round(finite(s.rayCount, 25)), 1, MAX_RAYS);
    if (introOn && s.intro && !s.reduced) {
      introTime += dt;
      if (introTime > introLength(count)) introOn = false;
    } else {
      introOn = false;
    }
    const tracking = (s.interactive || s.cursorInteraction) && !s.reduced;
    const goal = tracking ? pointerX : 0;
    if (s.reduced) {
      springX = goal;
      springV = 0;
    } else {
      const omega = 7.2;
      springV += (omega * omega * (goal - springX) - 2 * omega * springV) * dt;
      springX += springV * dt;
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const wave = waves[i];
      if (!wave) continue;
      wave.age += dt;
      if (wave.age > WAVE_LIFE + 1 / WAVE_PACE) waves.splice(i, 1);
    }
    render();
    const settling = Math.abs(goal - springX) > 0.0005 || Math.abs(springV) > 0.0005;
    const animating = moving || settling || introOn || waves.length > 0;
    if (animating && !doc.hidden) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const addWave = (x: number, strength: number) => {
    if (strength <= 0) return;
    if (waves.length >= MAX_WAVES) waves.shift();
    waves.push({ x, age: 0, strength });
  };

  const isControl = (target: EventTarget | null) => {
    const element = target as Element | null;
    return (
      !!element &&
      typeof element.closest === "function" &&
      !!element.closest("a,button,input,textarea,select,label,summary,[role=button],[contenteditable=true]")
    );
  };

  let press: { id: number; x: number; y: number; time: number } | null = null;

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || isControl(event.target)) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
  };

  const onPointerUp = (event: PointerEvent) => {
    const current = press;
    press = null;
    if (!current || current.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 10) return;
    if (performance.now() - current.time > 600) return;
    const s = settings();
    if (!s.interactive || s.reduced || s.paused) return;
    const box = root.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    addWave(((event.clientX - box.left) / box.width - 0.5) * span(), clamp(finite(s.waveStrength, 1), 0, 3));
    schedule();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const box = root.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    pointerX = clamp(((event.clientX - box.left) / box.width - 0.5) * 2, -1, 1);
    schedule();
  };

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointerX = 0;
    schedule();
  };

  const onPointerCancel = () => {
    press = null;
  };

  const onVisibility = () => {
    last = 0;
    schedule();
  };

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const onRestored = () => {
    lost = false;
    colorKey = "";
    schedule();
  };

  const resizeObserver = new ResizeObserver(() => {
    if (readSize()) {
      render();
      schedule();
    }
  });

  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      last = 0;
      schedule();
    },
    { rootMargin: "120px" },
  );

  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointerup", onPointerUp);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerleave", onPointerLeave);
  root.addEventListener("pointercancel", onPointerCancel);
  doc.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  resizeObserver.observe(root);
  intersection.observe(root);
  introOn = settings().intro && !settings().reduced;
  const lead = START * 2;
  const startSpeed = clamp(finite(settings().speed, 0.5), 0, 5);
  const startRate = clamp(finite(settings().flickerRate, 1), 0, 10);
  clock = lead * startSpeed;
  flickerPhase = lead * soften(startSpeed * startRate, 2);
  chromaPhase = lead * soften(startSpeed * startRate, 1) * CHROMA_PACE;
  readSize();
  syncColors();

  return {
    sync: () => {
      backgroundAt = -10;
      readSize();
      last = 0;
      if (!raf && visible) {
        render();
        schedule();
      }
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointercancel", onPointerCancel);
      doc.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      geometry.dispose();
      sceneMaterial.dispose();
      downMaterial.dispose();
      upMaterial.dispose();
      compositeMaterial.dispose();
      sceneTarget.dispose();
      for (const bloomTarget of bloomTargets) bloomTarget.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

export function BlurredRays({
  width = "100%",
  height = "100%",
  className,
  style,
  colors,
  backgroundColor,
  speed = 0.5,
  flickerRate = 1,
  rayCount = 25,
  raySpacing = 0.27,
  rayThickness = 0.35,
  edgeSoftness = 0.65,
  widthPulse = 0.1,
  widthBase = 0.3,
  horizontalScale = 4.6,
  verticalOffset = -0.5,
  originX = 0,
  colorShiftR = 1,
  colorShiftG = 1,
  colorShiftB = 1,
  vignetteTop = 1.3,
  vignetteBottom = 0.95,
  vignetteLeft = 3,
  vignetteRight = 3,
  depth = 1,
  bloom = 4,
  brightness = 2,
  opacity = 1,
  parallax = 1,
  waveStrength = 1,
  interactive = false,
  cursorInteraction = false,
  intro = false,
  paused = false,
  dpr = 1.5,
  onReady,
}: BlurredRaysProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<Controller | null>(null);
  const readyRef = useRef(onReady);
  const reduced = useSyncExternalStore(subscribeToMotion, readMotion, () => false);

  const settings: Settings = {
    colors: colors.length >= 2 ? colors : null,
    backgroundColor,
    speed,
    flickerRate,
    rayCount,
    raySpacing,
    rayThickness,
    edgeSoftness,
    widthPulse,
    widthBase,
    horizontalScale,
    verticalOffset,
    originX,
    colorShiftR,
    colorShiftG,
    colorShiftB,
    vignetteTop,
    vignetteBottom,
    vignetteLeft,
    vignetteRight,
    depth,
    bloom,
    brightness,
    opacity,
    parallax,
    waveStrength,
    interactive,
    cursorInteraction,
    intro,
    paused,
    dpr,
    reduced,
  };
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
    readyRef.current = onReady;
    controllerRef.current?.sync();
  });

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    let ready = false;
    const controller = createRays(root, stage, settingsRef, () => {
      if (ready) return;
      ready = true;
      readyRef.current?.();
    });
    controllerRef.current = controller;
    return () => {
      controller?.destroy();
      controllerRef.current = null;
    };
  }, []);

  return (
    <div ref={rootRef} className={cn("relative overflow-hidden", className)} style={{ width, height, ...style }}>
      <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
    </div>
  );
}
