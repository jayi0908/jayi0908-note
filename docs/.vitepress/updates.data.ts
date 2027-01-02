import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export type NoteStatus = 'done' | 'wip' | 'draft' | 'planned'

export interface NoteEntry {
  title: string
  url: string
  relPath: string
  section: string
  order: number
  status: NoteStatus
  tags: string[]
  todoCount: number
  lines: number
  lastUpdated: number | null
  isIndex: boolean
  isLeafArticle: boolean
  pinned: boolean
  excerpt: string
  wordCount: number
  readingMinutes: number
}

export interface UpdatesData {
  notes: NoteEntry[]
  stats: {
    total: number
    done: number
    wip: number
    draft: number
    planned: number
    todoCount: number
    totalWords: number
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(DOCS_DIR, '..')

const EXCLUDED_DIRS = new Set(['.vitepress', 'node_modules', 'assets', 'public', 'Hidden'])

const DEFAULT_SECTION_TAGS: Record<string, string[]> = {
  'series/trigonometry': ['平面几何', '三角法'],
  'series/cryptography': ['密码学'],
  'misc/mac': ['macOS', '工具指南'],
  'misc/rythms': ['音乐', 'Vue3'],
}

function walkMarkdown(absDir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
    const absPath = path.join(absDir, entry.name)
    if (entry.isDirectory()) {
      walkMarkdown(absPath, out)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      out.push(absPath)
    }
  }
  return out
}

function hasSiblingOrChildMarkdown(absFilePath: string): boolean {
  const dir = path.dirname(absFilePath)
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
    const p = path.join(dir, entry.name)
    if (entry.isFile() && entry.name.endsWith('.md') && p !== absFilePath) {
      return true
    }
    if (entry.isDirectory()) {
      const sub: string[] = []
      walkMarkdown(p, sub)
      if (sub.length > 0) return true
    }
  }
  return false
}

function parseFrontmatter(raw: string): Record<string, string> {
  const fm: Record<string, string> = {}
  if (!raw.startsWith('---\n')) return fm
  const endIdx = raw.indexOf('\n---', 4)
  if (endIdx === -1) return fm
  const body = raw.slice(4, endIdx)
  for (const line of body.split('\n')) {
    const match = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    if (!match) continue
    fm[match[1]] = match[2].trim()
  }
  return fm
}

function parseTags(rawTags: string | undefined, section: string): string[] {
  const explicit = rawTags
    ? rawTags
        .replace(/^\[|\]$/g, '')
        .trim()
        .split(',')
        .map((t) => t.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    : []
  if (explicit.length > 0) return explicit
  return DEFAULT_SECTION_TAGS[section] || []
}

function stripToPlainText(markdownBody: string): string {
  return markdownBody
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' [公式] ')
    .replace(/^:::.*$/gm, '')
    .replace(/^#+\s+.*$/gm, '')
    .replace(/<(ThemeImg|SeriesIndex|MusicPlayer|MusicDownload|SongImporter|BiliImporter|BiliPlayer|CryptoDiagram|\w+Diagram)\b[^>]*\/?>/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\{[#.][^}]+\}/g, '')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!~|])/g, '$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[*_~`>{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function countWords(plain: string): number {
  const cjk = (plain.match(/[\u4e00-\u9fa5]/g) || []).length
  const latin = (plain.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return cjk + latin
}

function getGitTimestamp(absPath: string): number | null {
  try {
    const relFromRoot = path.relative(REPO_ROOT, absPath)
    const out = execFileSync('git', ['log', '-1', '--format=%at', '--', relFromRoot], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    if (!out) return null
    const sec = Number(out)
    return Number.isFinite(sec) ? sec * 1000 : null
  } catch {
    return null
  }
}

function toRoute(relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/')
  if (normalized === 'index.md') return '/'
  if (normalized.endsWith('/index.md')) {
    return '/' + normalized.slice(0, -'index.md'.length)
  }
  return '/' + normalized.replace(/\.md$/, '')
}

function prettifyTitle(relPath: string): string {
  const base = path.basename(relPath, '.md')
  const ch = base.match(/^chapter(\d+)$/i)
  if (ch) return `Chapter ${ch[1]}`
  return base.replace(/[_-]+/g, ' ')
}

function detectStatus(fmStatus: string | undefined, contentLines: number, todoCount: number): NoteStatus {
  const normalized = fmStatus?.replace(/^['"]|['"]$/g, '').toLowerCase()
  if (normalized === 'done' || normalized === 'wip' || normalized === 'draft' || normalized === 'planned') {
    return normalized
  }
  if (contentLines === 0) return 'planned'
  if (todoCount > 0 || contentLines <= 8) return 'wip'
  return 'done'
}

declare const data: UpdatesData
export { data }

export default {
  watch: ['../series/**/*.md', '../misc/**/*.md'],
  load(): UpdatesData {
    const targetDirs = [path.join(DOCS_DIR, 'series'), path.join(DOCS_DIR, 'misc')]
    const files: string[] = []
    for (const dir of targetDirs) {
      if (fs.existsSync(dir)) walkMarkdown(dir, files)
    }

    const notes: NoteEntry[] = files.map((absPath) => {
      const relPath = path.relative(DOCS_DIR, absPath).replace(/\\/g, '/')
      const raw = fs.readFileSync(absPath, 'utf8').replace(/\r\n/g, '\n')
      const fm = parseFrontmatter(raw)
      const isIndex = path.basename(absPath) === 'index.md'
      const isLeafArticle = !isIndex || !hasSiblingOrChildMarkdown(absPath)

      const h1Match = raw.match(/^#\s+(.+)$/m)
      const title =
        fm.title?.replace(/^['"]|['"]$/g, '') ||
        h1Match?.[1]?.trim() ||
        prettifyTitle(relPath)

      const contentWithoutFm = raw.startsWith('---\n')
        ? raw.slice(Math.max(0, raw.indexOf('\n---', 4) + 4))
        : raw
      const nonEmptyLines = contentWithoutFm
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#') && !l.startsWith('<!--')).length

      const todoMatches = raw.match(/<!--\s*TODO\b|\bTODO\s*:/gi) || []
      const todoCount = todoMatches.length
      const status = detectStatus(fm.status, nonEmptyLines, todoCount)
      const orderVal = fm.order !== undefined && !Number.isNaN(Number(fm.order)) ? Number(fm.order) : 999
      const parts = relPath.split('/')
      const section = parts.slice(0, 2).join('/')
      const pinned = fm.pin === 'true' || fm.sticky === 'true'

      const plain = stripToPlainText(contentWithoutFm)
      const customDesc = fm.description?.replace(/^['"]|['"]$/g, '').trim()
      const excerpt = customDesc || (plain.length > 135 ? plain.slice(0, 135).trim() + '…' : plain)
      const wordCount = countWords(plain)
      const readingMinutes = Math.max(1, Math.round(wordCount / 320))

      return {
        title,
        url: toRoute(relPath),
        relPath,
        section,
        order: orderVal,
        status,
        tags: parseTags(fm.tags, section),
        todoCount,
        lines: raw.trim() ? raw.split('\n').length : 0,
        lastUpdated: getGitTimestamp(absPath),
        isIndex,
        isLeafArticle,
        pinned,
        excerpt,
        wordCount,
        readingMinutes,
      }
    })

    const articleNotes = notes.filter((n) => n.isLeafArticle)
    const stats = {
      total: articleNotes.length,
      done: articleNotes.filter((n) => n.status === 'done').length,
      wip: articleNotes.filter((n) => n.status === 'wip').length,
      draft: articleNotes.filter((n) => n.status === 'draft').length,
      planned: articleNotes.filter((n) => n.status === 'planned').length,
      todoCount: articleNotes.reduce((acc, n) => acc + n.todoCount, 0),
      totalWords: notes.reduce((acc, n) => acc + n.wordCount, 0),
    }

    return { notes, stats }
  },
}
