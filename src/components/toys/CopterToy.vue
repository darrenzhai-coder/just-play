<script setup lang="ts">
defineProps<{ playing: boolean; revealed?: boolean }>()
</script>

<template>
  <div class="copter-scene" :class="{ playing, revealed }">
    <span class="copter-shadow" />
    <span class="wind-line wind-one" />
    <span class="wind-line wind-two" />
    <div class="copter-body">
      <div class="copter-rotor">
        <span class="rotor-blur" />
        <div class="rotor-disc">
          <i class="blade-left" /><i class="blade-right" /><b class="rotor-hub" />
        </div>
      </div>
      <span class="copter-stick" />
    </div>
    <div class="copter-hands"><i class="hand-left" /><i class="hand-right" /></div>
  </div>
</template>

<style scoped>
/* 总时长 2400ms，与 modules/childhood.ts 的 toyPlayDurations.copter 一致 */
.copter-scene {
  position: relative;
  width: 250px;
  height: 250px;
}
.copter-body {
  position: absolute;
  inset: 0;
}
.copter-rotor {
  position: absolute;
  left: 50%;
  top: 20px;
  width: 216px;
  height: 56px;
  margin-left: -108px;
}
.rotor-disc {
  position: absolute;
  inset: 0;
  transform: rotateX(58deg);
  transform-style: preserve-3d;
}
.rotor-disc i {
  position: absolute;
  top: 13px;
  width: 104px;
  height: 30px;
  background: linear-gradient(180deg, #6fc7ab, #4aab8b);
  border: 2px solid #318f76;
  box-shadow: inset 0 6px #ffffff50;
}
.blade-left {
  left: 0;
  border-radius: 100% 15px 15px 100%;
  transform: rotate(-5deg);
}
.blade-right {
  right: 0;
  border-radius: 15px 100% 100% 15px;
  transform: rotate(5deg);
}
.rotor-hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  background: #f5d56f;
  border: 2px solid #b28c32;
  border-radius: 50%;
}
.rotor-blur {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background: radial-gradient(ellipse, #58b99c40, #58b99c14 65%, transparent 75%);
  transform: rotateX(58deg);
  opacity: 0;
}
.playing .rotor-disc {
  animation: rotor-spin .18s linear infinite;
}
.playing .rotor-blur {
  opacity: .9;
  transition: opacity .35s .15s;
}
.copter-stick {
  position: absolute;
  left: 50%;
  top: 62px;
  width: 15px;
  height: 126px;
  margin-left: -7px;
  background: linear-gradient(90deg, #caa06a, #e0b982 45%, #b58a52);
  border: 2px solid #a47846;
  border-radius: 5px 5px 10px 10px;
}
.copter-hands {
  position: absolute;
  left: 0;
  right: 0;
  top: 138px;
  height: 62px;
  pointer-events: none;
}
.copter-hands i {
  position: absolute;
  width: 46px;
  height: 58px;
  background: #f4c9a1;
  border: 2px solid #d9a276;
  border-radius: 18px 18px 14px 14px;
  box-shadow: inset 0 -8px #d9a27633;
}
.hand-left {
  left: 56px;
  transform: rotate(8deg);
}
.hand-right {
  right: 56px;
  transform: rotate(-8deg);
}
.playing .hand-left {
  animation: hand-rub .11s ease-in-out 5 alternate;
}
.playing .hand-right {
  animation: hand-rub .11s ease-in-out 5 alternate-reverse;
}
.playing .copter-hands {
  animation: hands-drop .55s ease-in .55s forwards;
}
.copter-shadow {
  position: absolute;
  left: 50%;
  bottom: 4px;
  width: 130px;
  height: 26px;
  margin-left: -65px;
  background: radial-gradient(ellipse, #318f7629, transparent 70%);
  border-radius: 50%;
}
.wind-line {
  position: absolute;
  width: 3px;
  height: 56px;
  background: linear-gradient(#318f7600, #318f7659);
  border-radius: 3px;
  opacity: 0;
}
.wind-one {
  left: 34px;
  top: 120px;
}
.wind-two {
  right: 38px;
  top: 88px;
  height: 42px;
}
.playing .copter-body {
  animation: copter-launch 2.4s cubic-bezier(.35,.6,.35,1) forwards;
}
.playing .copter-shadow {
  animation: copter-shadow 2.4s ease-out forwards;
}
.playing .wind-one {
  animation: wind-rise 1s ease-out .75s;
}
.playing .wind-two {
  animation: wind-rise .9s ease-out 1.05s;
}
.revealed .copter-body { opacity: 0; }
.revealed .copter-shadow { opacity: 0; }
.revealed .copter-hands {
  transform: translateY(80px);
  opacity: 0;
}
@keyframes rotor-spin {
  from { transform: rotateX(58deg) rotate(0); }
  to { transform: rotateX(58deg) rotate(360deg); }
}
@keyframes hand-rub {
  from { translate: -7px 0; }
  to { translate: 7px 0; }
}
@keyframes hands-drop {
  to { transform: translateY(80px); opacity: 0; }
}
@keyframes copter-launch {
  0% { transform: translate(0, 0) rotate(0); opacity: 1; }
  18% { transform: translate(0, 7px) rotate(0); opacity: 1; }
  30% { transform: translate(-6px, -34px) rotate(-5deg); opacity: 1; }
  55% { transform: translate(18px, -112px) rotate(8deg); opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translate(72px, -300px) rotate(16deg); opacity: 0; }
}
@keyframes copter-shadow {
  0%, 18% { transform: scale(1); opacity: 1; }
  100% { transform: scale(.25); opacity: 0; }
}
@keyframes wind-rise {
  0% { opacity: 0; transform: translateY(30px); }
  25% { opacity: .8; }
  100% { opacity: 0; transform: translateY(-110px); }
}
@media (prefers-reduced-motion: reduce) {
  .playing * {
    animation-duration: .3s !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
  }
}
</style>