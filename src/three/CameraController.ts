import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export type CameraMode = 'edit' | 'walk'

/**
 * 相机控制：编辑模式使用 OrbitControls，游览模式由 FirstPersonController 接管。
 */
export class CameraController {
  public readonly orbit: OrbitControls
  private mode: CameraMode = 'edit'

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.orbit = new OrbitControls(camera, domElement)
    this.orbit.target.set(0, 0.6, 0)
    this.orbit.enableDamping = true
    this.orbit.dampingFactor = 0.08
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.05
    this.orbit.minDistance = 1.5
    this.orbit.maxDistance = 12
    this.orbit.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    }
  }

  /** 编辑模式默认视角：斜俯视房间 */
  setEditView() {
    this.orbit.enabled = true
    this.mode = 'edit'
    const cam = this.orbit.object as THREE.PerspectiveCamera
    cam.position.set(5.5, 5.5, 6.5)
    this.orbit.target.set(0, 0.4, 0)
    this.orbit.update()
  }

  /** 切换到游览模式：停用 OrbitControls（相机位置由 FirstPersonController 设置） */
  enterWalkMode() {
    this.mode = 'walk'
    this.orbit.enabled = false
  }

  /** 返回编辑模式 */
  exitWalkMode() {
    this.mode = 'edit'
    this.orbit.enabled = true
    const cam = this.orbit.object as THREE.PerspectiveCamera
    this.orbit.target.set(0, 0.6, 0)
    // 把当前第一人称位置转为俯视目标，保持连贯
    this.orbit.target.copy(cam.position)
    this.orbit.target.y = 0.4
    cam.position.set(cam.position.x + 3, cam.position.y + 2.5, cam.position.z + 3)
    this.orbit.update()
  }

  get currentMode(): CameraMode {
    return this.mode
  }

  update() {
    if (this.mode === 'edit') {
      this.orbit.update()
    }
  }

  dispose() {
    this.orbit.dispose()
  }
}
