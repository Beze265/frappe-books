<template>
  <div class="owner-shell">
    <div class="owner-scroll">
      <main>
        <header class="owner-heading">
          <div>
            <p class="eyebrow">{{ dashboardLabel }}</p>
            <h1>Owner dashboard</h1>
            <p>
              Sales performance, stock at risk and decisions waiting for you.
            </p>
          </div>
          <button class="primary-button" :disabled="loading" @click="load">
            {{ loading ? 'Refreshing…' : 'Refresh' }}
          </button>
        </header>
        <nav class="owner-shortcuts" aria-label="Workspace shortcuts">
          <a href="/books/list/PurchaseInvoice">Purchase Invoices ↗</a>
          <a href="/books/list/Payment">Payments ↗</a>
          <a href="/desk/pharmacy-branch-transfer">Branch Transfers ↗</a>
          <a href="/books/report/StockBalance">Stock Balance ↗</a>
          <a href="/books/report/ProfitAndLoss">Profit and Loss ↗</a>
          <a href="/books/report/PharmacyMonthlyVAT">Monthly VAT ↗</a>
        </nav>
        <form class="filters" @submit.prevent="load">
          <label
            >Store / branch<select v-model="filters.location">
              <option value="">All locations</option>
              <option v-for="l in data?.options.locations || []" :key="l">
                {{ l }}
              </option>
            </select></label
          >
          <label
            >Sales period<select v-model="preset" @change="setPreset">
              <option>Last 30 days</option>
              <option>Today</option>
              <option>This week</option>
              <option>Ethiopian month</option>
              <option>Custom dates</option>
            </select></label
          >
          <template v-if="preset === 'Ethiopian month'"
            ><label
              >Ethiopian year<input
                v-model="filters.ethiopian_year"
                type="number"
                min="1"
                max="9990"
                required /></label
            ><label
              >Transaction month<select v-model="filters.ethiopian_month">
                <option
                  v-for="(m, i) in data?.options.months || []"
                  :key="m"
                  :value="i + 1"
                >
                  {{ m }}
                </option>
              </select></label
            ></template
          >
          <template v-else
            ><label
              >From<input
                v-model="filters.from_date"
                type="date"
                :max="data?.today"
                required
                @change="preset = 'Custom dates'" /></label
            ><label
              >To<input
                v-model="filters.to_date"
                type="date"
                :max="data?.today"
                required
                @change="preset = 'Custom dates'" /></label
          ></template>
          <label
            >Item category<select v-model="filters.item_group">
              <option value="">All categories</option>
              <option v-for="g in data?.options.item_groups || []" :key="g">
                {{ g }}
              </option>
            </select></label
          >
          <label
            >VAT treatment<select v-model="filters.classification">
              <option>All</option>
              <option>VAT-Exempt</option>
              <option>VAT-Applicable</option>
              <option>Unclassified</option>
            </select></label
          >
          <label
            >Sales channel<select v-model="filters.channel">
              <option>All</option>
              <option>POS</option>
              <option>Non-POS</option>
            </select></label
          >
          <button class="apply-button" :disabled="loading">
            Apply filters
          </button>
        </form>
        <div v-if="error" role="alert" class="error-panel">
          {{ error }} <button @click="load">Retry</button>
        </div>
        <p v-if="loading && !data" role="status">
          Loading your operations dashboard…
        </p>
        <template v-if="data && !error">
          <div class="scope-note">
            <span
              >Updated {{ data.generated_at }} · Stock and action lists are live
              as of {{ data.today }}.</span
            ><span
              >Sales channel applies to sales and costs. Approvals are
              company-wide; cash exceptions follow the branch filter.</span
            >
          </div>
          <section class="cards" aria-label="Owner summary">
            <button
              v-for="card in cards"
              :key="card.key"
              class="metric-card"
              :class="{ attention: card.attention }"
              @click="openDetails(card.key)"
            >
              <span class="metric-label"
                >{{ card.label }} <span aria-hidden="true">↗</span></span
              ><strong>{{ card.value }}</strong
              ><span class="metric-note">{{ card.note }}</span>
            </button>
          </section>
          <section
            v-if="detailKey"
            class="detail-panel"
            aria-label="Selected summary details"
          >
            <button class="close-detail" @click="detailKey = ''">
              Close details ✕
            </button>
            <OwnerDashboardTable
              v-for="panel in detailPanels"
              :key="panel.title"
              v-bind="panel"
              @review="startReview"
            />
          </section>
          <section class="charts" aria-label="Sales and expiry graphs">
            <div class="chart-panel">
              <div class="chart-top">
                <div>
                  <h2>Daily net sales</h2>
                  <p>
                    {{ data.filters.from_date }} to {{ data.filters.to_date }} ·
                    {{ data.currency }}, excluding VAT and net of returns
                  </p>
                </div>
                <button @click="openDetails('sales')">View data ↗</button>
              </div>
              <div class="chart">
                <LineChart
                  :data="data.sales_locations.length ? data.daily_sales : []"
                  x="date"
                  :y="
                    data.sales_locations.length
                      ? data.sales_locations
                      : ['Total']
                  "
                  :y-axis="{ format: compact }"
                  :x-axis="{ type: 'category', format: shortDate }"
                  :series-config="salesSeries"
                  palette="sequential"
                />
              </div>
              <div class="chart-footer">
                <span
                  >Selected-period net sales
                  <strong>{{ money(data.summary.period_sales) }}</strong></span
                ><button @click="openDetails('collections')">
                  Money collected, incl. VAT
                  <strong>{{ money(data.summary.period_collections) }}</strong>
                  ↗
                </button>
              </div>
            </div>
            <div class="chart-panel">
              <div class="chart-top">
                <div>
                  <h2>Expiry exposure by location</h2>
                  <p>
                    Remaining stock at cost · {{ data.currency }} · Quarantine
                    included; transit excluded
                  </p>
                </div>
                <button @click="openDetails('expiry')">View batches ↗</button>
              </div>
              <div class="chart">
                <BarChart
                  :data="data.expiry_exposure"
                  x="location"
                  :stacked="true"
                  :y="expiryKeys"
                  :series-config="expirySeries"
                  :y-axis="{ format: compact }"
                />
              </div>
              <div class="chart-footer">
                <label style="display: inline; min-width: 0; flex: none"
                  ><input
                    v-model="showLater"
                    type="checkbox"
                    style="width: auto; height: auto"
                  />
                  Include over 90 days</label
                ><span
                  >Expired
                  <strong>{{ money(data.summary.expired_value) }}</strong></span
                ><span
                  >Undated
                  <strong>{{ money(data.summary.undated_value) }}</strong></span
                >
              </div>
            </div>
          </section>
          <div class="section-heading">
            <h2>Stock and cash actions</h2>
            <a href="/books/report/StockBalance" target="_blank" rel="noopener"
              >Open Stock Balance ↗</a
            >
          </div>
          <OwnerDashboardTable
            :title="'Batches needing attention'"
            :description="'Expired, undated and next-90-day batches. Check the store type before deciding to transfer, return or quarantine.'"
            :rows="data.details.expiry"
            :columns="expiryColumns"
            empty-text="No expired, undated or next-90-day batches have remaining stock in this selection."
          />
          <OwnerDashboardTable
            title="Replenishment opportunities"
            :description="`${data.summary.configured_levels} location-specific minimums configured. Admin: open an Item and set minimum and target quantities. Quantities are in each item’s stock unit; Central Store availability excludes expired, undated, quarantine and transit stock.`"
            :rows="data.details.replenishment"
            :columns="replenishmentColumns"
            empty-text="No configured stock levels are breached. Set minimum and target quantities on Items to monitor more locations."
          />
          <OwnerDashboardTable
            title="Transfers awaiting receipt"
            description="Outstanding quantities remain in transit until the receiving branch confirms receipt. Quantities from different units are kept on separate rows."
            :rows="data.details.transfers"
            :columns="transferColumns"
            empty-text="No dispatched transfers are waiting for receipt in this selection."
          />
          <OwnerDashboardTable
            title="Cash and shift exceptions"
            description="Submitted closing differences remain here until the Admin records a review. The difference shows total absolute variance across cash methods. A review records a decision; accounting corrections use the normal approval process."
            :rows="data.details.cash"
            :columns="cashColumns"
            :reviewable="true"
            @review="startReview"
          />
          <details class="definitions">
            <summary>Definitions, calendar and financial reports</summary>
            <p>
              Today and week-to-date cards always use the current date. Weeks
              start on Monday; comparison is with the same elapsed days in the
              previous week. The gross profit card uses the selected sales
              period.
            </p>
            <p>
              Gross profit is net sales less stock costs posted on shipment
              dates. Stock valuation includes allocated landed costs. Shipment
              timing can differ from invoice timing. Manual COGS adjustments are
              included in All locations with no category, VAT or channel filter;
              filtered costs are stock-shipment costs. VAT cost filters use the
              current item classification.
            </p>
            <p>
              Stock is live. The expiry day is included in 0–30 days; the next
              bands are 31–60 and 61–90. Sellable stock excludes expired,
              missing-expiry, quarantine and transit stock. The expiry chart’s
              expired value includes quarantine. These categories can overlap
              and should not be added together.
            </p>
            <p>
              Collections are submitted sales payments less refunds, including
              VAT, by payment date. Credit invoices may be collected later.
              Category and VAT filtered collections are allocated
              proportionately across invoice lines.
            </p>
            <p>
              {{ data.ethiopian_period.label }}:
              {{ data.ethiopian_period.start }} to
              {{ data.ethiopian_period.end }}. Report/pay month:
              {{ data.ethiopian_period.reporting_period }}. Nehase includes the
              final five or six calendar days; the selector has twelve months.
            </p>
            <nav>
              <a
                href="/books/report/ProfitAndLoss"
                target="_blank"
                rel="noopener"
                >Profit and Loss ↗</a
              ><a
                href="/books/report/TrialBalance"
                target="_blank"
                rel="noopener"
                >Trial Balance ↗</a
              ><a
                href="/books/report/StockLedger"
                target="_blank"
                rel="noopener"
                >Stock Ledger ↗</a
              ><a
                href="/desk/query-report/Pharmacy%20Monthly%20VAT"
                target="_blank"
                rel="noopener"
                >Monthly VAT ↗</a
              >
            </nav>
          </details>
        </template>
        <div
          v-if="reviewRow"
          class="review-backdrop"
          @keydown.esc="reviewRow = null"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-title"
            class="review-dialog"
          >
            <h2 id="review-title">Review {{ reviewRow.name }}</h2>
            <p>
              Record the explanation and agreed follow-up. Reviewing preserves
              the original cash count and accounting entries.
            </p>
            <label
              >Review note<textarea
                ref="reviewInput"
                v-model="reviewNote"
                rows="4"
                maxlength="2000"
              />
            </label>
            <p v-if="reviewError" role="alert">{{ reviewError }}</p>
            <div>
              <button :disabled="reviewing" @click="reviewRow = null">
                Cancel</button
              ><button
                class="primary-button"
                :disabled="reviewing || !reviewNote.trim()"
                @click="saveReview"
              >
                {{ reviewing ? 'Saving…' : 'Record review' }}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onActivated, onMounted, ref } from 'vue';
import { LineChart, BarChart } from 'frappe-ui/charts';
import { call } from 'src/web/api';
import OwnerDashboardTable, {
  type OwnerColumn,
} from './OwnerDashboardTable.vue';
type Row = Record<string, any>;
interface DashboardData {
  generated_at: string;
  today: string;
  currency: string;
  filters: Row;
  options: {
    locations: string[];
    item_groups: string[];
    months: string[];
    ethiopian_year: number;
    ethiopian_month: number;
  };
  summary: Record<string, number | null>;
  details: Record<string, Row[]>;
  sales_locations: string[];
  daily_sales: Row[];
  expiry_exposure: Row[];
  ethiopian_period: Row;
}
const data = ref<DashboardData | null>(null),
  loading = ref(false),
  error = ref('');
const filters = ref<Row>({
  location: '',
  item_group: '',
  classification: 'All',
  channel: 'All',
});
const preset = ref('Last 30 days'),
  detailKey = ref('');
const reviewRow = ref<Row | null>(null),
  reviewNote = ref(''),
  reviewError = ref(''),
  reviewing = ref(false),
  reviewInput = ref<HTMLTextAreaElement | null>(null);
const money = (value: any) =>
  `${data.value?.currency || 'ETB'} ${new Intl.NumberFormat('en-ET', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0))}`;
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
function comparison(current: any, previous: any, suffix: string) {
  return Number(previous) === 0
    ? `${suffix}: ${money(previous)}`
    : `${(((Number(current) - Number(previous)) / Math.abs(Number(previous))) * 100).toFixed(1)}% vs ${suffix}`;
}
const cards = computed(() => {
  const s = data.value!.summary;
  return [
    {
      key: 'today',
      label: 'Today’s net sales',
      value: money(s.today_sales),
      note: comparison(s.today_sales, s.yesterday_sales, 'yesterday'),
      attention: false,
    },
    {
      key: 'week',
      label: 'This week’s net sales',
      value: money(s.week_sales),
      note: comparison(s.week_sales, s.prior_week_sales, 'same days last week'),
      attention: false,
    },
    {
      key: 'profit',
      label: 'Gross profit',
      value: money(s.gross_profit),
      note: `Selected period · ${s.margin === null ? 'No margin at zero sales' : `${Number(s.margin).toFixed(1)}% margin`}`,
      attention: Number(s.gross_profit) < 0,
    },
    {
      key: 'stock',
      label: 'Sellable stock at cost',
      value: money(s.sellable_value),
      note: `Quarantine ${money(s.quarantine_value)} · Transit ${money(s.transit_value)}`,
      attention: false,
    },
    {
      key: 'expiry',
      label: 'Expiring within 90 days',
      value: money(s.expiry90_value),
      note: `${s.expiry90_batches} available batches · review earliest dates first`,
      attention: Number(s.expiry90_batches) > 0,
    },
    {
      key: 'replenishment',
      label: 'Stockout / low stock',
      value: `${s.stockout} / ${s.low_stock}`,
      note: `Item-location counts · ${s.configured_levels} minimums configured`,
      attention: Number(s.stockout) + Number(s.low_stock) > 0,
    },
    {
      key: 'approvals',
      label: 'Awaiting owner approval',
      value: String(s.approvals),
      note: 'Company-wide payments, customs, returns and dispatches',
      attention: Number(s.approvals) > 0,
    },
    {
      key: 'cash',
      label: 'Cash and shift exceptions',
      value: String(s.cash_exceptions),
      note: `${money(s.cash_difference)} variance · ${s.unclosed_shifts} unclosed shifts`,
      attention: Number(s.cash_exceptions) > 0,
    },
  ];
});
const showLater = ref(false);
const expiryKeys = computed(() => [
  'expired',
  'days30',
  'days60',
  'days90',
  ...(showLater.value ? ['later'] : []),
]);
const dashboardLabel = window.frappe.boot?.books_dashboard_label || 'PHARMACY OPERATIONS';
const expirySeries = {
  later: { label: 'Over 90 days', color: '#5c718b', stack: 'expiry' },
  expired: { label: 'Expired', color: '#bd4a42', stack: 'expiry' },
  days30: { label: '0–30 days', color: '#da873e', stack: 'expiry' },
  days60: { label: '31–60 days', color: '#c3a64a', stack: 'expiry' },
  days90: { label: '61–90 days', color: '#23858b', stack: 'expiry' },
};
const salesSeries = computed(() =>
  Object.fromEntries(
    (data.value?.sales_locations || []).map((l) => [
      l,
      { label: l, smooth: false },
    ])
  )
);
const col = (
  key: string,
  label: string,
  number = false,
  money = false,
  link?: string
): OwnerColumn => ({ key, label, number, money, link });
const salesColumns = [
  col('invoice', 'Invoice', false, false, 'Books Sales Invoice'),
  col('date', 'Date'),
  col('location', 'Branch'),
  col('item', 'Item', false, false, 'Books Item'),
  col('classification', 'VAT treatment'),
  col('channel', 'Channel'),
  col('quantity', 'Quantity', true),
  col('unit', 'Unit'),
  col('net', 'Net sales', true, true),
  col('vat', 'VAT', true, true),
  col('total', 'Total', true, true),
];
const expiryColumns = [
  col('item', 'Item', false, false, 'Books Item'),
  col('batch', 'Batch', false, false, 'Books Batch'),
  col('location', 'Location'),
  col('store_type', 'Store type'),
  col('expiry_date', 'Expiry date'),
  col('days', 'Days left', true),
  col('quantity', 'Remaining', true),
  col('unit', 'Unit'),
  col('value', 'Cost value', true, true),
  col('state', 'Condition'),
];
const replenishmentColumns = [
  col('item', 'Item', false, false, 'Books Item'),
  col('location', 'Branch'),
  col('quantity', 'Sellable qty', true),
  col('unit', 'Unit'),
  col('minimum', 'Minimum', true),
  col('target', 'Target', true),
  col('needed', 'Qty to target', true),
  col('central_available', 'Central available', true),
  col('sales_30_days', '30-day net sales qty', true),
  col('status', 'Status'),
];
const transferColumns = [
  col('transfer', 'Transfer', false, false, 'Pharmacy Branch Transfer'),
  col('source', 'Source'),
  col('destination', 'Destination'),
  col('dispatched', 'Dispatched'),
  col('days_in_transit', 'Days in transit', true),
  col('item', 'Item'),
  col('batch', 'Batch'),
  col('remaining', 'Outstanding', true),
  col('unit', 'Unit'),
  col('status', 'Status'),
];
const cashColumns = [
  col('name', 'Shift', false, false, '$doctype'),
  col('date', 'Date'),
  col('location', 'Branch'),
  col('cashier', 'Cashier'),
  col('status', 'Status'),
  col('expected', 'Expected', true, true),
  col('counted', 'Counted', true, true),
  col('difference', 'Absolute variance', true, true),
];
const detailPanels = computed(() => {
  const d = data.value!;
  const key = detailKey.value;
  const salesPanel = (title: string, rows: Row[]) => ({
    title,
    rows,
    columns: salesColumns,
    description: 'Submitted sales and returns, in company currency.',
  });
  if (['sales', 'today', 'week', 'profit'].includes(key)) {
    let rows = d.details.sales;
    if (key === 'today') rows = d.details.today_sales;
    if (key === 'week') rows = d.details.week_sales;
    const panels: any[] = [
      salesPanel(
        key === 'today'
          ? 'Today’s sales'
          : key === 'week'
            ? 'Week-to-date sales'
            : 'Selected-period sales',
        rows
      ),
    ];
    if (key === 'profit')
      panels.push({
        title: 'Posted cost of goods sold',
        rows: d.details.costs,
        columns: [
          col('date', 'Date'),
          col('shipment', 'Shipment / voucher'),
          col('item', 'Item'),
          col('location', 'Branch'),
          col('cost', 'Cost', true, true),
        ],
        description:
          'Costs use shipment dates. Manual adjustments appear only in company-wide unfiltered totals.',
      });
    return panels;
  }
  if (key === 'collections')
    return [
      {
        title: 'Sales collections and refunds',
        rows: d.details.collections,
        columns: [
          col('payment', 'Payment', false, false, 'Books Payment'),
          col('invoice', 'Invoice', false, false, 'Books Sales Invoice'),
          col('date', 'Payment date'),
          col('location', 'Branch'),
          col('method', 'Method'),
          col('amount', 'Collected / refunded', true, true),
        ],
        description:
          'Payments received less refunds, including VAT. Filtered item categories and VAT treatments use proportional allocation.',
      },
    ];
  if (key === 'stock')
    return [
      {
        title: 'Stock by item, location and batch',
        rows: d.details.stock,
        columns: expiryColumns,
        description:
          'All remaining stock, including quarantine, transit and stock that cannot be dispensed.',
      },
    ];
  if (key === 'expiry')
    return [
      {
        title: 'Expiry details',
        rows: showLater.value
          ? d.details.stock
              .filter(
                (r) =>
                  r.days != null &&
                  Number(r.days) > 90 &&
                  Number(r.quantity) > 0 &&
                  r.store_type !== 'Transit'
              )
              .concat(d.details.expiry)
          : d.details.expiry,
        columns: expiryColumns,
        description:
          'Includes expired and undated batches alongside the next-90-day stock.',
      },
    ];
  if (key === 'replenishment')
    return [
      {
        title: 'Replenishment details',
        rows: d.details.replenishment,
        columns: replenishmentColumns,
      },
    ];
  if (key === 'cash')
    return [
      {
        title: 'Cash and shift details',
        rows: d.details.cash,
        columns: cashColumns,
        reviewable: true,
      },
    ];
  if (key === 'approvals')
    return [
      {
        title: 'Documents waiting for the owner',
        rows: d.details.approvals,
        columns: [
          col('name', 'Document', false, false, '$doctype'),
          col('kind', 'Decision'),
          col('date', 'Date'),
          col('party', 'Party / destination'),
          col('amount', 'Amount', true, true),
        ],
        description:
          'Company-wide draft outgoing payments/journals, customs assessments, return drafts and submitted transfer requests. Open a document to review and authorize it.',
      },
    ];
  return [];
});
function openDetails(key: string) {
  detailKey.value = key;
  nextTick(() =>
    document
      .querySelector('.detail-panel')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  );
}
function dateShift(day: string, delta: number) {
  const dt = new Date(day + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}
function setPreset() {
  if (!data.value) return;
  const today = data.value.today;
  filters.value.period = preset.value;
  if (preset.value === 'Ethiopian month') {
    filters.value.ethiopian_year ||= data.value.options.ethiopian_year;
    filters.value.ethiopian_month ||= data.value.options.ethiopian_month;
  }
  if (preset.value === 'Today')
    filters.value.from_date = filters.value.to_date = today;
  if (preset.value === 'This week') {
    const day = new Date(today + 'T00:00:00Z').getUTCDay();
    filters.value.from_date = dateShift(today, -((day + 6) % 7));
    filters.value.to_date = today;
  }
  if (preset.value === 'Last 30 days') {
    filters.value.from_date = dateShift(today, -29);
    filters.value.to_date = today;
  }
}
async function load() {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const result = await call<DashboardData>(
      window.frappe.boot!.books_owner_dashboard!,
      { filters: { ...filters.value, period: preset.value } }
    );
    data.value = result;
    filters.value = { ...filters.value, ...result.filters };
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loading.value = false;
  }
}
async function startReview(row: Row) {
  reviewRow.value = row;
  reviewNote.value = '';
  reviewError.value = '';
  await nextTick();
  reviewInput.value?.focus();
}
async function saveReview() {
  reviewing.value = true;
  reviewError.value = '';
  try {
    await call(
      window.frappe.boot?.books_dashboard_cash_review || 'pharmacy_customizations.owner_dashboard.review_cash_difference',
      { name: reviewRow.value!.name, note: reviewNote.value }
    );
    reviewRow.value = null;
    await load();
  } catch (e) {
    reviewError.value = e instanceof Error ? e.message : String(e);
  } finally {
    reviewing.value = false;
  }
}
onMounted(load);
onActivated(() => {
  if (!data.value) load();
});
</script>
<style scoped>
.owner-shortcuts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.owner-shortcuts a {
  border: 1px solid var(--owner-border);
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 12px;
  color: var(--owner-link);
  background: var(--owner-surface);
}
.owner-shortcuts a:hover {
  text-decoration: underline;
}
.owner-shell {
  --owner-surface: #fff;
  --owner-soft: #f1f6f6;
  --owner-border: #dce5e5;
  --owner-muted: #586d73;
  --owner-link: #176c76;
  min-height: 0;
  flex: 1;
  display: flex;
  color: #193b43;
  background: #f6f8f8;
}
.owner-scroll {
  overflow: auto;
  width: 100%;
}
main {
  max-width: 1450px;
  padding: 28px 30px 50px;
  margin: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.owner-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}
.eyebrow {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  color: #23727b;
  margin: 0 0 8px;
}
h1 {
  font-size: 27px;
  font-weight: 650;
  margin: 0 0 8px;
  letter-spacing: -0.5px;
}
.owner-heading p:last-child {
  color: var(--owner-muted);
  font-size: 13px;
  margin: 0;
}
button {
  cursor: pointer;
}
button:disabled {
  opacity: 0.55;
  cursor: wait;
}
button:focus-visible,
a:focus-visible,
select:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 2px solid #24858d;
  outline-offset: 3px;
}
.primary-button,
.apply-button {
  background: #1d5862;
  color: white;
  border-radius: 7px;
  padding: 10px 15px;
  font-size: 12px;
  font-weight: 600;
  border: 0;
  white-space: nowrap;
}
.filters {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 12px;
  background: var(--owner-surface);
  padding: 18px;
  border: 1px solid var(--owner-border);
  border-radius: 12px;
}
label {
  display: flex;
  flex-direction: column;
  font-size: 11px;
  font-weight: 600;
  gap: 7px;
  min-width: 120px;
  flex: 1;
}
select,
input,
textarea {
  min-width: 0;
  width: 100%;
  color: inherit;
  background: var(--owner-surface);
  font-size: 12px;
  border: 1px solid #cad9db;
  border-radius: 6px;
  padding: 8px 10px;
  height: 36px;
}
textarea {
  height: auto;
}
.scope-note {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--owner-muted);
  font-size: 11px;
  line-height: 1.5;
}
.cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.metric-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--owner-border);
  background: var(--owner-surface);
  border-radius: 12px;
  text-align: left;
  min-height: 145px;
}
.metric-card:hover {
  border-color: #45949c;
  box-shadow: 0 3px 14px #1d505d0a;
}
.metric-label {
  font-size: 12px;
  color: var(--owner-muted);
  display: flex;
  justify-content: space-between;
  gap: 10px;
}
.metric-card strong {
  font-size: 24px;
  line-height: 1.15;
  font-weight: 650;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}
.metric-note {
  font-size: 11px;
  line-height: 1.5;
  color: var(--owner-muted);
}
.metric-card.attention {
  border-top: 3px solid #d49a4a;
  padding-top: 16px;
}
.charts {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 18px;
}
.chart-panel {
  border: 1px solid var(--owner-border);
  border-radius: 12px;
  background: var(--owner-surface);
  padding: 20px 18px 14px;
  min-width: 0;
}
.chart-top {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 12px;
  min-height: 56px;
}
.chart-top h2,
.section-heading h2 {
  font-size: 16px;
  font-weight: 650;
  margin: 0;
}
.chart-top p {
  font-size: 11px;
  line-height: 1.5;
  color: var(--owner-muted);
  margin: 6px 0;
}
.chart-top button,
.chart-footer button,
.section-heading a,
.definitions a {
  font-size: 11px;
  color: var(--owner-link);
  white-space: nowrap;
}
.chart {
  height: 280px;
}
.chart-footer {
  border-top: 1px solid var(--owner-border);
  padding-top: 12px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11px;
  color: var(--owner-muted);
}
.chart-footer strong {
  color: inherit;
  font-weight: 600;
  margin-left: 3px;
}
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 8px 0 -4px;
}
.detail-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  scroll-margin-top: 14px;
  padding: 12px;
  border: 1px solid #49919a;
  border-radius: 12px;
  background: #e9f2f2;
}
.close-detail {
  align-self: end;
  font-size: 12px;
  padding: 6px;
  color: var(--owner-link);
}
.definitions {
  font-size: 12px;
  line-height: 1.6;
  color: var(--owner-muted);
  padding: 18px 20px;
  border: 1px solid var(--owner-border);
  border-radius: 12px;
  background: var(--owner-surface);
}
.definitions summary {
  cursor: pointer;
  font-weight: 600;
  color: inherit;
}
.definitions p {
  margin: 12px 0;
}
.definitions nav {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}
.error-panel {
  padding: 20px;
  background: #fff0ed;
  border: 1px solid #dcaaa0;
  border-radius: 10px;
  font-size: 13px;
}
.error-panel button {
  text-decoration: underline;
  margin-left: 12px;
}
.review-backdrop {
  position: fixed;
  inset: 0;
  background: #18313980;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 20px;
}
.review-dialog {
  background: var(--owner-surface);
  border-radius: 14px;
  padding: 25px;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 15px 60px #0003;
}
.review-dialog h2 {
  font-size: 18px;
  font-weight: 600;
}
.review-dialog p {
  font-size: 12px;
  line-height: 1.6;
  margin: 12px 0;
}
.review-dialog > div {
  display: flex;
  gap: 20px;
  justify-content: end;
  margin-top: 20px;
}
:global(.dark) .owner-shell {
  --owner-surface: #1c292d;
  --owner-soft: #25373c;
  --owner-border: #3b5056;
  --owner-muted: #b4c5cb;
  --owner-link: #84d0d4;
  background: #142125;
  color: #e1eff0;
}
:global(.dark) .detail-panel {
  background: #203c40;
}
:global(.dark) .error-panel {
  background: #4c2928;
}
@media (max-width: 1150px) {
  main {
    padding: 22px 20px;
  }
  .cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .charts {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .owner-shell {
    display: block;
  }
  .owner-scroll {
    overflow: visible;
  }
  main {
    padding: 18px 12px 35px;
    gap: 14px;
  }
  h1 {
    font-size: 23px;
  }
  .owner-heading {
    align-items: start;
  }
  .owner-heading .primary-button {
    padding: 9px;
  }
  .owner-heading p:last-child {
    max-width: 260px;
  }
  .filters {
    gap: 12px;
    padding: 14px;
  }
  .filters label {
    flex-basis: 40%;
    min-width: 0;
  }
  .apply-button {
    width: 100%;
  }
  .cards {
    gap: 10px;
  }
  .metric-card {
    padding: 13px;
    min-height: 150px;
  }
  .metric-card.attention {
    padding-top: 11px;
  }
  .metric-card strong {
    font-size: 20px;
    word-break: break-word;
  }
  .metric-label {
    font-size: 11px;
  }
  .chart-panel {
    padding: 15px 12px;
  }
  .chart {
    height: 260px;
  }
  .chart-top {
    min-height: 70px;
  }
}
</style>
