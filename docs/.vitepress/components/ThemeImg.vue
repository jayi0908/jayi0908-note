<script setup lang="ts">
import { computed } from 'vue'

// 静态收集 docs/assets/images 及其子目录（trigo/、crypto/、misc/）下的所有图片，确保中文名、特殊字符和 build 打包路径都稳定可用
const imageModules = import.meta.glob('../../assets/images/**/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>

const resolveAsset = (filename: string): string | undefined => {
  const target = `/${filename}`
  for (const [key, url] of Object.entries(imageModules)) {
    if (key.endsWith(target)) return url
  }
  return undefined
}

const props = withDefaults(
  defineProps<{
    name: string
    alt?: string
    caption?: string
    height?: string
    width?: string
    maxWidth?: string
    float?: 'left' | 'right' | 'none'
    align?: 'left' | 'center' | 'right'
    ext?: string
    imgStyle?: string
    noZoom?: boolean
  }>(),
  {
    alt: '',
    ext: 'png',
  }
)

const lightSrc = computed(
  () => resolveAsset(`${props.name}_default.${props.ext}`) || resolveAsset(`${props.name}.${props.ext}`)
)
const darkSrc = computed(() => resolveAsset(`${props.name}_slate.${props.ext}`))
const hasDual = computed(() => Boolean(resolveAsset(`${props.name}_default.${props.ext}`) && darkSrc.value))

const computedStyle = computed(() => {
  const parts: string[] = []
  if (props.height) parts.push(`height: ${props.height}`)
  if (props.width) parts.push(`width: ${props.width}`)
  if (props.maxWidth) parts.push(`max-width: ${props.maxWidth}`)
  if (props.float && props.float !== 'none') parts.push(`float: ${props.float}`)
  if (props.caption) parts.push('display: inline-block; vertical-align: middle')
  if (props.imgStyle) parts.push(props.imgStyle)
  return parts.join('; ')
})

const figureStyle = computed(() => {
  const align = props.align || 'center'
  return `text-align: ${align}; margin: 1em 0;`
})
</script>

<template>
  <figure v-if="caption" :style="figureStyle" class="theme-img-figure">
    <img
      v-if="lightSrc"
      :src="lightSrc"
      :alt="alt || caption"
      :class="hasDual ? 'only-light theme-img' : 'theme-img'"
      :style="computedStyle"
      :data-no-zoom="noZoom ? 'true' : undefined"
    />
    <img
      v-if="hasDual && darkSrc"
      :src="darkSrc"
      :alt="alt || caption"
      class="only-dark theme-img"
      :style="computedStyle"
      :data-no-zoom="noZoom ? 'true' : undefined"
    />
    <figcaption class="theme-img-caption">
      <small>{{ caption }}</small>
    </figcaption>
  </figure>
  <template v-else>
    <img
      v-if="lightSrc"
      :src="lightSrc"
      :alt="alt"
      :class="hasDual ? 'only-light theme-img' : 'theme-img'"
      :style="computedStyle"
      :data-no-zoom="noZoom ? 'true' : undefined"
    />
    <img
      v-if="hasDual && darkSrc"
      :src="darkSrc"
      :alt="alt"
      class="only-dark theme-img"
      :style="computedStyle"
      :data-no-zoom="noZoom ? 'true' : undefined"
    />
  </template>
</template>

<style scoped>
.theme-img {
  cursor: zoom-in;
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.theme-img[data-no-zoom='true'] {
  cursor: default;
}
.theme-img-caption {
  display: block;
  margin-top: 8px;
  color: var(--vp-c-text-2);
}
</style>
