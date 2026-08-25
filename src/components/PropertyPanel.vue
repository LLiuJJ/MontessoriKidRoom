<script setup lang="ts">
import { useDesignStore } from '../store/designStore'
import { useScene } from '../composables/useScene'
import { COLOR_PALETTE } from '../types/furniture'

const store = useDesignStore()

function changeColor(colorId: string) {
  if (!store.selected) return
  store.updateColor(store.selected.instanceId, colorId)
}

function rotate() {
  useScene().interaction.rotateSelected()
}

function duplicate() {
  useScene().interaction.duplicateSelected()
}

function remove() {
  useScene().interaction.deleteSelected()
}
</script>

<template>
  <aside class="panel property-panel">
    <header class="panel-title">
      <span class="title-dot" />
      家具属性
    </header>

    <div v-if="store.selected" class="props">
      <div class="prop-name">{{ store.selected.name }}</div>

      <section class="prop-section">
        <h4>材质颜色</h4>
        <div class="color-grid">
          <button
            v-for="c in COLOR_PALETTE"
            :key="c.id"
            class="color-btn"
            :class="{ active: store.selected.color === c.id }"
            :title="c.name"
            :style="{ background: c.value }"
            @click="changeColor(c.id)"
          />
        </div>
      </section>

      <section class="prop-section">
        <h4>方向</h4>
        <div class="rot-display">
          {{ Math.round((store.selected.rotationY * 180) / Math.PI) }}°
        </div>
      </section>

      <section class="prop-actions">
        <button class="action-btn" @click="rotate">旋转 45°</button>
        <button class="action-btn" @click="duplicate">复制</button>
        <button class="action-btn danger" @click="remove">删除</button>
      </section>
    </div>

    <div v-else class="no-selection">
      <p>点击场景中的家具<br />可查看和调整属性</p>
    </div>

    <footer class="prop-tips">
      <p>拖动家具调整位置</p>
      <p>拖到红色表示位置冲突</p>
    </footer>
  </aside>
</template>

<style scoped>
.property-panel {
  width: 190px;
  display: flex;
  flex-direction: column;
}
.props {
  flex: 1;
  overflow-y: auto;
  padding: 6px 12px;
}
.prop-name {
  font-size: 15px;
  font-weight: 700;
  color: #5d5143;
  margin-bottom: 10px;
}
.prop-section {
  margin-bottom: 14px;
}
.prop-section h4 {
  font-size: 12px;
  color: #a3937f;
  margin: 0 0 8px;
  font-weight: 600;
}
.color-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.color-btn {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.12s;
}
.color-btn:hover {
  transform: scale(1.08);
}
.color-btn.active {
  border-color: #ffb703;
  box-shadow: 0 0 0 2px rgba(255, 183, 3, 0.3);
}
.rot-display {
  font-size: 16px;
  font-weight: 700;
  color: #8a7a64;
  background: #f7efe2;
  border-radius: 10px;
  padding: 8px;
  text-align: center;
}
.prop-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.action-btn {
  border: 1px solid #e8dcc8;
  background: #fffdf8;
  color: #7a6a55;
  font-size: 13px;
  padding: 8px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}
.action-btn:hover {
  background: #f7efe2;
  border-color: #ffb703;
}
.action-btn.danger:hover {
  background: #ffe9e9;
  border-color: #e05252;
  color: #e05252;
}
.no-selection {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #c0b3a0;
  font-size: 13px;
  line-height: 1.8;
}
.prop-tips {
  padding: 10px 12px;
  border-top: 1px solid #f0e6d6;
  font-size: 11px;
  color: #c0b3a0;
}
.prop-tips p {
  margin: 2px 0;
}
</style>
