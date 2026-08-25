<script setup lang="ts">
import { ref, computed } from 'vue'
import { useDesignStore } from '../store/designStore'
import { useScene } from '../composables/useScene'
import { FurnitureImporter } from '../three/FurnitureImporter'
import { CATEGORY_LABELS, FURNITURE_TEMPLATES } from '../three/FurnitureFactory'
import { thumbnails, renderTemplateThumbnail } from '../three/ThumbnailRenderer'
import { COLOR_PALETTE, type FurnitureCategory } from '../types/furniture'

const store = useDesignStore()
const importing = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const categories: FurnitureCategory[] = ['bed', 'storage', 'study', 'toys', 'decor', 'imported']
const activeCategory = ref<FurnitureCategory>('bed')

const filteredTemplates = computed(() =>
  store.templates.filter((t) => t.category === activeCategory.value),
)

function colorValue(colorId: string): string {
  return COLOR_PALETTE.find((c) => c.id === colorId)?.value ?? '#ccc'
}

/** 点击家具：进入 ghost 放置模式 */
function pickTemplate(templateId: string) {
  const scene = useScene()
  scene.interaction.startPlacement(templateId)
}

/** 导入 GLTF 模型 */
async function onImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importing.value = true
  try {
    const importer = new FurnitureImporter()
    const templateId = await importer.importFile(file)
    const tpl = FURNITURE_TEMPLATES.find((t) => t.id === templateId)
    if (tpl) {
      store.registerTemplate(tpl)
      activeCategory.value = 'imported'
      // 为导入模型生成 3D 缩略图
      void renderTemplateThumbnail(tpl)
      pickTemplate(templateId)
    }
  } catch (err) {
    alert(`模型导入失败：${(err as Error).message}`)
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <aside class="panel furniture-panel">
    <header class="panel-title">
      <span class="title-dot" />
      家具库
    </header>

    <!-- 分类 tab -->
    <nav class="category-tabs">
      <button
        v-for="cat in categories"
        :key="cat"
        class="tab"
        :class="{ active: activeCategory === cat }"
        @click="activeCategory = cat"
      >
        {{ CATEGORY_LABELS[cat] }}
      </button>
    </nav>

    <!-- 家具卡片 -->
    <div class="furniture-grid">
      <button
        v-for="tpl in filteredTemplates"
        :key="tpl.id"
        class="furniture-card"
        :title="`点击放置：${tpl.name}`"
        @click="pickTemplate(tpl.id)"
      >
        <img
          v-if="thumbnails[tpl.id]"
          class="card-thumb"
          :src="thumbnails[tpl.id]"
          :alt="tpl.name"
          draggable="false"
        />
        <span v-else class="card-swatch" :style="{ background: colorValue(tpl.defaultColor) }" />
        <span class="card-name">{{ tpl.name }}</span>
      </button>

      <div v-if="filteredTemplates.length === 0 && activeCategory === 'imported'" class="empty-tip">
        点击下方按钮导入 .glb / .gltf 模型
      </div>
    </div>

    <!-- 导入按钮 -->
    <footer class="panel-footer">
      <input
        ref="fileInput"
        type="file"
        accept=".glb,.gltf"
        class="hidden-input"
        @change="onImportFile"
      />
      <button class="import-btn" :disabled="importing" @click="fileInput?.click()">
        {{ importing ? '导入中…' : '导入 GLTF 模型' }}
      </button>
    </footer>
  </aside>
</template>

<style scoped>
.furniture-panel {
  width: 208px;
  display: flex;
  flex-direction: column;
}
.hidden-input {
  display: none;
}
.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 10px 8px;
}
.tab {
  border: none;
  background: #f0e9dd;
  color: #7a6a55;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s;
}
.tab.active {
  background: #ffb703;
  color: #fff;
  font-weight: 600;
}
.furniture-grid {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 4px 10px 10px;
  align-content: start;
}
.furniture-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  border: 2px solid transparent;
  border-radius: 12px;
  background: #fffdf8;
  padding: 10px 4px 8px;
  cursor: pointer;
  transition: all 0.15s;
}
.furniture-card:hover {
  border-color: #ffb703;
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
}
.card-thumb {
  width: 64px;
  height: 64px;
  object-fit: contain;
  border-radius: 10px;
  background: #f7f1e6;
  pointer-events: none;
  user-select: none;
}
.card-swatch {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  box-shadow: inset 0 -6px 12px rgba(0, 0, 0, 0.12);
}
.card-name {
  font-size: 12px;
  color: #5d5143;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.empty-tip {
  grid-column: 1 / -1;
  font-size: 12px;
  color: #a3937f;
  text-align: center;
  padding: 20px 8px;
}
.panel-footer {
  padding: 10px;
  border-top: 1px solid #f0e6d6;
}
.import-btn {
  width: 100%;
  border: 2px dashed #d9b8a3;
  background: #fff8ee;
  color: #b08968;
  font-size: 13px;
  padding: 8px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}
.import-btn:hover:not(:disabled) {
  background: #ffefd6;
  border-color: #ffb703;
}
.import-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
