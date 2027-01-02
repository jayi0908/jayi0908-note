import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import 'katex/dist/katex.min.css'
import './style/index.css'

export default {
  extends: DefaultTheme,
  Layout,
} satisfies Theme
