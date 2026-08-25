import type { SceneManager } from '../three/SceneManager'

let sceneManager: SceneManager | null = null

export function setSceneManager(sm: SceneManager) {
  sceneManager = sm
}

export function useScene(): SceneManager {
  if (!sceneManager) throw new Error('SceneManager 尚未初始化')
  return sceneManager
}
