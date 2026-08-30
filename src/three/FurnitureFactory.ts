import * as THREE from 'three'
import type { FurnitureTemplate } from '../types/furniture'
import { TextureGenerator } from './TextureGenerator'

/** 柔和卡通的次要色（不参与换色） */
const ACCENT = {
  mattress: 0xffffff,
  pillow: 0xfff3e0,
  blanket: 0xffd6e8,
  wood: 0xd4a373,
  darkWood: 0xb08968,
  metal: 0xc0c0c0,
  white: 0xfdfbf7,
}

// ============ 预生成带纹理的材质 ============

/** 可换色材质 — 织物纹理叠加 mat.color 着色 */
function colorableMat(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    map: TextureGenerator.fabric(),
  })
}

/** 木纹材质（浅色） */
function woodMat(roughness = 0.7): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness,
    map: TextureGenerator.wood(),
  })
}

/** 深色木纹材质 */
function darkWoodMat(roughness = 0.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness,
    map: TextureGenerator.darkWood(),
  })
}

/** 布料材质（带颜色） */
function clothMat(colorHex: string, roughness = 0.9): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness,
    map: TextureGenerator.cloth(colorHex),
  })
}

/** 金属材质 */
function metalMat(roughness = 0.4, metalness = 0.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness,
    metalness,
    map: TextureGenerator.metal(),
  })
}

/** 柔和噪点材质（用于涂装表面） */
function subtleMat(color: number, roughness = 0.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    map: TextureGenerator.subtleNoise(),
  })
}

/** 创建通用 box 部件（可指定是否参与换色） */
function box(
  w: number, h: number, d: number,
  material: THREE.Material,
  x: number, y: number, z: number,
  colorable = false,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (colorable) mesh.userData.colorable = true
  return mesh
}

/** 圆角圆柱部件 */
function cylinder(
  rTop: number, rBottom: number, h: number, radialSeg: number,
  material: THREE.Material,
  x: number, y: number, z: number,
  colorable = false,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, radialSeg), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (colorable) mesh.userData.colorable = true
  return mesh
}

function sphere(
  r: number,
  material: THREE.Material,
  x: number, y: number, z: number,
  colorable = false,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (colorable) mesh.userData.colorable = true
  return mesh
}

/* ============ 家具构建函数 ============ */

/** 儿童床（带护栏与卡通床头） */
function buildChildBed(): THREE.Group {
  const g = new THREE.Group()
  const wood = woodMat(0.7)
  const main = colorableMat(0x8ecae6)

  // 床架底
  g.add(box(1.9, 0.15, 0.9, wood, 0, 0.14, 0))
  // 床头板
  g.add(box(1.9, 0.7, 0.08, main, 0, 0.55, -0.41, true))
  // 床尾板
  g.add(box(1.9, 0.3, 0.06, main, 0, 0.3, 0.42, true))
  // 床垫
  g.add(box(1.82, 0.16, 0.82, clothMat('#fdfbf7', 0.9), 0, 0.3, 0))
  // 被子
  g.add(box(1.5, 0.08, 0.8, clothMat('#ffd6e8', 0.9), -0.15, 0.42, 0))
  // 枕头
  g.add(box(0.55, 0.1, 0.35, clothMat('#fff3e0', 0.95), 0.62, 0.43, 0))
  // 左右护栏（床尾侧半高）
  g.add(box(0.06, 0.25, 0.8, main, 0.9, 0.42, 0, true))
  g.add(box(0.06, 0.25, 0.8, main, -0.9, 0.42, 0, true))
  // 床腿
  const leg = darkWoodMat(0.6)
  ;[[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]].forEach(([x, z]) => {
    g.add(box(0.08, 0.12, 0.08, leg, x, 0.06, z))
  })
  return g
}

/** 床头柜 */
function buildNightstand(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xf8b4c8)
  g.add(box(0.45, 0.4, 0.4, main, 0, 0.26, 0, true))
  // 抽屉
  const drawer = subtleMat(0xfdfbf7, 0.5)
  g.add(box(0.35, 0.1, 0.36, drawer, 0, 0.28, 0))
  // 台面
  const wood = woodMat(0.6)
  g.add(box(0.5, 0.05, 0.45, wood, 0, 0.48, 0))
  // 桌腿
  const leg = darkWoodMat(0.6)
  ;[[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]].forEach(([x, z]) => {
    g.add(box(0.05, 0.06, 0.05, leg, x, 0.03, z))
  })
  return g
}

/** 三门衣柜 */
function buildWardrobe(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0x95d5b2)
  g.add(box(1.6, 1.9, 0.55, main, 0, 0.95, 0, true))
  // 门缝线
  const line = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.5, map: TextureGenerator.subtleNoise() })
  g.add(box(0.02, 1.8, 0.56, line, -0.26, 0.95, 0))
  g.add(box(0.02, 1.8, 0.56, line, 0.26, 0.95, 0))
  // 把手
  const knob = metalMat(0.3, 0.4)
  g.add(sphere(0.04, knob, -0.13, 0.95, 0.29))
  g.add(sphere(0.04, knob, 0.13, 0.95, 0.29))
  g.add(sphere(0.04, knob, 0.4, 0.95, 0.29))
  return g
}

/** 书桌（带抽屉柜的 L 型儿童书桌） */
function buildDesk(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xffe08a)
  const wood = woodMat(0.55)
  // 桌面
  g.add(box(1.2, 0.05, 0.6, wood, 0, 0.72, 0))
  // 左侧抽屉柜
  g.add(box(0.4, 0.68, 0.55, main, -0.4, 0.34, 0, true))
  const drawer = subtleMat(0xfdfbf7, 0.5)
  g.add(box(0.32, 0.16, 0.5, drawer, -0.4, 0.44, 0))
  g.add(box(0.32, 0.16, 0.5, drawer, -0.4, 0.2, 0))
  // 右侧桌腿
  g.add(box(0.06, 0.67, 0.5, main, 0.57, 0.335, 0, true))
  // 桌面挡板（靠墙）
  g.add(box(1.2, 0.2, 0.03, main, 0, 0.85, -0.29, true))
  return g
}

/** 儿童椅 */
function buildChair(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xc3b1e1)
  // 座垫
  g.add(box(0.42, 0.08, 0.42, main, 0, 0.44, 0, true))
  // 靠背
  g.add(box(0.42, 0.5, 0.06, main, 0, 0.72, -0.19, true))
  // 四条腿
  const leg = darkWoodMat(0.6)
  ;[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([x, z]) => {
    g.add(cylinder(0.025, 0.025, 0.44, 12, leg, x, 0.22, z))
  })
  return g
}

/** 开放书架 */
function buildBookshelf(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xffb4a2)
  // 侧板
  g.add(box(0.05, 1.5, 0.35, main, -0.5, 0.75, 0, true))
  g.add(box(0.05, 1.5, 0.35, main, 0.5, 0.75, 0, true))
  // 顶板 + 底板
  g.add(box(1.05, 0.05, 0.35, main, 0, 1.48, 0, true))
  g.add(box(1.05, 0.05, 0.35, main, 0, 0.05, 0, true))
  // 隔板
  g.add(box(0.95, 0.04, 0.33, main, 0, 0.52, 0, true))
  g.add(box(0.95, 0.04, 0.33, main, 0, 1.0, 0, true))
  // 彩色书本
  const bookColors = [0xff6b6b, 0x4ecdc4, 0xffd166, 0x8ecae6, 0xf8b4c8]
  const bookMat = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })
  for (let row = 0; row < 3; row++) {
    let x = -0.42
    let i = 0
    while (x < 0.4 && i < 6) {
      const bw = 0.07 + Math.random() * 0.04
      const bh = 0.22 - row * 0.03
      const b = box(bw, bh, 0.18, bookMat(bookColors[(row + i) % bookColors.length]), x + bw / 2, 0.15 + row * 0.48 + bh / 2, 0)
      g.add(b)
      x += bw + 0.02
      i++
    }
  }
  return g
}

/** 玩具收纳箱（带轮子卡通箱） */
function buildToyBin(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0x8ecae6)
  g.add(box(0.6, 0.42, 0.42, main, 0, 0.25, 0, true))
  // 内腔（开口暗示）
  const inner = subtleMat(0x6b9fc2, 0.8)
  g.add(box(0.52, 0.04, 0.34, inner, 0, 0.44, 0))
  // 轮子
  const wheel = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4, map: TextureGenerator.subtleNoise() })
  ;[[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]].forEach(([x, z]) => {
    g.add(cylinder(0.045, 0.045, 0.05, 16, wheel, x, 0.05, z).rotateX(Math.PI / 2))
  })
  // 箱内玩具球
  const ball = new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.4, map: TextureGenerator.subtleNoise() })
  g.add(sphere(0.07, ball, 0.05, 0.5, 0))
  return g
}

/** 小帐篷 */
function buildTent(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xffd6e8)
  // 四棱锥帐篷
  const coneGeo = new THREE.ConeGeometry(0.75, 1.1, 4)
  const cone = new THREE.Mesh(coneGeo, main)
  cone.position.y = 0.55
  cone.rotation.y = Math.PI / 4
  cone.castShadow = true
  cone.receiveShadow = true
  cone.userData.colorable = true
  g.add(cone)
  // 帐篷门（深色三角形简化）
  const door = subtleMat(0xb56576, 0.8)
  const doorMesh = box(0.34, 0.5, 0.04, door, 0, 0.3, 0.5)
  g.add(doorMesh)
  // 顶部小球
  g.add(sphere(0.06, clothMat('#ffd6e8', 0.6), 0, 1.08, 0))
  return g
}

/** 圆形地毯 */
function buildRug(): THREE.Group {
  const g = new THREE.Group()
  const main = new THREE.MeshStandardMaterial({
    color: 0xf8b4c8,
    roughness: 0.8,
    map: TextureGenerator.rug(),
  })
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), main)
  rug.rotation.x = -Math.PI / 2
  rug.position.y = 0.01
  rug.receiveShadow = true
  rug.userData.colorable = true
  g.add(rug)
  // 内圈装饰
  const inner = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.62, 40),
    clothMat('#ffffff', 0.9)
  )
  inner.rotation.x = -Math.PI / 2
  inner.position.y = 0.015
  g.add(inner)
  return g
}

/** 落地灯 */
function buildFloorLamp(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xffe08a)
  const metal = metalMat(0.4, 0.6)
  // 底座
  g.add(cylinder(0.18, 0.22, 0.06, 24, metal, 0, 0.03, 0))
  // 灯杆
  g.add(cylinder(0.02, 0.02, 1.1, 12, metal, 0, 0.58, 0))
  // 灯罩（锥形）
  const shade = cylinder(0.22, 0.12, 0.3, 24, main, 0, 1.28, 0)
  shade.userData.colorable = true
  g.add(shade)
  // 灯泡
  const bulb = new THREE.MeshStandardMaterial({ color: 0xfff6cc, emissive: 0xffe9a8, emissiveIntensity: 0.8, map: TextureGenerator.subtleNoise() })
  g.add(sphere(0.06, bulb, 0, 1.14, 0))
  return g
}

/** 泰迪熊玩偶 */
function buildTeddyBear(): THREE.Group {
  const g = new THREE.Group()
  const fur = clothMat('#b08968', 0.9)
  const belly = colorableMat(0xf8b4c8)
  // 身体
  g.add(sphere(0.2, fur, 0, 0.22, 0))
  // 头
  g.add(sphere(0.14, fur, 0, 0.52, 0))
  // 耳朵
  g.add(sphere(0.05, fur, -0.1, 0.63, 0))
  g.add(sphere(0.05, fur, 0.1, 0.63, 0))
  // 肚子（换色）
  const bellyMesh = sphere(0.1, belly, 0, 0.24, 0.14)
  bellyMesh.userData.colorable = true
  g.add(bellyMesh)
  // 手脚
  g.add(sphere(0.06, fur, -0.16, 0.16, 0))
  g.add(sphere(0.06, fur, 0.16, 0.16, 0))
  g.add(sphere(0.07, fur, -0.13, 0.03, 0.1))
  g.add(sphere(0.07, fur, 0.13, 0.03, 0.1))
  // 眼睛鼻子
  const black = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.3, map: TextureGenerator.subtleNoise() })
  g.add(sphere(0.02, black, -0.05, 0.56, 0.12))
  g.add(sphere(0.02, black, 0.05, 0.56, 0.12))
  g.add(sphere(0.025, black, 0, 0.51, 0.135))
  return g
}

/** 房间门（门框 + 门板 + 把手，靠墙摆放） */
function buildDoor(): THREE.Group {
  const g = new THREE.Group()
  const frameMat = darkWoodMat(0.6)
  const panel = colorableMat(0xd4a373)
  // 门框（左右竖框 + 顶框）
  g.add(box(0.08, 2.1, 0.12, frameMat, -0.45, 1.05, 0))
  g.add(box(0.08, 2.1, 0.12, frameMat, 0.45, 1.05, 0))
  g.add(box(0.98, 0.08, 0.12, frameMat, 0, 2.06, 0))
  // 门板
  g.add(box(0.82, 2.0, 0.06, panel, 0, 1.0, 0, true))
  // 内嵌装饰面板
  const inset = subtleMat(0xfdfbf7, 0.7)
  g.add(box(0.56, 0.62, 0.07, inset, 0, 1.55, 0))
  g.add(box(0.56, 0.62, 0.07, inset, 0, 0.65, 0))
  // 门把手
  const handle = metalMat(0.35, 0.6)
  g.add(box(0.05, 0.16, 0.05, handle, 0.27, 1.0, 0.055))
  return g
}

/** 儿童滑滑梯（4 级台阶 + 顶部平台 + 斜面滑道 + 扶手护栏） */
function buildSlide(): THREE.Group {
  const g = new THREE.Group()
  const main = colorableMat(0xffb703)
  const slideMat = new THREE.MeshStandardMaterial({ color: 0x8ecae6, roughness: 0.45, map: TextureGenerator.subtleNoise() })

  // 两侧底座长板
  g.add(box(1.6, 0.06, 0.05, main, 0, 0.03, -0.32, true))
  g.add(box(1.6, 0.06, 0.05, main, 0, 0.03, 0.32, true))
  // 底座横撑
  g.add(box(0.05, 0.05, 0.68, main, -0.4, 0.035, 0, true))
  g.add(box(0.05, 0.05, 0.68, main, 0.55, 0.035, 0, true))

  // 台阶（4 级，每级高 0.18 宽 0.2）
  for (let i = 0; i < 4; i++) {
    g.add(box(0.22, 0.18, 0.52, main, -0.63 + i * 0.2, 0.09 + i * 0.18, 0, true))
  }
  // 顶部平台
  g.add(box(0.4, 0.08, 0.56, main, 0.3, 0.66, 0, true))

  // 斜面滑道（平台右缘滑至地面）
  const drop = 0.67
  const run = 0.34
  const slideLen = Math.sqrt(drop * drop + run * run)
  const slideAng = Math.atan2(drop, run)
  const slide = new THREE.Mesh(new THREE.BoxGeometry(slideLen, 0.05, 0.5), slideMat)
  slide.rotation.z = -slideAng
  slide.position.set(0.46 + run / 2, drop / 2, 0)
  slide.castShadow = true
  slide.receiveShadow = true
  g.add(slide)
  // 滑道两侧挡边
  ;[-0.235, 0.235].forEach((z) => {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(slideLen, 0.1, 0.03), main)
    guard.rotation.z = -slideAng
    guard.position.set(0.46 + run / 2, drop / 2 + 0.05, z)
    guard.castShadow = true
    g.add(guard)
  })

  // 台阶两侧扶手（斜杆 + 竖撑）
  const railLen = Math.sqrt(0.72 * 0.72 + 0.5 * 0.5)
  const railAng = Math.atan2(0.5, 0.72)
  ;[-0.28, 0.28].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.05, 0.05), main)
    rail.rotation.z = railAng
    rail.position.set(-0.25, 0.45, z)
    rail.castShadow = true
    g.add(rail)
    ;[-0.55, -0.3, -0.05].forEach((x) => {
      g.add(box(0.04, 0.5, 0.04, main, x, 0.28, z, true))
    })
  })
  return g
}

/** 树屋床（长方形贴地床 + 四柱 + 人字三角屋顶） */
function buildTreehouseBed(): THREE.Group {
  const g = new THREE.Group()
  const wood = woodMat(0.7)
  const darkWood = darkWoodMat(0.6)
  const main = colorableMat(0x8ecae6)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x6a994e, roughness: 0.7, map: TextureGenerator.subtleNoise() })

  // 长方形床架底 + 贴地床垫
  g.add(box(1.8, 0.15, 0.95, wood, 0, 0.14, 0))
  g.add(box(1.7, 0.16, 0.85, clothMat('#fdfbf7', 0.9), 0, 0.29, 0))
  // 小被子 + 枕头
  g.add(box(1.2, 0.07, 0.7, clothMat('#ffd6e8', 0.9), 0.15, 0.4, -0.05))
  g.add(box(0.5, 0.09, 0.32, clothMat('#fff3e0', 0.95), 0.6, 0.41, -0.24))

  // 三面低护栏（后 + 左右，前侧留口）
  g.add(box(1.8, 0.3, 0.05, main, 0, 0.55, -0.45, true))
  g.add(box(0.05, 0.3, 0.85, main, -0.88, 0.55, 0, true))
  g.add(box(0.05, 0.3, 0.85, main, 0.88, 0.55, 0, true))

  // 四根立柱（床头床尾两排，支撑屋檐）
  const postX = 0.85
  const postZ = 0.42
  ;[[-postX, -postZ], [postX, -postZ], [-postX, postZ], [postX, postZ]].forEach(([x, z]) => {
    g.add(box(0.1, 1.4, 0.1, wood, x, 0.7, z))
  })

  // 人字三角屋顶（两块斜板 + 房脊 + 床头床尾山墙，屋檐搭在立柱顶）
  const slope = (z: number, tilt: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.55), roofMat)
    m.rotation.x = tilt
    m.position.set(0, 1.54, z)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
  g.add(slope(-0.24, -0.52))
  g.add(slope(0.24, 0.52))
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), darkWood)
  ridge.position.set(0, 1.68, 0)
  ridge.castShadow = true
  g.add(ridge)
  // 床头床尾三角山墙（底边落在柱顶高度，法线各自朝外）
  const gableShape = new THREE.Shape()
  gableShape.moveTo(0.48, 0)     // ← 改为从右下开始
  gableShape.lineTo(-0.48, 0)    // ← 再到左下
  gableShape.lineTo(0, 0.28)     // 顶部不变
  gableShape.closePath()
  const gableGeo = new THREE.ShapeGeometry(gableShape);
  [-0.95, 0.95].forEach((x) => {
    const gable = new THREE.Mesh(gableGeo, roofMat)
    gable.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2
    gable.position.set(x, 1.4, 0)
    gable.castShadow = true
    g.add(gable)
  })
  // 树冠果实与叶子装饰
  const berry = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5, map: TextureGenerator.subtleNoise() })
  g.add(sphere(0.05, berry, 0, 1.73, 0))
  g.add(sphere(0.04, berry, -0.6, 1.46, -0.42))
  g.add(sphere(0.04, berry, 0.6, 1.46, 0.42))
  return g
}

/* ============ 家具库 ============ */

export const FURNITURE_TEMPLATES: FurnitureTemplate[] = [
  { id: 'child-bed', name: '儿童床', category: 'bed', build: buildChildBed, footprint: { width: 1.9, depth: 0.9 }, defaultColor: 'blue' },
  { id: 'treehouse-bed', name: '树屋床', category: 'bed', build: buildTreehouseBed, footprint: { width: 1.8, depth: 0.95 }, defaultColor: 'blue' },
  { id: 'nightstand', name: '床头柜', category: 'bed', build: buildNightstand, footprint: { width: 0.5, depth: 0.45 }, defaultColor: 'pink' },
  { id: 'wardrobe', name: '衣柜', category: 'storage', build: buildWardrobe, footprint: { width: 1.6, depth: 0.55 }, defaultColor: 'mint' },
  { id: 'toy-bin', name: '玩具收纳箱', category: 'storage', build: buildToyBin, footprint: { width: 0.6, depth: 0.42 }, defaultColor: 'blue' },
  { id: 'bookshelf', name: '书架', category: 'storage', build: buildBookshelf, footprint: { width: 1.05, depth: 0.35 }, defaultColor: 'coral' },
  { id: 'desk', name: '书桌', category: 'study', build: buildDesk, footprint: { width: 1.2, depth: 0.6 }, defaultColor: 'yellow' },
  { id: 'chair', name: '儿童椅', category: 'study', build: buildChair, footprint: { width: 0.42, depth: 0.42 }, defaultColor: 'purple' },
  { id: 'tent', name: '小帐篷', category: 'decor', build: buildTent, footprint: { width: 1.2, depth: 1.2 }, defaultColor: 'pink' },
  { id: 'rug', name: '圆形地毯', category: 'decor', build: buildRug, footprint: { width: 1.6, depth: 1.6 }, defaultColor: 'pink' },
  { id: 'floor-lamp', name: '落地灯', category: 'decor', build: buildFloorLamp, footprint: { width: 0.45, depth: 0.45 }, defaultColor: 'yellow' },
  { id: 'teddy', name: '泰迪熊玩偶', category: 'decor', build: buildTeddyBear, footprint: { width: 0.45, depth: 0.45 }, defaultColor: 'pink' },
  { id: 'door', name: '房间门', category: 'decor', build: buildDoor, footprint: { width: 0.98, depth: 0.14 }, defaultColor: 'wood' },
  { id: 'slide', name: '滑滑梯', category: 'toys', build: buildSlide, footprint: { width: 1.6, depth: 0.72 }, defaultColor: 'yellow' },
]

export const CATEGORY_LABELS: Record<string, string> = {
  bed: '床具',
  storage: '收纳',
  study: '学习',
  toys: '玩具',
  decor: '装饰',
  imported: '我的模型',
}

/** 根据模板 id 创建家具实例 Group */
export function buildFurnitureGroup(templateId: string): THREE.Group | null {
  const tpl = FURNITURE_TEMPLATES.find((t) => t.id === templateId)
  if (!tpl) return null
  return tpl.build()
}

/** 遍历 group 修改可换色部件颜色 */
export function recolorFurniture(group: THREE.Object3D, colorHex: string) {
  group.traverse((obj) => {
    if (obj.userData.colorable && (obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh
      const mat = mesh.material as THREE.MeshStandardMaterial
      mat.color.set(colorHex)
    }
  })
}
