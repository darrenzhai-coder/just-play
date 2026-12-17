<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import FeatureCard from '../components/FeatureCard.vue'
import TopToy from '../components/toys/TopToy.vue'
import { useDocumentVisibility } from '../composables/visibility'
import { features, games, getFeature, tools, type FeatureMeta } from '../features/registry'
import { useAppStore } from '../stores/app'

const router = useRouter()
const app = useAppStore()
const { isVisible } = useDocumentVisibility()
const taglines = ['把无聊捏碎，把快乐装进口袋。', '今天不赶时间，只赶跑坏心情。', '生活偶尔卡顿，来这里刷新一下。', '不需要理由，想玩就是最好的理由。']
const tagline = ref(taglines[Math.floor(Math.random() * taglines.length)] ?? taglines[0])
const recentFeatures = computed(() => app.recent.map((item) => ({
  feature: getFeature(item.id), visitedAt: item.visitedAt,
})).filter((item): item is { feature: FeatureMeta; visitedAt: number } => item.feature !== undefined))
const favoriteFeatures = computed(() => app.favorites.map(getFeature).filter((item): item is FeatureMeta => item !== undefined))

const heroStage = ref<HTMLElement>()
const heroPlaying = ref(false)
const heroRevealed = ref(true)
const heroInView = ref(true)
const staticMode = ref(false)
let heroTimer: ReturnType<typeof setTimeout> | undefined
let heroFrame = 0
let heroObserver: IntersectionObserver | undefined
let motionQuery: MediaQueryList | undefined
let mobileQuery: MediaQueryList | undefined

function finishHero(): void {
  if (heroTimer !== undefined) clearTimeout(heroTimer)
  if (heroFrame) cancelAnimationFrame(heroFrame)
  heroTimer = undefined
  heroFrame = 0
  heroPlaying.value = false
  heroRevealed.value = true
}
function playHero(): void {
  if (staticMode.value || heroPlaying.value || !heroInView.value) return
  finishHero()
  heroRevealed.value = false
  heroFrame = requestAnimationFrame(() => { heroPlaying.value = true })
  heroTimer = setTimeout(finishHero, 3000)
}
function updateStaticMode(): void {
  staticMode.value = Boolean(motionQuery?.matches || mobileQuery?.matches)
  if (staticMode.value) finishHero()
}
function randomPlay(): void {
  const game = games[Math.floor(Math.random() * games.length)]
  if (game) void router.push(game.path)
}
watch(isVisible, (visible) => { if (!visible) finishHero() })
onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  mobileQuery = window.matchMedia('(max-width: 760px)')
  motionQuery.addEventListener('change', updateStaticMode)
  mobileQuery.addEventListener('change', updateStaticMode)
  updateStaticMode()
  heroObserver = new IntersectionObserver(([entry]) => {
    heroInView.value = Boolean(entry?.isIntersecting)
    if (!heroInView.value) finishHero()
  }, { threshold: .2 })
  if (heroStage.value) heroObserver.observe(heroStage.value)
})
onBeforeUnmount(() => {
  finishHero()
  heroObserver?.disconnect()
  motionQuery?.removeEventListener('change', updateStaticMode)
  mobileQuery?.removeEventListener('change', updateStaticMode)
})
</script>

<template>
  <div class="home-page">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <span class="eyebrow"><i /> POCKET PLAYGROUND <b>无需登录</b></span>
        <h1 id="hero-title">就是玩<span>！</span><span class="title-dot" /></h1>
        <p class="hero-tagline">{{ tagline }}</p>
        <p class="hero-description">四个解压小游戏，四个顺手工<br class="desktop-break" />具。打开即玩，不费脑筋。</p>
        <button class="button random-play" type="button" data-testid="random-play" @click="randomPlay">
          <AppIcon name="play" :size="19" />随便玩玩<AppIcon name="arrow" :size="20" />
        </button>
        <span class="hero-hint"><AppIcon name="sparkles" :size="14" />没有任务，没有压力</span>
      </div>
      <div ref="heroStage" class="hero-art">
        <div class="play-orbit orbit-one" aria-hidden="true" /><div class="play-orbit orbit-two" aria-hidden="true" />
        <RouterLink
          class="hero-toy-stage" :class="{ 'is-idle': heroInView && !heroPlaying }" to="/games/childhood?toy=top"
          aria-label="试试抽陀螺，进入童年玩具" data-testid="hero-toy"
          @mouseenter="playHero" @focus="playHero"
        >
          <span class="stage-caption">童年招牌 · 抽陀螺</span>
          <span class="stage-doodle doodle-one" aria-hidden="true">✦</span>
          <span class="stage-doodle doodle-two" aria-hidden="true">✦</span>
          <span class="hero-toy-float"><TopToy :playing="heroPlaying" :revealed="heroRevealed" /></span>
          <span class="toy-cta">点我试试<AppIcon name="arrow" :size="17" /></span>
        </RouterLink>
        <div class="art-label">100%<small>JUST FUN</small></div>
      </div>
    </section>

    <section class="personal-section" aria-labelledby="personal-title">
      <div class="section-heading compact-heading"><div><span class="section-kicker">YOUR LITTLE CORNER</span><h2 id="personal-title">你的小角落</h2></div></div>
      <div class="personal-grid">
        <div class="personal-block">
          <h3><AppIcon name="clock" :size="18" />最近使用</h3>
          <div v-if="recentFeatures.length" class="compact-list" data-testid="recent-list">
            <FeatureCard v-for="item in recentFeatures" :key="item.feature.id" :feature="item.feature" :visited-at="item.visitedAt" compact />
          </div>
          <div v-else class="empty-state" data-testid="recent-empty"><AppIcon name="clock" /><p>还没有足迹</p><span>玩过的小游戏会出现在这里</span></div>
        </div>
        <div class="personal-block">
          <h3><AppIcon name="heart" :size="18" />我的收藏</h3>
          <div v-if="favoriteFeatures.length" class="compact-list" data-testid="favorite-list">
            <FeatureCard v-for="feature in favoriteFeatures" :key="feature.id" :feature="feature" compact />
          </div>
          <div v-else class="empty-state" data-testid="favorite-empty"><AppIcon name="heart" /><p>还没有收藏</p><span>点一下卡片上的小心心</span></div>
        </div>
      </div>
    </section>

    <section id="games" class="feature-section" aria-labelledby="games-title">
      <div class="section-heading"><div><span class="section-kicker">POP! POP! RELAX!</span><h2 id="games-title">解压小游戏<span class="heading-count">04</span></h2></div><p>给心情松个绑</p></div>
      <div class="feature-grid"><FeatureCard v-for="feature in games" :key="feature.id" :feature="feature" /></div>
    </section>

    <section id="tools" class="feature-section" aria-labelledby="tools-title">
      <div class="section-heading"><div><span class="section-kicker">SIMPLE BUT HANDY</span><h2 id="tools-title">常用小工具<span class="heading-count">04</span></h2></div><p>简简单单，正好用</p></div>
      <div class="feature-grid"><FeatureCard v-for="feature in tools" :key="feature.id" :feature="feature" /></div>
    </section>

    <footer class="home-footer"><span><AppIcon name="sparkles" :size="15" />就是玩！</span><p>{{ features.length }} 个小快乐 · 无账号 · 无打扰</p><small>你的数据，只属于你的浏览器。</small></footer>
  </div>
</template>

<style scoped>
.home-page { width: min(1180px, 100%); margin: 0 auto; padding: 34px 42px 30px; }
.hero { position: relative; min-height: 390px; padding: 42px 46px; display: flex; align-items: center; overflow: hidden; background: var(--hero-bg); border: 1px solid var(--line); border-radius: 30px; box-shadow: var(--shadow-stage); }
.hero::before { content: ''; position: absolute; width: 280px; height: 280px; top: -170px; left: -100px; border: 55px solid var(--coral-soft); border-radius: 50%; opacity: .55; }
.hero-copy { position: relative; z-index: 2; width: 60%; }
.eyebrow { display: flex; align-items: center; gap: 7px; color: var(--primary); font-size: 10px; font-weight: 800; letter-spacing: 1.2px; }.eyebrow i { width: 6px; height: 6px; background: var(--mint); border-radius: 50%; box-shadow: 0 0 0 4px var(--mint-soft); }.eyebrow b { margin-left: 3px; padding: 4px 7px; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 6px; font-size: 10px; letter-spacing: 0; }
.hero h1 { position: relative; width: max-content; margin: 20px 0 8px; font-size: clamp(54px, 6vw, 76px); line-height: 1; letter-spacing: -5px; }.hero h1 > span:first-child { color: var(--coral-vivid); }.title-dot { position: absolute; right: -15px; top: 3px; width: 11px; height: 11px; background: var(--mint); border-radius: 50%; }
.hero-tagline { margin: 16px 0 8px; font-size: 17px; font-weight: 600; letter-spacing: .2px; }.hero-description { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.8; }
.random-play { margin-top: 24px; padding: 0 20px; gap: 10px; box-shadow: 0 7px 0 var(--primary-dark); }.random-play:active { transform: translateY(4px); box-shadow: 0 3px 0 var(--primary-dark); }.random-play :deep(.app-icon:last-child) { margin-left: 12px; }.hero-hint { display: inline-flex; align-items: center; gap: 5px; margin-left: 17px; color: var(--muted); font-size: 10px; }
.hero-art { position: absolute; right: 2.5%; top: 0; width: 38%; height: 100%; display: grid; place-items: center; }
.play-orbit { position: absolute; border: 1px dashed color-mix(in srgb, var(--primary-vivid) 20%, transparent); border-radius: 50%; }.orbit-one { width: 340px; height: 340px; right: -20px; top: 20px; }.orbit-two { width: 255px; height: 255px; right: 20px; top: 60px; }
.hero-toy-stage { position: relative; width: min(340px, 100%); height: 318px; display: grid; place-items: center; overflow: hidden; color: var(--text); background: var(--coral-soft); border: 1px solid color-mix(in srgb, var(--coral-vivid) 22%, var(--line)); border-radius: 32px 32px 32px 12px; box-shadow: var(--shadow-stage); text-decoration: none; transform: rotate(1.5deg); }
.hero-toy-stage::before { content: ''; position: absolute; width: 240px; height: 240px; right: -80px; top: -90px; background: radial-gradient(circle, color-mix(in srgb, var(--coral-vivid) 16%, transparent), transparent 70%); border-radius: 50%; }
.hero-toy-float { display: block; margin-top: 8px; }
.stage-caption { position: absolute; z-index: 2; left: 20px; top: 18px; color: var(--coral-text); font-size: 12px; font-weight: 800; letter-spacing: .5px; }
.stage-doodle { position: absolute; z-index: 2; color: var(--coral-vivid); font-size: 24px; opacity: .7; }
.doodle-one { right: 25px; top: 20px; }.doodle-two { left: 26px; bottom: 56px; animation-delay: 1.2s; font-size: 16px; }
.toy-cta { position: absolute; z-index: 3; right: 17px; bottom: 16px; padding: 9px 12px; display: flex; align-items: center; gap: 6px; color: var(--primary-text); background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-sm); font-size: 12px; font-weight: 600; transition: transform var(--motion-fast) var(--motion-spring); }.hero-toy-stage:hover .toy-cta, .hero-toy-stage:focus-visible .toy-cta { transform: translateX(3px); }
.art-label { position: absolute; left: -8px; bottom: 10px; color: var(--primary); font-size: 20px; font-weight: 800; transform: rotate(-5deg); }.art-label small { display: block; font-size: 10px; letter-spacing: 1.2px; }
@keyframes hero-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
@keyframes spark-breathe { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
.personal-section, .feature-section { scroll-margin-top: 24px; margin-top: 42px; }.section-heading { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 18px; }.section-kicker { color: var(--primary); font-size: 10px; font-weight: 800; letter-spacing: 1.2px; }.section-heading h2 { display: flex; align-items: center; gap: 10px; margin: 5px 0 0; font-size: 23px; letter-spacing: -.8px; }.section-heading > p { margin: 0 2px 3px 0; color: var(--muted); font-size: 13px; }.heading-count { padding: 3px 6px; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 6px; font-size: 10px; }.compact-heading h2 { font-size: 20px; }
.personal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }.personal-block { min-width: 0; }.personal-block > h3 { display: flex; align-items: center; gap: 7px; margin: 0 0 11px 2px; color: var(--muted); font-size: 14px; }.compact-list { display: grid; gap: 9px; }
.empty-state { min-height: 102px; padding: 16px; display: grid; grid-template-columns: 36px 1fr; align-content: center; column-gap: 10px; background: color-mix(in srgb, var(--surface) 60%, transparent); border: 1px dashed var(--line-strong); border-radius: 18px; }.empty-state :deep(.app-icon) { grid-row: 1 / 3; align-self: center; color: var(--line-strong); }.empty-state p { margin: 0; font-size: 14px; font-weight: 600; }.empty-state span { margin-top: 4px; color: var(--muted); font-size: 10px; }
.feature-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 17px; }.home-footer { margin-top: 48px; padding: 24px 4px 4px; display: flex; align-items: center; gap: 20px; color: var(--muted); border-top: 1px solid var(--line); font-size: 10px; }.home-footer > span { display: flex; align-items: center; gap: 5px; color: var(--primary); font-size: 13px; font-weight: 800; }.home-footer p { margin: 0; }.home-footer small { margin-left: auto; font-size: 10px; }
@media (min-width: 1400px) { .home-page { padding-top: 44px; }.hero { min-height: 410px; } }
@media (max-width: 980px) { .hero { padding: 35px; }.hero-art { right: 0; opacity: .9; }.hero-copy { width: 65%; }.hero-hint { display: none; }.hero-toy-stage { width: 290px; } }
@media (max-width: 760px) {
  .home-page { padding: 18px 16px 12px; }.hero { min-height: 350px; padding: 30px 25px; align-items: flex-start; }.hero-copy { width: 100%; }.hero h1 { font-size: 59px; }.hero-description { max-width: 220px; }.random-play { margin-top: 25px; }
  .hero-art { width: 150px; height: 150px; right: 0; top: auto; bottom: 2px; opacity: .65; }.hero-toy-stage { width: 260px; height: 260px; transform: scale(.56); }.hero-toy-float, .stage-doodle { animation: none; will-change: auto; }.hero-toy-stage :deep(.top-precess), .hero-toy-stage :deep(.top-shadow) { transform: none !important; }.stage-caption, .toy-cta, .art-label { display: none; }
  .personal-grid { grid-template-columns: 1fr; }.personal-section, .feature-section { margin-top: 32px; }.feature-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }.section-heading > p { display: none; }.home-footer { flex-wrap: wrap; gap: 8px 15px; }.home-footer small { width: 100%; margin-left: 0; }
}
@media (max-width: 380px) { .home-page { padding-inline: 12px; }.hero { padding-inline: 20px; }.feature-grid { gap: 9px; } }
@media (prefers-reduced-motion: reduce) { .hero-toy-float, .stage-doodle { animation: none; will-change: auto; } }
</style>