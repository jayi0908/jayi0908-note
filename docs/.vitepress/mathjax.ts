import { createRequire } from 'node:module'
import type MarkdownIt from 'markdown-it'

const require = createRequire(import.meta.url)

// Use createRequire to load CJS modules cleanly under VitePress ESM config bundling
const mathjax3 = require('markdown-it-mathjax3')
const { mathjax } = require('mathjax-full/js/mathjax.js')
const { TeX } = require('mathjax-full/js/input/tex.js')
const { SVG } = require('mathjax-full/js/output/svg.js')
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js')
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js')
const { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js')

// Module-level singleton: register HTMLHandler EXACTLY ONCE (prevents upstream memory leak)
// Performance optimizations vs upstream markdown-it-mathjax3@4.3.2:
//   1. fontCache: 'global' — emit one deduplicated <defs> glyph cache per page instead of
//      duplicating every <path d="..."> inside every single formula (~75-89% smaller!)
//   2. Remove juice() — MathJax's tiny static stylesheet lives once in style/mathjax.css
//      instead of being inlined onto every SVG node hundreds of times per page
//   3. Omit AssistiveMmlHandler — removes ~500 KB of redundant hidden MathML per chapter
let singletonAdaptor: any = null
let singletonDocument: any = null
let singletonInputJax: any = null
let singletonOutputJax: any = null

function ensureMathJax(options?: { tex?: Record<string, any>; svg?: Record<string, any> }) {
  if (!singletonAdaptor) {
    singletonAdaptor = liteAdaptor()
    RegisterHTMLHandler(singletonAdaptor)
  }
  if (!singletonDocument) {
    singletonInputJax = new TeX({ packages: AllPackages, ...(options?.tex ?? {}) })
    singletonOutputJax = new SVG({ fontCache: 'global', ...(options?.svg ?? {}) })
    singletonDocument = mathjax.document('', {
      InputJax: singletonInputJax,
      OutputJax: singletonOutputJax,
    })
  }
  return {
    adaptor: singletonAdaptor,
    mathDocument: singletonDocument,
    inputJax: singletonInputJax,
    outputJax: singletonOutputJax,
  }
}

function renderMathSafe(content: string, display: boolean): string {
  const { adaptor, mathDocument, inputJax } = ensureMathJax()
  try {
    const node = mathDocument.convert(content, { display })
    return adaptor.outerHTML(node)
  } finally {
    mathDocument.clear()
    // Fix secondary leak in mathjax-full's textmacros package
    const tm = inputJax?.parseOptions?.packageData?.get?.('textmacros')
    if (tm) {
      tm.texParser = null
      if (typeof tm.parseOptions?.clear === 'function') {
        tm.parseOptions.clear()
      }
    }
  }
}

export function mathjax3Safe(
  md: MarkdownIt,
  options?: { tex?: Record<string, any>; svg?: Record<string, any> }
) {
  // Reuse upstream markdown-it-mathjax3 tokenization rules (math_inline / math_block)
  md.use(mathjax3, options)

  // Initialize singleton once
  ensureMathJax(options)

  // Override renderer rules so every formula reuses the singleton & global page cache
  md.renderer.rules.math_inline = (tokens, idx) => renderMathSafe(tokens[idx].content, false)
  md.renderer.rules.math_block = (tokens, idx) => renderMathSafe(tokens[idx].content, true)

  // Reset glyph cache per top-level page render and append ONE shared <svg><defs> cache
  // after renderer finishes (so inline formulas inside Admonition titles are included too).
  const origRender = md.render.bind(md)
  md.render = (src: string, env?: any) => {
    const { adaptor, outputJax } = ensureMathJax()
    outputJax.fontCache.clearCache()
    const html = origRender(src, env)
    const defsNode = outputJax.fontCache.defs
    if (!defsNode || !adaptor.firstChild(defsNode)) {
      return html
    }
    const defsHtml = adaptor.outerHTML(defsNode)
    return (
      html +
      `\n<svg class="mjx-font-cache" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none">${defsHtml}</svg>\n`
    )
  }
}
