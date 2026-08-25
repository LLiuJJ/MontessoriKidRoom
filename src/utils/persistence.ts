import type { DesignLayout, PlacedFurnitureData } from '../types/furniture'
import { ROOM_CONFIG } from '../store/designStore'
import type { CustomTemplateData } from '../three/FurnitureImporter'
import { FURNITURE_TEMPLATES } from '../three/FurnitureFactory'

const STORAGE_KEY = 'kidroom-design-layout'
export const LAYOUT_VERSION = 1

/** 生成默认儿童房布局 */
export function createDefaultLayout(): DesignLayout {
  const f = (
    templateId: string,
    x: number,
    z: number,
    rotationY = 0,
    color?: string,
  ): PlacedFurnitureData => {
    const tpl = FURNITURE_TEMPLATES.find((t) => t.id === templateId)
    return {
      instanceId: `default-${templateId}-${x}-${z}-${rotationY}`,
      templateId,
      name: tpl?.name ?? templateId,
      category: tpl?.category ?? 'decor',
      position: { x, y: 0, z },
      rotationY,
      color: color ?? tpl?.defaultColor ?? 'blue',
      scale: { x: 1, y: 1, z: 1 },
      footprint: { ...(tpl?.footprint ?? { width: 1, depth: 1 }) },
    }
  }

  return {
    version: LAYOUT_VERSION,
    room: { ...ROOM_CONFIG },
    furniture: [
      // 床头柜（前墙右部）
      f('nightstand', 0.25, 1.25, Math.PI, 'yellow'),
      // 衣柜（右墙后侧）
      f('wardrobe', 1.695, -0.7, Math.PI * 1.5, 'yellow'),
      // 书桌（前墙左部，背靠前墙）
      f('desk', -0.75, 1.1975, Math.PI, 'yellow'),
      // 儿童椅（书桌前）
      f('chair', -0.75, 0.75, 0, 'wood'),
      // 书架（左墙前侧，背靠左墙）
      f('bookshelf', -1.825, 0.975, Math.PI * 1.5, 'yellow'),
      // 房间门（前墙右部，观察面墙）
      f('door', 1.5, 1.43, 0, 'wood'),
      // 树屋床（后墙左侧）
      f('treehouse-bed', -1, -1.0089277167848452, 0, 'blue'),
      // 滑滑梯（后墙中右，横向摆放）
      f('slide', 0.5, -0.6777062569797914, Math.PI / 2, 'yellow'),
    ],
  }
}

/** 从 localStorage 加载布局 */
export function loadFromStorage(): DesignLayout | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DesignLayout
    if (!parsed.furniture || !Array.isArray(parsed.furniture)) return null
    return parsed
  } catch {
    return null
  }
}

/** 保存布局到 localStorage（含自定义模板，超限时降级为不含模板） */
export function saveToStorage(
  layout: DesignLayout,
  customTemplates: CustomTemplateData[],
): boolean {
  try {
    const payload = JSON.stringify({ ...layout, customTemplates })
    localStorage.setItem(STORAGE_KEY, payload)
    return true
  } catch {
    // 超出配额：尝试只保存基础布局
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout))
      return false
    } catch {
      return false
    }
  }
}

/** 导出布局 JSON 文件（可自定义文件名，自动补全 .json 后缀） */
export function exportLayoutFile(
  layout: DesignLayout,
  customTemplates: CustomTemplateData[],
  fileName?: string,
) {
  const payload = JSON.stringify({ ...layout, customTemplates }, null, 2)
  const blob = new Blob([payload], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const name = (fileName ? sanitizeFileName(fileName) : '') || `儿童房方案-${new Date().toISOString().slice(0, 10)}`
  a.download = name.endsWith('.json') ? name : `${name}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** 清理文件名中的非法字符 */
function sanitizeFileName(name: string): string {
  return name.trim().replace(/[\\/:*?"<>|]/g, '_').slice(0, 80)
}

/** 解析导入的布局 JSON */
export function parseLayoutFile(text: string): (DesignLayout & { customTemplates?: CustomTemplateData[] }) | null {
  try {
    const parsed = JSON.parse(text)
    if (!parsed.furniture || !Array.isArray(parsed.furniture)) return null
    return parsed
  } catch {
    return null
  }
}
