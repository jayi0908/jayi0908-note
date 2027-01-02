<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const progress = ref(0)
const showBackTop = ref(false)
let ticking = false

const updateScroll = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight
  progress.value = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0
  showBackTop.value = scrollTop > 320
  ticking = false
}

const onScroll = () => {
  if (!ticking) {
    window.requestAnimationFrame(updateScroll)
    ticking = true
  }
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  updateScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <div class="vp-reading-progress-track" aria-hidden="true">
    <div
      class="vp-reading-progress-bar"
      :style="{ transform: `scaleX(${progress})`, opacity: progress > 0.01 ? 1 : 0 }"
    />
  </div>

  <Transition name="backtop-fade">
    <button
      v-if="showBackTop"
      class="vp-back-to-top"
      type="button"
      title="回到顶部"
      aria-label="回到顶部"
      @click="scrollToTop"
    >
      <svg class="ring-svg" viewBox="0 0 36 36" aria-hidden="true">
        <circle class="ring-bg" cx="18" cy="18" r="15.5" />
        <circle
          class="ring-fg"
          cx="18"
          cy="18"
          r="15.5"
          :stroke-dasharray="97.4"
          :stroke-dashoffset="97.4 * (1 - progress)"
        />
      </svg>
      <svg class="arrow-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m-6 6 6-6 6 6" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped>
.vp-reading-progress-track {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  z-index: 60;
  pointer-events: none;
}

.vp-reading-progress-bar {
  width: 100%;
  height: 100%;
  transform-origin: 0 50%;
  background: linear-gradient(90deg, var(--vp-c-brand-1), #6366f1, #ec4899);
  transition: opacity 0.2s ease;
}

.vp-back-to-top {
  position: fixed;
  right: 24px;
  bottom: 28px;
  z-index: 45;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 50%;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  box-shadow: var(--vp-card-shadow);
  backdrop-filter: blur(10px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.vp-back-to-top:hover {
  transform: translateY(-3px);
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--vp-card-shadow-hover);
}

.ring-svg {
  position: absolute;
  inset: 1px;
  width: calc(100% - 2px);
  height: calc(100% - 2px);
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: transparent;
  stroke-width: 2;
}

.ring-fg {
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.2;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.1s linear;
}

.arrow-svg {
  width: 17px;
  height: 17px;
}

.backtop-fade-enter-active,
.backtop-fade-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.backtop-fade-enter-from,
.backtop-fade-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.92);
}

@media (max-width: 768px) {
  .vp-back-to-top {
    right: 16px;
    bottom: 20px;
    width: 38px;
    height: 38px;
  }
}
</style>
