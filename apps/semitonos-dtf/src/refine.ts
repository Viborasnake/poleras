/** Small, deterministic cleanup passes used after screening. */
export const maxWhiteCutoutPreSmooth = 5
export function maxPreSmooth(settings: {enabled: boolean; background: string}) {
  return !settings.enabled && settings.background === 'white' ? maxWhiteCutoutPreSmooth : 2
}

export function smoothRgba(data: Uint8ClampedArray, width: number, height: number, radius: number) {
  const r = Math.max(0, Math.min(maxWhiteCutoutPreSmooth, Math.round(radius)))
  if (!r) return data
  const out = new Uint8ClampedArray(data.length)
  const area = (r * 2 + 1) ** 2
  const stride = width * 4
  const columns = new Uint16Array(stride)
  const sum = new Uint16Array(4)
  const clampX = (x: number) => Math.max(0, Math.min(width - 1, x)) * 4
  const clampY = (y: number) => Math.max(0, Math.min(height - 1, y)) * stride

  // Slide the same clamped box over the rows and columns, rounding only once.
  for (let dy = -r; dy <= r; dy++) {
    const row = clampY(dy)
    for (let i = 0; i < stride; i++) columns[i] += data[row + i]
  }
  for (let y = 0; y < height; y++) {
    sum.fill(0)
    for (let dx = -r; dx <= r; dx++) {
      const column = clampX(dx)
      for (let c = 0; c < 4; c++) sum[c] += columns[column + c]
    }
    for (let x = 0; x < width; x++) {
      const i = y * stride + x * 4
      const left = clampX(x - r), right = clampX(x + r + 1)
      for (let c = 0; c < 4; c++) {
        out[i + c] = Math.round(sum[c] / area)
        sum[c] += columns[right + c] - columns[left + c]
      }
    }
    const top = clampY(y - r), bottom = clampY(y + r + 1)
    for (let i = 0; i < stride; i++) columns[i] += data[bottom + i] - data[top + i]
  }
  return out
}

export function flattenSelectedColor(data: Uint8ClampedArray, color: string, tolerance: number) {
  const match = /^#?([0-9a-f]{6})$/i.exec(color)
  if (!match) return new Uint8ClampedArray(data)
  const target = [parseInt(match[1].slice(0, 2), 16), parseInt(match[1].slice(2, 4), 16), parseInt(match[1].slice(4, 6), 16)]
  const limit = Math.max(0, Math.min(100, tolerance)) / 100 * 441
  const out = new Uint8ClampedArray(data)
  for (let i = 0; i < out.length; i += 4) {
    if (Math.hypot(data[i] - target[0], data[i + 1] - target[1], data[i + 2] - target[2]) <= limit) {
      out[i] = target[0]; out[i + 1] = target[1]; out[i + 2] = target[2]
    }
  }
  return out
}

export function applyColorCorrection(data: Uint8ClampedArray, mask: Uint8Array, color: string, tolerance = 0) {
  const match = /^#?([0-9a-f]{6})$/i.exec(color)
  if (!match) return data
  const r = parseInt(match[1].slice(0, 2), 16), g = parseInt(match[1].slice(2, 4), 16), b = parseInt(match[1].slice(4, 6), 16)
  const limit = Math.max(0, Math.min(100, tolerance)) / 100 * 441
  const out = new Uint8ClampedArray(data)
  for (let p = 0; p < mask.length; p++) if (mask[p] && Math.hypot(data[p * 4] - r, data[p * 4 + 1] - g, data[p * 4 + 2] - b) <= limit) {
    const i = p * 4
    out[i] = r; out[i + 1] = g; out[i + 2] = b
  }
  return out
}

/** Restores protected ink after dot cleanup while respecting the output alpha mode. */
export function restoreProtectedPixels(output: Uint8ClampedArray, colors: Uint8ClampedArray, source: Uint8ClampedArray, mask: Uint8Array, solidAlpha: boolean, smoothEdge: boolean) {
  for (let p = 0; p < mask.length; p++) if (mask[p]) {
    const i = p * 4
    output[i] = colors[i]
    output[i + 1] = colors[i + 1]
    output[i + 2] = colors[i + 2]
    output[i + 3] = source[i + 3] === 0 ? 0 : solidAlpha || !smoothEdge ? 255 : source[i + 3]
  }
}

/** Removes connected alpha islands smaller than the requested pixel area. */
export function removeSmallParticles(data: Uint8ClampedArray, width: number, height: number, minArea: number) {
  const threshold = Math.max(0, Math.floor(minArea))
  if (!threshold) return 0
  const visited = new Uint8Array(width * height)
  const removed = new Uint8Array(width * height)
  let removedPixels = 0
  for (let start = 0; start < visited.length; start++) {
    if (visited[start] || data[start * 4 + 3] === 0) continue
    const component: number[] = [start]
    visited[start] = 1
    for (let cursor = 0; cursor < component.length; cursor++) {
      const p = component[cursor], x = p % width, y = Math.floor(p / width)
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue
        const nx = x + ox, ny = y + oy
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
        const next = ny * width + nx
        if (!visited[next] && data[next * 4 + 3] > 0) { visited[next] = 1; component.push(next) }
      }
    }
    if (component.length < threshold) {
      for (const p of component) { removed[p] = 1; removedPixels++ }
    }
  }
  for (let p = 0; p < removed.length; p++) if (removed[p]) {
    const i = p * 4
    data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0
  }
  return removedPixels
}

/** Removes tiny connected dots using the area implied by their diameter. */
export function removeTinyDots(data: Uint8ClampedArray, width: number, height: number, minSize: number) {
  const threshold = Math.ceil(Math.PI * (Math.max(0, minSize) / 2) ** 2)
  return removeSmallParticles(data, width, height, threshold > 1 ? threshold : 0)
}

/** Contracts the visible selection around every outer and interior contour. */
export function shrinkAlphaMask(data: Uint8ClampedArray, width: number, height: number, pixels: number) {
  const radius = Math.max(0, Math.floor(pixels))
  if (!radius) return 0
  const visible = new Uint8Array(width * height)
  for (let p = 0; p < visible.length; p++) visible[p] = data[p * 4 + 3] > 0 ? 1 : 0

  let removedPixels = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = y * width + x
    if (!visible[p]) continue
    let keep = true
    for (let oy = -radius; oy <= radius && keep; oy++) for (let ox = -radius; ox <= radius; ox++) {
      const nx = x + ox, ny = y + oy
      if (nx < 0 || nx >= width || ny < 0 || ny >= height || !visible[ny * width + nx]) {
        keep = false
        break
      }
    }
    if (!keep) {
      const i = p * 4
      data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0
      removedPixels++
    }
  }
  return removedPixels
}
