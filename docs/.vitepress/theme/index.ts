import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import ImageLightbox from '../components/ImageLightbox.vue'
import AdmonitionHashHelper from '../components/AdmonitionHashHelper.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () => [h(ImageLightbox), h(AdmonitionHashHelper)],
    })
  },
} satisfies Theme
