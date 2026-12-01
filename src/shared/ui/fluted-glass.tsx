import { useEffect, useRef } from "react"

import { readTokenColors } from "./gl-support"

// Рифлёное стекло со сферой — фон GlassBackdrop. Источник — прототип Кирилла 2026-12-01 «tadum-fluted-background»
// (одна HTML-страница, чистый WebGL1 без библиотек): фон-текстура неба на 2D-canvas, неподвижная кобальтовая
// сфера в центре, поверх — медленно движущееся рифлёное стекло: преломление, дисперсия, рассеяние, блики рёбер,
// зерно. Модуль грузится только лениво из glass-backdrop.tsx (React.lazy) и в первый чанк не попадает; из index.ts
// среза не экспортируется.
// Перенесено как есть: вершинный и фрагментный шейдеры, геометрия (единица — min(w, h) карточки, центр и радиус
// сферы, шаг рифления), ход времени (t += dt × speed, dt ≤ 0.06 с), предел пикселей 2.7 Мп.
// Изменено под Tadum:
// - настройки панели «Оптика» — пропсы с умолчаниями 1: refraction («Преломление», 0…2.4), sphereSize («Размер
//   сферы», 0.55…1.55), speed («Скорость движения», 0.15…2.4) — диапазоны прототипа; fluteWidth («Ширина рифления»)
//   — своя шкала: 1 = ширина пластин на проде до 2026-12-01 (Prismatic Slats: ребро 104 px на карточке шире 640 px,
//   80 px уже), 0.25…1.5 (0.25 ≈ шаг прототипа при 100 %). Панели, паузы по пробелу, полноэкранного режима, выбора материала, зума колесом и щипком
//   нет; материал — только «Кобальт» (палитра 0 прототипа);
// - на указатель не реагирует (решение Кирилла 2026-11-30): «рука» uHand прототипа зафиксирована в (.48, .48);
// - цвета — только токены: небо — --glass-sky-1…6, --glass-cobalt…-edge, --glass-ice…-edge, --glass-glow (те же стопы
//   и эллипсы, что у CSS-неба @utility glass-backdrop — одно небо с запасным слоем); сфера — --glass-orb-ground,
//   --glass-orb-pigment, --glass-orb-ink, блик — --glass-orb-highlight, свечение рёбер — --glass-flute-glow;
// - сфера ниже, чем в прототипе (Кирилл 2026-12-01): верхний край — на середине карточки (центр — h/2 + радиус),
//   по горизонтали как в прототипе. Диаметр — от потребителя: sphereSpan (px) + 1.5 ребра («на полторы панели
//   больше ширины прогресс-бара»); без sphereSpan — геометрия прототипа, на широкой карточке диаметр ≥ 37 % ширины; свет сферы считается от её центра, зона вертикального преломления рёбер
//   сдвинута вместе с ней (uDrop); свечение рёбер у тёмного верха (sky) привязано к небу и не сдвигается;
// - читабельность текста (замер — docs/design/02-design-system.md, §4a): потолок яркости над кнопкой и
//   приглушённый блик-«софтбокс» (READABLE ниже); сфера, её размер и небо не меняются;
// - в RTL слой стекла зеркалится (наклон и ход рифления, направление преломления и дисперсии), сфера и небо —
//   нет (mirrored);
// - prefers-reduced-motion — один статичный кадр (t = 0); вне экрана (IntersectionObserver), в скрытой вкладке и
//   при paused — кадры не идут; dpr ≤ 1.5; потеря и восстановление контекста WebGL; контекст с альфой — пока
//   кадра нет (ошибка, потеря контекста), виден CSS-слой неба;
// - программный 2D-рендер прототипа (makeCanvas2D) не перенесён: без WebGL фон — CSS-небо.

export type FlutedGlassProps = {
  /** «Ширина рифления»: 1 = ребро 104 px (карточка шире 640 px) / 80 px (уже), 0.25…1.5. */
  fluteWidth: number
  /** «Преломление»: глубина преломления, 0…2.4. */
  refraction: number
  /** «Размер сферы»: множитель радиуса, 0.55…1.55. */
  sphereSize: number
  /** Ширина (px), которую перекрывает сфера: диаметр = sphereSpan + 1.5 ребра. Нет — геометрия прототипа. */
  sphereSpan: number | undefined
  /** «Скорость движения»: множитель хода времени, 0.15…2.4. */
  speed: number
  /** Зеркалить слой стекла (RTL). */
  mirrored: boolean
  /** Остановить анимацию (статичный кадр). */
  paused: boolean
}

/** Диапазоны настроек «Оптики» (умолчание у всех — 1; шкала ширины рифления — от ширины пластин прода). */
const OPTICS = {
  fluteWidth: { min: 0.25, max: 1.5, step: 0.01 },
  refraction: { min: 0, max: 2.4, step: 0.01 },
  sphereSize: { min: 0.55, max: 1.55, step: 0.01 },
  speed: { min: 0.15, max: 2.4, step: 0.05 },
} as const

// Читабельность белого текста поверх фона (1 — как в прототипе). Подобрано замером кадров карточки лимита
// (360…1440 px, ar/en, 16 моментов анимации): см. docs/design/02-design-system.md, §4a.
// С 2026-12-01 (рёбра 104 / 80 px, сфера = полоса прогресса + 1.5 ребра, небо как в прототипе со льдом справа)
// подписи и суммы под полосой падают на светлое: лёд справа (без преломления и без сферы — 3.9:1 у суммы справа
// на 768 px), преломлённую макушку сферы и пятно кобальта. Приглушением блика это не лечится (блик 0 и кромка 0 —
// всё равно 3.9…4.0:1), поэтому главный инструмент — потолок яркости над кнопкой (ceiling): выше 66 % высоты
// карточки линейная яркость ≤ 0.095 (мягкое колено), к 95 % потолок плавно уходит — низ неба, лёд и свечение под
// кнопкой как в прототипе. Подбор: 0.15 — подпись белым 75 % 3.8:1, 0.12 — 4.3:1, 0.095 — ≥ 4.85:1; переход
// 66→82 % давал заметную «линию горизонта», 66→95 % — плавный. Блик и кромка — как в прошлом замере (выше 66 %
// их всё равно ограничивает потолок; при блике 1 белая кнопка теряет контур, 1.76:1). Повышать — только с новым
// замером.
const READABLE = {
  /** Сила блика-«софтбокса» и ленты на макушке: широкая карточка / узкая. */
  softbox: { wide: 0.5, narrow: 0.3 },
  /** Сила светлой кромки (side) и вуали по краю сферы (1 — как в прототипе). */
  veil: 1,
  /** Потолок линейной яркости cap до доли высоты from; к to — без потолка. */
  ceiling: { cap: 0.095, from: 0.66, to: 0.95 },
} as const

const VERTEX = `
attribute vec2 aPos;
varying vec2 uv;
void main(){
    uv = aPos * vec2(0.5,-0.5) + 0.5;
    gl_Position = vec4(aPos,0.0,1.0);
}`

const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform vec2 uSize, uOrb;
uniform vec3 uGround, uPigment, uInk, uHighlight, uGlow;
uniform float uTime, uRadius, uPitch, uDepth, uMirror, uSoftbox, uVeil, uDrop, uCap, uCapFrom, uCapTo;
uniform sampler2D uBackdrop;
// Указатель не учитывается: «рука» прототипа неподвижна.
const vec2 HAND = vec2(.48,.48);

float hash(vec2 pixel){
    return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056,0.00583715))));
}
vec3 ground(vec2 p){
    vec2 st = p/uSize;
    vec2 drift = .008 * vec2(sin(uTime*.17), sin(uTime*.21)) + (HAND-.5)*.013;
    return texture2D(uBackdrop, clamp(st+drift, 0., 1.)).rgb;
}
// Сфера с широкой полосой студийного света на макушке.
vec3 porcelain(vec2 p, float frost){
    vec3 bg = ground(p);
    vec2 s = (p-uOrb)/uRadius;
    float d = length(s);
    if(d>1.006+frost*.027) return bg;
    vec3 n = normalize(vec3(s, sqrt(max(0.00005,1.0-dot(s,s)))));
    vec2 gaze = (HAND-.5)*vec2(.40,.22);
    vec3 key = normalize(vec3(.35+gaze.x,-.82+gaze.y,.35));
    float illum = dot(n,key);
    vec3 paint = mix(uInk,uPigment, pow(smoothstep(-.31,.94,illum),1.45));
    vec3 crown = normalize(vec3(-.27+gaze.x,-.96+gaze.y*.25,.18+.08*sin(uTime*.29)));
    float sheen = max(dot(n,crown),0.0);
    vec2 strip = vec2((s.x+.12-gaze.x)/.68,(s.y+.947+gaze.y*.16)/.135);
    float ribbon = exp(-dot(strip,strip));
    float softbox = (pow(sheen,8.0)*.80 + pow(sheen,38.0)*.66 + ribbon*.71)*uSoftbox;
    float side = smoothstep(.48,1.,d) * smoothstep(-.3,.92, n.x+.17*n.y);
    paint = mix(paint,mix(uPigment,uGround,.79),side*.69*uVeil);
    paint = mix(paint,uHighlight,clamp(softbox,0.,1.));
    float haze = smoothstep(.64,1.,d)*smoothstep(-.03,.88,n.y)*.52;
    float veil = max(haze,pow(1.0-n.z,1.92)*.79)*(1.-.70*clamp(softbox,0.,1.))*uVeil;
    paint = mix(paint, bg, veil);
    float silhouette = 1.0-smoothstep(.995-frost*(.13+.105*smoothstep(-.5,.8,s.y)),1.004+frost*.027,d);
    return mix(bg,paint,silhouette);
}
void main(){
    vec2 p=uv*uSize;
    float pitch=uPitch;
    vec2 q=p;
    // RTL: рифление и преломление зеркалятся относительно вертикальной оси карточки, сфера и небо — нет.
    float fx = uMirror>0. ? uSize.x-p.x : p.x;
    float phase = uTime*.115 + (HAND.x-.5)*.18;
    float fold=fract((fx+p.y*.115)/pitch-phase);
    float flank=pow(fold,.65);
    float lens=(.72-1.52*flank);
    float slow=sin(uTime*.32+p.y*2.8);
    float tilt=(HAND.x-.5)*.7+slow*.13;
    float bend=uDepth*(.86+.14*cos(p.y*3.3+uTime*.21));
    float beam=exp(-fold*19.);
    float side=uMirror>0. ? -1. : 1.;
    q.x+=side*pitch*bend*(1.03+lens*.96+tilt);
    // Вертикальный сдвиг преломления гаснет к низу сферы: зона сдвинута вниз вместе со сферой (uDrop — сдвиг центра
    // сферы от места в прототипе, доля высоты), чтобы макушка за стеклом выглядела как в прототипе.
    q.y-=pitch*bend*(.10+.63*flank+tilt*lens+.17*slow)*(1.-smoothstep(.46+uDrop,.84+uDrop,uv.y));
    float dispersion=pitch*bend*(.005+.021*pow(abs(lens),2.));
    float sky=1.-smoothstep(.04,.72,uv.y);
    float glow=(.016+.19*sky)*pow(1.-fold,3.) + (.062+.15*sky)*beam;
    float fibre=exp(-(1.-fold)*17.)*(.032+.14*sky);
    vec3 glass=porcelain(q,1.);
    vec2 split=vec2(side*dispersion,dispersion*.30);
    glass.r=porcelain(q+split,1.).r;
    glass.b=porcelain(q-split,1.).b;
    // Лёгкое рассеяние смягчает изображение в толстой части каждого ребра.
    vec2 blur=vec2(pitch*.025*uDepth,pitch*.047*uDepth);
    glass=mix(glass,(porcelain(q+blur,1.)+porcelain(q-blur,1.))*.5,.31);
    glass=mix(glass,uGlow,glow*.62);
    glass-=vec3(fibre*.83,fibre*.77,fibre*.52);
    vec3 colour=max(glass,vec3(0.));
    // Потолок яркости над кнопкой (READABLE.ceiling): до uCapFrom высоты — не выше uCap (линейная яркость), к uCapTo
    // потолок плавно уходит; мягкое колено от 60 % потолка, оттенок сохраняется.
    vec3 lin=pow(colour,vec3(2.2));
    float L=dot(lin,vec3(.2126,.7152,.0722));
    float cap=mix(uCap,1.,smoothstep(uCapFrom,uCapTo,uv.y));
    float knee=.6*cap;
    float Lc=L<knee ? L : knee+(cap-knee)*(1.-exp(-(L-knee)/max(cap-knee,1e-4)));
    colour=pow(lin*(Lc/max(L,1e-5)),vec3(1./2.2));
    float noise=hash(gl_FragCoord.xy)-.5;
    float second=hash(floor(gl_FragCoord.xy*.5)+vec2(17.,32.))-.5;
    float grain=(noise*.70+second*.30)*.022;
    gl_FragColor=vec4(clamp(colour+grain,0.,1.),1.);
}`

// Токены: небо (как у CSS-слоя), сфера и свет.
const SKY = ["--glass-sky-1", "--glass-sky-2", "--glass-sky-3", "--glass-sky-4", "--glass-sky-5", "--glass-sky-6"] as const
const TOKENS = [
  ...SKY,
  "--glass-cobalt",
  "--glass-cobalt-2",
  "--glass-cobalt-3",
  "--glass-cobalt-4",
  "--glass-cobalt-edge",
  "--glass-ice",
  "--glass-ice-2",
  "--glass-ice-3",
  "--glass-ice-4",
  "--glass-ice-edge",
  "--glass-glow",
  "--glass-orb-ground",
  "--glass-orb-pigment",
  "--glass-orb-ink",
  "--glass-orb-highlight",
  "--glass-flute-glow",
] as const
type Token = (typeof TOKENS)[number]
type Rgb = readonly [number, number, number]
type Palette = Record<Token, Rgb>

// Стопы неба — как в makeBackdrop() прототипа и в @utility glass-backdrop (globals.css).
const SKY_STOPS = [0.22, 0.4, 0.57, 0.74, 0.89, 1] as const
const SPOT_STOPS = [
  [0, "--glass-cobalt", 0.96],
  [0.22, "--glass-cobalt-2", 0.86],
  [0.44, "--glass-cobalt-3", 0.58],
  [0.66, "--glass-cobalt-4", 0.26],
  [0.84, "--glass-cobalt-edge", 0.06],
  [1, "--glass-cobalt-edge", 0],
] as const
const ICE_STOPS = [
  [0, "--glass-ice", 0.95],
  [0.24, "--glass-ice-2", 0.84],
  [0.46, "--glass-ice-3", 0.54],
  [0.67, "--glass-ice-4", 0.23],
  [0.85, "--glass-ice-edge", 0.05],
  [1, "--glass-ice-edge", 0],
] as const
const GLOW_STOPS = [0.98, 0.9, 0.64, 0.3, 0.07, 0] as const
const GLOW_POSITIONS = [0, 0.22, 0.43, 0.64, 0.83, 1] as const
const TEXTURE = 512
// Радиус сферы на широкой карточке без sphereSpan — не меньше этой доли ширины (диаметр ≥ 37 % ширины).
const WIDE_SPHERE = 0.185
// Ширина ребра (период рифления) при fluteWidth = 1, px — как пластины Prismatic Slats на проде до 2026-12-01
// (Кирилл 2026-12-01: «сделай примерно как сейчас на проде ширину панелей»); узкая — карточка уже 640 px.
const REED_WIDE = 104
const REED_NARROW = 80
const NARROW = 640
// Сфера шире sphereSpan на столько рёбер (Кирилл 2026-12-01: «на полторы панели больше ширины прогресс-бара»).
const SPAN_REEDS = 1.5
// Центр сферы по вертикали в прототипе (доля высоты) — от него считается сдвиг зоны вертикального преломления.
const PROTOTYPE_ORB_Y = 0.515
const MAX_DPR = 1.5
const MAX_PIXELS = 2_700_000
const MAX_STEP = 0.06

function readPalette(element: Element): Palette | null {
  const colors = readTokenColors(element, TOKENS)
  if (!colors) return null
  const entries = TOKENS.map((name, index) => {
    const hex = colors[index] ?? ""
    const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16)
    const rgb: Rgb = [channel(1), channel(3), channel(5)]
    return [name, rgb] as const
  })
  return Object.fromEntries(entries) as Palette
}

const css = ([r, g, b]: Rgb, alpha = 1) => `rgb(${r} ${g} ${b} / ${alpha})`
const unit = (rgb: Rgb) => rgb.map((channel) => channel / 255)

/** Фон-текстура неба (makeBackdrop прототипа): вертикаль, два пятна кобальта у нижних краёв, свечение снизу. */
function paintBackdrop(palette: Palette) {
  const texture = document.createElement("canvas")
  texture.width = TEXTURE
  texture.height = TEXTURE
  const ctx = texture.getContext("2d")
  if (!ctx) return null
  ctx.scale(TEXTURE, TEXTURE)
  const sky = ctx.createLinearGradient(0, 0, 0, 1)
  SKY.forEach((name, index) => sky.addColorStop(SKY_STOPS[index] ?? 1, css(palette[name])))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1, 1)
  const ellipse = (x: number, y: number, rx: number, ry: number, stops: readonly (readonly [number, string])[]) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [position, colour] of stops) gradient.addColorStop(position, colour)
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  const stops = (list: typeof SPOT_STOPS | typeof ICE_STOPS) =>
    list.map(([position, name, alpha]) => [position, css(palette[name], alpha)] as const)
  // Как makeBackdrop() прототипа (Кирилл 2026-12-01: «общий градиент … как в архивном файле WebGL»): кобальт слева,
  // лёд справа, свечение снизу.
  ellipse(0.02, 0.8, 0.76, 0.49, stops(SPOT_STOPS))
  ellipse(0.96, 0.88, 0.78, 0.61, stops(ICE_STOPS))
  ellipse(
    0.46,
    1.18,
    1.05,
    0.54,
    GLOW_STOPS.map((alpha, index) => [GLOW_POSITIONS[index] ?? 1, css(palette["--glass-glow"], alpha)] as const),
  )
  return texture
}

type Frame = {
  width: number
  height: number
  time: number
  settings: FlutedGlassProps
}

const UNIFORMS = [
  "Size",
  "Orb",
  "Ground",
  "Pigment",
  "Ink",
  "Highlight",
  "Glow",
  "Time",
  "Radius",
  "Pitch",
  "Depth",
  "Mirror",
  "Softbox",
  "Veil",
  "Drop",
  "Cap",
  "CapFrom",
  "CapTo",
] as const

/** Программа, треугольник на весь экран и текстура неба; null — WebGL недоступен или шейдер не собрался. */
function createRenderer(canvas: HTMLCanvasElement, palette: Palette) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  })
  if (!gl || gl.isContextLost()) return null
  const backdrop = paintBackdrop(palette)
  if (!backdrop) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, "aPos")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, backdrop)
  gl.uniform1i(gl.getUniformLocation(program, "uBackdrop"), 0)
  const loc = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, `u${name}`)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >
  gl.uniform3fv(loc.Ground, unit(palette["--glass-orb-ground"]))
  gl.uniform3fv(loc.Pigment, unit(palette["--glass-orb-pigment"]))
  gl.uniform3fv(loc.Ink, unit(palette["--glass-orb-ink"]))
  gl.uniform3fv(loc.Highlight, unit(palette["--glass-orb-highlight"]))
  gl.uniform3fv(loc.Glow, unit(palette["--glass-flute-glow"]))
  gl.uniform1f(loc.Veil, READABLE.veil)
  gl.uniform1f(loc.Cap, READABLE.ceiling.cap)
  gl.uniform1f(loc.CapFrom, READABLE.ceiling.from)
  gl.uniform1f(loc.CapTo, READABLE.ceiling.to)

  return ({ width, height, time, settings }: Frame) => {
    // Геометрия прототипа: единица — меньшая сторона карточки.
    const side = Math.min(width, height)
    const size = [width / side, height / side] as const
    const land = width > height
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(loc.Size, size[0], size[1])
    // Ребро в px: 104 / 80 × fluteWidth; в единицах шейдера — делённое на единицу (меньшую сторону карточки).
    const reed = (width < NARROW ? REED_NARROW : REED_WIDE) * settings.fluteWidth
    // Радиус: от sphereSpan (диаметр = sphereSpan + 1.5 ребра, Кирилл 2026-12-01); без него — как в прототипе, на
    // широкой карточке диаметр не меньше 37 % ширины. sphereSize — множитель сверху.
    const base = Math.min(0.407 * size[0], 0.365 * size[1])
    const span = settings.sphereSpan
    const geometric = land ? Math.max(base, WIDE_SPHERE * size[0]) : base
    const radius = (span !== undefined && span > 0 ? (span + SPAN_REEDS * reed) / 2 / side : geometric) * settings.sphereSize
    // Сфера ниже, чем в прототипе (Кирилл 2026-12-01): верхний край — на середине карточки, центр — h/2 + радиус;
    // по горизонтали — как в прототипе. Свет сферы (блик, лента, кромка, дымка) считается от её центра и радиуса.
    const orbY = 0.5 * size[1] + radius
    gl.uniform2f(loc.Orb, (land ? 0.522 : 0.512) * size[0], orbY)
    gl.uniform1f(loc.Radius, radius)
    gl.uniform1f(loc.Drop, (orbY - PROTOTYPE_ORB_Y * size[1]) / size[1])
    gl.uniform1f(loc.Pitch, reed / side)
    gl.uniform1f(loc.Depth, settings.refraction)
    gl.uniform1f(loc.Mirror, settings.mirrored ? 1 : 0)
    gl.uniform1f(loc.Time, time)
    gl.uniform1f(loc.Softbox, land ? READABLE.softbox.wide : READABLE.softbox.narrow)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 1))

/** Рендер-цикл: кадры идут, только когда видно, вкладка активна, нет паузы и reduced-motion. */
function mount(canvas: HTMLCanvasElement, read: () => FlutedGlassProps) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const palette = readPalette(canvas)
  let render = palette ? createRenderer(canvas, palette) : null
  let time = 0
  let previous = 0
  let raf = 0
  let visible = true
  let disposed = false

  const running = () => {
    const s = read()
    return Boolean(render) && visible && !document.hidden && !s.paused && !motion.matches
  }

  const draw = () => {
    if (!render) return
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width < 1 || height < 1) return
    const scale = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (width * height)))
    const rw = Math.max(1, Math.round(width * scale))
    const rh = Math.max(1, Math.round(height * scale))
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw
      canvas.height = rh
    }
    const raw = read()
    const settings: FlutedGlassProps = {
      ...raw,
      fluteWidth: clamp(raw.fluteWidth, OPTICS.fluteWidth),
      refraction: clamp(raw.refraction, OPTICS.refraction),
      sphereSize: clamp(raw.sphereSize, OPTICS.sphereSize),
      speed: clamp(raw.speed, OPTICS.speed),
    }
    render({ width, height, time: motion.matches ? 0 : time, settings })
  }

  const tick = (now: number) => {
    raf = 0
    if (disposed) return
    const delta = previous ? Math.min(MAX_STEP, (now - previous) / 1000) : 0
    previous = now
    if (running()) time += delta * clamp(read().speed, OPTICS.speed)
    draw()
    if (running()) raf = requestAnimationFrame(tick)
    else previous = 0
  }

  /** Перерисовать (смена настроек, размера, видимости) и, если можно, продолжить анимацию. */
  const wake = () => {
    if (disposed || raf) return
    if (!running()) {
      previous = 0
      draw()
      return
    }
    raf = requestAnimationFrame(tick)
  }

  const resize = new ResizeObserver(() => {
    draw()
    wake()
  })
  resize.observe(canvas)
  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting)
    wake()
  })
  intersection.observe(canvas)
  const onVisibility = () => wake()
  const onLost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(raf)
    raf = 0
    render = null
  }
  const onRestored = () => {
    render = palette ? createRenderer(canvas, palette) : null
    wake()
  }
  document.addEventListener("visibilitychange", onVisibility)
  motion.addEventListener("change", wake)
  canvas.addEventListener("webglcontextlost", onLost)
  canvas.addEventListener("webglcontextrestored", onRestored)
  draw()
  wake()

  return {
    wake,
    dispose: () => {
      disposed = true
      cancelAnimationFrame(raf)
      resize.disconnect()
      intersection.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      motion.removeEventListener("change", wake)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
    },
  }
}

export function FlutedGlass(props: FlutedGlassProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const settingsRef = useRef(props)
  const wakeRef = useRef<() => void>(() => undefined)
  const { fluteWidth, refraction, sphereSize, sphereSpan, speed, mirrored, paused } = props

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const loop = mount(canvas, () => settingsRef.current)
    wakeRef.current = loop.wake
    return () => {
      wakeRef.current = () => undefined
      loop.dispose()
    }
  }, [])

  useEffect(() => {
    settingsRef.current = { fluteWidth, refraction, sphereSize, sphereSpan, speed, mirrored, paused }
    wakeRef.current()
  }, [fluteWidth, refraction, sphereSize, sphereSpan, speed, mirrored, paused])

  return <canvas ref={canvasRef} data-slot="fluted-glass" className="block size-full" />
}
