import type { Component } from 'vue'
import type { IconName } from '../assets/icons'

export type FeatureCategory = 'game' | 'tool'

export interface FeatureMeta {
  id: string
  name: string
  path: string
  category: FeatureCategory
  description: string
  icon: IconName
  accent: 'violet' | 'coral' | 'mint'
  help: string[]
  component: () => Promise<{ default: Component }>
}

export const features: FeatureMeta[] = [
  {
    id: 'bubble', name: '泡泡纸', path: '/games/bubble', category: 'game', icon: 'bubble', accent: 'violet',
    description: '啵啵啵，把烦恼一颗颗捏扁。',
    help: ['点击泡泡，或按住指针滑过泡泡即可挤破。', '每颗泡泡只计数一次，重置后可以再来一张。'],
    component: () => import('../views/games/BubbleView.vue'),
  },
  {
    id: 'muyu', name: '电子木鱼', path: '/games/muyu', category: 'game', icon: 'muyu', accent: 'coral',
    description: '咚——给忙碌的心情放个假。',
    help: ['点击木鱼或按空格键敲击。', '可开启自动敲击；离开页面或标签页隐藏时会自动停止。'],
    component: () => import('../views/games/MuyuView.vue'),
  },
  {
    id: 'clicker', name: '解压点击器', path: '/games/clicker', category: 'game', icon: 'clicker', accent: 'mint',
    description: '30 秒，看看你的手速有多快乐。',
    help: ['点击开始后，在 30 秒内命中移动的目标。', '快速连续命中可积累连击；目标移走未命中会中断连击。'],
    component: () => import('../views/games/ClickerView.vue'),
  },
  {
    id: 'childhood', name: '童年记忆玩具合集', path: '/games/childhood', category: 'game', icon: 'kite', accent: 'coral',
    description: '竹蜻蜓、陀螺和东南西北，再玩一遍小时候。',
    help: ['在竹蜻蜓、抽陀螺和东南西北之间切换，点击按钮即可游玩。', '每件玩具的游玩次数会保存在本机。'],
    component: () => import('../views/games/ChildhoodView.vue'),
  },
  {
    id: 'pomodoro', name: '番茄钟', path: '/tools/pomodoro', category: 'tool', icon: 'tomato', accent: 'coral',
    description: '专注一小会儿，休息也很有意义。',
    help: ['默认工作 25 分钟、休息 5 分钟，可自定义 1–120 分钟。', '刷新页面会恢复计时；桌面通知需要主动授权，浏览器关闭后无法通知。'],
    component: () => import('../views/tools/PomodoroView.vue'),
  },
  {
    id: 'notes', name: '口袋便签', path: '/tools/notes', category: 'tool', icon: 'note', accent: 'mint',
    description: '记下一闪而过的小念头。',
    help: ['新增便签后可编辑标题、正文和颜色，内容会自动保存。', '删除后可通过底部提示撤销；数据仅保存在当前浏览器。'],
    component: () => import('../views/tools/NotesView.vue'),
  },
  {
    id: 'random', name: '随机决定', path: '/tools/random', category: 'tool', icon: 'random', accent: 'violet',
    description: '选择困难？交给一点点随机。',
    help: ['至少保留两个不同的非空选项才能抽取。', '点击选项可直接编辑，最近 20 次结果会保存在本机。'],
    component: () => import('../views/tools/RandomView.vue'),
  },
  {
    id: 'answers', name: '答案之书', path: '/tools/answers', category: 'tool', icon: 'book', accent: 'violet',
    description: '心里想着问题，翻一页听听生活的提示。',
    help: ['输入一个非空问题，点击翻开答案。', '最近 6 次问题和答案会保存在本机，可随时清空。'],
    component: () => import('../views/tools/AnswersView.vue'),
  },
]

export const games = features.filter((feature) => feature.category === 'game')
export const tools = features.filter((feature) => feature.category === 'tool')

export function getFeature(id: string): FeatureMeta | undefined {
  return features.find((feature) => feature.id === id)
}

export function getFeatureByPath(path: string): FeatureMeta | undefined {
  return features.find((feature) => feature.path === path)
}