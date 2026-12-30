<script setup lang="ts">
import CryptoDiagram from '../CryptoDiagram.vue'
import { mvar, type DiagramSpec } from './types'

withDefaults(defineProps<{ caption?: string; maxWidth?: string }>(), {
  caption: 'Figure 3.3：使用伪随机函数（PRF）进行随机化加密',
  maxWidth: '',
})

const spec: DiagramSpec = {
  width: 590,
  height: 326,
  maxWidth: '570px',
  ariaLabel: 'Encryption with a pseudorandom function',
  ribbons: [
    // Plaintext -> XOR
    {
      d: 'M 18 279 L 160 279 L 160 271 L 184 288 L 160 305 L 160 297 L 18 297 Z',
      label: ['Plaintext ', mvar('m')],
      labelAt: { x: 92, y: 288 },
    },
    // r -> Ciphertext (top branch)
    {
      d: 'M 328 40 L 402 40 L 402 222 L 424 222 L 424 214 L 444 231 L 424 248 L 424 240 L 384 240 L 384 58 L 328 58 Z',
      tone: 'accent',
      label: [mvar('r')],
      labelAt: { x: 393, y: 148 },
    },
    // pad ⊕ m -> Ciphertext (bottom branch)
    {
      d: 'M 268 279 L 424 279 L 424 271 L 444 288 L 424 305 L 424 297 L 268 297 Z',
      label: ['pad ⊕ ', mvar('m')],
      labelAt: { x: 348, y: 288 },
    },
  ],
  nodes: [
    { id: 'r', kind: 'box', cx: 226, cy: 49, w: 196, h: 40, label: ['Random string ', mvar('r')], tone: 'accent' },
    { id: 'prf', kind: 'block', cx: 226, cy: 144, w: 196, h: 94, label: ['Pseudorandom function'], keyIcon: true, keyLabel: 'k' },
    { id: 'pad', kind: 'box', cx: 226, cy: 234, w: 220, h: 36, label: ['pad = ', mvar('F', 'k'), '(', mvar('r'), ')'] },
    { id: 'xor', kind: 'xor-pill', cx: 226, cy: 288, w: 76, h: 28, label: 'XOR' },
    { id: 'brace', kind: 'brace', x: 450, y1: 222, y2: 298 },
    { id: 'ct-title', kind: 'text', x: 472, y: 254, align: 'start', size: 'sm', label: [{ text: 'Ciphertext', bold: true }] },
    { id: 'ct-val', kind: 'text', x: 472, y: 274, align: 'start', size: 'sm', label: ['⟨', mvar('r'), ', ', mvar('F', 'k'), '(', mvar('r'), ') ⊕ ', mvar('m'), '⟩'] },
  ],
  edges: [
    { from: { node: 'r', side: 'bottom' }, to: { node: 'prf', side: 'top', gap: 1 } },
    { from: { node: 'prf', side: 'bottom' }, to: { node: 'pad', side: 'top', gap: 1 } },
    { from: { node: 'pad', side: 'bottom' }, to: { node: 'xor', side: 'top', gap: 1 } },
  ],
}
</script>

<template>
  <CryptoDiagram :spec="spec" :caption="caption" :max-width="maxWidth" />
</template>
