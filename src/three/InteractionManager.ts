import * as THREE from 'three'
import type { SceneManager } from './SceneManager'
import type { CameraController } from './CameraController'
import { buildFurnitureGroup, recolorFurniture, FURNITURE_TEMPLATES } from './FurnitureFactory'
import type { useDesignStore } from '../store/designStore'

type DesignStore = ReturnType<typeof useDesignStore>

const GRID = 0.25
const ROTATE_STEP = Math.PI / 4

type InteractionState = 'idle' | 'placing' | 'dragging'

/**
 * 交互管理器：
 * - 家具库点击后进入 ghost 放置模式（跟随鼠标，点击确认，Esc 取消）
 * - 点击选中家具并拖动调整位置，R 键 45° 旋转
 * - 网格吸附、房间边界约束、与已放置家具的重叠检测（冲突变红）
 * - Delete 删除 / Ctrl+D 复制，选中高亮
 */
export class InteractionManager {
  private readonly sceneManager: SceneManager
  private readonly cameraController: CameraController
  private store: DesignStore | null = null

  private state: InteractionState = 'idle'
  private placingTemplateId = ''
  private ghost: THREE.Group | null = null
  private ghostConflict = false
  private draggingId = ''
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly intersectPoint = new THREE.Vector3()
  private highlight: THREE.BoxHelper | null = null

  constructor(sceneManager: SceneManager, cameraController: CameraController) {
    this.sceneManager = sceneManager
    this.cameraController = cameraController
    const el = sceneManager.renderer.domElement
    el.addEventListener('pointerdown', this.onPointerDown)
    el.addEventListener('pointermove', this.onPointerMove)
    window.addEventListener('pointerup', this.onPointerUp)
    document.addEventListener('keydown', this.onKeyDown)
  }

  setStore(store: InteractionManager['store']) {
    this.store = store
  }

  /* ================= 对外操作 ================= */

  /** 从家具库点击：进入 ghost 放置模式 */
  startPlacement(templateId: string) {
    if (this.store?.mode !== 'edit') return
    this.cancelPlacement()
    const group = buildFurnitureGroup(templateId)
    if (!group) return
    this.ghost = group
    this.placingTemplateId = templateId
    this.state = 'placing'
    // ghost 半透明
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          const mat = m as THREE.MeshStandardMaterial
          mat.transparent = true
          mat.opacity = 0.6
          mat.depthWrite = false
        })
      }
    })
    this.sceneManager.scene.add(group)
    this.updateGhostFromPointer()
  }

  cancelPlacement() {
    if (this.ghost) {
      this.sceneManager.scene.remove(this.ghost)
      this.ghost = null
    }
    this.placingTemplateId = ''
    if (this.state === 'placing') this.state = 'idle'
  }

  /** 旋转选中/拖拽中的家具 */
  rotateSelected() {
    const id = this.state === 'dragging' ? this.draggingId : (this.store?.selectedId ?? null)
    if (!id || !this.store) return
    const group = this.sceneManager.getFurnitureGroup(id)
    if (!group) return
    group.rotation.y = (group.rotation.y + ROTATE_STEP) % (Math.PI * 2)
    this.store.updateRotation(id, group.rotation.y)
    this.afterTransform(id)
  }

  deleteSelected() {
    const id = this.store?.selectedId
    if (!id || !this.store) return
    this.store.removeFurniture(id)
    this.clearHighlight()
  }

  duplicateSelected() {
    const id = this.store?.selectedId
    if (!id || !this.store) return
    this.store.duplicateFurniture(id)
  }

  /** 第一人称 pointer lock 被 Esc 解锁：退出游览模式 */
  notifyPointerUnlock() {
    if (this.store && this.store.mode === 'walk') {
      this.store.mode = 'edit'
    }
  }

  /* ================= 每帧更新 ================= */

  update(_delta: number) {
    if (this.state === 'placing' && this.ghost) {
      // ghost 已在 pointermove 中更新
    }
    // 高亮跟随
    if (this.highlight && this.store?.selectedId) {
      const group = this.sceneManager.getFurnitureGroup(this.store.selectedId)
      if (group) this.highlight.update()
    }
  }

  /* ================= 事件处理 ================= */

  private readonly onPointerDown = (e: PointerEvent) => {
    if (!this.store || this.store.mode !== 'edit') return
    if (e.button !== 0) return
    this.updatePointer(e)

    // ghost 放置确认
    if (this.state === 'placing' && this.ghost) {
      if (this.ghostConflict) return // 冲突不允许放置
      const pos = this.ghost.position.clone()
      const item = this.store.addFurniture(this.placingTemplateId, { x: pos.x, y: pos.y, z: pos.z })
      if (item) {
        this.cancelPlacement()
        this.select(item.instanceId)
      }
      return
    }

    // 拾取家具开始拖拽
    const hit = this.pickFurniture()
    if (hit) {
      this.select(hit.id)
      this.draggingId = hit.id
      this.state = 'dragging'
      this.dragPlane.constant = -hit.group.position.y
      this.cameraController.orbit.enabled = false
      return
    }

    // 空白：取消选中
    this.store.selectedId = null
    this.clearHighlight()
  }

  private readonly onPointerMove = (e: PointerEvent) => {
    if (!this.store || this.store.mode !== 'edit') return
    this.updatePointer(e)

    if (this.state === 'placing' && this.ghost) {
      this.updateGhostFromPointer()
    } else if (this.state === 'dragging') {
      this.updateDrag()
    }
  }

  private readonly onPointerUp = () => {
    if (this.state === 'dragging') {
      this.state = 'idle'
      this.draggingId = ''
      this.cameraController.orbit.enabled = true
    }
  }

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (!this.store) return
    if (this.store.mode !== 'edit') return

    // Esc：取消 ghost 放置
    if (e.code === 'Escape' && this.state === 'placing') {
      this.cancelPlacement()
      return
    }
    // 输入框内不响应快捷键
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

    if (e.code === 'KeyR') {
      this.rotateSelected()
    } else if (e.code === 'Delete' || e.code === 'Backspace') {
      this.deleteSelected()
    } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') {
      e.preventDefault()
      this.duplicateSelected()
    }
  }

  /* ================= 内部工具 ================= */

  private updatePointer(e: PointerEvent) {
    const el = this.sceneManager.renderer.domElement
    const rect = el.getBoundingClientRect()
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.sceneManager.camera)
  }

  private pickFurniture(): { id: string; group: THREE.Group } | null {
    const groups = this.sceneManager.getFurnitureGroups()
    const targets: THREE.Object3D[] = []
    groups.forEach((g) => targets.push(g))
    const hits = this.raycaster.intersectObjects(targets, true)
    if (hits.length === 0) return null
    let obj: THREE.Object3D | null = hits[0].object
    while (obj && obj.userData.instanceId === undefined) {
      obj = obj.parent
    }
    if (!obj) return null
    return { id: obj.userData.instanceId as string, group: obj as THREE.Group }
  }

  private select(id: string) {
    if (!this.store) return
    this.store.selectedId = id
    const group = this.sceneManager.getFurnitureGroup(id)
    if (!group) return
    this.clearHighlight()
    this.highlight = new THREE.BoxHelper(group, 0xffb703)
    this.highlight.name = 'selection-highlight'
    this.sceneManager.scene.add(this.highlight)
    this.highlight.update()
  }

  private clearHighlight() {
    if (this.highlight) {
      this.sceneManager.scene.remove(this.highlight)
      this.highlight.geometry.dispose()
      const mat = this.highlight.material as THREE.Material
      mat.dispose()
      this.highlight = null
    }
  }

  /** ghost 跟随鼠标（地板交点 + 吸附 + 边界 + 冲突） */
  private updateGhostFromPointer() {
    if (!this.ghost) return
    const hit = this.raycaster.ray.intersectPlane(this.sceneManager.floorPlane, this.intersectPoint)
    if (!hit) return
    const pos = this.intersectPoint.clone()
    this.applySnap(pos)
    this.sceneManager.room.clampToRoom(pos, this.ghostFootprint())
    this.ghost.position.copy(pos)
    this.ghostConflict = this.checkConflict(this.ghost, null)
    this.applyGhostConflictColor(this.ghostConflict)
    if (this.store) this.store.dragConflict = this.ghostConflict
  }

  /** 拖拽更新 */
  private updateDrag() {
    const group = this.sceneManager.getFurnitureGroup(this.draggingId)
    if (!group) return
    const hit = this.raycaster.ray.intersectPlane(this.dragPlane, this.intersectPoint)
    if (!hit) return
    const pos = this.intersectPoint.clone()
    this.applySnap(pos)
    this.sceneManager.room.clampToRoom(pos, this.groupFootprint(group))
    group.position.copy(pos)
    const conflict = this.checkConflict(group, this.draggingId)
    if (this.store) {
      this.store.updatePosition(this.draggingId, { x: pos.x, y: pos.y, z: pos.z })
      this.store.dragConflict = conflict
    }
    this.setHighlightColor(conflict ? 0xff4d4d : 0xffb703)
  }

  private afterTransform(id: string) {
    const group = this.sceneManager.getFurnitureGroup(id)
    if (!group) return
    const conflict = this.checkConflict(group, id)
    if (this.store) this.store.dragConflict = conflict
    this.setHighlightColor(conflict ? 0xff4d4d : 0xffb703)
  }

  private applySnap(pos: THREE.Vector3) {
    if (this.store?.snapEnabled) {
      pos.x = Math.round(pos.x / GRID) * GRID
      pos.z = Math.round(pos.z / GRID) * GRID
    }
  }

  private ghostFootprint(): { width: number; depth: number } {
    if (!this.ghost) return { width: 1, depth: 1 }
    const box = new THREE.Box3().setFromObject(this.ghost)
    return { width: box.max.x - box.min.x, depth: box.max.z - box.min.z }
  }

  private groupFootprint(group: THREE.Group): { width: number; depth: number } {
    const box = new THREE.Box3().setFromObject(group)
    return { width: box.max.x - box.min.x, depth: box.max.z - box.min.z }
  }

  /** 与其它家具的重叠检测（扁平装饰物如地毯不参与） */
  private checkConflict(group: THREE.Group, excludeId: string | null): boolean {
    const box = new THREE.Box3().setFromObject(group)
    if (box.max.y - box.min.y < 0.3) return false
    const groups = this.sceneManager.getFurnitureGroups()
    for (const other of groups) {
      if (other === group) continue
      const id = other.userData.instanceId as string | undefined
      if (excludeId && id === excludeId) continue
      const otherBox = new THREE.Box3().setFromObject(other)
      if (otherBox.max.y - otherBox.min.y < 0.3) continue
      if (box.intersectsBox(otherBox)) return true
    }
    return false
  }

  private applyGhostConflictColor(conflict: boolean) {
    if (!this.ghost) return
    if (conflict) {
      this.ghost.traverse((obj) => {
        if (obj.userData.colorable && (obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial
          mat.color.set('#ff4d4d')
        }
      })
    } else {
      // 恢复模板默认色
      const tpl = FURNITURE_TEMPLATES.find((t) => t.id === this.placingTemplateId)
      if (tpl) {
        const colorId = tpl.defaultColor
        const map: Record<string, string> = {
          pink: '#f8b4c8', blue: '#8ecae6', mint: '#95d5b2', yellow: '#ffe08a',
          purple: '#c3b1e1', wood: '#d4a373', white: '#f5f0e8', coral: '#ffb4a2',
        }
        recolorFurniture(this.ghost, map[colorId] ?? colorId)
      }
    }
  }

  private setHighlightColor(hex: number) {
    if (!this.highlight) return
    ;(this.highlight.material as THREE.LineBasicMaterial).color.setHex(hex)
  }

  dispose() {
    const el = this.sceneManager.renderer.domElement
    el.removeEventListener('pointerdown', this.onPointerDown)
    el.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
    document.removeEventListener('keydown', this.onKeyDown)
    this.cancelPlacement()
    this.clearHighlight()
  }
}
