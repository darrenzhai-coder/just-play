import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import { features } from './features/registry'

export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    ...features.map((feature) => ({
      path: feature.path,
      name: feature.id,
      component: feature.component,
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, _from, savedPosition) => {
    if (savedPosition) return savedPosition
    const section = to.query.section
    if (to.path === '/' && (section === 'games' || section === 'tools')) return { el: `#${section}` }
    return { top: 0 }
  },
})