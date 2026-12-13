<template>
  <main class="staff-page">
    <div class="staff-content">
      <header class="staff-header">
        <div>
          <h1>{{ role }} dashboard</h1>
          <p>{{ configuration.subtitle }}</p>
          <p v-if="data?.location" class="scope">
            {{ data.location }} · {{ data.today }}
          </p>
        </div>
        <button class="primary" type="button" :disabled="loading" @click="load">
          {{ loading ? 'Refreshing…' : 'Refresh' }}
        </button>
      </header>
      <nav class="shortcuts" aria-label="Workspace shortcuts">
        <a v-for="a in configuration.links" :key="a.path" :href="a.path"
          >{{ a.label }} <span aria-hidden="true">↗</span></a
        >
      </nav>
      <p v-if="error" role="alert" class="message">{{ error }}</p>
      <p v-else-if="!data" role="status" class="message">
        Loading your dashboard…
      </p>
      <template v-else>
        <div class="metrics" aria-label="Summary">
          <component
            :is="c.table ? 'button' : 'div'"
            v-for="c in configuration.cards"
            :key="c.key"
            class="tile"
            @click="c.table && open(c.table)"
          >
            <span
              >{{ c.title }}
              <span v-if="c.table" aria-hidden="true">↗</span></span
            ><strong>{{ display(c.key, c.money) }}</strong
            ><small>{{ c.note }}</small>
          </component>
        </div>
        <div v-if="selectedSection" ref="details" class="selected">
          <button class="link-button" @click="selected = ''">
            Close details ✕
          </button>
          <OwnerDashboardTable
            v-bind="selectedSection"
            :rows="rows(selected)"
            :exportable="role === 'Accountant'"
          />
        </div>
        <section class="staff-chart" aria-label="Dashboard chart">
          <h2>{{ chartTitle }}</h2>
          <div class="plot">
            <LineChart
              v-if="role === 'Accountant'"
              :data="data.trend"
              x="date"
              :y="['sales', 'collections']"
              :series-config="{
                sales: { label: 'Net sales' },
                collections: { label: 'Collections' },
              }"
              :x-axis="{ type: 'category', format: shortDate }"
              :y-axis="{ format: compact }"
            />
            <BarChart
              v-else-if="role === 'Pharmacist' || role === 'Salesperson'"
              :data="data.trend"
              x="bucket"
              y="batches"
              :x-axis="{ type: 'category' }"
              :series-config="{ batches: { label: 'Remaining batches' } }"
            />
            <BarChart
              v-else
              :data="data.trend"
              x="method"
              y="collected"
              :x-axis="{ type: 'category' }"
              :y-axis="{ format: compact }"
              :series-config="{ collected: { label: 'Collected' } }"
              ><template #empty
                >Open a shift and collect a payment to see the
                breakdown.</template
              ></BarChart
            >
          </div>
        </section>
        <OwnerDashboardTable
          v-for="section in configuration.sections"
          :key="section.key"
          :title="section.title"
          :columns="section.columns"
          :empty-text="section.emptyText"
          :rows="rows(section.key)"
          :exportable="role === 'Accountant'"
        />
      </template>
    </div>
  </main>
</template>
<script setup lang="ts">
import { computed, nextTick, onActivated, onMounted, ref } from 'vue';
import { BarChart, LineChart } from 'frappe-ui/charts';
import { call } from 'src/web/api';
import OwnerDashboardTable from './OwnerDashboardTable.vue';
import { type StaffRole, type Row, workspaces } from './staffWorkspace';
const props = defineProps<{ role: StaffRole }>();
const configuration = computed(() => workspaces[props.role === 'Salesperson' ? 'Pharmacist' : props.role]);
interface Dashboard {
  role: StaffRole;
  location?: string;
  today: string;
  currency: string;
  summary: Row;
  details: Record<string, Row[]>;
  trend: Row[];
}
const data = ref<Dashboard>(),
  loading = ref(false),
  error = ref(''),
  selected = ref(''),
  details = ref<HTMLElement>();
const chartTitle = computed(
  () =>
    ({
      Accountant: 'Daily net sales and collections · last 30 days',
      Pharmacist: 'Batch exposure at your branch',
      Salesperson: 'Batch exposure at your branch',
      Cashier: 'Collections by payment method · current shift',
    })[props.role]
);
const selectedSection = computed(() => {
  const key = selected.value;
  const section = configuration.value.sections.find(
    (s) =>
      s.key ===
      ({ near: 'expiry', hold: 'expiry', missing_receipts: 'withholding' }[
        key
      ] || key)
  );
  if (!section) return undefined;
  return {
    ...section,
    title:
      {
        near: 'Batches expiring within 90 days',
        hold: 'Batches to hold',
        missing_receipts: 'Missing official withholding receipts',
      }[key] || section.title,
  };
});
function rows(key: string) {
  const items = data.value?.details;
  if (!items) return [];
  if (key === 'near')
    return items.expiry.filter((r) => r.days !== null && Number(r.days) >= 0);
  if (key === 'hold')
    return items.expiry.filter(
      (r) => r.state === 'Undated' || r.state === 'Expired'
    );
  if (key === 'missing_receipts')
    return items.withholding.filter((r) => !r.receipt || !r.receipt_date);
  return items[key] || [];
}
const compact = (value: number) =>
  new Intl.NumberFormat('en-ET', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
const shortDate = (value: string | number | Date) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
function display(key: string, money?: boolean) {
  const value = data.value?.summary[key];
  if (key === 'open_shift') return value ? 'Open' : 'Closed';
  if (value == null) return '—';
  if (!money) return String(value);
  return `${data.value?.currency || 'ETB'} ${Number(value).toLocaleString('en-ET', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
async function open(key: string) {
  selected.value = key;
  await nextTick();
  details.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function load() {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    data.value = await call<Dashboard>(
      window.frappe.boot?.books_staff_dashboard || 'pharmacy_customizations.staff_dashboard.get_workspace'
    );
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);
onActivated(load);
</script>
<style scoped>
.staff-page {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: #f4f8f8;
  color: #193b43;
  --owner-surface: #fff;
  --owner-soft: #f1f6f6;
  --owner-border: #dce5e5;
  --owner-muted: #586d73;
  --owner-link: #176c76;
}
.staff-content {
  max-width: 1360px;
  margin: auto;
  padding: 26px 28px 42px;
  display: grid;
  gap: 18px;
}
.staff-header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 14px;
}
h1 {
  font-size: 26px;
  font-weight: 650;
  margin: 0 0 8px;
}
.staff-header p {
  font-size: 13px;
  color: var(--owner-muted);
  margin: 0 0 5px;
}
.staff-header .scope {
  font-weight: 650;
  color: var(--owner-link);
}
.primary {
  border-radius: 8px;
  background: #1d5862;
  color: #fff;
  padding: 9px 14px;
  font-size: 12px;
  font-weight: 600;
}
.primary:disabled {
  opacity: 0.55;
}
.shortcuts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.shortcuts a {
  background: var(--owner-surface);
  border: 1px solid var(--owner-border);
  border-radius: 7px;
  padding: 8px 11px;
  color: var(--owner-link);
  font-size: 12px;
  text-decoration: none;
}
.shortcuts a:hover {
  text-decoration: underline;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.tile,
.staff-chart {
  min-width: 0;
  background: var(--owner-surface);
  border: 1px solid var(--owner-border);
  border-radius: 12px;
  padding: 16px;
  text-align: left;
}
.tile {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.tile span,
.tile small,
.message {
  color: var(--owner-muted);
  font-size: 12px;
}
.tile strong {
  font-size: 22px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.tile small {
  line-height: 1.45;
}
.tile:is(button):hover {
  border-color: #45949c;
}
a:focus-visible,
button:focus-visible {
  outline: 2px solid #24858d;
  outline-offset: 3px;
}
.staff-chart h2 {
  font-size: 16px;
  font-weight: 650;
  margin: 0 0 10px;
}
.plot {
  height: 245px;
}
.selected {
  background: var(--owner-soft);
  border: 1px solid #81aeb2;
  border-radius: 12px;
  padding: 12px;
  scroll-margin: 10px;
}
.link-button {
  color: var(--owner-link);
  font-size: 12px;
  margin-bottom: 8px;
}
:global(.dark) .staff-page {
  background: #142125;
  color: #e1eff0;
  --owner-surface: #1c292d;
  --owner-soft: #25373c;
  --owner-border: #3b5056;
  --owner-muted: #b4c5cb;
  --owner-link: #84d0d4;
}
@media (max-width: 1100px) {
  .metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 720px) {
  .staff-page {
    overflow: visible;
  }
  .staff-content {
    padding: 18px 12px 28px;
    gap: 14px;
  }
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }
  .tile {
    padding: 12px;
  }
  .tile strong {
    font-size: 19px;
  }
  h1 {
    font-size: 22px;
  }
  .plot {
    height: 230px;
  }
}
</style>
