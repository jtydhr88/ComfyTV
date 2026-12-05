import { fill } from '@/director3d/host/prompt'
import sceneImport from '@/director3d/prompts/scene-import.md?raw'

export const JSON_ONLY_SYSTEM = '只输出 JSON，不要任何解释或代码块。'

export const SCENE_ANALYSIS_PROMPT = fill(sceneImport)
