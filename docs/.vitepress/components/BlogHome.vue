<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { withBase, useRouter, useData } from 'vitepress'
import { data as updatesData } from '../updates.data'

const router = useRouter()
const { frontmatter } = useData()

const SECTION_META: Record<string, { label: string; link: string; icon: string; desc: string }> = {
  'series/trigonometry': {
    label: '三角函数未竟之美',
    link: '/series/trigonometry/',
    icon: '/svg/math.svg',
    desc: '平面几何三角法与消点体系心得',
  },
  'series/cryptography': {
    label: '现代密码学导论',
    link: '/series/cryptography/',
    icon: 'mask:/svg/crypto.svg',
    desc: '可证明安全、私钥加密与消息认证码',
  },
  'misc/mac': {
    label: 'Mac Helper',
    link: '/misc/mac/',
    icon: '/svg/mac-finder.svg',
    desc: 'macOS 软件、扩容与游戏实用指南',
  },
  'misc/rythms': {
    label: 'Music Player',
    link: '/misc/rythms/',
    icon: '/svg/netease.svg',
    desc: '网易云与 B 站云端音频解析与下载',
  },
}

const activeCategory = ref<string>('all')
const activeTag = ref<string>('')
const keyword = ref<string>('')
const currentPage = ref<number>(1)
const pageSize = 8

// 首页文章流：仅展示真正有正文内容的叶子文章，过滤空坑文件
const allArticles = computed(() =>
  updatesData.notes
    .filter((n) => n.isLeafArticle && n.status !== 'planned' && n.wordCount > 0)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      const diff = (b.lastUpdated || 0) - (a.lastUpdated || 0)
      if (diff !== 0) return diff
      return a.relPath.localeCompare(b.relPath, 'zh-CN', { numeric: true })
    })
)

const categoryTabs = computed(() => {
  const counts: Record<string, number> = {}
  for (const item of allArticles.value) {
    counts[item.section] = (counts[item.section] || 0) + 1
  }
  return [
    { key: 'all', label: '全部文章', count: allArticles.value.length },
    ...Object.entries(SECTION_META)
      .filter(([key]) => (counts[key] || 0) > 0)
      .map(([key, meta]) => ({
        key,
        label: meta.label,
        count: counts[key] || 0,
      })),
  ]
})

const featuredColumns = computed(() => {
  const counts: Record<string, number> = {}
  for (const item of updatesData.notes.filter((n) => n.isLeafArticle && n.status !== 'planned')) {
    counts[item.section] = (counts[item.section] || 0) + 1
  }
  return Object.entries(SECTION_META).map(([key, meta]) => ({
    key,
    ...meta,
    count: counts[key] || 0,
  }))
})

const tagCloud = computed(() => {
  const map = new Map<string, number>()
  for (const note of allArticles.value) {
    for (const t of note.tags) {
      map.set(t, (map.get(t) || 0) + 1)
    }
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
})

const filteredArticles = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return allArticles.value.filter((note) => {
    if (activeCategory.value !== 'all' && note.section !== activeCategory.value) return false
    if (activeTag.value && !note.tags.includes(activeTag.value)) return false
    if (kw) {
      const hay = `${note.title} ${note.excerpt} ${note.tags.join(' ')}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredArticles.value.length / pageSize)))

const pagedArticles = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredArticles.value.slice(start, start + pageSize)
})

watch([activeCategory, activeTag, keyword], () => {
  currentPage.value = 1
})

const toggleTag = (tag: string) => {
  activeTag.value = activeTag.value === tag ? '' : tag
}

const selectCategory = (cat: string) => {
  activeCategory.value = cat
}

const goRandomArticle = () => {
  const pool = allArticles.value
  if (!pool.length) return
  const pick = pool[Math.floor(Math.random() * pool.length)]
  router.go(withBase(pick.url))
}

const formatDate = (ts: number | null) => {
  if (!ts) return '近期更新'
  return new Date(ts).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

const formatTotalWords = computed(() => {
  const w = updatesData.stats.totalWords
  if (w >= 10000) return `${(w / 10000).toFixed(1)}w`
  if (w >= 1000) return `${(w / 1000).toFixed(1)}k`
  return String(w)
})

// --- 参考 @sugarat/theme：读取 index.md frontmatter.blog 中的淡背景与轮换标语 (inspiring) ---
const DEFAULT_INSPIRING = [
  'Ciallo~ (∠・ω< )⌒★',
  'Write something worth useless.',
  '记录心得，更是无用之用的情怀',
]

const inspiringList = computed<string[]>(() => {
  const raw = frontmatter.value?.blog?.inspiring
  if (Array.isArray(raw) && raw.length > 0) return raw.map(String)
  if (typeof raw === 'string' && raw.trim()) return [raw.trim()]
  return DEFAULT_INSPIRING
})

const inspiringTimeout = computed<number>(() => {
  const t = Number(frontmatter.value?.blog?.inspiringTimeout)
  return Number.isFinite(t) && t >= 0 ? t : 4000
})

const heroBgStyle = computed(() => {
  const rawBg = frontmatter.value?.blog?.bgImage || '/svg/home-bg.svg'
  const url = /^https?:\/\//i.test(rawBg) ? rawBg : withBase(rawBg)
  return { '--blog-hero-bg': `url("${url}")` }
})

const inspiringIndex = ref(0)
const currentInspiring = computed(() => {
  const list = inspiringList.value
  return list[inspiringIndex.value % list.length] || ''
})

let inspiringTimer: ReturnType<typeof setInterval> | null = null

const stopInspiringTimer = () => {
  if (inspiringTimer) {
    clearInterval(inspiringTimer)
    inspiringTimer = null
  }
}

const startInspiringTimer = () => {
  stopInspiringTimer()
  if (inspiringList.value.length <= 1 || inspiringTimeout.value <= 0) return
  inspiringTimer = setInterval(() => {
    inspiringIndex.value = (inspiringIndex.value + 1) % inspiringList.value.length
  }, inspiringTimeout.value)
}

const nextInspiring = () => {
  if (inspiringList.value.length <= 1) return
  inspiringIndex.value = (inspiringIndex.value + 1) % inspiringList.value.length
  startInspiringTimer()
}

onMounted(() => {
  startInspiringTimer()
})

onUnmounted(() => {
  stopInspiringTimer()
})
</script>

<template>
  <div class="blog-home" :style="heroBgStyle">
    <!-- 覆盖整个首页的固定淡背景层 + 柔和呼吸遮罩 -->
    <div class="blog-page-bg" aria-hidden="true" />
    <div class="blog-page-mask" aria-hidden="true" />

    <!-- 顶部 Banner（inspiring 居中轮换） -->
    <section class="blog-hero">
      <div class="blog-hero-inner">
        <h1 class="hero-title">jayi0908's Note</h1>

        <div
          class="hero-inspiring-wrap"
          :class="{ 'is-clickable': inspiringList.length > 1 }"
          :title="inspiringList.length > 1 ? '点击切换下一条' : undefined"
          @click="nextInspiring"
        >
          <Transition name="inspiring-fade" mode="out-in">
            <p :key="inspiringIndex" class="hero-tagline" v-html="currentInspiring" />
          </Transition>
        </div>

        <div class="hero-actions">
          <a class="hero-btn is-primary" :href="withBase('/series/')">
            浏览系列专栏
          </a>
          <button class="hero-btn is-ghost" type="button" @click="goRandomArticle">
            🎲 随机读一篇
          </button>
          <a class="hero-btn is-ghost" :href="withBase('/misc/rythms/')">
            🎧 云端音乐盒
          </a>
        </div>
      </div>
    </section>

    <!-- 主体双栏博客视图（参考 @sugarat/theme 首页结构） -->
    <section class="blog-container">
      <!-- 左侧：分类筛选 + 文章卡片流 -->
      <div class="blog-main">
        <div class="feed-toolbar">
          <div class="category-tabs">
            <button
              v-for="tab in categoryTabs"
              :key="tab.key"
              type="button"
              class="cat-tab"
              :class="{ active: activeCategory === tab.key }"
              @click="selectCategory(tab.key)"
            >
              <span>{{ tab.label }}</span>
              <span class="cat-count">{{ tab.count }}</span>
            </button>
          </div>

          <div class="toolbar-right">
            <span v-if="activeTag" class="active-tag-chip" @click="activeTag = ''">
              #{{ activeTag }} ×
            </span>
            <input
              v-model="keyword"
              type="search"
              class="feed-search"
              placeholder="筛选标题或内容…"
              aria-label="筛选文章"
            />
          </div>
        </div>

        <div v-if="pagedArticles.length" class="article-list">
          <article
            v-for="item in pagedArticles"
            :key="item.url"
            class="article-card vp-glass"
          >
            <div class="card-header">
              <span v-if="item.pinned" class="pin-badge">置顶</span>
              <a class="card-title" :href="withBase(item.url)">
                {{ item.title }}
              </a>
              <StatusBadge :status="item.status" />
            </div>

            <p v-if="item.excerpt" class="card-excerpt">
              {{ item.excerpt }}
            </p>

            <div class="card-footer">
              <div class="meta-left">
                <span class="meta-item" title="最后更新日期">
                  <svg viewBox="0 0 24 24" class="meta-icon" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                  {{ formatDate(item.lastUpdated) }}
                </span>

                <span class="meta-item" title="字数与预计阅读时长">
                  <svg viewBox="0 0 24 24" class="meta-icon" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                  {{ item.wordCount }} 字 · {{ item.readingMinutes }} 分钟
                </span>

                <button
                  v-if="SECTION_META[item.section]"
                  type="button"
                  class="meta-category"
                  @click="selectCategory(item.section)"
                >
                  {{ SECTION_META[item.section].label }}
                </button>
              </div>

              <div v-if="item.tags.length" class="meta-tags">
                <button
                  v-for="tag in item.tags.slice(0, 3)"
                  :key="tag"
                  type="button"
                  class="tag-pill"
                  :class="{ active: activeTag === tag }"
                  @click="toggleTag(tag)"
                >
                  #{{ tag }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="empty-feed vp-glass">
          <p>没有找到符合筛选条件的笔记 (´・ω・｀)</p>
          <button
            type="button"
            class="reset-btn"
            @click="
              activeCategory = 'all';
              activeTag = '';
              keyword = ''
            "
          >
            重置筛选条件
          </button>
        </div>

        <!-- 分页栏 -->
        <div v-if="totalPages > 1" class="pagination-bar">
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage <= 1"
            @click="currentPage--"
          >
            上一页
          </button>
          <button
            v-for="p in totalPages"
            :key="p"
            type="button"
            class="page-btn is-num"
            :class="{ active: p === currentPage }"
            @click="currentPage = p"
          >
            {{ p }}
          </button>
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage >= totalPages"
            @click="currentPage++"
          >
            下一页
          </button>
        </div>
      </div>

      <!-- 右侧：博主卡片 + 精选专栏 + 标签云 -->
      <aside class="blog-aside">
        <!-- 1. 作者名片 -->
        <div class="aside-card profile-card vp-glass">
          <div class="avatar-wrap">
            <img
              :src="withBase('/icons/avatar.webp')"
              alt="jayi0908"
              class="profile-avatar"
              width="75"
              height="75"
              decoding="async"
              data-no-zoom="true"
            />
          </div>
          <h2 class="profile-name">jayi0908</h2>
          <p class="profile-motto"><svg width="200" height="25" xmlns="http://www.w3.org/2000/svg"><text x="45" y="18" font-family="Arial" font-size="12" fill="gray">Ciallo~ (∠・ω< )⌒★</text></svg></p>

          <div class="profile-stats">
            <div class="p-stat">
              <span class="p-num">{{ allArticles.length }}</span>
              <span class="p-label">文章</span>
            </div>
            <div class="p-divider" />
            <div class="p-stat">
              <span class="p-num">{{ featuredColumns.length }}</span>
              <span class="p-label">专栏</span>
            </div>
            <div class="p-divider" />
            <div class="p-stat">
              <span class="p-num">{{ formatTotalWords }}</span>
              <span class="p-label">总字数</span>
            </div>
          </div>

          <a
            class="profile-github"
            href="https://github.com/jayi0908/jayi0908-note"
            target="_blank"
            rel="noreferrer"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path
                d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.92.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.42.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
              />
            </svg>
            <span>GitHub 仓库</span>
          </a>
        </div>

        <!-- 2. 精选专栏 -->
        <div class="aside-card vp-glass">
          <div class="aside-title">
            <span>📚 精选专栏</span>
          </div>
          <div class="column-list">
            <a
              v-for="col in featuredColumns"
              :key="col.key"
              class="column-item vp-glass-inner"
              :href="withBase(col.link)"
            >
              <span
                v-if="col.icon.startsWith('mask:')"
                class="column-icon sb-icon sb-icon-mask"
                :style="{ '--sb-mask': `url('${withBase(col.icon.slice(5))}')` }"
                aria-hidden="true"
              />
              <img
                v-else
                :src="withBase(col.icon)"
                alt=""
                class="column-icon"
                data-no-zoom="true"
              />
              <div class="column-info">
                <div class="column-name">{{ col.label }}</div>
                <div class="column-desc">{{ col.desc }}</div>
              </div>
              <span class="column-badge">{{ col.count }}</span>
            </a>
          </div>
        </div>

        <!-- 3. 标签云 -->
        <div class="aside-card vp-glass">
          <div class="aside-title">
            <span>🏷️ 标签检索</span>
            <button v-if="activeTag" type="button" class="clear-tag-btn" @click="activeTag = ''">
              清除
            </button>
          </div>
          <div class="tag-cloud">
            <button
              v-for="tag in tagCloud"
              :key="tag.name"
              type="button"
              class="cloud-chip"
              :class="{ active: activeTag === tag.name }"
              @click="toggleTag(tag.name)"
            >
              <span>#{{ tag.name }}</span>
              <span class="cloud-count">{{ tag.count }}</span>
            </button>
          </div>
        </div>
      </aside>
    </section>
  </div>
</template>

<style scoped>
.blog-home {
  position: relative;
  width: 100%;
}

/* --- 全屏固定淡背景（覆盖顶栏、Hero、双栏卡片区至页脚） --- */
.blog-page-bg {
  position: fixed;
  inset: 0;
  background-image: var(--blog-hero-bg);
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
  opacity: 0.95;
  z-index: 0;
  pointer-events: none;
}

.blog-page-mask {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse 95% 85% at 50% 30%,
    rgba(255, 255, 255, 0.14) 0%,
    rgba(255, 255, 255, 0.44) 100%
  );
}

/* --- 顶部 Hero --- */
.blog-hero {
  position: relative;
  z-index: 1;
  overflow: hidden;
  margin-top: calc(-1 * var(--vp-nav-height, 64px));
  padding: calc(var(--vp-nav-height, 64px) + 52px) 24px 42px;
  text-align: center;
}

.blog-hero-inner {
  position: relative;
  z-index: 1;
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hero-title {
  margin: 0;
  font-size: clamp(34px, 5vw, 50px);
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.02em;
  background: var(--vp-home-hero-name-background);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-inspiring-wrap {
  width: 100%;
  min-height: 44px;
  margin: 14px auto 22px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-inspiring-wrap.is-clickable {
  cursor: pointer;
  user-select: none;
}

.hero-tagline {
  margin: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: Arial, var(--vp-font-family-base);
  font-size: 20px;
  color: var(--vp-c-text-2);
  line-height: 1.5;
  transition: color 0.2s ease;
}

.hero-inspiring-wrap.is-clickable:hover .hero-tagline {
  color: var(--vp-c-text-1);
}

/* 若标语项内使用了内联 SVG，也强制水平居中 */
.hero-tagline :deep(svg) {
  display: block;
  margin: 0 auto;
}

.inspiring-fade-enter-active,
.inspiring-fade-leave-active {
  transition: opacity 0.32s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.inspiring-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.inspiring-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 20px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.hero-btn.is-primary {
  background: var(--vp-c-brand-1);
  color: #fff;
  border: 1px solid transparent;
  box-shadow: 0 6px 18px -4px rgba(2, 132, 199, 0.45);
}

.hero-btn.is-primary:hover {
  transform: translateY(-2px);
  background: var(--vp-c-brand-2);
}

.hero-btn.is-ghost {
  background: var(--vp-glass-bg);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
  backdrop-filter: blur(12px) saturate(140%);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-glass-border);
}

.hero-btn.is-ghost:hover {
  transform: translateY(-2px);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

/* --- 双栏容器 --- */
.blog-container {
  position: relative;
  z-index: 1;
  max-width: 1160px;
  margin: 0 auto;
  padding: 24px 24px 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 28px;
  align-items: start;
}

/* --- 左侧筛选工具栏 --- */
.feed-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: var(--vp-glass-bg);
  -webkit-backdrop-filter: blur(10px) saturate(130%);
  backdrop-filter: blur(10px) saturate(130%);
  border: 1px solid var(--vp-glass-border);
  cursor: pointer;
  transition: all 0.2s ease;
}

.cat-tab:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.cat-tab.active {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: #fff;
}

.cat-count {
  font-size: 11px;
  opacity: 0.82;
  font-family: var(--vp-font-family-mono);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.active-tag-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  cursor: pointer;
}

.feed-search {
  width: 175px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--vp-glass-border);
  background: var(--vp-glass-bg);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  color: var(--vp-c-text-1);
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s ease, width 0.2s ease;
}

.feed-search:focus {
  border-color: var(--vp-c-brand-1);
  width: 210px;
}

/* --- 文章卡片列表 --- */
.article-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.article-card {
  padding: 20px 22px;
  border-radius: 14px;
  transition:
    transform 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease,
    background-color 0.22s ease;
}

.article-card:hover {
  transform: translateY(-2px);
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--vp-glass-shadow-hover);
}

.card-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.pin-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #e11d48;
  background: rgba(225, 29, 72, 0.12);
}

.card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  text-decoration: none;
  line-height: 1.4;
  transition: color 0.2s ease;
}

.card-title:hover {
  color: var(--vp-c-brand-1);
}

.card-excerpt {
  margin: 10px 0 14px;
  font-size: 14px;
  line-height: 1.68;
  color: var(--vp-c-text-2);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-spacing: -0.2em;
}

.card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px dashed var(--vp-c-divider);
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.meta-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--vp-font-family-mono);
}

.meta-icon {
  width: 13.5px;
  height: 13.5px;
  opacity: 0.8;
}

.meta-category {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border: none;
  cursor: pointer;
  transition: opacity 0.2s;
}

.meta-category:hover {
  opacity: 0.85;
}

.meta-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-pill {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.18s ease;
}

.tag-pill:hover,
.tag-pill.active {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

/* --- 空状态与分页 --- */
.empty-feed {
  padding: 48px 20px;
  text-align: center;
  border-radius: 14px;
  border-style: dashed;
  color: var(--vp-c-text-2);
}

.reset-btn {
  margin-top: 12px;
  padding: 6px 16px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: transparent;
  cursor: pointer;
}

.pagination-bar {
  margin-top: 22px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

.page-btn {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  border: 1px solid var(--vp-glass-border);
  background: var(--vp-glass-bg);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  color: var(--vp-c-text-2);
  cursor: pointer;
  transition: all 0.2s ease;
}

.page-btn.is-num {
  min-width: 34px;
  font-family: var(--vp-font-family-mono);
}

.page-btn:hover:not(:disabled) {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.page-btn.active {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: #fff;
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* --- 右侧边栏小部件 --- */
.blog-aside {
  position: sticky;
  top: calc(var(--vp-nav-height, 64px) + 20px);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.aside-card {
  padding: 18px 18px;
  border-radius: 14px;
}

.profile-card {
  text-align: center;
}

/* Google One / Google 订阅头像圆环：克莱因蓝主体 + 右上角淡紫高光弧 + 透明内圈间隙 */
.avatar-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  margin: 0 auto 12px;
  padding: 6.5px;
  border-radius: 50%;
}

.avatar-wrap::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    #3b82f6 0deg,
    #7c8ef8 18deg,
    #b294fb 40deg,
    #7c8ef8 64deg,
    #2176f3 88deg,
    #1a73e8 180deg,
    #1a73e8 298deg,
    #2478f4 338deg,
    #3b82f6 360deg
  );
  -webkit-mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3.5px),
    #000 calc(100% - 3px)
  );
  mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3.5px),
    #000 calc(100% - 3px)
  );
  transition: transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.profile-card:hover .avatar-wrap::before {
  transform: rotate(180deg);
}

.profile-avatar {
  width: 100%;
  height: 100%;
  display: block;
  border-radius: 50%;
  object-fit: cover;
  background: var(--vp-c-bg);
  transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.profile-card:hover .profile-avatar {
  transform: scale(1.03);
}

.profile-name {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.profile-motto {
  margin: 4px 0 14px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.profile-stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 10px 6px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--vp-glass-inner-bg);
  border: 1px solid var(--vp-glass-border);
}

.p-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.p-num {
  font-size: 16px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}

.p-label {
  font-size: 11px;
  color: var(--vp-c-text-3);
}

.p-divider {
  width: 1px;
  height: 24px;
  background: var(--vp-c-divider);
}

.profile-github {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  background: var(--vp-glass-inner-bg);
  border: 1px solid var(--vp-glass-border);
  text-decoration: none;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.profile-github:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.aside-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin-bottom: 12px;
}

.clear-tag-btn {
  font-size: 12px;
  color: var(--vp-c-brand-1);
  background: none;
  border: none;
  cursor: pointer;
}

.column-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.column-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  text-decoration: none;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.column-item:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateX(2px);
}

.column-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.column-info {
  flex: 1;
  min-width: 0;
}

.column-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.column-desc {
  font-size: 11.5px;
  color: var(--vp-c-text-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.column-badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-family: var(--vp-font-family-mono);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.cloud-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--vp-c-text-2);
  background: var(--vp-glass-inner-bg);
  border: 1px solid var(--vp-glass-border);
  cursor: pointer;
  transition: all 0.18s ease;
}

.cloud-chip:hover,
.cloud-chip.active {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.cloud-count {
  font-size: 11px;
  opacity: 0.7;
  font-family: var(--vp-font-family-mono);
}

/* --- 响应式折叠为单栏 --- */
@media (max-width: 959px) {
  .blog-container {
    grid-template-columns: 1fr;
  }

  .blog-aside {
    position: static;
  }
}

@media (max-width: 640px) {
  .blog-hero {
    padding: calc(var(--vp-nav-height, 64px) + 32px) 16px 36px;
  }

  .blog-container {
    padding: 22px 16px 12px;
  }

  .article-card {
    padding: 16px;
  }

  .feed-search,
  .feed-search:focus {
    width: 100%;
  }

  .toolbar-right {
    width: 100%;
  }
}
</style>

<!-- 暗色与首页 Footer 透明规则独立写在非 scoped 块中，避免 Vue scoped 编译器误拆 :global(.dark) 污染全局 html.dark -->
<style>
.Layout:has(.blog-home) .VPFooter {
  background-color: transparent !important;
  position: relative;
  z-index: 1;
}

html.dark .blog-home .blog-page-bg {
  opacity: 0.48;
  filter: saturate(0.95) brightness(0.72);
}

html.dark .blog-home .blog-page-mask {
  background: radial-gradient(
    ellipse 95% 85% at 50% 30%,
    rgba(12, 16, 26, 0.22) 0%,
    rgba(12, 16, 26, 0.58) 100%
  );
}

html.dark .blog-home .hero-btn.is-primary,
html.dark .blog-home .cat-tab.active,
html.dark .blog-home .page-btn.active {
  color: #0f172a;
}

.blog-home .profile-motto svg {
  display: block;
  margin: 0 auto;
}
</style>
