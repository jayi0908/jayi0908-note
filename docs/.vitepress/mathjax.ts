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
const { AssistiveMmlHandler } = require('mathjax-full/js/a11y/assistive-mml.js')
const juice = require('juice/client')

// Module-level singleton: register HTMLHandler + AssistiveMmlHandler EXACTLY ONCE
// Fixes the upstream memory leak in markdown-it-mathjax3@4.3.2 where every single
// formula render called RegisterHTMLHandler(liteAdaptor()) without unregistering.
let singletonAdaptor: any = null
let singletonDocument: any = null
let singletonInputJax: any = null
let singletonOutputJax: any = null

function ensureMathJax(options?: { tex?: Record<string, any>; svg?: Record<string, any> }) {
  if (!singletonAdaptor) {
    singletonAdaptor = liteAdaptor()
    const handler = RegisterHTMLHandler(singletonAdaptor)
    AssistiveMmlHandler(handler)
  }
  if (!singletonDocument) {
    singletonInputJax = new TeX({ packages: AllPackages, ...(options?.tex ?? {}) })
    singletonOutputJax = new SVG({ fontCache: 'none', ...(options?.svg ?? {}) })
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
  const { adaptor, mathDocument, inputJax, outputJax } = ensureMathJax()
  try {
    const node = mathDocument.convert(content, { display })
    const html = adaptor.outerHTML(node)
    const stylesheet = adaptor.outerHTML(outputJax.styleSheet(mathDocument))
    return juice(html + stylesheet)
  } finally {
    mathDocument.clear()
    // Fix secondary leak in mathjax-full's textmacros package: its nested
    // parseOptions and texParser reference are never cleared by MathJax.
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

  // Initialize singleton once (respecting any custom tex/svg options passed here)
  ensureMathJax(options)

  // Override renderer rules so every formula reuses the singleton handler & document
  md.renderer.rules.math_inline = (tokens, idx) => renderMathSafe(tokens[idx].content, false)
  md.renderer.rules.math_block = (tokens, idx) => renderMathSafe(tokens[idx].content, true)
}
