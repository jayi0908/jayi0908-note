<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.4：电码本模式（ECB）',
  maxWidth: '',
})

const cols = [100, 230, 360]

const spec: DiagramSpec = {
  width: 460,
  height: 224,
  maxWidth: '460px',
  ariaLabel: 'Electronic Code Book (ECB) mode',
  nodes: cols.flatMap((cx, i) => {
    const k = i + 1
    return [
      { id: `m${k}`, kind: 'text', x: cx, y: 28, label: [mvar('m', String(k))] },
      { id: `f${k}`, kind: 'block', cx, cy: 111, label: [mvar('F', 'k')] },
      { id: `c${k}`, kind: 'text', x: cx, y: 204, label: [mvar('c', String(k))] },
    ]
  }),
  edges: cols.flatMap((_, i) => {
    const k = i + 1
    return [
      { from: { node: `m${k}`, side: 'bottom', gap: 2 }, to: { node: `f${k}`, side: 'top', gap: 1 } },
      { from: { node: `f${k}`, side: 'bottom' }, to: { node: `c${k}`, side: 'top', gap: 2 } },
    ]
  }),
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
