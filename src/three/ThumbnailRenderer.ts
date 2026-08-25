import * as THREE from 'three'
import { reactive } from 'vue'
import type { FurnitureTemplate } from '../types/furniture'
import { FURNITURE_TEMPLATES } from './FurnitureFactory'

const THUMB_SIZE = 128

/** 模板 id → 缩略图 dataURL（响应式，供面板直接绑定） */
export const thumbnails = reactive<Record<string, string>>({})

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null

/** 惰性创建离屏渲染环境（独立于主场景） */
function ensureEnv() {
  if (renderer && scene && camera) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(THUMB_SIZE, THUMB_SIZE)
  renderer.setPixelRatio(1)

  scene = new THREE.Scene()
  const ambient = new THREE.AmbientLight(0xffffff, 0.85)
  scene.add(ambient)
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8cfc0, 0.55)
  scene.add(hemi)
  const dir = new THREE.DirectionalLight(0xffffff, 1.5)
  dir.position.set(3, 5, 4)
  scene.add(dir)

  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60)
}

/** 渲染单个模板的 3D 缩略图，写入 thumbnails */
export async function renderTemplateThumbnail(tpl: FurnitureTemplate): Promise<void> {
  ensureEnv()
  if (!renderer || !scene || !camera) return
  try {
    const group = tpl.build()
    const box = new THREE.Box3().setFromObject(group)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)

    scene.add(group)
    group.position.sub(center)

    // 等距视角，距离随家具尺寸自适应
    const dist = ((maxDim / 2) / Math.tan(THREE.MathUtils.degToRad(15))) * 1.25 + maxDim
    const az = THREE.MathUtils.degToRad(35)
    const el = THREE.MathUtils.degToRad(22)
    camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    )
    camera.lookAt(0, 0, 0)

    renderer.render(scene, camera)
    thumbnails[tpl.id] = renderer.domElement.toDataURL('image/png')
    scene.remove(group)
  } catch {
    // 渲染失败时保留色块回退
  }
  // 让步一帧，避免一次性生成多个缩略图造成卡顿
  await new Promise((resolve) => setTimeout(resolve, 0))
}

/** 批量生成全部内置模板缩略图 */
export async function renderAllTemplateThumbnails(): Promise<void> {
  for (const tpl of FURNITURE_TEMPLATES) {
    await renderTemplateThumbnail(tpl)
  }
}
