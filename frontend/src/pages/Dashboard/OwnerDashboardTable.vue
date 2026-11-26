<template>
  <section class="owner-table" :aria-label="title">
    <header>
      <div>
        <h2>{{ title }}</h2>
        <p v-if="description">{{ description }}</p>
      </div>
      <button
        v-if="rows.length && exportable"
        class="table-button"
        @click="download"
      >
        Export CSV
      </button>
    </header>
    <p v-if="!rows.length" class="empty">{{ emptyText }}</p>
    <div v-else class="table-scroll" tabindex="0" :aria-label="`${title} data`">
      <table>
        <thead>
          <tr>
            <th
              v-for="c in columns"
              :key="c.key"
              :class="{ numeric: c.number }"
            >
              {{ c.label }}
            </th>
            <th v-if="reviewable">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, index) in visibleRows" :key="index">
            <td
              v-for="c in columns"
              :key="c.key"
              :class="{ numeric: c.number }"
            >
              <a
                v-if="c.link && r[c.key]"
                :href="link(r, c)"
                target="_blank"
                rel="noopener"
                >{{ display(r[c.key], c) }}</a
              ><span v-else>{{ display(r[c.key], c) }}</span>
            </td>
            <td v-if="reviewable">
              <button
                v-if="r.doctype === 'Books Pos Closing Shift'"
                class="table-button"
                @click="$emit('review', r)"
              >
                Review</button
              ><span v-else>Close through POS</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <footer v-if="rows.length">
      <span
        >{{ Math.min(limit, rows.length) }} of {{ rows.length }} records</span
      ><button
        v-if="limit < rows.length"
        class="table-button"
        @click="limit += 25"
      >
        Show more
      </button>
    </footer>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { toSchemaName } from 'src/frappe/registry';
export interface OwnerColumn {
  key: string;
  label: string;
  number?: boolean;
  money?: boolean;
  link?: string;
}
const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    rows: Record<string, any>[];
    columns: OwnerColumn[];
    emptyText?: string;
    reviewable?: boolean;
    exportable?: boolean;
  }>(),
  {
    emptyText: 'No records need attention.',
    description: '',
    reviewable: false,
    exportable: true,
  }
);
defineEmits<{ review: [row: Record<string, any>] }>();
const limit = ref(10);
watch(
  () => props.rows,
  () => {
    limit.value = 10;
  }
);
const visibleRows = computed(() => props.rows.slice(0, limit.value));
function display(value: any, c: OwnerColumn) {
  if (value === null || value === undefined || value === '') return '—';
  if (c.number)
    return new Intl.NumberFormat('en-ET', {
      minimumFractionDigits: c.money ? 2 : 0,
      maximumFractionDigits: c.money ? 2 : 3,
    }).format(Number(value));
  return String(value);
}
function link(r: Record<string, any>, c: OwnerColumn) {
  const dt = c.link === '$doctype' ? r.doctype : c.link!;
  const schema = toSchemaName(dt);
  return schema
    ? `/books/edit/${encodeURIComponent(schema)}/${encodeURIComponent(r[c.key])}`
    : `/desk/${dt.toLowerCase().replaceAll(' ', '-')}/${encodeURIComponent(r[c.key])}`;
}
function download() {
  const escape = (value: any) => {
    let text = value == null ? '' : String(value);
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text))
      text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const csv = [
    props.columns.map((c) => escape(c.label)).join(','),
    ...props.rows.map((r) =>
      props.columns.map((c) => escape(r[c.key])).join(',')
    ),
  ].join('\r\n');
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = `${props.title.replaceAll(' ', '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>
<style scoped>
.owner-table {
  border: 1px solid var(--owner-border, #dce5e5);
  border-radius: 12px;
  background: var(--owner-surface, #fff);
  overflow: hidden;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 16px;
  padding: 18px 20px;
}
h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}
p {
  margin: 5px 0 0;
  font-size: 12px;
  color: var(--owner-muted, #5a6b70);
  max-width: 850px;
  line-height: 1.5;
}
.table-scroll {
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
th {
  text-align: left;
  background: var(--owner-soft, #f0f5f5);
  font-size: 11px;
  font-weight: 650;
  color: var(--owner-muted, #5a6b70);
}
th,
td {
  padding: 11px 15px;
  border-bottom: 1px solid var(--owner-border, #dce5e5);
  vertical-align: top;
  min-width: 90px;
}
td:first-child {
  min-width: 190px;
}
.numeric {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
a {
  color: var(--owner-link, #176c76);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.table-button {
  white-space: nowrap;
  border: 1px solid var(--owner-border, #dce5e5);
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12px;
  background: var(--owner-surface, #fff);
}
button:focus-visible,
a:focus-visible {
  outline: 2px solid #18838c;
  outline-offset: 3px;
}
footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  font-size: 12px;
  color: var(--owner-muted, #5a6b70);
}
.empty {
  padding: 14px 20px 28px;
}
</style>
