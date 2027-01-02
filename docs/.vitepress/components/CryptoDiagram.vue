<script setup lang="ts">
import { computed, useId } from 'vue'
import type {
  AnchorSide,
  DiagramEdge,
  DiagramNode,
  DiagramSpec,
  EndpointRef,
  Point,
  TextSegment,
  Tone,
} from './diagrams/types'

const props = withDefaults(
  defineProps<{
    spec: DiagramSpec
    caption?: string
    maxWidth?: string
  }>(),
  {
    caption: '',
    maxWidth: '',
  }
)

const uid = useId()
const markerIds: Record<Tone, string> = {
  default: `cd-arrow-def-${uid}`,
  accent: `cd-arrow-acc-${uid}`,
  warn: `cd-arrow-wrn-${uid}`,
}

const nodeMap = computed(() => {
  const map = new Map<string, DiagramNode>()
  for (const node of props.spec.nodes) {
    map.set(node.id, node)
  }
  return map
})

function getNodeBounds(node: DiagramNode): { cx: number; cy: number; hw: number; hh: number } {
  switch (node.kind) {
    case 'block':
      return { cx: node.cx, cy: node.cy, hw: (node.w ?? 78) / 2, hh: (node.h ?? 72) / 2 }
    case 'box':
      return { cx: node.cx, cy: node.cy, hw: node.w / 2, hh: node.h / 2 }
    case 'badge':
      return { cx: node.cx, cy: node.cy, hw: (node.w ?? 42) / 2, hh: (node.h ?? 28) / 2 }
    case 'xor': {
      const r = node.r ?? 11
      return { cx: node.cx, cy: node.cy, hw: r, hh: r }
    }
    case 'xor-pill':
      return { cx: node.cx, cy: node.cy, hw: (node.w ?? 76) / 2, hh: (node.h ?? 28) / 2 }
    case 'dot':
      return { cx: node.cx, cy: node.cy, hw: 0, hh: 0 }
    case 'text': {
      const hw = node.size === 'lg' ? 16 : node.size === 'sm' ? 10 : 14
      const hh = node.size === 'lg' ? 12 : node.size === 'sm' ? 8 : 10
      return { cx: node.x, cy: node.y, hw, hh }
    }
    case 'brace':
      return { cx: node.x, cy: (node.y1 + node.y2) / 2, hw: 0, hh: Math.abs(node.y2 - node.y1) / 2 }
  }
}

function getAnchor(node: DiagramNode, side: AnchorSide, gap = 0, dx = 0, dy = 0): Point {
  const { cx, cy, hw, hh } = getNodeBounds(node)
  switch (side) {
    case 'top':
      return { x: cx + dx, y: cy - hh - gap + dy }
    case 'bottom':
      return { x: cx + dx, y: cy + hh + gap + dy }
    case 'left':
      return { x: cx - hw - gap + dx, y: cy + dy }
    case 'right':
      return { x: cx + hw + gap + dx, y: cy + dy }
    case 'center':
      return { x: cx + dx, y: cy + dy }
  }
}

function resolveEndpoint(ref: EndpointRef): Point {
  if ('x' in ref && 'y' in ref) {
    return ref
  }
  const target = nodeMap.value.get(ref.node)
  if (!target) {
    return { x: 0, y: 0 }
  }
  return getAnchor(target, ref.side, ref.gap ?? 0, ref.dx ?? 0, ref.dy ?? 0)
}

function buildEdgePath(edge: DiagramEdge): string {
  const start = resolveEndpoint(edge.from)
  const end = resolveEndpoint(edge.to)
  const pts = [start, ...(edge.via ?? []), end]
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
}

function getMarkerUrl(edge: DiagramEdge): string | undefined {
  if (edge.arrow === false) return undefined
  const tone: Tone = edge.tone ?? 'default'
  return `url(#${markerIds[tone]})`
}

interface RenderSpan {
  text: string
  italic?: boolean
  bold?: boolean
  sub?: boolean
  dy?: number
}

function toSpans(input: TextSegment[] | undefined, subDy = 4): RenderSpan[] {
  if (!input) return []
  const out: RenderSpan[] = []
  let pendingReset = 0
  for (const raw of input) {
    const seg = typeof raw === 'string' ? { text: raw } : raw
    out.push({
      text: seg.text,
      italic: seg.italic,
      bold: seg.bold,
      dy: pendingReset || undefined,
    })
    pendingReset = 0
    if (seg.sub) {
      out.push({ text: seg.sub, sub: true, dy: subDy })
      pendingReset = -subDy
    }
  }
  return out
}

function bracePath(x: number, y1: number, y2: number): string {
  const mid = (y1 + y2) / 2
  return `M ${x} ${y1} C ${x + 10} ${y1}, ${x + 6} ${mid}, ${x + 16} ${mid} C ${x + 6} ${mid}, ${x + 10} ${y2}, ${x} ${y2}`
}

const resolvedMaxWidth = computed(() => props.maxWidth || props.spec.maxWidth || `${props.spec.width}px`)
const viewBox = computed(() => `0 0 ${props.spec.width} ${props.spec.height}`)
</script>

<template>
  <figure class="crypto-diagram" :style="{ maxWidth: resolvedMaxWidth }">
    <svg
      :viewBox="viewBox"
      class="cd-svg"
      role="img"
      :aria-label="caption || spec.ariaLabel || 'Cryptography diagram'"
    >
      <defs>
        <marker
          :id="markerIds.default"
          viewBox="0 0 10 10"
          refX="8.8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          markerUnits="strokeWidth"
          orient="auto"
        >
          <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" class="cd-marker-default" />
        </marker>
        <marker
          :id="markerIds.accent"
          viewBox="0 0 10 10"
          refX="8.8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          markerUnits="strokeWidth"
          orient="auto"
        >
          <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" class="cd-marker-accent" />
        </marker>
        <marker
          :id="markerIds.warn"
          viewBox="0 0 10 10"
          refX="8.8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          markerUnits="strokeWidth"
          orient="auto"
        >
          <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" class="cd-marker-warn" />
        </marker>
      </defs>

      <!-- Layer 1: Backdrop groups -->
      <g v-for="(g, i) in spec.groups ?? []" :key="`g-${i}`">
        <ellipse
          v-if="g.shape === 'ellipse'"
          :cx="g.cx"
          :cy="g.cy"
          :rx="g.rx"
          :ry="g.ry"
          :class="['cd-group', `tone-${g.tone ?? 'default'}`]"
        />
        <rect
          v-else
          :x="g.x"
          :y="g.y"
          :width="g.w"
          :height="g.h"
          :rx="g.rx ?? 20"
          :class="['cd-group', `tone-${g.tone ?? 'default'}`]"
        />
        <text
          v-if="g.label"
          :x="g.shape === 'ellipse' ? g.cx : g.x + g.w / 2"
          :y="g.labelY ?? (g.shape === 'ellipse' ? g.cy - g.ry + 20 : g.y + 20)"
          text-anchor="middle"
          :class="['cd-group-label', `tone-${g.tone ?? 'default'}`]"
        >
          {{ g.label }}
        </text>
      </g>

      <!-- Layer 2: Wide flow ribbons -->
      <g v-for="(r, i) in spec.ribbons ?? []" :key="`r-${i}`">
        <path :d="r.d" :class="['cd-ribbon', `tone-${r.tone ?? 'default'}`]" />
        <text
          v-if="r.label && r.labelAt"
          :x="r.labelAt.x"
          :y="r.labelAt.y"
          text-anchor="middle"
          dominant-baseline="central"
          class="cd-ribbon-text"
        >
          <tspan
            v-for="(sp, si) in toSpans(r.label, 3)"
            :key="`rs-${si}`"
            :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
            :dy="sp.dy"
          >{{ sp.text }}</tspan>
        </text>
      </g>

      <!-- Layer 3: Edges / Arrows -->
      <g v-for="(e, i) in spec.edges ?? []" :key="`e-${i}`">
        <path
          :d="buildEdgePath(e)"
          fill="none"
          :stroke-dasharray="e.dashed ? '5 3.5' : undefined"
          :marker-end="getMarkerUrl(e)"
          :class="['cd-edge', `tone-${e.tone ?? 'default'}`]"
        />
        <text
          v-if="e.label && e.labelAt"
          :x="e.labelAt.x"
          :y="e.labelAt.y"
          :text-anchor="e.labelAlign ?? 'middle'"
          dominant-baseline="central"
          :class="['cd-edge-label', `tone-${e.tone ?? 'default'}`]"
        >
          <tspan
            v-for="(sp, si) in toSpans(e.label, 3)"
            :key="`es-${si}`"
            :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
            :dy="sp.dy"
          >{{ sp.text }}</tspan>
        </text>
      </g>

      <!-- Layer 4: Nodes -->
      <g v-for="n in spec.nodes" :key="n.id">
        <!-- Block node (e.g. F_k, PRF) -->
        <template v-if="n.kind === 'block'">
          <rect
            :x="n.cx - (n.w ?? 78) / 2"
            :y="n.cy - (n.h ?? 72) / 2"
            :width="n.w ?? 78"
            :height="n.h ?? 72"
            :rx="n.rx ?? 12"
            :class="['cd-block', `tone-${n.tone ?? 'default'}`]"
          />
          <text
            v-if="n.label"
            :x="n.cx"
            :y="n.keyIcon ? n.cy - (n.h ?? 72) / 2 + 27 : n.subLabel ? n.cy - 4 : n.cy"
            text-anchor="middle"
            dominant-baseline="central"
            :class="['cd-block-text', n.keyIcon ? 'is-titled' : '', `tone-${n.tone ?? 'default'}`]"
          >
            <tspan
              v-for="(sp, si) in toSpans(n.label, 6)"
              :key="`bl-${si}`"
              :class="{ 'cd-italic': sp.italic || (sp.sub && sp.text.length === 1 && /[a-zA-Z]/.test(sp.text)), 'cd-bold': sp.bold, 'cd-sub-lg': sp.sub }"
              :dy="sp.dy"
            >{{ sp.text }}</tspan>
          </text>
          <text
            v-if="n.subLabel"
            :x="n.cx"
            :y="n.cy + 14"
            text-anchor="middle"
            dominant-baseline="central"
            class="cd-text-sm"
          >
            <tspan
              v-for="(sp, si) in toSpans(n.subLabel, 3)"
              :key="`bs-${si}`"
              :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
              :dy="sp.dy"
            >{{ sp.text }}</tspan>
          </text>
          <!-- Optional minimalist key icon -->
          <g v-if="n.keyIcon" :transform="`translate(${n.cx - 48}, ${n.cy + 16})`" class="cd-key-icon">
            <circle cx="0" cy="0" r="13" fill="none" stroke-width="3" />
            <circle cx="-3" cy="0" r="3.8" class="cd-key-hole" stroke="none" />
            <line x1="13" y1="0" x2="82" y2="0" stroke-width="3.2" stroke-linecap="round" />
            <path d="M 60 0 L 60 12 L 68 12 L 68 6.5 L 74 6.5 L 74 12 L 81 12 L 81 0" fill="none" stroke-width="2.8" stroke-linejoin="round" />
          </g>
          <text
            v-if="n.keyIcon && n.keyLabel"
            :x="n.cx + 50"
            :y="n.cy + 16"
            dominant-baseline="central"
            class="cd-key-label cd-italic"
          >
            {{ n.keyLabel }}
          </text>
        </template>

        <!-- Labeled box -->
        <template v-else-if="n.kind === 'box'">
          <rect
            :x="n.cx - n.w / 2"
            :y="n.cy - n.h / 2"
            :width="n.w"
            :height="n.h"
            :rx="n.rx ?? 9"
            :class="['cd-box', `tone-${n.tone ?? 'default'}`]"
          />
          <text
            :x="n.cx"
            :y="n.cy"
            text-anchor="middle"
            dominant-baseline="central"
            :class="['cd-box-text', `tone-${n.tone ?? 'default'}`]"
          >
            <tspan
              v-for="(sp, si) in toSpans(n.label, 3.5)"
              :key="`bx-${si}`"
              :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
              :dy="sp.dy"
            >{{ sp.text }}</tspan>
          </text>
        </template>

        <!-- Compact pill badge -->
        <template v-else-if="n.kind === 'badge'">
          <rect
            :x="n.cx - (n.w ?? 42) / 2"
            :y="n.cy - (n.h ?? 28) / 2"
            :width="n.w ?? 42"
            :height="n.h ?? 28"
            :rx="n.rx ?? 6"
            :class="['cd-badge', `tone-${n.tone ?? 'accent'}`]"
          />
          <text
            :x="n.cx"
            :y="n.cy"
            text-anchor="middle"
            dominant-baseline="central"
            :class="['cd-badge-text', `tone-${n.tone ?? 'accent'}`]"
          >
            <tspan
              v-for="(sp, si) in toSpans(n.label, 3.5)"
              :key="`bg-${si}`"
              :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
              :dy="sp.dy"
            >{{ sp.text }}</tspan>
          </text>
        </template>

        <!-- XOR circle -->
        <template v-else-if="n.kind === 'xor'">
          <circle :cx="n.cx" :cy="n.cy" :r="n.r ?? 11" :class="['cd-xor', `tone-${n.tone ?? 'default'}`]" />
          <line :x1="n.cx - (n.r ?? 11)" :y1="n.cy" :x2="n.cx + (n.r ?? 11)" :y2="n.cy" :class="['cd-xor-line', `tone-${n.tone ?? 'default'}`]" />
          <line :x1="n.cx" :y1="n.cy - (n.r ?? 11)" :x2="n.cx" :y2="n.cy + (n.r ?? 11)" :class="['cd-xor-line', `tone-${n.tone ?? 'default'}`]" />
        </template>

        <!-- XOR pill -->
        <template v-else-if="n.kind === 'xor-pill'">
          <rect
            :x="n.cx - (n.w ?? 76) / 2"
            :y="n.cy - (n.h ?? 28) / 2"
            :width="n.w ?? 76"
            :height="n.h ?? 28"
            rx="14"
            :class="['cd-xor-pill', `tone-${n.tone ?? 'default'}`]"
          />
          <text
            :x="n.cx"
            :y="n.cy"
            text-anchor="middle"
            dominant-baseline="central"
            class="cd-box-text cd-bold"
          >
            {{ n.label ?? 'XOR' }}
          </text>
        </template>

        <!-- Standalone text / math label -->
        <template v-else-if="n.kind === 'text'">
          <text
            :x="n.x"
            :y="n.y"
            :text-anchor="n.align ?? 'middle'"
            dominant-baseline="central"
            :class="['cd-text', `size-${n.size ?? 'md'}`, `tone-${n.tone ?? 'default'}`]"
          >
            <tspan
              v-for="(sp, si) in toSpans(n.label, 4)"
              :key="`tx-${si}`"
              :class="{ 'cd-italic': sp.italic, 'cd-bold': sp.bold, 'cd-sub': sp.sub }"
              :dy="sp.dy"
            >{{ sp.text }}</tspan>
          </text>
        </template>

        <!-- Wire junction dot -->
        <circle
          v-else-if="n.kind === 'dot'"
          :cx="n.cx"
          :cy="n.cy"
          :r="n.r ?? 2.8"
          :class="['cd-dot', `tone-${n.tone ?? 'default'}`]"
        />

        <!-- Curly brace -->
        <path
          v-else-if="n.kind === 'brace'"
          :d="bracePath(n.x, n.y1, n.y2)"
          fill="none"
          :class="['cd-brace', `tone-${n.tone ?? 'default'}`]"
        />
      </g>
    </svg>

    <figcaption v-if="caption" class="cd-caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.crypto-diagram {
  --cd-halo: rgba(100, 116, 139, 0.08);
  --cd-halo-accent: rgba(79, 70, 229, 0.08);
  --cd-halo-warn: rgba(245, 158, 11, 0.08);

  --cd-bg: var(--vp-c-bg);
  --cd-surface: var(--vp-c-bg-soft);
  --cd-stroke: #5b6472;
  --cd-wire: #475569;
  --cd-text: var(--vp-c-text-1);
  --cd-muted: var(--vp-c-text-2);

  --cd-accent: #4f46e5;
  --cd-accent-bg: rgba(79, 70, 229, 0.1);
  --cd-accent-stroke: #6366f1;

  --cd-warn: #b45309;
  --cd-warn-bg: rgba(217, 119, 6, 0.12);
  --cd-warn-stroke: #d97706;

  --cd-ribbon: #64748b;
  --cd-ribbon-accent: #6366f1;
  --cd-ribbon-text: #ffffff;

  margin: 1.5rem auto;
  padding: 0.75rem 0.5rem 0.25rem;
  text-align: center;
}

:global(.dark .crypto-diagram) {
  --cd-halo: rgba(148, 163, 184, 0.1);
  --cd-halo-accent: rgba(129, 140, 248, 0.12);
  --cd-halo-warn: rgba(251, 191, 36, 0.09);

  --cd-stroke: #94a3b8;
  --cd-wire: #cbd5e1;

  --cd-accent: #a5b4fc;
  --cd-accent-bg: rgba(129, 140, 248, 0.16);
  --cd-accent-stroke: #818cf8;

  --cd-warn: #fbbf24;
  --cd-warn-bg: rgba(251, 191, 36, 0.14);
  --cd-warn-stroke: #f59e0b;

  --cd-ribbon: #475569;
  --cd-ribbon-accent: #4f46e5;
  --cd-ribbon-text: #f8fafc;
}

.cd-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--vp-font-family-base);
}

.cd-group.tone-default { fill: var(--cd-halo); }
.cd-group.tone-accent { fill: var(--cd-halo-accent); }
.cd-group.tone-warn { fill: var(--cd-halo-warn); }

.cd-group-label {
  font-size: 12px;
  font-weight: 600;
  fill: var(--cd-muted);
}
.cd-group-label.tone-accent { fill: var(--cd-accent); }
.cd-group-label.tone-warn { fill: var(--cd-warn); }

.cd-block {
  fill: var(--cd-surface);
  stroke: var(--cd-stroke);
  stroke-width: 2.2;
}
.cd-block.tone-accent {
  fill: var(--cd-accent-bg);
  stroke: var(--cd-accent-stroke);
}
.cd-block.tone-warn {
  fill: var(--cd-warn-bg);
  stroke: var(--cd-warn-stroke);
}

.cd-box {
  fill: var(--cd-surface);
  stroke: var(--cd-stroke);
  stroke-width: 1.5;
}
.cd-box.tone-accent {
  fill: var(--cd-accent-bg);
  stroke: var(--cd-accent-stroke);
  stroke-width: 1.6;
}
.cd-box.tone-warn {
  fill: var(--cd-warn-bg);
  stroke: var(--cd-warn-stroke);
  stroke-width: 1.6;
}

.cd-badge {
  fill: var(--cd-surface);
  stroke: var(--cd-stroke);
  stroke-width: 1.4;
}
.cd-badge.tone-accent {
  fill: var(--cd-accent-bg);
  stroke: var(--cd-accent-stroke);
}
.cd-badge.tone-warn {
  fill: var(--cd-warn-bg);
  stroke: var(--cd-warn-stroke);
}

.cd-xor,
.cd-xor-pill {
  fill: var(--cd-bg);
  stroke: var(--cd-wire);
  stroke-width: 1.5;
}
.cd-xor-line {
  stroke: var(--cd-wire);
  stroke-width: 1.3;
}
.cd-xor.tone-accent,
.cd-xor-line.tone-accent {
  stroke: var(--cd-accent-stroke);
}

.cd-edge {
  stroke: var(--cd-wire);
  stroke-width: 1.55;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.cd-edge.tone-accent { stroke: var(--cd-accent-stroke); }
.cd-edge.tone-warn { stroke: var(--cd-warn-stroke); }

.cd-marker-default { fill: var(--cd-wire); }
.cd-marker-accent { fill: var(--cd-accent-stroke); }
.cd-marker-warn { fill: var(--cd-warn-stroke); }

.cd-dot { fill: var(--cd-wire); }
.cd-dot.tone-accent { fill: var(--cd-accent-stroke); }
.cd-dot.tone-warn { fill: var(--cd-warn-stroke); }

.cd-ribbon { fill: var(--cd-ribbon); }
.cd-ribbon.tone-accent { fill: var(--cd-ribbon-accent); }
.cd-ribbon-text {
  fill: var(--cd-ribbon-text);
  font-size: 11.5px;
  font-weight: 600;
}

.cd-key-icon { stroke: var(--cd-accent-stroke); }
.cd-key-hole { fill: var(--cd-accent-stroke); }
.cd-key-label {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 15px;
  font-weight: 600;
  fill: var(--cd-accent);
}

.cd-brace {
  stroke: var(--cd-muted);
  stroke-width: 1.6;
}

.cd-block-text {
  fill: var(--cd-text);
  font-size: 23px;
}
.cd-block-text.is-titled {
  font-size: 13.5px;
  font-weight: 600;
}
.cd-box-text {
  fill: var(--cd-text);
  font-size: 13.5px;
  font-weight: 500;
}
.cd-badge-text {
  font-size: 14.5px;
  font-weight: 600;
  fill: var(--cd-text);
}
.cd-badge-text.tone-accent { fill: var(--cd-accent); }
.cd-badge-text.tone-warn { fill: var(--cd-warn); }

.cd-text {
  fill: var(--cd-text);
}
.cd-text.size-sm {
  font-size: 12.5px;
  fill: var(--cd-muted);
}
.cd-text.size-md { font-size: 15.5px; }
.cd-text.size-lg { font-size: 18px; }
.cd-text.tone-accent {
  fill: var(--cd-accent);
  font-weight: 600;
}
.cd-text.tone-warn {
  fill: var(--cd-warn);
  font-weight: 600;
}
.cd-text-sm {
  font-size: 12px;
  fill: var(--cd-muted);
}
.cd-edge-label {
  font-size: 12.5px;
  fill: var(--cd-muted);
}
.cd-edge-label.tone-accent { fill: var(--cd-accent); }
.cd-edge-label.tone-warn { fill: var(--cd-warn); }

.cd-italic {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
}
.cd-bold { font-weight: 600; }
.cd-sub {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 11px;
  font-style: normal;
}
.cd-sub-lg {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 14px;
}

.cd-caption {
  margin-top: 8px;
  font-size: 0.85em;
  color: var(--vp-c-text-2);
  line-height: 1.4;
}
</style>
