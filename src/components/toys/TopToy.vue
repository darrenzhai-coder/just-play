<script setup lang="ts">
defineProps<{ playing: boolean; revealed?: boolean }>()
</script>

<template>
  <div class="top-scene" :class="{ playing, revealed }">
    <span class="top-shadow" />
    <span class="top-whip"><i /></span>
    <div class="top-precess">
      <div class="top-figure">
        <span class="top-handle" />
        <div class="top-body">
          <span class="top-stripes" />
          <span class="top-band" />
          <span class="top-gloss" />
        </div>
        <span class="top-tip" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 总时长 3000ms，与 modules/childhood.ts 的 toyPlayDurations.top 一致 */
.top-scene {
  position: relative;
  width: 220px;
  height: 240px;
}
.top-precess {
  position: absolute;
  inset: 0;
  transform-origin: 50% 210px;
}
.top-figure {
  position: absolute;
  left: 50%;
  bottom: 30px;
  width: 160px;
  height: 180px;
  margin-left: -80px;
}
.top-handle {
  position: absolute;
  left: 50%;
  top: 0;
  width: 18px;
  height: 46px;
  margin-left: -9px;
  background: linear-gradient(90deg, #82603f, #a37c56 50%, #7a5637);
  border-radius: 6px;
}
.top-body {
  position: absolute;
  left: 0;
  right: 0;
  top: 42px;
  bottom: 26px;
  background: linear-gradient(180deg, #f58970, #e8654f);
  clip-path: polygon(15% 0, 85% 0, 100% 42%, 50% 100%, 0 42%);
}
.top-stripes {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(100deg, transparent 0 12px, #a5433426 12px 24px);
}
.top-band {
  position: absolute;
  left: 0;
  right: 0;
  top: 46px;
  height: 14px;
  background: #f7d46c;
  box-shadow: 0 2px #b9524355;
}
.top-gloss {
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, #ffffff4d 0 16%, transparent 30% 68%, #00000017 88%);
}
.top-tip {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 14px;
  height: 30px;
  margin-left: -7px;
  background: #926b4e;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.top-whip {
  position: absolute;
  right: 2px;
  top: 0;
  width: 120px;
  height: 120px;
  opacity: 0;
}
.top-whip i {
  position: absolute;
  inset: 0;
  border: 4px solid transparent;
  border-right-color: #8a5a3b;
  border-bottom-color: #8a5a3b;
  border-radius: 50%;
}
.top-shadow {
  position: absolute;
  left: 50%;
  bottom: 10px;
  width: 120px;
  height: 22px;
  margin-left: -60px;
  background: radial-gradient(ellipse, #b9524326, transparent 70%);
  border-radius: 50%;
}
.playing .top-whip {
  animation: whip-strike .5s ease-in forwards;
}
.playing .top-figure {
  animation: top-hit 3s ease-out forwards;
}
.playing .top-precess {
  animation: top-precess 3s ease-in-out forwards;
}
.playing .top-stripes {
  animation: top-stripes-flow 3s linear forwards;
}
.playing .top-shadow {
  animation: top-shadow-move 3s ease-in-out forwards;
}
.revealed .top-precess { transform: rotate(62deg); }
.revealed .top-shadow {
  transform: translateX(52px) scale(1.25, .9);
}
@keyframes whip-strike {
  0% { transform: rotate(-70deg); opacity: 0; }
  25% { opacity: 1; }
  55% { transform: rotate(15deg); opacity: 1; }
  100% { transform: rotate(80deg); opacity: 0; }
}
@keyframes top-hit {
  0% { transform: scale(1, 1); }
  3% { transform: scale(1.06, .9); }
  6% { transform: scale(.96, 1.05); }
  10%, 100% { transform: scale(1, 1); }
}
@keyframes top-precess {
  0% { transform: rotate(0); }
  12% { transform: rotate(-3deg); }
  26% { transform: rotate(3deg); }
  40% { transform: rotate(-3deg); }
  54% { transform: rotate(4deg); }
  68% { transform: rotate(-7deg); }
  80% { transform: rotate(9deg); }
  89% { transform: rotate(-14deg); }
  100% { transform: rotate(62deg); }
}
@keyframes top-stripes-flow {
  0% { background-position-x: 0; }
  55% { background-position-x: -720px; }
  80% { background-position-x: -960px; }
  92% { background-position-x: -1032px; }
  100% { background-position-x: -1044px; }
}
@keyframes top-shadow-move {
  0%, 70% { transform: translateX(0) scale(1); }
  100% { transform: translateX(52px) scale(1.25, .9); }
}
@media (prefers-reduced-motion: reduce) {
  .playing * {
    animation-duration: .3s !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
  }
}
</style>