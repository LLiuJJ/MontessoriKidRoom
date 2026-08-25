import * as THREE from 'three'
import type { SceneManager } from './SceneManager'

const MOVE_SPEED = 2.4
const SPRINT_MULTIPLIER = 1.8
const PLAYER_RADIUS = 0.3

/**
 * 第一人称游览控制器：
 * - PointerLock 鼠标环视 + WASD 移动（Shift 加速）
 * - 与墙体/家具做水平 AABB 碰撞推离，不穿墙不穿家具
 * - 视线高度可在成人 1.5m / 儿童 1.1m 间切换
 */
export class FirstPersonController {
  private readonly sceneManager: SceneManager
  private readonly domElement: HTMLElement
  private active = false
  private yaw = 0
  private pitch = 0
  private eyeHeight = 1.5
  private readonly keys = new Set<string>()
  private colliderBoxes: THREE.Box3[] = []

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement, sceneManager: SceneManager) {
    this.sceneManager = sceneManager
    this.domElement = domElement
    void camera
    document.addEventListener('keydown', this.onKeyDown)
    document.addEventListener('keyup', this.onKeyUp)
    document.addEventListener('mousemove', this.onMouseMove)
    document.addEventListener('pointerlockchange', this.onLockChange)
  }

  /** 进入游览模式 */
  enter() {
    this.active = true
    const cam = this.sceneManager.camera
    const room = this.sceneManager.room.room
    const halfW = room.width / 2
    const halfD = room.depth / 2

    // 当前位置水平投影在房间内则保留，否则放到门口
    const inside =
      cam.position.x > -halfW + 0.2 && cam.position.x < halfW - 0.2 &&
      cam.position.z > -halfD + 0.2 && cam.position.z < halfD - 0.2
    if (!inside) {
      cam.position.set(0, this.eyeHeight, halfD - 0.5)
    } else {
      cam.position.y = this.eyeHeight
    }

    // 初始朝向房间中心
    this.yaw = Math.atan2(-cam.position.x, -cam.position.z)
    this.pitch = 0
    this.applyLook()
    this.requestLock()
    this.refreshColliders()
  }

  /** 退出游览模式 */
  exit() {
    this.active = false
    this.keys.clear()
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock()
    }
  }

  requestLock() {
    const el = this.domElement as HTMLElement & { requestPointerLock?: () => Promise<void> | void }
    try {
      const result = el.requestPointerLock?.()
      // 浏览器拒绝（如无用户手势）时静默降级为鼠标拖动环视
      if (result instanceof Promise) result.catch(() => {})
    } catch {
      /* 忽略 pointer lock 失败，保留拖动环视 fallback */
    }
  }

  /** 切换视线高度（成人/儿童视角） */
  setEyeHeight(h: number) {
    this.eyeHeight = h
    const cam = this.sceneManager.camera
    if (this.active) cam.position.y = h
  }

  get currentEyeHeight() {
    return this.eyeHeight
  }

  isActive() {
    return this.active
  }

  /** 刷新家具碰撞盒（进入游览模式与家具增删时调用） */
  refreshColliders() {
    this.colliderBoxes = []
    const groups = this.sceneManager.getFurnitureGroups()
    groups.forEach((group) => {
      const box = new THREE.Box3().setFromObject(group)
      // 扁平物（地毯）不参与碰撞
      if (box.max.y - box.min.y < 0.3) return
      this.colliderBoxes.push(box)
    })
  }

  update(delta: number) {
    if (!this.active) return
    const cam = this.sceneManager.camera

    let fwd = 0
    let strafe = 0
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1

    if (fwd !== 0 || strafe !== 0) {
      const speed = MOVE_SPEED * (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? SPRINT_MULTIPLIER : 1)
      const sin = Math.sin(this.yaw)
      const cos = Math.cos(this.yaw)
      // 前方向（水平面）
      const dirX = -sin
      const dirZ = -cos
      const len = Math.hypot(fwd, strafe)
      const normFwd = fwd / len
      const normStrafe = strafe / len
      const dx = (dirX * normFwd + cos * normStrafe) * speed * delta
      const dz = (dirZ * normFwd - sin * normStrafe) * speed * delta
      this.moveWithCollision(cam.position, dx, dz)
    }
  }

  /** 分轴移动 + 碰撞推离 */
  private moveWithCollision(pos: THREE.Vector3, dx: number, dz: number) {
    // X 轴
    pos.x += dx
    this.resolveAxis(pos, 'x')
    // Z 轴
    pos.z += dz
    this.resolveAxis(pos, 'z')
    // 房间边界
    const room = this.sceneManager.room.room
    pos.x = THREE.MathUtils.clamp(pos.x, -room.width / 2 + PLAYER_RADIUS, room.width / 2 - PLAYER_RADIUS)
    pos.z = THREE.MathUtils.clamp(pos.z, -room.depth / 2 + PLAYER_RADIUS, room.depth / 2 - PLAYER_RADIUS)
  }

  private resolveAxis(pos: THREE.Vector3, axis: 'x' | 'z') {
    for (const box of this.colliderBoxes) {
      if (axis === 'x') {
        if (pos.z > box.min.z && pos.z < box.max.z) {
          if (pos.x > box.min.x && pos.x < box.max.x) {
            const distRight = box.max.x - pos.x
            const distLeft = pos.x - box.min.x
            pos.x = distRight < distLeft ? box.max.x + PLAYER_RADIUS : box.min.x - PLAYER_RADIUS
          }
        }
      } else {
        if (pos.x > box.min.x && pos.x < box.max.x) {
          if (pos.z > box.min.z && pos.z < box.max.z) {
            const distTop = box.max.z - pos.z
            const distBottom = pos.z - box.min.z
            pos.z = distTop < distBottom ? box.max.z + PLAYER_RADIUS : box.min.z - PLAYER_RADIUS
          }
        }
      }
    }
  }

  private applyLook() {
    const cam = this.sceneManager.camera
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05)
    cam.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'))
  }

  /* ============ 事件 ============ */

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (!this.active) return
    this.keys.add(e.code)
    if (e.code === 'Space') {
      // 无跳跃（重力不启用）
      e.preventDefault()
    }
  }

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
  }

  private readonly onMouseMove = (e: MouseEvent) => {
    if (!this.active) return
    // 未锁定指针时也可拖动环视（fallback）
    if (document.pointerLockElement === this.domElement || e.buttons === 1) {
      this.yaw -= e.movementX * 0.0025
      this.pitch -= e.movementY * 0.0025
      this.applyLook()
    }
  }

  private readonly onLockChange = () => {
    if (!this.active) return
    if (document.pointerLockElement !== this.domElement) {
      // 用户按 Esc 主动解锁：通知退出游览
      this.sceneManager.interaction.notifyPointerUnlock?.()
    }
  }

  dispose() {
    document.removeEventListener('keydown', this.onKeyDown)
    document.removeEventListener('keyup', this.onKeyUp)
    document.removeEventListener('mousemove', this.onMouseMove)
    document.removeEventListener('pointerlockchange', this.onLockChange)
    if (document.pointerLockElement === this.domElement) document.exitPointerLock()
  }
}
