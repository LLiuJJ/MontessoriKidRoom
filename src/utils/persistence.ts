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
      // 儿童床（后墙左侧，横向摆放）
      f('child-bed', -1.55, -0.55, Math.PI / 2, 'wood'),
      // 床头柜（后墙右侧）
      f('nightstand', 1.775, -1.25, Math.PI / 2, 'yellow'),
      // 衣柜（右前角，背靠右墙）
      f('wardrobe', -1.2, 1.195, Math.PI, 'yellow'),
      // 书桌（右墙后侧）
      f('desk', 1.6975, -0.25, Math.PI * 1.5, 'yellow'),
      // 儿童椅（书桌前）
      f('chair', 1.25, -0.25, Math.PI / 2, 'wood'),
      // 书架（右墙前侧，背靠右墙）
      f('bookshelf', 0.25, 1.325, Math.PI, 'yellow'),
      // 圆形地毯（房间中央）
      f('rug', 0, 0, Math.PI / 4, 'white'),
      // 落地灯（后墙中左）
      f('floor-lamp', -0.25, -1.25, 0, 'yellow'),
      // 泰迪熊（地毯上）
      f('teddy', 0, 0, 4.526990816987242, 'wood'),
      // 第二个床头柜（后墙中）
      f('nightstand', -0.75, -1.275, Math.PI, 'yellow'),
      // 房间门（前墙右部，观察面墙）
      f('door', 1.5, 1.43, 0, 'wood'),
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
