<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: 'done' | 'wip' | 'draft' | 'planned'
}>()

const meta = computed(() => {
  switch (props.status) {
    case 'done':
      return { label: '已完成', cls: 'is-done' }
    case 'wip':
      return { label: '填坑中', cls: 'is-wip' }
    case 'draft':
      return { label: '草稿', cls: 'is-draft' }
    case 'planned':
    default:
      return { label: '待填坑', cls: 'is-planned' }
  }
})
</script>

<template>
  <span class="status-badge" :class="meta.cls">{{ meta.label }}</span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 1.5;
  font-weight: 500;
  white-space: nowrap;
  vertical-align: middle;
  border: 1px solid transparent;
}
.is-done {
  color: #15803d;
  background: rgba(34, 197, 94, 0.12);
  border-color: rgba(34, 197, 94, 0.28);
}
.is-wip {
  color: #b45309;
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.32);
}
.is-draft {
  color: #4f46e5;
  background: rgba(99, 102, 241, 0.12);
  border-color: rgba(99, 102, 241, 0.28);
}
.is-planned {
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
  border-color: var(--vp-c-divider);
}
:global(.dark .status-badge.is-done) {
  color: #4ade80;
}
:global(.dark .status-badge.is-wip) {
  color: #fbbf24;
}
:global(.dark .status-badge.is-draft) {
  color: #a5b4fc;
}
</style>
