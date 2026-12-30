<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.9：计数器模式（CTR）',
  maxWidth: '',
})

const cols = [170, 310, 450]

const spec: DiagramSpec = {
  width: 540,
  height: 264,
  maxWidth: '540px',
  ariaLabel: 'Counter (CTR) mode',
  nodes: [
    { id: 'iv-in', kind: 'badge', cx: 51, cy: 34, w: 42, h: 28, label: [mvar('IV')], tone: 'accent' },
    { id: 'iv-out', kind: 'text', x: 51, y: 242, label: [mvar('IV')], tone: 'accent' },
    ...cols.flatMap((cx, i) => {
      const k = i + 1
      return [
        { id: `ctr${k}`, kind: 'text' as const, x: cx, y: 39, label: [mvar('IV'), ` ∥ ⟨${k}⟩`] },
        { id: `f${k}`, kind: 'block' as const, cx, cy: 120, label: [mvar('F', 'k')] },
        { id: `m${k}`, kind: 'text' as const, x: cx - 54, y: 195, label: [mvar('m', String(k))] },
        { id: `x${k}`, kind: 'xor' as const, cx, cy: 195 },
        { id: `c${k}`, kind: 'text' as const, x: cx, y: 242, label: [mvar('c', String(k))] },
      ]
    }),
  ],
  edges: [
    { from: { node: 'iv-in', side: 'bottom' }, to: { node: 'iv-out', side: 'top', gap: 4 }, tone: 'accent' },
    ...cols.flatMap((_, i) => {
      const k = i + 1
      return [
        { from: { node: `ctr${k}`, side: 'bottom' as const, gap: 2 }, to: { node: `f${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `f${k}`, side: 'bottom' as const }, to: { node: `x${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `m${k}`, side: 'right' as const, gap: 2 }, to: { node: `x${k}`, side: 'left' as const, gap: 1 } },
        { from: { node: `x${k}`, side: 'bottom' as const }, to: { node: `c${k}`, side: 'top' as const, gap: 4 } },
      ]
    }),
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
