<script setup lang="ts">
import { ref } from 'vue'
import { useDesignStore, ROOM_CONFIG } from '../store/designStore'
import { useScene } from '../composables/useScene'
import { FurnitureImporter } from '../three/FurnitureImporter'
import { FURNITURE_TEMPLATES } from '../three/FurnitureFactory'
import {
  exportLayoutFile,
  parseLayoutFile,
  createDefaultLayout,
} from '../utils/persistence'
import type { DesignLayout } from '../types/furniture'

const store = useDesignStore()
const layoutInput = ref<HTMLInputElement | null>(null)
const showConfirm = ref<'clear' | 'reset' | null>(null)
/** 导出对话框 */
const showExportDialog = ref(false)
const exportFileName = ref('')
const fileNameInput = ref<HTMLInputElement | null>(null)

const importer = new FurnitureImporter()

/** 切换编辑/游览模式 */
function toggleMode() {
  store.mode = store.mode === 'edit' ? 'walk' : 'edit'
}

function rotateSelected() {
  useScene().interaction.rotateSelected()
}

function deleteSelected() {
  useScene().interaction.deleteSelected()
}

function duplicateSelected() {
  useScene().interaction.duplicateSelected()
}

function resetView() {
  useScene().cameraController.setEditView()
}

function serializeLayout(): DesignLayout {
  return {
    version: 1,
    room: { ...ROOM_CONFIG },
    furniture: store.furniture.map((f) => ({ ...f })),
  }
}

/** 打开导出对话框，预填默认文件名 */
function onExport() {
  exportFileName.value = `儿童房方案-${new Date().toISOString().slice(0, 10)}`
  showExportDialog.value = true
  // 等对话框渲染后聚焦并选中
  requestAnimationFrame(() => fileNameInput.value?.focus())
}

/** 确认导出 */
function confirmExport() {
  showExportDialog.value = false
  exportLayoutFile(serializeLayout(), importer.getCustomTemplates(), exportFileName.value)
}

function onImportClick() {
  layoutInput.value?.click()
}

async function onImportLayout(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const text = await file.text()
  const layout = parseLayoutFile(text)
  if (!layout) {
    alert('方案文件格式无效')
    return
  }
  try {
    if (layout.customTemplates?.length) {
      await importer.restoreCustomTemplates(layout.customTemplates)
    }
    // 恢复模板名称等元数据
    const items = layout.furniture.map((f) => {
      const tpl = FURNITURE_TEMPLATES.find((t) => t.id === f.templateId)
      return {
        ...f,
        name: f.name || tpl?.name || f.templateId,
        category: tpl?.category ?? f.category,
        footprint: f.footprint ?? tpl?.footprint ?? { width: 1, depth: 1 },
      }
    })
    // 同步模板列表
    FURNITURE_TEMPLATES.forEach((t) => store.registerTemplate(t))
    store.loadLayout(items)
    useScene().rebuildAll(items)
  } catch (err) {
    alert(`方案导入失败：${(err as Error).message}`)
  }
}

function confirmClear() {
  store.clearAll()
  useScene().rebuildAll([])
  showConfirm.value = null
}

function confirmReset() {
  const layout = createDefaultLayout()
  store.loadLayout(layout.furniture)
  useScene().rebuildAll(layout.furniture)
  showConfirm.value = null
}
</script>

<template>
  <header class="toolbar">
    <div class="brand">
      <span class="brand-icon">童</span>
      <span class="brand-text">蒙氏儿童房设计师</span>
    </div>

    <div class="tool-group">
      <button
        class="tool-btn primary"
        :class="{ active: store.mode === 'walk' }"
        @click="toggleMode"
      >
        <span class="btn-icon">{{ store.mode === 'walk' ? '编辑' : '游览' }}</span>
        <span class="btn-label">{{ store.mode === 'walk' ? '退出游览' : '第一人称游览' }}</span>
      </button>
    </div>

    <div class="tool-group">
      <button class="tool-btn" :disabled="!store.selected" title="旋转 45°（R）" @click="rotateSelected">
        <span class="btn-icon">旋</span><span class="btn-label">旋转</span>
      </button>
      <button class="tool-btn" :disabled="!store.selected" title="复制（Ctrl+D）" @click="duplicateSelected">
        <span class="btn-icon">复</span><span class="btn-label">复制</span>
      </button>
      <button class="tool-btn danger" :disabled="!store.selected" title="删除（Delete）" @click="deleteSelected">
        <span class="btn-icon">删</span><span class="btn-label">删除</span>
      </button>
    </div>

    <div class="tool-group">
      <button class="tool-btn toggle" :class="{ on: store.snapEnabled }" title="拖拽时吸附网格（0.25m）" @click="store.snapEnabled = !store.snapEnabled">
        <span class="btn-icon">吸</span><span class="btn-label">吸附</span>
      </button>
      <button class="tool-btn toggle" :class="{ on: store.kidView }" title="切换儿童视角（1.1m）" @click="store.kidView = !store.kidView">
        <span class="btn-icon">童</span><span class="btn-label">儿童视角</span>
      </button>
      <button class="tool-btn" title="重置相机视角" @click="resetView">
        <span class="btn-icon">视</span><span class="btn-label">视角复位</span>
      </button>
    </div>

    <div class="spacer" />

    <div class="tool-group">
      <button class="tool-btn" title="导出方案 JSON" @click="onExport">
        <span class="btn-icon">导</span><span class="btn-label">导出</span>
      </button>
      <input
        ref="layoutInput"
        type="file"
        accept=".json"
        class="hidden-input"
        @change="onImportLayout"
      />
      <button class="tool-btn" title="导入方案 JSON" @click="onImportClick">
        <span class="btn-icon">入</span><span class="btn-label">导入</span>
      </button>
      <button class="tool-btn" title="清空房间" @click="showConfirm = 'clear'">
        <span class="btn-icon">清</span><span class="btn-label">清空</span>
      </button>
      <button class="tool-btn" title="恢复默认方案" @click="showConfirm = 'reset'">
        <span class="btn-icon">原</span><span class="btn-label">默认方案</span>
      </button>
    </div>

    <!-- 确认弹窗 -->
    <div v-if="showConfirm" class="modal-mask" @click.self="showConfirm = null">
      <div class="modal">
        <p>{{ showConfirm === 'clear' ? '确定清空所有家具吗？' : '确定恢复默认方案吗？当前布局将被替换。' }}</p>
        <div class="modal-actions">
          <button class="modal-btn cancel" @click="showConfirm = null">取消</button>
          <button class="modal-btn ok" @click="showConfirm === 'clear' ? confirmClear() : confirmReset()">确定</button>
        </div>
      </div>
    </div>

    <!-- 导出对话框：设置文件名 -->
    <div v-if="showExportDialog" class="modal-mask" @click.self="showExportDialog = false">
      <div class="modal">
        <h3 class="modal-title">导出方案文件</h3>
        <input
          ref="fileNameInput"
          v-model="exportFileName"
          type="text"
          class="file-name-input"
          placeholder="请输入文件名"
          @keyup.enter="confirmExport"
        />
        <div class="modal-actions">
          <button class="modal-btn cancel" @click="showExportDialog = false">取消</button>
          <button class="modal-btn ok" :disabled="!exportFileName.trim()" @click="confirmExport">导出</button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 16px;
  background: #fffdf8;
  border-bottom: 1px solid #f0e6d6;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  position: relative;
  z-index: 10;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 4px;
}
.brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, #ffb703, #ff8fab);
  color: #fff;
  font-weight: 700;
  font-size: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-text {
  font-size: 15px;
  font-weight: 700;
  color: #5d5143;
  white-space: nowrap;
}
.tool-group {
  display: flex;
  gap: 6px;
}
.tool-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  border: none;
  background: transparent;
  padding: 4px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
  min-width: 52px;
}
.tool-btn:hover:not(:disabled) {
  background: #f7efe2;
}
.tool-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.tool-btn.primary {
  background: #ffb703;
  color: #fff;
  border-radius: 10px;
  padding: 6px 12px;
  flex-direction: row;
  gap: 5px;
}
.tool-btn.primary:hover:not(:disabled) {
  background: #faa307;
}
.tool-btn.primary.active {
  background: #48cae4;
}
.btn-icon {
  font-size: 15px;
  font-weight: 700;
  color: #8a7a64;
  line-height: 1.1;
}
.tool-btn.primary .btn-icon {
  color: #fff;
}
.btn-label {
  font-size: 11px;
  color: #8a7a64;
}
.tool-btn.primary .btn-label {
  color: #fff;
}
.tool-btn.toggle.on {
  background: #eaf7ee;
}
.tool-btn.toggle.on .btn-icon {
  color: #2d9e5f;
}
.tool-btn.danger:hover:not(:disabled) {
  background: #ffe9e9;
}
.tool-btn.danger:hover:not(:disabled) .btn-icon {
  color: #e05252;
}
.spacer {
  flex: 1;
}
.hidden-input {
  display: none;
}
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(60, 50, 40, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.modal {
  background: #fff;
  border-radius: 16px;
  padding: 22px 26px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  max-width: 320px;
}
.modal p {
  margin: 0 0 16px;
  color: #5d5143;
  font-size: 14px;
  line-height: 1.6;
}
.modal-title {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 700;
  color: #5d5143;
}
.file-name-input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 12px;
  border: 1px solid #e0d5c3;
  border-radius: 8px;
  font-size: 14px;
  color: #5d5143;
  margin-bottom: 16px;
  outline: none;
  transition: border-color 0.15s;
}
.file-name-input:focus {
  border-color: #ffb703;
}
.modal-btn.ok:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.modal-btn {
  border: none;
  padding: 7px 18px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
}
.modal-btn.cancel {
  background: #f0e9dd;
  color: #7a6a55;
}
.modal-btn.ok {
  background: #ffb703;
  color: #fff;
  font-weight: 600;
}
</style>
