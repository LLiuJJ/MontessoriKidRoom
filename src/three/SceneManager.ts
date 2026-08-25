import * as THREE from 'three'
import { RoomBuilder } from './RoomBuilder'
import { buildFurnitureGroup, recolorFurniture } from './FurnitureFactory'
import { InteractionManager } from './InteractionManager'
import { CameraController } from './CameraController'
import { FirstPersonController } from './FirstPersonController'
import type { PlacedFurnitureData } from '../types/furniture'
import { ROOM_CONFIG } from '../store/designStore'

export class SceneManager {
  public readonly scene = new THREE.Scene()
  public readonly renderer: THREE.WebGLRenderer
  public readonly camera: THREE.PerspectiveCamera
  public readonly room: RoomBuilder
  public readonly interaction: InteractionManager
  public readonly cameraController: CameraController
  public readonly firstPerson: FirstPersonController

  /** instanceId -> Group 映射 */
  private readonly furnitureGroups = new Map<string, THREE.Group>()
  private readonly container: HTMLElement
  private animationId = 0
  private readonly timer = new THREE.Timer()

  /** 地面放置平面 */
  public readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

  constructor(container: HTMLElement) {
    this.container = container

    // 渲染器
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(container.clientWidth, container.clientHeight)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    container.appendChild(this.renderer.domElement)

    // 相机
    this.camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      100,
    )

    // 场景背景
    this.scene.background = new THREE.Color(0xeaf4f8)
    this.scene.fog = new THREE.Fog(0xeaf4f8, 18, 55)

    // 房间
    this.room = new RoomBuilder(ROOM_CONFIG)
    this.scene.add(this.room.group)

    // 光照
    this.setupLights()

    // 控制器
    this.cameraController = new CameraController(this.camera, this.renderer.domElement)
    this.interaction = new InteractionManager(this, this.cameraController)
    this.firstPerson = new FirstPersonController(this.camera, this.renderer.domElement, this)

    // 初始相机位置（编辑模式斜俯视）
    this.cameraController.setEditView()

    window.addEventListener('resize', this.handleResize)

    // 开发调试钩子
    if (import.meta.env.DEV) {
      ;(window as unknown as Record<string, unknown>).__sceneManager = this
    }
  }

  private setupLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55)
    this.scene.add(ambient)

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd9c6a5, 0.5)
    this.scene.add(hemi)

    const sun = new THREE.DirectionalLight(0xfff6e8, 1.6)
    sun.position.set(6, 10, 4)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -8
    sun.shadow.camera.right = 8
    sun.shadow.camera.top = 8
    sun.shadow.camera.bottom = -8
    sun.shadow.camera.near = 1
    sun.shadow.camera.far = 40
    sun.shadow.bias = 0.0003
    sun.shadow.normalBias = 0.02
    this.scene.add(sun)
  }

  /* ================= 家具实例管理 ================= */

  /** 全量重建家具（loadLayout / clearAll 用） */
  rebuildAll(items: PlacedFurnitureData[]) {
    for (const [, group] of this.furnitureGroups) {
      this.scene.remove(group)
      disposeGroup(group)
    }
    this.furnitureGroups.clear()
    items.forEach((item) => this.addFurnitureMesh(item))
  }

  /** 添加单个家具 mesh */
  addFurnitureMesh(item: PlacedFurnitureData) {
    if (this.furnitureGroups.has(item.instanceId)) return
    const group = buildFurnitureGroup(item.templateId)
    if (!group) return
    this.applyTransform(group, item)
    recolorFurniture(group, this.colorHex(item.color))
    group.userData.instanceId = item.instanceId
    this.scene.add(group)
    this.furnitureGroups.set(item.instanceId, group)
  }

  /** 移除单个家具 mesh */
  removeFurnitureMesh(id: string) {
    const group = this.furnitureGroups.get(id)
    if (!group) return
    this.scene.remove(group)
    disposeGroup(group)
    this.furnitureGroups.delete(id)
  }

  /** 更新家具变换 */
  updateFurnitureTransform(item: PlacedFurnitureData) {
    const group = this.furnitureGroups.get(item.instanceId)
    if (group) this.applyTransform(group, item)
  }

  /** 更新家具颜色 */
  updateFurnitureColor(item: PlacedFurnitureData) {
    const group = this.furnitureGroups.get(item.instanceId)
    if (group) recolorFurniture(group, this.colorHex(item.color))
  }

  getFurnitureGroup(id: string): THREE.Group | undefined {
    return this.furnitureGroups.get(id)
  }

  /** 获取所有家具 group（用于碰撞检测） */
  getFurnitureGroups(): THREE.Group[] {
    return Array.from(this.furnitureGroups.values())
  }

  private applyTransform(group: THREE.Group, item: PlacedFurnitureData) {
    group.position.set(item.position.x, item.position.y, item.position.z)
    group.rotation.set(0, item.rotationY, 0)
    group.scale.set(item.scale.x, item.scale.y, item.scale.z)
  }

  private colorHex(colorId: string): string {
    const map: Record<string, string> = {
      pink: '#f8b4c8', blue: '#8ecae6', mint: '#95d5b2', yellow: '#ffe08a',
      purple: '#c3b1e1', wood: '#d4a373', white: '#f5f0e8', coral: '#ffb4a2',
    }
    return map[colorId] ?? colorId
  }

  /* ================= 渲染循环 ================= */

  start() {
    this.animationId = requestAnimationFrame(this.loop)
  }

  dispose() {
    cancelAnimationFrame(this.animationId)
    window.removeEventListener('resize', this.handleResize)
    this.cameraController.dispose()
    this.firstPerson.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private readonly loop = () => {
    this.animationId = requestAnimationFrame(this.loop)
    this.timer.update()
    const delta = Math.min(this.timer.getDelta(), 0.1)
    this.firstPerson.update(delta)
    this.cameraController.update()
    this.interaction.update(delta)
    this.renderer.render(this.scene, this.camera)
  }

  private readonly handleResize = () => {
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh) {
      mesh.geometry?.dispose()
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((m) => m?.dispose())
    }
  })
}
