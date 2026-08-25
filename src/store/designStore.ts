import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { EditorMode, PlacedFurnitureData, FurnitureTemplate } from '../types/furniture'
import { FURNITURE_TEMPLATES } from '../three/FurnitureFactory'

export const ROOM_CONFIG = { width: 4, depth: 3, height: 2.8 }

let instanceSeq = 0

function genInstanceId(): string {
  instanceSeq += 1
  return `f${Date.now().toString(36)}-${instanceSeq}`
}

export const useDesignStore = defineStore('design', () => {
  /** 已放置家具列表 */
  const furniture = ref<PlacedFurnitureData[]>([])
  /** 家具库模板（响应式，支持导入动态扩展） */
  const templates = ref<FurnitureTemplate[]>([...FURNITURE_TEMPLATES])
  /** 当前模式 */
  const mode = ref<EditorMode>('edit')
  /** 选中的实例 id */
  const selectedId = ref<string | null>(null)
  /** 网格吸附 */
  const snapEnabled = ref(true)
  /** 拖拽中的冲突状态 */
  const dragConflict = ref(false)
  /** 成人/儿童视角 */
  const kidView = ref(false)

  const selected = computed(
    () => furniture.value.find((f) => f.instanceId === selectedId.value) ?? null,
  )

  /** 添加家具（返回实例数据） */
  function addFurniture(
    templateId: string,
    position: { x: number; y: number; z: number },
    rotationY = 0,
    color?: string,
  ): PlacedFurnitureData | null {
    const tpl = FURNITURE_TEMPLATES.find((t) => t.id === templateId)
    if (!tpl) return null
    const item: PlacedFurnitureData = {
      instanceId: genInstanceId(),
      templateId,
      name: tpl.name,
      category: tpl.category,
      position: { ...position },
      rotationY,
      color: color ?? tpl.defaultColor,
      scale: { x: 1, y: 1, z: 1 },
      footprint: { ...tpl.footprint },
    }
    furniture.value.push(item)
    selectedId.value = item.instanceId
    return item
  }

  /** 复制家具 */
  function duplicateFurniture(id: string): PlacedFurnitureData | null {
    const src = furniture.value.find((f) => f.instanceId === id)
    if (!src) return null
    const copy: PlacedFurnitureData = {
      ...src,
      instanceId: genInstanceId(),
      name: `${src.name} 副本`,
      position: { ...src.position, x: src.position.x + 0.3, z: src.position.z + 0.3 },
    }
    furniture.value.push(copy)
    selectedId.value = copy.instanceId
    return copy
  }

  /** 删除家具 */
  function removeFurniture(id: string) {
    furniture.value = furniture.value.filter((f) => f.instanceId !== id)
    if (selectedId.value === id) selectedId.value = null
  }

  /** 更新家具位置 */
  function updatePosition(id: string, position: { x: number; y: number; z: number }) {
    const f = furniture.value.find((i) => i.instanceId === id)
    if (f) f.position = { ...position }
  }

  /** 更新家具旋转 */
  function updateRotation(id: string, rotationY: number) {
    const f = furniture.value.find((i) => i.instanceId === id)
    if (f) f.rotationY = rotationY
  }

  /** 更新家具颜色 */
  function updateColor(id: string, color: string) {
    const f = furniture.value.find((i) => i.instanceId === id)
    if (f) f.color = color
  }

  /** 载入整套布局 */
  function loadLayout(items: PlacedFurnitureData[]) {
    furniture.value = items
    selectedId.value = null
  }

  function clearAll() {
    furniture.value = []
    selectedId.value = null
  }

  /** 注册自定义模板（GLTF 导入） */
  function registerTemplate(tpl: FurnitureTemplate) {
    if (!templates.value.some((t) => t.id === tpl.id)) {
      templates.value.push(tpl)
    }
  }

  return {
    furniture,
    templates,
    mode,
    selectedId,
    snapEnabled,
    dragConflict,
    kidView,
    selected,
    addFurniture,
    duplicateFurniture,
    removeFurniture,
    updatePosition,
    updateRotation,
    updateColor,
    loadLayout,
    clearAll,
    registerTemplate,
  }
})
