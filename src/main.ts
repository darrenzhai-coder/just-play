import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { soundPlayer } from './services/audio'
import './styles/global.css'
import './styles/typography.css'

createApp(App).use(createPinia()).use(router).mount('#app')

// 首次手势即解锁音频，保证后续播放与操作同步
function unlockAudio(): void {
  soundPlayer.unlock()
  window.removeEventListener('pointerdown', unlockAudio)
  window.removeEventListener('keydown', unlockAudio)
}
window.addEventListener('pointerdown', unlockAudio)
window.addEventListener('keydown', unlockAudio)