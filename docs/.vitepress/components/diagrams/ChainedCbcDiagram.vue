<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.7：链式 CBC 模式（第二条消息直接复用 c₃ 作为 IV）',
  maxWidth: '',
})

const cols1 = [148, 276, 404]
const cols2 = [576, 704]

const makeBlockNodes = (cols: number[], startIdx: number) =>
  cols.flatMap((cx, i) => {
    const k = startIdx + i
    const items = [
      { id: `m${k}`, kind: 'text' as const, x: cx, y: 47, label: [mvar('m', String(k))] },
      { id: `x${k}`, kind: 'xor' as const, cx, cy: 78 },
      { id: `f${k}`, kind: 'block' as const, cx, cy: 162, w: 72, h: 68, label: [mvar('F', 'k')] },
      { id: `c${k}`, kind: 'text' as const, x: cx, y: 258, label: [mvar('c', String(k))] },
    ]
    if (i < cols.length - 1 || k === 3) {
      return [...items, { id: `d${k}`, kind: 'dot' as const, cx, cy: 216, tone: k === 3 ? ('warn' as const) : ('default' as const) }]
    }
    return items
  })

const makeBlockEdges = (cols: number[], startIdx: number) =>
  cols.flatMap((cx, i) => {
    const k = startIdx + i
    const base = [
      { from: { node: `m${k}`, side: 'bottom' as const, gap: 1 }, to: { node: `x${k}`, side: 'top' as const, gap: 1 } },
      { from: { node: `x${k}`, side: 'bottom' as const }, to: { node: `f${k}`, side: 'top' as const, gap: 1 } },
      { from: { node: `f${k}`, side: 'bottom' as const }, to: { node: `c${k}`, side: 'top' as const, gap: 4 } },
    ]
    if (i < cols.length - 1) {
      const midX = (cx + cols[i + 1]) / 2
      return [
        ...base,
        {
          from: { node: `d${k}`, side: 'center' as const },
          to: { node: `x${k + 1}`, side: 'left' as const, gap: 1 },
          via: [
            { x: midX, y: 216 },
            { x: midX, y: 78 },
          ],
        },
      ]
    }
    return base
  })

const spec: DiagramSpec = {
  width: 780,
  height: 284,
  maxWidth: '740px',
  ariaLabel: 'Chained CBC mode',
  groups: [
    { shape: 'rect', x: 86, y: 4, w: 380, h: 274, rx: 22, label: 'Message 1', labelY: 24 },
    { shape: 'rect', x: 488, y: 4, w: 276, h: 274, rx: 22, tone: 'warn', label: 'Message 2 (reuses c₃ as IV)', labelY: 24 },
  ],
  nodes: [
    { id: 'iv-in', kind: 'badge', cx: 44, cy: 78, w: 40, h: 28, label: [mvar('IV')], tone: 'accent' },
    { id: 'iv-out', kind: 'text', x: 44, y: 258, label: [mvar('IV')], tone: 'accent' },
    { id: 'c3-badge', kind: 'badge', cx: 514, cy: 78, w: 36, h: 28, label: [mvar('c', '3')], tone: 'warn' },
    ...makeBlockNodes(cols1, 1),
    ...makeBlockNodes(cols2, 4),
  ],
  edges: [
    { from: { node: 'iv-in', side: 'right' }, to: { node: 'x1', side: 'left', gap: 1 }, tone: 'accent' },
    { from: { node: 'iv-in', side: 'bottom' }, to: { node: 'iv-out', side: 'top', gap: 4 }, tone: 'accent' },
    ...makeBlockEdges(cols1, 1),
    // Highlighted c3 reuse from Message 1 to Message 2
    {
      from: { node: 'd3', side: 'center' },
      to: { node: 'c3-badge', side: 'left', gap: 0 },
      via: [
        { x: 476, y: 216 },
        { x: 476, y: 78 },
      ],
      dashed: true,
      arrow: false,
      tone: 'warn',
    },
    { from: { node: 'c3-badge', side: 'right' }, to: { node: 'x4', side: 'left', gap: 1 }, tone: 'warn' },
    ...makeBlockEdges(cols2, 4),
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
