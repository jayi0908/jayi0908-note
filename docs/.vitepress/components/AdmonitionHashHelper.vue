<script setup lang="ts">
import { onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, inBrowser } from 'vitepress'

const route = useRoute()
let highlightTimer: number | undefined
let highlightedEl: HTMLElement | null = null

const decodeId = (rawHash: string): string => {
  const stripped = rawHash.replace(/^#/, '')
  if (!stripped) return ''
  try {
    return decodeURIComponent(stripped)
  } catch {
    return stripped
  }
}

const flashTarget = (el: HTMLElement) => {
  const block = (el.closest('.custom-block') as HTMLElement | null) || el
  if (!block.classList.contains('custom-block')) return

  if (highlightTimer) {
    window.clearTimeout(highlightTimer)
  }
  if (highlightedEl) {
    highlightedEl.classList.remove('is-hash-target')
  }

  // 触发重排以确保重复点击同一锚点时动画重新播放
  void block.offsetWidth
  block.classList.add('is-hash-target')
  highlightedEl = block

  highlightTimer = window.setTimeout(() => {
    block.classList.remove('is-hash-target')
    if (highlightedEl === block) highlightedEl = null
  }, 1800)
}

const expandAncestors = (target: HTMLElement): boolean => {
  let openedAny = false
  let cur: HTMLElement | null = target
  while (cur) {
    if (cur.tagName === 'DETAILS') {
      const details = cur as HTMLDetailsElement
      if (!details.open) {
        details.open = true
        openedAny = true
      }
    }
    cur = cur.parentElement
  }
  return openedAny
}

const jumpToHash = (rawHash: string, smooth = true) => {
  if (!inBrowser || !rawHash) return
  const id = decodeId(rawHash)
  if (!id) return

  const target = document.getElementById(id)
  if (!target) return

  const opened = expandAncestors(target)
  const doScroll = () => {
    const block = (target.closest('.custom-block') as HTMLElement | null) || target
    if (block.classList.contains('custom-block')) {
      block.classList.add('is-hash-target')
    }
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    // 当页面存在 content-visibility: auto 块时，滚动到位后下一帧校正一次偏移，确保锚点精确定位
    requestAnimationFrame(() => {
      const expectedTop = 88
      if (!smooth && Math.abs(target.getBoundingClientRect().top - expectedTop) > 20) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' })
      }
      flashTarget(target)
    })
  }

  if (opened) {
    requestAnimationFrame(() => requestAnimationFrame(doScroll))
  } else {
    doScroll()
  }
}

const handleHashChange = () => {
  jumpToHash(window.location.hash, true)
}

const handleDocumentClick = (e: MouseEvent) => {
  const el = e.target as HTMLElement | null
  if (!el) return

  // 点击折叠 Admonition 标题上的 # 锚点时，只更新/定位锚点，不意外切换折叠状态
  const admonitionAnchor = el.closest('a.admonition-anchor') as HTMLAnchorElement | null
  if (admonitionAnchor) {
    e.preventDefault()
    e.stopPropagation()
    const href = admonitionAnchor.getAttribute('href') || ''
    if (href.startsWith('#')) {
      if (window.location.hash !== href) {
        history.pushState(null, '', href)
      }
      jumpToHash(href, true)
      navigator.clipboard?.writeText(window.location.href).catch(() => {})
    }
    return
  }

  // 同页锚点点击（包括重复点击当前 hash）也触发自动展开和高亮
  const samePageLink = el.closest('.vp-doc a[href^="#"]') as HTMLAnchorElement | null
  if (samePageLink) {
    const href = samePageLink.getAttribute('href') || ''
    if (href.length > 1) {
      window.setTimeout(() => jumpToHash(href, true), 0)
    }
  }
}

watch(
  () => route.path,
  async () => {
    if (!inBrowser) return
    await nextTick()
    if (window.location.hash) {
      window.setTimeout(() => jumpToHash(window.location.hash, false), 80)
    }
  }
)

onMounted(() => {
  if (window.location.hash) {
    window.setTimeout(() => jumpToHash(window.location.hash, false), 120)
  }
  window.addEventListener('hashchange', handleHashChange)
  document.addEventListener('click', handleDocumentClick, true)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', handleHashChange)
  document.removeEventListener('click', handleDocumentClick, true)
  if (highlightTimer) window.clearTimeout(highlightTimer)
})
</script>

<template>
  <span style="display: none" aria-hidden="true" />
</template>
