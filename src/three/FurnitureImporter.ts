import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { FURNITURE_TEMPLATES } from './FurnitureFactory'
import type { FurnitureTemplate } from '../types/furniture'

const loader = new GLTFLoader()

/** 自定义导入模板的持久化数据 */
export interface CustomTemplateData {
  id: string
  name: string
  dataUrl: string
  footprint: { width: number; depth: number }
}

const customTemplates = new Map<string, CustomTemplateData>()

let customSeq = 0

/**
 * GLTF 模型导入器：
 * - 从本地文件导入 GLB/GLTF，归一化尺寸并贴地
 * - 注册为家具库中的"我的模型"类别
 * - dataURL 序列化支持方案导出/导入
 */
export class FurnitureImporter {
  /** 导入本地文件，返回注册后的模板 id */
  async importFile(file: File): Promise<string> {
    const dataUrl = await readFileAsDataURL(file)
    const name = file.name.replace(/\.(glb|gltf)$/i, '')
    return this.importFromDataUrl(dataUrl, name)
  }

  /** 从 dataURL 注册模板（方案导入时恢复自定义模型） */
  async importFromDataUrl(dataUrl: string, name: string): Promise<string> {
    const gltf = await loader.loadAsync(dataUrl)
    const scene = gltf.scene

    // 包围盒归一化：等比缩放到最大边长 2.0m，水平居中，贴地
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    if (maxDim > 0) {
      const scale = Math.min(2.0 / maxDim, 4.0)
      scene.scale.setScalar(scale)
      const box2 = new THREE.Box3().setFromObject(scene)
      const center2 = box2.getCenter(new THREE.Vector3())
      scene.position.set(-center2.x, -box2.min.y, -center2.z)
    }

    // 计算占地盒
    const finalBox = new THREE.Box3().setFromObject(scene)
    const footprint = {
      width: Math.min(finalBox.max.x - finalBox.min.x, 2.5),
      depth: Math.min(finalBox.max.z - finalBox.min.z, 2.5),
    }

    // 阴影
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })

    const id = `custom-${++customSeq}-${Date.now().toString(36)}`
    const template: FurnitureTemplate = {
      id,
      name,
      category: 'imported',
      build: () => scene.clone(true) as THREE.Group,
      footprint,
      defaultColor: 'white',
    }
    FURNITURE_TEMPLATES.push(template)
    customTemplates.set(id, { id, name, dataUrl, footprint })
    return id
  }

  /** 获取所有自定义模板（用于方案序列化） */
  getCustomTemplates(): CustomTemplateData[] {
    return Array.from(customTemplates.values())
  }

  /** 恢复自定义模板（方案导入时） */
  async restoreCustomTemplates(templates: CustomTemplateData[]): Promise<void> {
    for (const t of templates) {
      // 已存在则跳过
      if (FURNITURE_TEMPLATES.some((x) => x.id === t.id)) continue
      await this.importFromDataUrl(t.dataUrl, t.name).catch(() => {
        console.warn(`恢复自定义模型失败: ${t.name}`)
      })
    }
  }

  /** 移除自定义模板（可选清理） */
  removeCustomTemplate(id: string) {
    customTemplates.delete(id)
    const idx = FURNITURE_TEMPLATES.findIndex((t) => t.id === id)
    if (idx >= 0) FURNITURE_TEMPLATES.splice(idx, 1)
  }
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}
