import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { DefaultTheme } from 'vitepress'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.resolve(__dirname, '..')

interface MetaOverride {
  text?: string
  order?: number
  collapsed?: boolean
  link?: string
  hidden?: boolean
  flattenSingleChild?: boolean
}

/**
 * 少量目录/文件的显示覆盖配置：
 * - 新增文件或文件夹无需修改此处，会自动读取 frontmatter 或一级标题并加入侧边栏
 * - 需要隐藏彩蛋页时，可在 frontmatter 中写 `sidebar: false`，或在此标记 `hidden: true`
 */
const OVERRIDES: Record<string, MetaOverride> = {
  // Series
  'series/trigonometry': { text: '三角函数未竟之美', order: 1, collapsed: false },
  'series/trigonometry/Why_tri': { order: 1, flattenSingleChild: true },
  'series/trigonometry/Useful_Tools': { text: '实用工具拾遗', order: 2, collapsed: true },
  'series/trigonometry/Useful_Tools/sum2product.md': { text: '和差化积', order: 1 },
  'series/trigonometry/Useful_Tools/another_equal.md': { text: '变相同一法', order: 2 },
  'series/trigonometry/Useful_Tools/cot.md': { text: '余切联合技术', order: 3 },
  'series/trigonometry/Useful_Tools/mean_proportionals.md': { text: '合分比技术', order: 4 },
  'series/trigonometry/Sine_Law': { text: '正弦定理杂谈', order: 3, collapsed: true },
  'series/trigonometry/Sine_Law/sine.md': { text: '奠基性的正弦定理', order: 1 },
  'series/trigonometry/Sine_Law/more_sine.md': { text: '正弦定理系', order: 2 },
  'series/trigonometry/Cosine_Law': { text: '余弦定理杂谈', order: 4, collapsed: true },
  'series/trigonometry/Cosine_Law/cosine.md': { text: '补充性的余弦定理', order: 1 },
  'series/trigonometry/Cosine_Law/more_cosine.md': { text: '余弦定理系', order: 2 },
  'series/trigonometry/TIT': { text: '三角联合定理', order: 5, collapsed: true, link: '/series/trigonometry/TIT/tit' },
  'series/trigonometry/TIT/tit.md': { text: '三角联合定理', order: 1 },
  'series/trigonometry/TIT/expansion.md': { text: '基于“消点”的三角法底层展开', order: 2 },
  'series/trigonometry/Basic_Cons': { text: '基本构型补全', order: 6, collapsed: true, link: '/series/trigonometry/Basic_Cons/cons' },
  'series/trigonometry/Basic_Cons/cons.md': { text: 'TIT的最后几块拼图(?)', order: 1 },
  'series/trigonometry/Basic_Cons/tangentcirc.md': { text: '圆相切', order: 2 },
  'series/trigonometry/Basic_Cons/more_ceva.md': { text: '塞瓦型补充', order: 3 },
  'series/trigonometry/Others': { text: '杂项', order: 7, flattenSingleChild: true },
  'series/trigonometry/Others/others.md': { text: '杂项', order: 1 },
  'series/trigonometry/Hidden': { hidden: true },

  'series/cryptography': { text: '现代密码学导论', order: 2, collapsed: false },
  'series/cryptography/chapter1.md': { text: 'Chapter 1', order: 1 },
  'series/cryptography/chapter2.md': { text: 'Chapter 2', order: 2 },
  'series/cryptography/chapter3.md': { text: 'Chapter 3', order: 3 },
  'series/cryptography/chapter4.md': { text: 'Chapter 4', order: 4 },
  'series/cryptography/chapter5.md': { text: 'Chapter 5', order: 5 },

  // Misc
  'misc/rythms': { text: 'Music Player', order: 1, collapsed: true },
  'misc/rythms/get': { order: 1, flattenSingleChild: false },
  'misc/rythms/get/music123.md': { text: '网易云音乐', order: 1 },
  'misc/rythms/get/bili.md': { text: '哔哩哔哩', order: 2 },
  'misc/mac': { text: 'Mac Helper', order: 2, collapsed: true },
  'misc/mac/software': { text: '获取 Mac 软件', order: 1 },
  'misc/mac/storage': { text: '节约存储空间', order: 2 },
  'misc/mac/game': { text: '在 Mac 上玩游戏', order: 3 },
}

interface ParsedMeta {
  title?: string
  order?: number
  sidebar?: boolean
  collapsed?: boolean
}

function parseMarkdownMeta(filePath: string): ParsedMeta {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n')
  const meta: ParsedMeta = {}

  if (raw.startsWith('---\n')) {
    const endIdx = raw.indexOf('\n---', 4)
    if (endIdx !== -1) {
      const fm = raw.slice(4, endIdx)
      for (const line of fm.split('\n')) {
        const match = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
        if (!match) continue
        const [, key, rawVal] = match
        const val = rawVal.trim().replace(/^['"]|['"]$/g, '')
        if (key === 'title' && val) meta.title = val
        if (key === 'order' && !Number.isNaN(Number(val))) meta.order = Number(val)
        if (key === 'sidebar') meta.sidebar = val !== 'false'
        if (key === 'collapsed') meta.collapsed = val === 'true'
      }
    }
  }

  if (!meta.title) {
    const h1 = raw.match(/^#\s+(.+)$/m)
    if (h1) meta.title = h1[1].trim()
  }

  return meta
}

function prettifyName(name: string): string {
  const base = name.replace(/\.md$/, '')
  const chapterMatch = base.match(/^chapter(\d+)$/i)
  if (chapterMatch) return `Chapter ${chapterMatch[1]}`
  return base.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function toRoute(relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/')
  if (normalized.endsWith('/index.md')) {
    return '/' + normalized.slice(0, -'index.md'.length)
  }
  return '/' + normalized.replace(/\.md$/, '')
}

interface SortableItem {
  order: number
  name: string
  item: DefaultTheme.SidebarItem
}

function isHiddenDirOrFile(name: string, rel: string): boolean {
  if (name.startsWith('.') || name.startsWith('_')) return true
  if (OVERRIDES[rel]?.hidden) return true
  return false
}

function collectItems(absDir: string, relDir: string, includeSelfIndexAsChild = false): DefaultTheme.SidebarItem[] {
  const entries = fs.readdirSync(absDir, { withFileTypes: true })
  const sortable: SortableItem[] = []

  // 处理特殊情况：某些目录没有 index.md，但 override 指定了某个子文件作为 group link（如 TIT/tit.md）
  const dirOverride = OVERRIDES[relDir]

  for (const entry of entries) {
    const name = entry.name
    const absPath = path.join(absDir, name)
    const relPath = `${relDir}/${name}`.replace(/\\/g, '/')

    if (isHiddenDirOrFile(name, relPath)) continue

    if (entry.isDirectory()) {
      const subOverride = OVERRIDES[relPath] || {}
      const indexFile = path.join(absPath, 'index.md')
      const hasIndex = fs.existsSync(indexFile)

      // 递归读取子项（如果该目录没有 index.md 且显式指定了 link，保留同名子项以匹配原有结构）
      const childItems = collectItems(absPath, relPath, !hasIndex && Boolean(subOverride.link))

      const indexMeta = hasIndex ? parseMarkdownMeta(indexFile) : {}
      if (hasIndex && indexMeta.sidebar === false) continue

      const text = subOverride.text || indexMeta.title || prettifyName(name)
      const order = subOverride.order ?? indexMeta.order ?? 999
      const collapsed = subOverride.collapsed ?? indexMeta.collapsed ?? true
      const link = subOverride.link || (hasIndex ? toRoute(`${relPath}/index.md`) : undefined)

      // 只有一个子文件且没有 index.md（如 Why_tri/about.md、Others/others.md）时直接平铺
      if (!hasIndex && childItems.length === 1 && (subOverride.flattenSingleChild ?? true)) {
        const single = childItems[0]
        sortable.push({
          order,
          name,
          item: {
            text: subOverride.text || single.text,
            link: single.link,
          },
        })
        continue
      }

      if (childItems.length === 0) {
        if (link) {
          sortable.push({ order, name, item: { text, link } })
        }
        continue
      }

      // 若是纯分组容器目录（如 misc/rythms/get），且没有 index.md 和指定 link，则把子项直接上提
      if (!hasIndex && !link) {
        const lifted = collectItems(absPath, relPath, false)
        lifted.forEach((l, idx) => {
          sortable.push({ order: order + idx * 0.01, name: `${name}-${idx}`, item: l })
        })
        continue
      }

      sortable.push({
        order,
        name,
        item: {
          text,
          ...(link ? { link } : {}),
          collapsed,
          items: childItems,
        },
      })
    } else if (entry.isFile() && name.endsWith('.md')) {
      if (name === 'index.md') continue
      const fileOverride = OVERRIDES[relPath] || {}
      const fileMeta = parseMarkdownMeta(absPath)
      if (fileMeta.sidebar === false) continue

      const route = toRoute(relPath)
      if (!includeSelfIndexAsChild && dirOverride?.link && route === dirOverride.link) {
        // 如果父级已把此文件设为主链且未开启 includeSelfIndexAsChild，则跳过
      }

      const text = fileOverride.text || fileMeta.title || prettifyName(name)
      const order = fileOverride.order ?? fileMeta.order ?? 999

      sortable.push({
        order,
        name,
        item: { text, link: route },
      })
    }
  }

  sortable.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.name.localeCompare(b.name, 'zh-CN', { numeric: true })
  })

  return sortable.map((s) => s.item)
}

export function generateSidebar(): DefaultTheme.Sidebar {
  const seriesItems = collectItems(path.join(DOCS_DIR, 'series'), 'series')
  const miscChildren = collectItems(path.join(DOCS_DIR, 'misc'), 'misc')

  return {
    '/series/': seriesItems,
    '/misc/': [
      {
        text: '杂项',
        link: '/misc/',
        collapsed: false,
        items: miscChildren,
      },
    ],
  }
}
