<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const visible = ref(false)
const activeSrc = ref('')
const activeAlt = ref('')

const close = () => {
  visible.value = false
  document.body.style.overflow = ''
}

const handleDocumentClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null
  if (!target || target.tagName !== 'IMG') return
  if (!target.closest('.vp-doc')) return
  if (target.dataset.noZoom === 'true') return

  const img = target as HTMLImageElement
  const src = img.currentSrc || img.src
  if (!src) return

  activeSrc.value = src
  activeAlt.value = img.alt || ''
  visible.value = true
  document.body.style.overflow = 'hidden'
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && visible.value) {
    close()
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox-fade">
      <div v-if="visible" class="vp-lightbox-mask" @click="close">
        <button class="vp-lightbox-close" aria-label="关闭大图" @click.stop="close">×</button>
        <div class="vp-lightbox-content" @click.stop>
          <img :src="activeSrc" :alt="activeAlt" class="vp-lightbox-img" @click="close" />
          <p v-if="activeAlt" class="vp-lightbox-caption">{{ activeAlt }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.vp-lightbox-mask {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(10, 12, 16, 0.82);
  backdrop-filter: blur(6px);
  cursor: zoom-out;
}
.vp-lightbox-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 92vw;
  max-height: 90vh;
}
.vp-lightbox-img {
  max-width: 92vw;
  max-height: 82vh;
  object-fit: contain;
  border-radius: 8px;
  background: var(--vp-c-bg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  cursor: zoom-out;
}
.vp-lightbox-caption {
  margin-top: 12px;
  color: rgba(255, 255, 255, 0.88);
  font-size: 13px;
  text-align: center;
}
.vp-lightbox-close {
  position: fixed;
  top: 18px;
  right: 22px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(0, 0, 0, 0.4);
  color: #fff;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}
.vp-lightbox-close:hover {
  background: rgba(255, 255, 255, 0.2);
}
.lightbox-fade-enter-active,
.lightbox-fade-leave-active {
  transition: opacity 0.2s ease;
}
.lightbox-fade-enter-from,
.lightbox-fade-leave-to {
  opacity: 0;
}
</style>
