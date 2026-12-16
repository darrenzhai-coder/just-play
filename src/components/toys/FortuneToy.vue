<script setup lang="ts">
defineProps<{ playing: boolean; revealed?: boolean }>()
</script>

<template>
  <div class="fortune-scene" :class="{ playing, revealed }">
    <span class="fortune-shadow" />
    <div class="fortune-paper">
      <span class="paper-core" />
      <span class="flap-h flap-tl flap-left"><i class="flap-v flap-up flap-nw" /></span>
      <span class="flap-h flap-tr flap-right"><i class="flap-v flap-up flap-ne" /></span>
      <span class="flap-h flap-bl flap-left"><i class="flap-v flap-down flap-sw" /></span>
      <span class="flap-h flap-br flap-right"><i class="flap-v flap-down flap-se" /></span>
    </div>
    <span class="fortune-note" />
  </div>
</template>

<style scoped>
/* 总时长 2200ms，与 modules/childhood.ts 的 toyPlayDurations.fortune 一致 */
.fortune-scene {
  position: relative;
  width: 220px;
  height: 230px;
  display: grid;
  place-items: center;
  perspective: 800px;
}
.fortune-shadow {
  position: absolute;
  left: 50%;
  bottom: 12px;
  width: 150px;
  height: 24px;
  margin-left: -75px;
  background: radial-gradient(ellipse, #6a4fbf1f, transparent 70%);
  border-radius: 50%;
}
.fortune-paper {
  position: relative;
  width: 176px;
  height: 176px;
  transform: rotateX(18deg) rotate(45deg);
  transform-style: preserve-3d;
}
.paper-core {
  position: absolute;
  inset: 10%;
  background: #fff8ea;
  border: 1px solid #e6dcc4;
  transform: translateZ(-2px);
}
.flap-h {
  position: absolute;
  width: 50%;
  height: 50%;
  transform-style: preserve-3d;
}
.flap-tl { left: 0; top: 0; }
.flap-tr { right: 0; top: 0; }
.flap-bl { left: 0; bottom: 0; }
.flap-br { right: 0; bottom: 0; }
.flap-left { transform-origin: right center; }
.flap-right { transform-origin: left center; }
.flap-v {
  display: block;
  width: 100%;
  height: 100%;
  border: 1px solid #b4a7d7;
  box-shadow: 0 3px 6px #39296712;
}
.flap-up { transform-origin: center bottom; }
.flap-down { transform-origin: center top; }
.flap-nw {
  background: #f8d985;
  clip-path: polygon(0 0, 100% 0, 100% 100%);
}
.flap-ne {
  background: #f49a87;
  clip-path: polygon(0 0, 100% 0, 0 100%);
}
.flap-sw {
  background: #82cfba;
  clip-path: polygon(0 0, 100% 100%, 0 100%);
}
.flap-se {
  background: #a99ae3;
  clip-path: polygon(0 0, 100% 0, 100% 100%);
}
.fortune-note {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 74px;
  height: 46px;
  margin: -23px 0 0 -37px;
  background: repeating-linear-gradient(180deg, #fffdf6 0 9px, #e8dfc9 9px 10px);
  border: 1px solid #e3d9c4;
  border-radius: 4px;
  box-shadow: 0 4px 8px #39296714;
  opacity: 0;
  transform: translateY(10px) scaleY(.4);
}
.playing .flap-left { animation: fortune-flap-h-left 2.2s ease-in-out; }
.playing .flap-right { animation: fortune-flap-h-right 2.2s ease-in-out; }
.playing .flap-up:not(.flap-ne) { animation: fortune-flap-v-up 2.2s ease-in-out; }
.playing .flap-down { animation: fortune-flap-v-down 2.2s ease-in-out; }
.playing .flap-ne { animation: fortune-ne-lift 2.2s ease-in-out forwards; }
.playing .fortune-note { animation: fortune-note-reveal 2.2s ease-out forwards; }
.revealed .flap-ne { transform: rotateX(-120deg); }
.revealed .fortune-note {
  opacity: 1;
  transform: translateY(-58px) scaleY(1);
}
@keyframes fortune-flap-h-left {
  0% { transform: rotateY(0); }
  9% { transform: rotateY(40deg); }
  20%, 46% { transform: rotateY(0); }
  56% { transform: rotateY(40deg); }
  66%, 100% { transform: rotateY(0); }
}
@keyframes fortune-flap-h-right {
  0% { transform: rotateY(0); }
  9% { transform: rotateY(-40deg); }
  20%, 46% { transform: rotateY(0); }
  56% { transform: rotateY(-40deg); }
  66%, 100% { transform: rotateY(0); }
}
@keyframes fortune-flap-v-up {
  0%, 20% { transform: rotateX(0); }
  30% { transform: rotateX(-40deg); }
  42%, 100% { transform: rotateX(0); }
}
@keyframes fortune-flap-v-down {
  0%, 20% { transform: rotateX(0); }
  30% { transform: rotateX(40deg); }
  42%, 100% { transform: rotateX(0); }
}
@keyframes fortune-ne-lift {
  0%, 20% { transform: rotateX(0); }
  30% { transform: rotateX(-40deg); }
  42%, 76% { transform: rotateX(0); }
  92%, 100% { transform: rotateX(-120deg); }
}
@keyframes fortune-note-reveal {
  0%, 78% { opacity: 0; transform: translateY(10px) scaleY(.4); }
  92%, 100% { opacity: 1; transform: translateY(-58px) scaleY(1); }
}
@media (prefers-reduced-motion: reduce) {
  .playing * {
    animation-duration: .3s !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
  }
}
</style>