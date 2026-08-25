<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Toolbar from './components/Toolbar.vue'
import FurniturePanel from './components/FurniturePanel.vue'
import PropertyPanel from './components/PropertyPanel.vue'
import StatusBar from './components/StatusBar.vue'
import { SceneManager } from './three/SceneManager'
import { FurnitureImporter } from './three/FurnitureImporter'
import { FURNITURE_TEMPLATES } from './three/FurnitureFactory'
import { renderAllTemplateThumbnails } from './three/ThumbnailRenderer'
import { setSceneManager } from './composables/useScene'
import { useDesignStore, ROOM_CONFIG } from './store/designStore'
import {
  loadFromStorage,
  saveToStorage,
  createDefaultLayout,
} from './utils/persistence'
import type { DesignLayout, PlacedFurnitureData } from './types/furniture'

const store = useDesignStore()
const canvasHost = ref<HTMLDivElement | null>(null)

let scene: SceneManager | null = null
let saveTimer: ReturnType<typeof setTimeout> | null = null
const importer = new FurnitureImporter()

function serializeLayout(): DesignLayout {
  return {
    version: 1,
    room: { ...ROOM_CONFIG },
    furniture: store.furniture.map((f) => ({ ...f })),
  }
}

/** store 家具列表 → 场景同步（幂等 diff） */
function syncFurniture(items: PlacedFurnitureData[]) {
  if (!scene) return
  const current = new Map(
    scene.getFurnitureGroups().map((g) => [g.userData.instanceId as string, g]),
  )
  const next = new Map(items.map((i) => [i.instanceId, i]))
  let structuralChange = false

  // 删除
  current.forEach((_group, id) => {
    if (!next.has(id)) {
      scene!.removeFurnitureMesh(id)
      structuralChange = true
    }
  })
  // 添加
  next.forEach((item, id) => {
    if (!current.has(id)) {
      scene!.addFurnitureMesh(item)
      structuralChange = true
    }
  })
  // 更新变换与颜色
  next.forEach((item) => {
    scene!.updateFurnitureTransform(item)
    scene!.updateFurnitureColor(item)
  })

  if (structuralChange) {
    scene.firstPerson.refreshColliders()
  }
}

/** 自动保存（防抖） */
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveToStorage(serializeLayout(), importer.getCustomTemplates())
  }, 1000)
}

onMounted(async () => {
  if (!canvasHost.value) return
  scene = new SceneManager(canvasHost.value)
  setSceneManager(scene)
  scene.interaction.setStore(store)
  // 初始为编辑模式：观察面实体墙隐藏
  scene.room.setViewMode('edit')

  // 初始布局：优先 localStorage，否则默认方案
  const saved = loadFromStorage()
  let layout: DesignLayout
  if (saved) {
    layout = saved
    const custom = (saved as DesignLayout & { customTemplates?: unknown[] }).customTemplates
    if (Array.isArray(custom) && custom.length) {
      await importer.restoreCustomTemplates(
        custom as Parameters<typeof importer.restoreCustomTemplates>[0],
      )
    }
    // 恢复后同步模板元数据
    layout.furniture = layout.furniture.map((f) => {
      const tpl = FURNITURE_TEMPLATES.find((t) => t.id === f.templateId)
      return {
        ...f,
        name: f.name || tpl?.name || f.templateId,
        category: tpl?.category ?? f.category,
        footprint: f.footprint ?? tpl?.footprint ?? { width: 1, depth: 1 },
      }
    })
    FURNITURE_TEMPLATES.forEach((t) => store.registerTemplate(t))
  } else {
    layout = createDefaultLayout()
  }
  store.loadLayout(layout.furniture)
  scene.rebuildAll(layout.furniture)
  scene.start()

  // 异步生成家具库 3D 缩略图
  void renderAllTemplateThumbnails()

  // 家具列表变化 → 场景同步 + 自动保存
  watch(
    () => store.furniture,
    (items) => {
      syncFurniture(items)
      scheduleSave()
    },
    { deep: true },
  )

  // 模式切换
  watch(
    () => store.mode,
    (mode) => {
      if (!scene) return
      if (mode === 'walk') {
        scene.room.setViewMode('walk')
        scene.cameraController.enterWalkMode()
        scene.firstPerson.enter()
      } else {
        scene.firstPerson.exit()
        scene.cameraController.exitWalkMode()
        scene.room.setViewMode('edit')
        scene.interaction.cancelPlacement()
      }
    },
  )

  // 儿童/成人视角
  watch(
    () => store.kidView,
    (kid) => {
      scene?.firstPerson.setEyeHeight(kid ? 1.1 : 1.5)
    },
  )
})

onBeforeUnmount(() => {
  if (saveTimer) clearTimeout(saveTimer)
  scene?.dispose()
  scene = null
})
</script>

<template>
  <div class="app-shell">
    <Toolbar />
    <div class="main-area">
      <FurniturePanel />
      <div class="viewport">
        <div ref="canvasHost" class="canvas-host" />
        <div v-if="store.mode === 'walk'" class="walk-overlay">
          <p>正在游览房间</p>
          <p class="sub">WASD 移动 · 鼠标环视 · Shift 加速</p>
          <button @click="store.mode = 'edit'">退出游览</button>
        </div>
      </div>
      <PropertyPanel />
    </div>
    <StatusBar />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: #faf6ee;
}
.main-area {
  flex: 1;
  display: flex;
  min-height: 0;
}
.viewport {
  flex: 1;
  position: relative;
  min-width: 0;
}
.canvas-host {
  position: absolute;
  inset: 0;
}
.walk-overlay {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(40, 35, 30, 0.82);
  color: #fff;
  border-radius: 14px;
  padding: 12px 22px;
  text-align: center;
  pointer-events: auto;
  z-index: 5;
}
.walk-overlay p {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.walk-overlay .sub {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 4px;
}
.walk-overlay button {
  margin-top: 8px;
  border: none;
  background: #ffb703;
  color: #fff;
  font-size: 12px;
  padding: 5px 16px;
  border-radius: 999px;
  cursor: pointer;
}
</style>
