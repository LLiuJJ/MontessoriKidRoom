# 蒙氏儿童房设计师（MontessoriKidRoom）

一款面向家长的儿童房 3D 可视化设计工具：在浏览器中拖拽家具、自由布置，实时查看 3D 效果，并以第一人称视角走进房间预览，帮助快速规划蒙氏风格儿童房。

![效果演示](images/demo.png)

## 功能特性

- **3D 房间编辑器**：4m × 3m × 2.8m 标准儿童房，透视墙体 + 贴地网格线，室内布局一目了然
- **家具库**：内置床具、收纳、学习、玩具、装饰 5 大分类（含树屋床、滑滑梯、房间门等 14 款家具），全部配有离屏渲染的 3D 缩略图
- **灵活操作**：点击放置、拖拽移动、旋转 45°（R）、复制（Ctrl+D）、删除（Delete）、吸附网格（0.25m），拖拽时实时检测位置冲突
- **材质换色**：选中家具后可从 8 种柔和色彩（樱花粉、天空蓝、薄荷绿、柠檬黄、香芋紫、原木色、奶油白、珊瑚橙）中更换颜色
- **第一人称游览**：切换游览模式后用鼠标自由环视、WASD 行走，模拟孩子视角（1.1m 儿童视角）感受真实空间
- **方案存取**：导出/导入 JSON 方案文件，支持自定义导出文件名与非法字符过滤，浏览器 localStorage 自动保存当前布局
- **模型导入**：支持导入 .glb / .gltf 外部模型，自动归入「我的模型」分类并生成 3D 缩略图

## 技术栈

- [Vue 3](https://vuejs.org/)（`<script setup>` + Composition API）
- [TypeScript](https://www.typescriptlang.org/)
- [Three.js](https://threejs.org/)：3D 渲染、光影、第一人称控制器
- [Pinia](https://pinia.vuejs.org/)：设计状态管理
- [Vite](https://vitejs.dev/)：开发与构建工具

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 类型检查 + 生产构建
npm run build

# 预览构建产物
npm run preview
```

## 使用说明

1. 打开应用后默认加载示例布局（含树屋床、滑滑梯、书桌学习区等），可直接在左侧家具库选择家具，点击放入房间
2. 点击场景中的家具可在右侧面板换色、旋转、复制或删除
3. 点击顶部「游览」按钮进入第一人称模式，WASD 移动、鼠标环视，Esc 退出
4. 使用「导出」保存当前方案，「导入」恢复之前的设计

## 项目结构

```
src/
├── components/          # Vue 组件（家具面板、工具栏、状态栏等）
├── store/               # Pinia 状态管理
├── three/               # Three.js 场景与交互
│   ├── SceneManager.ts      # 场景、光照、阴影、雾
│   ├── RoomBuilder.ts       # 房间墙体与透视网格
│   ├── FurnitureFactory.ts  # 程序化家具模板库
│   ├── ThumbnailRenderer.ts # 家具 3D 缩略图离屏渲染
│   ├── InteractionManager.ts# 放置、拖拽、冲突检测
│   └── FirstPersonController.ts # 第一人称游览
├── utils/               # 布局持久化（导出/导入）
└── types/               # 类型定义
```
