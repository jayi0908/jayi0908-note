<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { inBrowser } from 'vitepress'

const prefetched = new Set<string>()

// 与 VitePress 内部 sanitizeFileName 保持一致
const INVALID_CHAR_REGEX = /[\u0000-\u001f"#$&*+,:;<=>?[\]^`{|}\u007f]/g
const DRIVE_LETTER_REGEX = /^[a-z]:/i

function sanitizeFileName(name: string): string {
  const match = DRIVE_LETTER_REGEX.exec(name)
  const driveLetter = match ? match[0] : ''
  return (
    driveLetter +
    name
      .slice(driveLetter.length)
      .replace(INVALID_CHAR_REGEX, '_')
      .replace(/^_/, '')
  )
}

function resolveChunkUrl(pathname: string): string | null {
  if (!inBrowser || import.meta.env.DEV) return null
  const hashMap = (window as unknown as { __VP_HASH_MAP__?: Record<string, string> }).__VP_HASH_MAP__
  if (!hashMap) return null

  const base = import.meta.env.BASE_URL || '/'
  if (!pathname.startsWith(base)) return null

  let pagePath = pathname.replace(/\.html$/, '')
  try {
    pagePath = decodeURIComponent(pagePath)
  } catch {
    // ignore malformed URI
  }
  pagePath = pagePath.replace(/\/$/, '/index')

  let fileKey = sanitizeFileName(pagePath.slice(base.length).replace(/\//g, '_') || 'index') + '.md'
  let pageHash = hashMap[fileKey.toLowerCase()]
  if (!pageHash) {
    fileKey = fileKey.endsWith('_index.md')
      ? fileKey.slice(0, -9) + '.md'
      : fileKey.slice(0, -3) + '_index.md'
    pageHash = hashMap[fileKey.toLowerCase()]
  }
  if (!pageHash) return null

  return `${base}assets/${fileKey}.${pageHash}.js`
}

function prefetchLink(anchor: HTMLAnchorElement) {
  const rawHref = anchor.getAttribute('href')
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) {
    return
  }
  let url: URL
  try {
    url = new URL(anchor.href, window.location.origin)
  } catch {
    return
  }
  if (url.origin !== window.location.origin) return
  if (url.pathname === window.location.pathname) return

  const chunkUrl = resolveChunkUrl(url.pathname)
  if (!chunkUrl || prefetched.has(chunkUrl)) return

  // 省流模式或极慢网络下不主动预取
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return
  }

  prefetched.add(chunkUrl)
  const link = document.createElement('link')
  link.rel = 'modulepreload'
  link.href = chunkUrl
  document.head.appendChild(link)
}

function handlePointerOver(e: Event) {
  const target = e.target as HTMLElement | null
  const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
  if (anchor) prefetchLink(anchor)
}

onMounted(() => {
  if (!inBrowser) return
  document.addEventListener('pointerover', handlePointerOver, { passive: true })
  document.addEventListener('touchstart', handlePointerOver, { passive: true })
  document.addEventListener('focusin', handlePointerOver, { passive: true })
})

onUnmounted(() => {
  if (!inBrowser) return
  document.removeEventListener('pointerover', handlePointerOver)
  document.removeEventListener('touchstart', handlePointerOver)
  document.removeEventListener('focusin', handlePointerOver)
})
</script>

<template>
  <span style="display: none" aria-hidden="true" />
</template>
