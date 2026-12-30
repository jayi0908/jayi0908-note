export type Tone = 'default' | 'accent' | 'warn'
export type AnchorSide = 'top' | 'bottom' | 'left' | 'right' | 'center'

export interface Point {
  x: number
  y: number
}

export type TextSegment =
  | string
  | {
      text: string
      italic?: boolean
      sub?: string
      bold?: boolean
      tone?: Tone
    }

export type DiagramGroup =
  | {
      shape: 'ellipse'
      cx: number
      cy: number
      rx: number
      ry: number
      tone?: Tone
      label?: string
      labelY?: number
    }
  | {
      shape: 'rect'
      x: number
      y: number
      w: number
      h: number
      rx?: number
      tone?: Tone
      label?: string
      labelY?: number
    }

export interface BlockNode {
  id: string
  kind: 'block'
  cx: number
  cy: number
  w?: number
  h?: number
  rx?: number
  label?: TextSegment[]
  subLabel?: TextSegment[]
  tone?: Tone
  keyIcon?: boolean
  keyLabel?: string
}

export interface BoxNode {
  id: string
  kind: 'box'
  cx: number
  cy: number
  w: number
  h: number
  rx?: number
  label: TextSegment[]
  tone?: Tone
}

export interface BadgeNode {
  id: string
  kind: 'badge'
  cx: number
  cy: number
  w?: number
  h?: number
  rx?: number
  label: TextSegment[]
  tone?: Tone
}

export interface XorNode {
  id: string
  kind: 'xor'
  cx: number
  cy: number
  r?: number
  tone?: Tone
}

export interface XorPillNode {
  id: string
  kind: 'xor-pill'
  cx: number
  cy: number
  w?: number
  h?: number
  label?: string
  tone?: Tone
}

export interface TextNode {
  id: string
  kind: 'text'
  x: number
  y: number
  label: TextSegment[]
  align?: 'start' | 'middle' | 'end'
  size?: 'sm' | 'md' | 'lg'
  tone?: Tone
}

export interface DotNode {
  id: string
  kind: 'dot'
  cx: number
  cy: number
  r?: number
  tone?: Tone
}

export interface BraceNode {
  id: string
  kind: 'brace'
  x: number
  y1: number
  y2: number
  tone?: Tone
}

export type DiagramNode =
  | BlockNode
  | BoxNode
  | BadgeNode
  | XorNode
  | XorPillNode
  | TextNode
  | DotNode
  | BraceNode

export type EndpointRef =
  | Point
  | {
      node: string
      side: AnchorSide
      gap?: number
      dx?: number
      dy?: number
    }

export interface DiagramEdge {
  from: EndpointRef
  to: EndpointRef
  via?: Point[]
  arrow?: boolean
  dashed?: boolean
  tone?: Tone
  label?: TextSegment[]
  labelAt?: Point
  labelAlign?: 'start' | 'middle' | 'end'
}

export interface DiagramRibbon {
  d: string
  tone?: Tone
  label?: TextSegment[]
  labelAt?: Point
}

export interface DiagramSpec {
  width: number
  height: number
  maxWidth?: string
  ariaLabel?: string
  groups?: DiagramGroup[]
  ribbons?: DiagramRibbon[]
  edges?: DiagramEdge[]
  nodes: DiagramNode[]
}

/** Small helper for italic math variables with optional subscript */
export function mvar(text: string, sub?: string, tone?: Tone): TextSegment {
  return { text, italic: true, sub, tone }
}
