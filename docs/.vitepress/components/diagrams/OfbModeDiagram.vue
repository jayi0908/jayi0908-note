<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.8：输出反馈模式（OFB）',
  maxWidth: '',
})

const cols = [170, 310, 450]

const spec: DiagramSpec = {
  width: 540,
  height: 264,
  maxWidth: '540px',
  ariaLabel: 'Output Feedback (OFB) mode',
  nodes: [
    { id: 'iv-in', kind: 'badge', cx: 51, cy: 42, w: 42, h: 28, label: [mvar('IV')], tone: 'accent' },
    { id: 'iv-out', kind: 'text', x: 51, y: 242, label: [mvar('IV')], tone: 'accent' },
    ...cols.flatMap((cx, i) => {
      const k = i + 1
      const items = [
        { id: `f${k}`, kind: 'block' as const, cx, cy: 120, label: [mvar('F', 'k')] },
        { id: `m${k}`, kind: 'text' as const, x: cx - 54, y: 195, label: [mvar('m', String(k))] },
        { id: `x${k}`, kind: 'xor' as const, cx, cy: 195 },
        { id: `c${k}`, kind: 'text' as const, x: cx, y: 242, label: [mvar('c', String(k))] },
      ]
      if (i < cols.length - 1) {
        return [...items, { id: `d${k}`, kind: 'dot' as const, cx, cy: 168 }]
      }
      return items
    }),
  ],
  edges: [
    { from: { node: 'iv-in', side: 'bottom' }, to: { node: 'iv-out', side: 'top', gap: 4 }, tone: 'accent' },
    {
      from: { node: 'iv-in', side: 'right' },
      to: { node: 'f1', side: 'top', gap: 1 },
      via: [{ x: cols[0], y: 42 }],
      tone: 'accent',
    },
    ...cols.flatMap((cx, i) => {
      const k = i + 1
      const base = [
        { from: { node: `f${k}`, side: 'bottom' as const }, to: { node: `x${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `m${k}`, side: 'right' as const, gap: 2 }, to: { node: `x${k}`, side: 'left' as const, gap: 1 } },
        { from: { node: `x${k}`, side: 'bottom' as const }, to: { node: `c${k}`, side: 'top' as const, gap: 4 } },
      ]
      if (i < cols.length - 1) {
        const midX = (cx + cols[i + 1]) / 2
        return [
          ...base,
          {
            from: { node: `d${k}`, side: 'center' as const },
            to: { node: `f${k + 1}`, side: 'top' as const, gap: 1 },
            via: [
              { x: midX, y: 168 },
              { x: midX, y: 42 },
              { x: cols[i + 1], y: 42 },
            ],
            label: [mvar('y', String(k))],
            labelAt: { x: midX, y: 31 },
          },
        ]
      }
      return base
    }),
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
