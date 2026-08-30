import * as THREE from 'three'

/**
 * 程序化纹理生成器：
 * 使用 Canvas 2D API 生成木纹、织物、布料等纹理贴图，
 * 无需外部资源文件，所有纹理同步生成并缓存复用。
 */
export class TextureGenerator {
  private static readonly cache = new Map<string, THREE.CanvasTexture>()

  /** 获取缓存纹理，不存在则生成 */
  private static getOrCreate(key: string, generator: (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => void, size = 256): THREE.CanvasTexture {
    const cached = this.cache.get(key)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    generator(canvas, ctx)

    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true

    this.cache.set(key, texture)
    return texture
  }

  // ==================== 织物纹理（灰白底，用于可换色部件） ====================

  /** 柔和织物纹理 — 灰度底，叠加 mat.color 实现换色 */
  static fabric(): THREE.CanvasTexture {
    return this.getOrCreate('fabric', (canvas, ctx) => {
      const s = canvas.width

      // 灰白底色
      ctx.fillStyle = '#f5f3f0'
      ctx.fillRect(0, 0, s, s)

      // 编织纹理（水平+垂直线）
      const gridSize = 8
      ctx.strokeStyle = 'rgba(0,0,0,0.03)'
      ctx.lineWidth = 0.5
      for (let i = 0; i < s; i += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(s, i)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, s)
        ctx.stroke()
      }

      // 细微噪点
      const imageData = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < imageData.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 12
        imageData.data[i] += noise
        imageData.data[i + 1] += noise
        imageData.data[i + 2] += noise
      }
      ctx.putImageData(imageData, 0, 0)

      // 柔和的随机斑点
      for (let j = 0; j < 60; j++) {
        const x = Math.random() * s
        const y = Math.random() * s
        const r = 1 + Math.random() * 3
        const alpha = 0.01 + Math.random() * 0.03
        ctx.fillStyle = `rgba(0,0,0,${alpha})`
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }, 256)
  }

  // ==================== 木纹纹理 ====================

  /** 浅色木纹 — 用于床架、柜体、桌面等暖色木质部件 */
  static wood(): THREE.CanvasTexture {
    return this.getOrCreate('wood', (canvas, ctx) => {
      const s = canvas.width

      // 暖棕色底色
      ctx.fillStyle = '#d9b68a'
      ctx.fillRect(0, 0, s, s)

      // 木纹条纹（多层正弦波模拟年轮）
      for (let y = 0; y < s; y++) {
        const alpha = 0.02 + Math.abs(Math.sin(y * 0.08 + Math.sin(y * 0.02) * 2)) * 0.12
        const r = 180 + Math.sin(y * 0.05) * 15
        const g = 140 + Math.sin(y * 0.05 + 1) * 10
        const b = 100 + Math.sin(y * 0.05 + 2) * 8
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`
        ctx.fillRect(0, y, s, 1)
      }

      // 垂直纹理细线
      for (let x = 0; x < s; x++) {
        if (Math.random() < 0.2) {
          const alpha = 0.015 + Math.random() * 0.03
          ctx.fillStyle = `rgba(0,0,0,${alpha})`
          ctx.fillRect(x, 0, 1, s)
        }
      }

      // 微小结节/斑点
      for (let i = 0; i < 20; i++) {
        const cx = Math.random() * s
        const cy = Math.random() * s
        const r = 1.5 + Math.random() * 4
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        grad.addColorStop(0, 'rgba(80,50,30,0.15)')
        grad.addColorStop(0.5, 'rgba(80,50,30,0.05)')
        grad.addColorStop(1, 'rgba(80,50,30,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }, 256)
  }

  /** 深色木纹 — 用于桌腿、床腿等深色木质部件 */
  static darkWood(): THREE.CanvasTexture {
    return this.getOrCreate('darkWood', (canvas, ctx) => {
      const s = canvas.width

      ctx.fillStyle = '#b08968'
      ctx.fillRect(0, 0, s, s)

      for (let y = 0; y < s; y++) {
        const alpha = 0.03 + Math.abs(Math.sin(y * 0.1 + Math.sin(y * 0.03) * 1.5)) * 0.14
        const r = 140 + Math.sin(y * 0.06) * 12
        const g = 100 + Math.sin(y * 0.06 + 1) * 8
        const b = 70 + Math.sin(y * 0.06 + 2) * 6
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`
        ctx.fillRect(0, y, s, 1)
      }

      for (let x = 0; x < s; x++) {
        if (Math.random() < 0.15) {
          ctx.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.04})`
          ctx.fillRect(x, 0, 1, s)
        }
      }
    }, 256)
  }

  // ==================== 布料纹理 ====================

  /** 床垫/被子布料 — 白色底，柔和织物纹理 */
  static cloth(colorHex = '#fdfbf7'): THREE.CanvasTexture {
    const key = `cloth_${colorHex}`
    return this.getOrCreate(key, (canvas, ctx) => {
      const s = canvas.width

      ctx.fillStyle = colorHex
      ctx.fillRect(0, 0, s, s)

      // 细微网格编织
      ctx.strokeStyle = 'rgba(0,0,0,0.025)'
      ctx.lineWidth = 0.5
      const step = 6
      for (let i = 0; i < s; i += step) {
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(s, i)
        ctx.stroke()
      }
      for (let i = 2; i < s; i += step) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, s)
        ctx.stroke()
      }

      // 随机噪点
      const imageData = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < imageData.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 8
        imageData.data[i] += noise
        imageData.data[i + 1] += noise
        imageData.data[i + 2] += noise
      }
      ctx.putImageData(imageData, 0, 0)
    }, 256)
  }

  // ==================== 地毯纹理 ====================

  /** 圆形地毯纹理 — 灰度环形图案，叠加 mat.color 着色 */
  static rug(): THREE.CanvasTexture {
    return this.getOrCreate('rug', (canvas, ctx) => {
      const s = canvas.width
      const cx = s / 2
      const cy = s / 2

      // 灰白底色
      ctx.fillStyle = '#f3f1ed'
      ctx.fillRect(0, 0, s, s)

      // 同心圆装饰
      const ringCount = 4
      for (let i = ringCount; i >= 0; i--) {
        const r = (s / 2) * ((i + 0.5) / (ringCount + 1))
        const alpha = 0.04 + i * 0.02
        ctx.strokeStyle = `rgba(0,0,0,${alpha})`
        ctx.lineWidth = 4 + i * 2
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
      }

      // 中心圆
      ctx.fillStyle = 'rgba(0,0,0,0.04)'
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.15, 0, Math.PI * 2)
      ctx.fill()

      // 织物噪点
      const imageData = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < imageData.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 10
        imageData.data[i] += noise
        imageData.data[i + 1] += noise
        imageData.data[i + 2] += noise
      }
      ctx.putImageData(imageData, 0, 0)
    }, 256)
  }

  // ==================== 金属纹理 ====================

  /** 金属纹理 — 带细微拉丝效果 */
  static metal(): THREE.CanvasTexture {
    return this.getOrCreate('metal', (canvas, ctx) => {
      const s = canvas.width

      ctx.fillStyle = '#c8c8c8'
      ctx.fillRect(0, 0, s, s)

      // 水平拉丝
      for (let y = 0; y < s; y++) {
        const alpha = 0.02 + Math.random() * 0.06
        const v = 180 + Math.random() * 40
        ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`
        ctx.fillRect(0, y, s, 1)
      }

      // 微弱噪点
      const imageData = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < imageData.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 6
        imageData.data[i] += noise
        imageData.data[i + 1] += noise
        imageData.data[i + 2] += noise
      }
      ctx.putImageData(imageData, 0, 0)
    }, 128)
  }

  // ==================== 通用细微纹理 ====================

  /** 柔和噪点纹理 — 用于光滑塑料/涂装表面，叠加 mat.color 着色 */
  static subtleNoise(): THREE.CanvasTexture {
    return this.getOrCreate('subtleNoise', (canvas, ctx) => {
      const s = canvas.width

      ctx.fillStyle = '#fafaf8'
      ctx.fillRect(0, 0, s, s)

      const imageData = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < imageData.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 6
        imageData.data[i] += noise
        imageData.data[i + 1] += noise
        imageData.data[i + 2] += noise
      }
      ctx.putImageData(imageData, 0, 0)
    }, 128)
  }

  /** 清除所有缓存（开发调试用） */
  static clearCache() {
    this.cache.forEach((t) => t.dispose())
    this.cache.clear()
  }
}