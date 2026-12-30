<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.6：密码分组链接模式（CBC）',
  maxWidth: '',
})

const cols = [170, 310, 450]

const spec: DiagramSpec = {
  width: 540,
  height: 260,
  maxWidth: '540px',
  ariaLabel: 'Cipher Block Chaining (CBC) mode',
  nodes: [
    { id: 'iv-in', kind: 'badge', cx: 51, cy: 56, w: 42, h: 28, label: [mvar('IV')], tone: 'accent' },
    { id: 'iv-out', kind: 'text', x: 51, y: 238, label: [mvar('IV')], tone: 'accent' },
    ...cols.flatMap((cx, i) => {
      const k = i + 1
      const items = [
        { id: `m${k}`, kind: 'text' as const, x: cx, y: 22, label: [mvar('m', String(k))] },
        { id: `x${k}`, kind: 'xor' as const, cx, cy: 56 },
        { id: `f${k}`, kind: 'block' as const, cx, cy: 143, label: [mvar('F', 'k')] },
        { id: `c${k}`, kind: 'text' as const, x: cx, y: 238, label: [mvar('c', String(k))] },
      ]
      if (i < cols.length - 1) {
        return [...items, { id: `d${k}`, kind: 'dot' as const, cx, cy: 198 }]
      }
      return items
    }),
  ],
  edges: [
    { from: { node: 'iv-in', side: 'right' }, to: { node: 'x1', side: 'left', gap: 1 }, tone: 'accent' },
    { from: { node: 'iv-in', side: 'bottom' }, to: { node: 'iv-out', side: 'top', gap: 4 }, tone: 'accent' },
    ...cols.flatMap((cx, i) => {
      const k = i + 1
      const blockEdges = [
        { from: { node: `m${k}`, side: 'bottom' as const, gap: 1 }, to: { node: `x${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `x${k}`, side: 'bottom' as const }, to: { node: `f${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `f${k}`, side: 'bottom' as const }, to: { node: `c${k}`, side: 'top' as const, gap: 4 } },
      ]
      if (i < cols.length - 1) {
        const midX = (cx + cols[i + 1]) / 2
        return [
          ...blockEdges,
          {
            from: { node: `d${k}`, side: 'center' as const },
            to: { node: `x${k + 1}`, side: 'left' as const, gap: 1 },
            via: [
              { x: midX, y: 198 },
              { x: midX, y: 56 },
            ],
          },
        ]
      }
      return blockEdges
    }),
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
