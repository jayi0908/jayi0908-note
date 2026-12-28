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
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(DOCS_DIR, '..')

const EXCLUDED_DIRS = new Set(['.vitepress', 'node_modules', 'assets', 'public', 'Hidden'])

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

function parseTags(rawTags?: string): string[] {
  if (!rawTags) return []
  const cleaned = rawTags.replace(/^\[|\]$/g, '').trim()
  if (!cleaned) return []
  return cleaned
    .split(',')
    .map((t) => t.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean)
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

      return {
        title,
        url: toRoute(relPath),
        relPath,
        section,
        order: orderVal,
        status,
        tags: parseTags(fm.tags),
        todoCount,
        lines: raw.trim() ? raw.split('\n').length : 0,
        lastUpdated: getGitTimestamp(absPath),
        isIndex,
      }
    })

    const contentNotes = notes.filter((n) => !n.isIndex)
    const stats = {
      total: contentNotes.length,
      done: contentNotes.filter((n) => n.status === 'done').length,
      wip: contentNotes.filter((n) => n.status === 'wip').length,
      draft: contentNotes.filter((n) => n.status === 'draft').length,
      planned: contentNotes.filter((n) => n.status === 'planned').length,
      todoCount: contentNotes.reduce((acc, n) => acc + n.todoCount, 0),
    }

    return { notes, stats }
  },
}
