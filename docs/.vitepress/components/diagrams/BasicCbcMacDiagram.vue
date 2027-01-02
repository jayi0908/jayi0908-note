<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 4.1：基本 CBC-MAC（仅适用于定长消息）',
  maxWidth: '',
})

const cols = [100, 230, 360]

const spec: DiagramSpec = {
  width: 460,
  height: 256,
  maxWidth: '460px',
  ariaLabel: 'Basic CBC-MAC (for fixed-length messages)',
  nodes: [
    { id: 'm1', kind: 'text', x: cols[0], y: 24, label: [mvar('m', '1')] },
    { id: 'f1', kind: 'block', cx: cols[0], cy: 139, label: [mvar('F', 'k')] },

    { id: 'm2', kind: 'text', x: cols[1], y: 24, label: [mvar('m', '2')] },
    { id: 'x2', kind: 'xor', cx: cols[1], cy: 59 },
    { id: 'f2', kind: 'block', cx: cols[1], cy: 139, label: [mvar('F', 'k')] },

    { id: 'm3', kind: 'text', x: cols[2], y: 24, label: [mvar('m', '3')] },
    { id: 'x3', kind: 'xor', cx: cols[2], cy: 59 },
    { id: 'f3', kind: 'block', cx: cols[2], cy: 139, label: [mvar('F', 'k')] },

    { id: 'tag', kind: 'text', x: cols[2], y: 237, label: [mvar('t')], tone: 'accent' },
  ],
  edges: [
    // m1 goes straight into F_k (fixed IV = 0^n)
    { from: { node: 'm1', side: 'bottom', gap: 2 }, to: { node: 'f1', side: 'top', gap: 1 } },
    { from: { node: 'm2', side: 'bottom', gap: 2 }, to: { node: 'x2', side: 'top', gap: 1 } },
    { from: { node: 'x2', side: 'bottom' }, to: { node: 'f2', side: 'top', gap: 1 } },
    { from: { node: 'm3', side: 'bottom', gap: 2 }, to: { node: 'x3', side: 'top', gap: 1 } },
    { from: { node: 'x3', side: 'bottom' }, to: { node: 'f3', side: 'top', gap: 1 } },
    // Chaining intermediate tags (not output!)
    {
      from: { node: 'f1', side: 'bottom' },
      to: { node: 'x2', side: 'left', gap: 1 },
      via: [
        { x: cols[0], y: 197 },
        { x: (cols[0] + cols[1]) / 2, y: 197 },
        { x: (cols[0] + cols[1]) / 2, y: 59 },
      ],
      label: [mvar('t', '1')],
      labelAt: { x: (cols[0] + cols[1]) / 2, y: 214 },
    },
    {
      from: { node: 'f2', side: 'bottom' },
      to: { node: 'x3', side: 'left', gap: 1 },
      via: [
        { x: cols[1], y: 197 },
        { x: (cols[1] + cols[2]) / 2, y: 197 },
        { x: (cols[1] + cols[2]) / 2, y: 59 },
      ],
      label: [mvar('t', '2')],
      labelAt: { x: (cols[1] + cols[2]) / 2, y: 214 },
    },
    // Only final tag t is output
    { from: { node: 'f3', side: 'bottom' }, to: { node: 'tag', side: 'top', gap: 4 }, tone: 'accent' },
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
