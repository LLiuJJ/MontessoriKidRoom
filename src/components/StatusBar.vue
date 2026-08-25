<script setup lang="ts">
import { useDesignStore } from '../store/designStore'

const store = useDesignStore()
</script>

<template>
  <footer class="status-bar">
    <div class="status-left">
      <span class="mode-badge" :class="store.mode">
        {{ store.mode === 'edit' ? '编辑模式' : '游览模式' }}
      </span>
      <span class="stat">家具数量：{{ store.furniture.length }}</span>
      <span v-if="store.dragConflict" class="conflict-badge">位置冲突</span>
    </div>
    <div class="status-right">
      <template v-if="store.mode === 'edit'">
        <span class="hint">拖动：移动家具</span>
        <span class="hint">R：旋转 45°</span>
        <span class="hint">Delete：删除</span>
        <span class="hint">Ctrl+D：复制</span>
        <span class="hint">Esc：取消放置</span>
      </template>
      <template v-else>
        <span class="hint">WASD：移动</span>
        <span class="hint">Shift：加速</span>
        <span class="hint">鼠标：环视</span>
        <span class="hint">Esc / 游览按钮：退出</span>
      </template>
    </div>
  </footer>
</template>

<style scoped>
.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 16px;
  background: #fffdf8;
  border-top: 1px solid #f0e6d6;
  font-size: 12px;
  color: #a3937f;
  z-index: 10;
}
.status-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.mode-badge {
  padding: 3px 10px;
  border-radius: 999px;
  font-weight: 600;
  font-size: 11px;
}
.mode-badge.edit {
  background: #eaf4f8;
  color: #3a86a8;
}
.mode-badge.walk {
  background: #e8f4ea;
  color: #2d9e5f;
}
.conflict-badge {
  background: #ffe3e3;
  color: #d64545;
  padding: 3px 8px;
  border-radius: 999px;
  font-weight: 600;
  animation: pulse 1s infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.55;
  }
}
.status-right {
  display: flex;
  gap: 14px;
}
.hint {
  white-space: nowrap;
}
</style>
