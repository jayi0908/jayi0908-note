<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { data as updatesData } from '../updates.data'

const props = withDefaults(
  defineProps<{
    prefix: string
    includeIndex?: boolean
    showDate?: boolean
  }>(),
  {
    includeIndex: false,
    showDate: true,
  }
)

const items = computed(() => {
  const norm = props.prefix.endsWith('/') ? props.prefix : props.prefix + '/'
  return updatesData.notes
    .filter((n) => n.url.startsWith(norm) && n.url !== norm)
    .filter((n) => (props.includeIndex ? true : !n.isIndex))
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order
      return a.relPath.localeCompare(b.relPath, 'zh-CN', { numeric: true })
    })
})

const formatDate = (ts: number | null) => {
  if (!ts) return ''
  return new Date(ts).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}
</script>

<template>
  <ul class="series-index-list">
    <li v-for="item in items" :key="item.url" class="series-index-item">
      <div class="series-index-main">
        <a :href="withBase(item.url)">{{ item.title }}</a>
        <StatusBadge :status="item.status" />
        <span v-if="item.todoCount > 0" class="todo-pill">TODO ×{{ item.todoCount }}</span>
      </div>
      <span v-if="showDate && item.lastUpdated" class="series-index-date">
        {{ formatDate(item.lastUpdated) }}
      </span>
    </li>
  </ul>
</template>

<style scoped>
.series-index-list {
  list-style: none;
  padding-left: 0;
  margin: 16px 0;
  border-top: 1px solid var(--vp-c-divider);
}
.series-index-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--vp-c-divider);
  margin: 0 !important;
}
.series-index-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.series-index-date {
  font-size: 12px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
  white-space: nowrap;
}
.todo-pill {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 6px;
  color: var(--vp-c-danger-1);
  background: var(--vp-c-danger-soft);
}
</style>
