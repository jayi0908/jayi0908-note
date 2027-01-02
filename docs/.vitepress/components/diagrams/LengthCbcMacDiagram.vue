<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 4.2：前置消息长度的变长 CBC-MAC',
  maxWidth: '',
})

const cols = [96, 224, 352, 480]

const spec: DiagramSpec = {
  width: 580,
  height: 256,
  maxWidth: '580px',
  ariaLabel: 'Length-prepended CBC-MAC for arbitrary-length messages',
  nodes: [
    // Prepended |m| block
    { id: 'len', kind: 'badge', cx: cols[0], cy: 21, w: 48, h: 26, label: ['|', mvar('m'), '|'], tone: 'accent' },
    { id: 'f0', kind: 'block', cx: cols[0], cy: 139, w: 76, h: 72, label: [mvar('F', 'k')], tone: 'accent' },
    // Message blocks m1..m3
    ...cols.slice(1).flatMap((cx, i) => {
      const k = i + 1
      return [
        { id: `m${k}`, kind: 'text' as const, x: cx, y: 24, label: [mvar('m', String(k))] },
        { id: `x${k}`, kind: 'xor' as const, cx, cy: 59 },
        { id: `f${k}`, kind: 'block' as const, cx, cy: 139, w: 76, h: 72, label: [mvar('F', 'k')] },
      ]
    }),
    { id: 'tag', kind: 'text', x: cols[3], y: 237, label: [mvar('t')], tone: 'accent' },
  ],
  edges: [
    { from: { node: 'len', side: 'bottom' }, to: { node: 'f0', side: 'top', gap: 1 }, tone: 'accent' },
    ...cols.slice(1).flatMap((_, i) => {
      const k = i + 1
      return [
        { from: { node: `m${k}`, side: 'bottom' as const, gap: 2 }, to: { node: `x${k}`, side: 'top' as const, gap: 1 } },
        { from: { node: `x${k}`, side: 'bottom' as const }, to: { node: `f${k}`, side: 'top' as const, gap: 1 } },
      ]
    }),
    ...cols.slice(0, -1).map((cx, i) => ({
      from: { node: `f${i}`, side: 'bottom' as const },
      to: { node: `x${i + 1}`, side: 'left' as const, gap: 1 },
      via: [
        { x: cx, y: 197 },
        { x: (cx + cols[i + 1]) / 2, y: 197 },
        { x: (cx + cols[i + 1]) / 2, y: 59 },
      ],
    })),
    { from: { node: 'f3', side: 'bottom' }, to: { node: 'tag', side: 'top', gap: 4 }, tone: 'accent' },
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
