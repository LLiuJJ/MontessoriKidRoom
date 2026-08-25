import type * as THREE from 'three'

/** 家具类别 */
export type FurnitureCategory = 'bed' | 'storage' | 'study' | 'toys' | 'decor' | 'imported'

/** 编辑模式 */
export type EditorMode = 'edit' | 'walk'

/** 家具库模板定义（程序化生成用） */
export interface FurnitureTemplate {
  id: string
  name: string
  category: FurnitureCategory
  /** 程序化构建函数 */
  build: () => THREE.Group
  /** 占地盒（局部坐标，用于碰撞与边界检测） */
  footprint: { width: number; depth: number }
  /** 默认颜色 id */
  defaultColor: string
}

/** 已放置家具实例的序列化数据 */
export interface PlacedFurnitureData {
  instanceId: string
  templateId: string
  name: string
  category: FurnitureCategory
  /** 自定义模型（导入的 GLTF） */
  isCustom?: boolean
  customUrl?: string
  position: { x: number; y: number; z: number }
  rotationY: number
  color: string
  scale: { x: number; y: number; z: number }
  /** 占地盒（世界尺寸，含旋转影响时以最大轴向为准） */
  footprint: { width: number; depth: number }
}

/** 布局方案序列化格式 */
export interface DesignLayout {
  version: number
  room: { width: number; depth: number; height: number }
  furniture: PlacedFurnitureData[]
}

/** 材质配色方案（儿童风格柔和色） */
export const COLOR_PALETTE: { id: string; name: string; value: string }[] = [
  { id: 'pink', name: '樱花粉', value: '#f8b4c8' },
  { id: 'blue', name: '天空蓝', value: '#8ecae6' },
  { id: 'mint', name: '薄荷绿', value: '#95d5b2' },
  { id: 'yellow', name: '柠檬黄', value: '#ffe08a' },
  { id: 'purple', name: '香芋紫', value: '#c3b1e1' },
  { id: 'wood', name: '原木色', value: '#d4a373' },
  { id: 'white', name: '奶油白', value: '#f5f0e8' },
  { id: 'coral', name: '珊瑚橙', value: '#ffb4a2' },
]
