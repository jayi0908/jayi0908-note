<script setup lang="ts">
import { nextTick, provide } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import ImageLightbox from '../components/ImageLightbox.vue'
import AdmonitionHashHelper from '../components/AdmonitionHashHelper.vue'
import ReadingProgress from '../components/ReadingProgress.vue'
import HoverPrefetch from '../components/HoverPrefetch.vue'

const { isDark } = useData()

const enableTransitions = () =>
  typeof document !== 'undefined' &&
  'startViewTransition' in document &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches

// 覆盖 VitePress 默认瞬间切换：使用 View Transitions API 实现 vuejs.org 风格的柔和全局渐变过渡
provide('toggle-appearance', async () => {
  if (!enableTransitions()) {
    isDark.value = !isDark.value
    return
  }

  await (document as Document & {
    startViewTransition: (cb: () => Promise<void>) => { ready: Promise<void> }
  }).startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()
  }).ready
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #layout-bottom>
      <ReadingProgress />
      <ImageLightbox />
      <AdmonitionHashHelper />
      <HoverPrefetch />
    </template>
  </DefaultTheme.Layout>
</template>
