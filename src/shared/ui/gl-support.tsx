import { Component, type ReactNode } from "react"

// Общее для поверхностей с ленивым WebGL-слоем (GlassBackdrop, RaysCard): проверка WebGL и WebGL2, перевод цвета
// токена в #rrggbb и граница ошибок слоя. Модуль лёгкий (без three.js), в index.ts среза не входит.

let webgl2: boolean | undefined
let webgl1: boolean | undefined

/** WebGL1 доступен (рифлёное стекло GlassBackdrop — чистый WebGL1). Проверка один раз, контекст сразу освобождается. */
export function hasWebgl() {
  if (webgl1 !== undefined) return webgl1
  try {
    const gl = document.createElement("canvas").getContext("webgl")
    webgl1 = Boolean(gl)
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    webgl1 = false
  }
  return webgl1
}

/** WebGL2 доступен (three.js r163+ требует WebGL2). Проверка один раз, контекст сразу освобождается. */
export function hasWebgl2() {
  if (webgl2 !== undefined) return webgl2
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    webgl2 = Boolean(gl)
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    webgl2 = false
  }
  return webgl2
}

/** Цвет CSS (любой синтаксис) → #rrggbb через 2D-canvas: THREE.Color и шейдеры не разбирают rgb() без запятых и oklch. */
function toHex(value: string) {
  const probe = document.createElement("canvas")
  probe.width = 1
  probe.height = 1
  const ctx = probe.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
}

/** Цвета токенов (имена --*) элемента в #rrggbb; null, если хоть один не разобран. */
export function readTokenColors(element: Element, names: readonly string[]) {
  const style = getComputedStyle(element)
  const colors = names.map((name) => toHex(style.getPropertyValue(name).trim()))
  return colors.every((color): color is string => Boolean(color)) ? colors : null
}

/** Ошибка WebGL (контекст не создан, шейдер не собрался) — слой снимается, остаётся CSS-фон поверхности. */
export class GlBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? null : this.props.children
  }
}
