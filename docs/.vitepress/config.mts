import { defineConfig } from 'vitepress'
import { mathjax3Safe } from './mathjax'
import container from 'markdown-it-container'
import markdownItAttrs from 'markdown-it-attrs'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Components from 'unplugin-vue-components/vite'
import { generateSidebar } from './sidebar'

// 定义标题映射表的类型
const titles: Record<string, string> = {
  proof: 'Proof',
  thm: 'Theorem',
  music: 'Music',
  note: 'Note',
  tip: 'Tip',
  warning: 'Warning',
  danger: 'Danger',
  info: 'Info',
  example: 'Example'
}

export default defineConfig({
  title: "jayi0908's Note",
  description: "Write something worth useless",
  base: '/',
  router: {
    prefetchLinks: false,
  },

  head: [
    ['link', { rel: 'icon', href: '/icons/favicon.png' }],
    ['link', { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' }],
    ['link', { rel: 'dns-prefetch', href: 'https://cdn.jsdelivr.net' }],
    // 直接引用实际使用的 lxgwwenkaiscreen.css（避开 style.css 嵌套 @import 多拉一套 Screen R），并异步加载避免阻塞首屏
    ['link', { rel: 'preload', as: 'style', href: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.1.0/lxgwwenkaiscreen.css' }],
    ['link', { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.1.0/lxgwwenkaiscreen.css', media: 'print', onload: "this.media='all'" }],
    ['noscript', {}, '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.1.0/lxgwwenkaiscreen.css">'],
  ],

  // 过滤掉未使用的默认 Inter 字体预加载，省去无效请求 (~67 KB)
  transformHead({ head }) {
    for (let i = head.length - 1; i >= 0; i--) {
      const [tag, attrs] = head[i]
      if (tag === 'link' && attrs?.rel === 'preload' && /inter-roman-latin\.\w+\.woff2/.test(String(attrs.href || ''))) {
        head.splice(i, 1)
      }
    }
  },

  themeConfig: {
    logo: '/icons/material/notebook-outline.svg',
    
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Series', link: '/series/' },
      { text: 'Misc', link: '/misc/' }
    ],

    sidebar: generateSidebar(),

    lastUpdated: {
      text: '最后更新',
      formatOptions: {
        dateStyle: 'short',
        timeStyle: 'short'
      }
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/jayi0908/jayi0908-note' }
    ],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2024-? jayi0908'
    },
    
    outline: {
      level: [2, 4], 
      label: '页面导航'
    },
    
    search: {
      provider: 'local'
    }
  },

  markdown: {
    config: (md) => {
      // 启用基础插件
      md.use(mathjax3Safe)
      md.use(markdownItAttrs)

      // 注册 Tabs 容器 (渲染为自定义 Vue 组件 <Tabs>)
      md.use(container, 'tabs', {
        render: (tokens: any[], idx: number) => {
          return tokens[idx].nesting === 1 ? `<Tabs>\n` : `</Tabs>\n`
        }
      })

      // 注册 Tab 容器 (渲染为 <div label="..."> 以供 Tabs 组件解析)
      md.use(container, 'tab', {
        render: (tokens: any[], idx: number) => {
          const m = tokens[idx].info.trim().match(/^tab\s+(.*)$/)
          if (tokens[idx].nesting === 1) {
            const title = m ? m[1] : 'Tab'
            return `<div label="${md.utils.escapeHtml(title)}">\n`
          } else {
            return `</div>\n`
          }
        }
      })

      // 记录每个页面的已用锚点 ID，避免重复
      const usedIdsByEnv = new WeakMap<object, Set<string>>()
      const fallbackUsedIds = new Set<string>()

      const slugifyAdmonitionId = (raw: string, fallback: string): string => {
        const cleaned = raw
          .replace(/\\([a-zA-Z]+)/g, ' $1 ')
          .replace(/[$`{}^_]/g, '')
          .replace(/[^\p{L}\p{N}\s.-]/gu, ' ')
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
        return cleaned || fallback
      }

      const allocateId = (env: any, preferred: string, fallback: string): string => {
        const used = env && typeof env === 'object'
          ? (usedIdsByEnv.get(env) ?? (() => {
              const s = new Set<string>()
              usedIdsByEnv.set(env, s)
              return s
            })())
          : fallbackUsedIds
        const base = preferred || fallback
        let candidate = base
        let seq = 2
        while (used.has(candidate)) {
          candidate = `${base}-${seq++}`
        }
        used.add(candidate)
        return candidate
      }

      // 定义通用的 Admonition 函数
      const createAdmonitionContainer = (type: string, defaultTitle: string) => {
        const className = type.toLowerCase()
        md.use(container, type, {
          validate(params: string) {
            return params.trim().match(new RegExp(`^${type}`, 'i'))
          },
          render(tokens: any[], idx: number, _options: any, env: any) {
            const token = tokens[idx]
            if (token.nesting === 1) {
              const m = token.info.trim().match(new RegExp(`^${type}\\s+(.*)$`, 'i'))
              const rawTitle = m && m[1] ? m[1] : defaultTitle
              const isCollapsible = /collapse|可折叠/i.test(rawTitle)

              // 1. 解析可选自定义锚点 {#custom-id}
              //    markdown-it-attrs 会在 core 阶段把 token.info 末尾的 {#id} 剥离到 token.attrs，因此先读 token.attrGet('id')
              const attrId = typeof token.attrGet === 'function' ? (token.attrGet('id') || '').trim() : ''
              const idMatch = rawTitle.match(/(?<!\\)\{#([A-Za-z0-9_\u4e00-\u9fa5.:-]+)\}/)
              const customId = attrId || (idMatch ? idMatch[1].trim() : '')
              
              // 2. 前向扫描并打标记
              if (isCollapsible) {
                let i = idx + 1
                let nesting = 1
                while (i < tokens.length) {
                  if (tokens[i].type === `container_${type}_open`) nesting++
                  if (tokens[i].type === `container_${type}_close`) nesting--
                  if (nesting === 0) {
                    tokens[i]._isCollapsible = true // 使用自定义属性，不污染 info
                    break
                  }
                  i++
                }
              }

              // 3. 标题渲染：去掉折叠关键字与 {#id}，再处理数学公式
              let cleanTitle = rawTitle
                .replace(/(?<!\\)\{#([A-Za-z0-9_\u4e00-\u9fa5.:-]+)\}/g, '')
                .replace(/collapse|可折叠/gi, '')
                .trim() || defaultTitle

              const rawSlug = customId || slugifyAdmonitionId(cleanTitle, className)
              const blockId = allocateId(env, rawSlug, className)
              const escapedId = md.utils.escapeHtml(blockId)
              const escapedLabel = md.utils.escapeHtml(cleanTitle)
              const anchorHtml = `<a class="admonition-anchor" href="#${escapedId}" aria-label="Permalink to &quot;${escapedLabel}&quot;">#</a>`

              // 使用 renderInline 解析 LaTeX
              let renderedTitle = md.renderInline(cleanTitle)
              // 移除可能的渲染残留字符（比如某些情况下出现的辅助 span）
              renderedTitle = renderedTitle.replace(/\s*$/, '')

              if (isCollapsible) {
                return `<details id="${escapedId}" class="custom-block ${className}"><summary class="custom-block-title"><span>${renderedTitle}</span>${anchorHtml}</summary><div class="custom-block-body">\n`
              } else {
                return `<div id="${escapedId}" class="custom-block ${className}"><p class="custom-block-title"><span>${renderedTitle}</span>${anchorHtml}</p><div class="custom-block-body">\n`
              }
            } 
            
            // --- 结束标签 ---
            else {
              // 读取我们之前打上的自定义属性标记
              return token._isCollapsible ? `</div></details>\n` : `</div></div>\n`
            }
          }
        })
      }

      // 批量注册所有 Admonition 类型
      Object.keys(titles).forEach((type) => {
        createAdmonitionContainer(type, titles[type])
      })
    }
  },
  
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.startsWith('mjx-'),
      },
    },
  },

  vite: {
    plugins: [
      Components({
        dirs: ['.vitepress/components'], // 自动扫描并按需引入自定义 Vue 组件
        extensions: ['vue', 'md'],
        include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
        resolvers: [IconsResolver({ prefix: 'icon' })]
      }),
      Icons({
        autoInstall: true,
        compiler: 'vue3',
        defaultStyle: 'display: inline; vertical-align: middle;',
      }),
    ]
  }
})