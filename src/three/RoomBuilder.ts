import * as THREE from 'three'

export interface RoomInfo {
  width: number
  depth: number
  height: number
}

const WALL_THICKNESS = 0.12
/** 墙面网格线间隔（米） */
const WALL_GRID_STEP = 0.5

/** 一面墙：透明实体 + 墙面网格线 + 轮廓边线 */
interface WallGroup {
  group: THREE.Group
  solid: THREE.Mesh
  name: string
}

/**
 * 房间构建器：地板、三面墙 + 观察面（+z 方向）。
 * 墙体为透视展示：半透明实体 + 网格线 + 轮廓线，
 * 编辑模式下观察面实体隐藏（仅保留网格线），便于俯视操作。
 */
export class RoomBuilder {
  public readonly group = new THREE.Group()
  public readonly room: RoomInfo
  /** 地板（用于放置点计算） */
  public readonly floor: THREE.Mesh
  /** 实体墙列表（用于第一人称碰撞） */
  public readonly wallColliders: { center: THREE.Vector3; size: THREE.Vector3 }[] = []
  /** 所有墙面（含观察面） */
  private readonly walls: WallGroup[] = []
  private frontWall: WallGroup | null = null

  constructor(room: RoomInfo) {
    this.room = room
    const { width: W, depth: D, height: H } = room
    const t = WALL_THICKNESS
    const halfW = W / 2
    const halfD = D / 2

    // 地板（木纹暖色）
    const floorGeo = new THREE.BoxGeometry(W, 0.1, D)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xf2e3c9, roughness: 0.85 })
    this.floor = new THREE.Mesh(floorGeo, floorMat)
    this.floor.position.set(0, -0.05, 0)
    this.floor.receiveShadow = true
    this.floor.name = 'floor'
    this.group.add(this.floor)

    // 地板装饰线（网格辅助）
    const grid = new THREE.GridHelper(Math.max(W, D), 16, 0xd9c6a5, 0xe8d9bd)
    grid.position.y = 0.001
    this.group.add(grid)

    // 透视墙体材质
    const wallSolidMaterial = new THREE.MeshStandardMaterial({
      color: 0xfdf6ec,
      roughness: 0.9,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const wallGridMaterial = new THREE.LineBasicMaterial({
      color: 0xc9c2b4,
      transparent: true,
      opacity: 0.32,
    })
    const wallEdgeMaterial = new THREE.LineBasicMaterial({
      color: 0xa89d8c,
      transparent: true,
      opacity: 0.45,
    })

    /** 生成墙面网格线（局部 XY 平面，z 为固定偏移；以墙体中心为原点，贴地贴顶、竖线贴墙角） */
    const buildWallGrid = (w: number, h: number, zOffset: number): THREE.LineSegments => {
      const pts: number[] = []
      const half = w / 2
      const halfH = h / 2
      // 横向线：从墙体底部（-halfH，即地面）开始，最后补一条贴顶线
      for (let y = -halfH; y < halfH; y += WALL_GRID_STEP) {
        pts.push(-half, y, zOffset, half, y, zOffset)
      }
      pts.push(-half, halfH, zOffset, half, halfH, zOffset)
      // 竖向线：从一侧墙角开始，最后补一条贴另一侧墙角线
      for (let x = -half; x < half; x += WALL_GRID_STEP) {
        pts.push(x, -halfH, zOffset, x, halfH, zOffset)
      }
      pts.push(half, -halfH, zOffset, half, halfH, zOffset)
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      return new THREE.LineSegments(geo, wallGridMaterial)
    }

    /** 生成外表面矩形轮廓线（仅 4 条边，以墙体中心为原点，避免与室内家具表面深度竞争） */
    const buildWallOutline = (w: number, h: number, zOffset: number): THREE.LineSegments => {
      const half = w / 2
      const halfH = h / 2
      const pts = [
        -half, -halfH, zOffset, half, -halfH, zOffset,
        half, -halfH, zOffset, half, halfH, zOffset,
        half, halfH, zOffset, -half, halfH, zOffset,
        -half, halfH, zOffset, -half, -halfH, zOffset,
      ]
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      return new THREE.LineSegments(geo, wallEdgeMaterial)
    }

    /**
     * 创建一面墙：半透明实体 + 外表面网格线 + 外表面轮廓线。
     * 线框置于墙体外表面（房间外侧），避免与贴墙家具争深度造成闪烁。
     * rotateY 用于左右墙（网格平面 XY → YZ）；outDir 指向房间外侧；
     * thickness 为墙体厚度（线框偏移依据）；gridWidth 为墙面宽度
     * （左右墙沿局部 x 为墙厚，墙面宽度为 z 方向尺寸 d）。
     */
    const makeWall = (
      name: string,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rotateY = 0,
      outDir = 1,
      thickness = d,
      gridWidth = w,
    ): WallGroup => {
      const group = new THREE.Group()

      const solid = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallSolidMaterial)
      solid.name = `${name}-solid`
      group.add(solid)

      const lineOffset = outDir * (thickness / 2 + 0.008)
      const gridLines = buildWallGrid(gridWidth, h, lineOffset)
      if (rotateY !== 0) gridLines.rotation.y = rotateY
      group.add(gridLines)

      const edges = buildWallOutline(gridWidth, h, lineOffset)
      if (rotateY !== 0) edges.rotation.y = rotateY
      group.add(edges)

      group.position.set(x, y, z)
      return { group, solid, name }
    }

    // 后墙（-z）、左墙（-x）、右墙（+x）、观察面前墙（+z）
    const back = makeWall('wall-back', W, H, t, 0, H / 2, -halfD, 0, -1)
    const left = makeWall('wall-left', t, H, D, -halfW, H / 2, 0, Math.PI / 2, -1, t, D)
    const right = makeWall('wall-right', t, H, D, halfW, H / 2, 0, Math.PI / 2, 1, t, D)
    const front = makeWall('wall-front', W, H, t, 0, H / 2, halfD, 0, 1)
    this.frontWall = front

    this.walls = [back, left, right, front]
    this.walls.forEach((w) => this.group.add(w.group))

    // 碰撞体：三面实体墙
    this.wallColliders.push(
      { center: new THREE.Vector3(0, H / 2, -halfD - t / 2), size: new THREE.Vector3(W, H, t) },
      { center: new THREE.Vector3(-halfW - t / 2, H / 2, 0), size: new THREE.Vector3(t, H, D) },
      { center: new THREE.Vector3(halfW + t / 2, H / 2, 0), size: new THREE.Vector3(t, H, D) },
    )

    // 踢脚线（装饰）
    const baseGeo = new THREE.BoxGeometry(1, 0.08, 1)
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 })
    const skirtPositions: [number, number, number, number][] = [
      [W, t, 0, -halfD], // 后
      [t, D, -halfW, 0], // 左
      [t, D, halfW, 0], // 右
    ]
    skirtPositions.forEach(([w, d, x, z]) => {
      const skirt = new THREE.Mesh(baseGeo, baseMat)
      skirt.scale.set(w, 1, d)
      skirt.position.set(x, 0.04, z)
      this.group.add(skirt)
    })
  }

  /** 编辑模式：观察面整面隐藏（实体+网格线），避免线框投影在家具表面造成闪烁；游览模式全部展示 */
  setViewMode(mode: 'edit' | 'walk') {
    if (!this.frontWall) return
    const visible = mode === 'walk'
    this.frontWall.solid.visible = visible
    // 网格线与轮廓线跟随实体（编辑模式隐藏，游览模式显示）
    const lines = this.frontWall.group.children
    for (let i = 1; i < lines.length; i++) lines[i].visible = visible
  }

  /** 世界坐标 → 房间本地坐标（房间中心为原点） */
  clampToRoom(pos: THREE.Vector3, footprint: { width: number; depth: number }) {
    const halfW = this.room.width / 2
    const halfD = this.room.depth / 2
    pos.x = THREE.MathUtils.clamp(pos.x, -halfW + footprint.width / 2, halfW - footprint.width / 2)
    pos.z = THREE.MathUtils.clamp(pos.z, -halfD + footprint.depth / 2, halfD - footprint.depth / 2)
  }
}
