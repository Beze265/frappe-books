import type { OwnerColumn } from './OwnerDashboardTable.vue';

export type StaffRole = 'Accountant' | 'Pharmacist' | 'Salesperson' | 'Cashier';
export type Row = Record<string, string | number | null>;
const col = (key: string, label: string, link?: string): OwnerColumn => ({
  key,
  label,
  link,
});
const qty = (key: string, label: string): OwnerColumn => ({
  key,
  label,
  number: true,
});
const amt = (key: string, label: string): OwnerColumn => ({
  ...qty(key, label),
  money: true,
});
const invoiceColumns = (type: string) => [
  col('name', 'Invoice', type),
  col('party', 'Party'),
  col('date', 'Date'),
  amt('outstanding_amount', 'Outstanding'),
];
const stockColumns = [
  col('item', 'Item', 'Books Item'),
  col('batch', 'Batch', 'Books Batch'),
  qty('quantity', 'Quantity'),
  col('unit', 'Unit'),
  col('expiry_date', 'Expiry'),
  qty('days', 'Days left'),
  col('state', 'Condition'),
];
const posColumns = [
  col('name', 'Invoice', 'Books Sales Invoice'),
  col('date', 'Date'),
  col('status', 'Status'),
  amt('base_grand_total', 'Incl. VAT'),
  amt('outstanding_amount', 'Outstanding'),
];

interface Workspace {
  subtitle: string;
  links: { label: string; path: string }[];
  cards: {
    key: string;
    title: string;
    note: string;
    table?: string;
    money?: boolean;
  }[];
  sections: {
    key: string;
    title: string;
    columns: OwnerColumn[];
    emptyText: string;
  }[];
}
export const workspaces: Record<Exclude<StaffRole, 'Salesperson'>, Workspace> = {
  Accountant: {
    subtitle:
      'Collections, outstanding invoices, tax and payments waiting for the owner.',
    links: [
      { label: 'Purchase Invoices', path: '/books/list/PurchaseInvoice' },
      { label: 'Payments', path: '/books/list/Payment' },
      { label: 'Journal Entries', path: '/books/list/JournalEntry' },
      {
        label: 'Allocate Additional Costs',
        path: '/desk/allocate-additional-costs',
      },
      {
        label: 'Import Customs Assessment',
        path: '/desk/import-customs-assessment',
      },
      { label: 'VAT Register', path: '/books/report/PharmacyVAT' },
      { label: 'Monthly VAT', path: '/books/report/PharmacyMonthlyVAT' },
      {
        label: 'Withholding Register',
        path: '/books/report/PharmacyWithholding',
      },
      {
        label: 'Monthly Withholding',
        path: '/books/report/PharmacyMonthlyWithholding',
      },
      {
        label: 'Customs Tax Register',
        path: '/desk/query-report/Pharmacy%20Customs%20Tax%20Register',
      },
      { label: 'General Ledger', path: '/books/report/GeneralLedger' },
      { label: 'Trial Balance', path: '/books/report/TrialBalance' },
      { label: 'Profit and Loss', path: '/books/report/ProfitAndLoss' },
      { label: 'Balance Sheet', path: '/books/report/BalanceSheet' },
    ],
    cards: [
      {
        key: 'sales',
        title: 'Net sales',
        note: 'Last 30 days, excluding VAT and net of returns',
        table: 'sales',
        money: true,
      },
      {
        key: 'collections',
        title: 'Money collected',
        note: 'Last 30 days by payment date, net of refunds',
        table: 'collections',
        money: true,
      },
      {
        key: 'receivables',
        title: 'Customer balances',
        note: 'Open invoice balances, net of credits',
        table: 'receivables',
        money: true,
      },
      {
        key: 'payables',
        title: 'Supplier balances',
        note: 'Open invoice balances, net of credits',
        table: 'payables',
        money: true,
      },
      {
        key: 'withheld',
        title: 'Withholding to remit',
        note: 'Unremitted supplier deductions across periods',
        table: 'withholding',
        money: true,
      },
      {
        key: 'missing_receipts',
        title: 'Missing official receipts',
        note: 'Unremitted payments missing receipt number or date',
        table: 'missing_receipts',
      },
      {
        key: 'approvals',
        title: 'Awaiting owner approval',
        note: 'Outgoing payment, journal and customs drafts',
        table: 'approvals',
      },
    ],
    sections: [
      {
        key: 'approvals',
        title: 'Drafts for owner approval',
        columns: [
          col('name', 'Document', '$doctype'),
          col('kind', 'Type'),
          col('date', 'Date'),
          col('party', 'Party'),
          amt('amount', 'Amount'),
        ],
        emptyText: 'No outgoing drafts.',
      },
      {
        key: 'withholding',
        title: 'Unremitted supplier withholding',
        columns: [
          col('name', 'Payment', 'Books Payment'),
          col('party', 'Supplier'),
          col('date', 'Date'),
          amt('withheld', 'Withheld'),
          col('receipt', 'Receipt'),
          col('receipt_date', 'Receipt date'),
        ],
        emptyText: 'No supplier withholding to remit.',
      },
      {
        key: 'receivables',
        title: 'Outstanding customer invoices',
        columns: invoiceColumns('Books Sales Invoice'),
        emptyText: 'No customer invoices have an outstanding balance.',
      },
      {
        key: 'payables',
        title: 'Outstanding supplier invoices',
        columns: invoiceColumns('Books Purchase Invoice'),
        emptyText: 'No supplier invoices have an outstanding balance.',
      },
      {
        key: 'sales',
        title: 'Sales and return lines',
        columns: [
          col('invoice', 'Invoice', 'Books Sales Invoice'),
          col('date', 'Date'),
          col('location', 'Location'),
          col('item', 'Item'),
          amt('net', 'Net sales'),
          amt('vat', 'VAT'),
        ],
        emptyText: 'No sales in the last 30 days.',
      },
      {
        key: 'collections',
        title: 'Customer collections and refunds',
        columns: [
          col('payment', 'Payment', 'Books Payment'),
          col('invoice', 'Invoice', 'Books Sales Invoice'),
          col('date', 'Date'),
          col('method', 'Payment method'),
          amt('amount', 'Collected / refunded'),
        ],
        emptyText: 'No collections or refunds in the last 30 days.',
      },
    ],
  },
  Pharmacist: {
    subtitle:
      'Review batches at your branch, request replenishment and receive dispatched stock.',
    links: [
      { label: 'Branch Transfers', path: '/desk/pharmacy-branch-transfer' },
      { label: 'Request Stock', path: '/desk/pharmacy-branch-transfer/new' },
      { label: 'Stock Balance', path: '/books/report/StockBalance' },
      { label: 'Stock Ledger', path: '/books/report/StockLedger' },
      { label: 'Items', path: '/books/list/Item' },
    ],
    cards: [
      {
        key: 'stock',
        title: 'Sellable items',
        note: 'Distinct items with eligible stock',
        table: 'stock',
      },
      {
        key: 'near',
        title: 'Batches expiring within 90 days',
        note: 'Remaining branch stock by expiry date',
        table: 'near',
      },
      {
        key: 'hold',
        title: 'Expired or undated batches',
        note: 'Hold these batches and inform the owner',
        table: 'hold',
      },
      {
        key: 'incoming',
        title: 'Transfers awaiting receipt',
        note: 'Dispatches with units still outstanding',
        table: 'receiving',
      },
      {
        key: 'restock',
        title: 'Items below minimum',
        note: 'Uses the minimum configured for your branch',
        table: 'restock',
      },
    ],
    sections: [
      {
        key: 'expiry',
        title: 'Batches needing attention',
        columns: stockColumns,
        emptyText: 'No expired, undated or near-expiry stock at this branch.',
      },
      {
        key: 'receiving',
        title: 'Branch requests and incoming transfers',
        columns: [
          col('name', 'Transfer', 'Pharmacy Branch Transfer'),
          col('source', 'Source'),
          col('item', 'Item'),
          col('batch', 'Batch'),
          qty('remaining', 'Outstanding'),
          col('unit', 'Unit'),
          col('status', 'Status'),
        ],
        emptyText: 'No requests or outstanding receipts.',
      },
      {
        key: 'restock',
        title: 'Replenishment opportunities',
        columns: [
          col('item', 'Item', 'Books Item'),
          qty('quantity', 'Sellable'),
          col('unit', 'Unit'),
          qty('minimum', 'Minimum'),
          qty('needed', 'Qty to target'),
          col('status', 'Status'),
        ],
        emptyText: 'No configured stock minimums are breached.',
      },
      {
        key: 'stock',
        title: 'Sellable branch stock',
        columns: stockColumns,
        emptyText: 'No sellable stock at this branch.',
      },
    ],
  },
  Cashier: {
    subtitle:
      'Open your till, take payments, review receipts and reconcile your shift.',
    links: [{ label: 'Open Point of Sale', path: '/books/pos' }],
    cards: [
      {
        key: 'open_shift',
        title: 'My till shift',
        note: 'Open or close your shift in POS',
      },
      {
        key: 'receipts',
        title: 'My POS receipts today',
        note: 'Submitted receipts, including returns',
        table: 'sales',
      },
      {
        key: 'sale_total',
        title: 'My POS invoices today',
        note: 'Net of returns, including VAT',
        table: 'sales',
        money: true,
      },
      {
        key: 'held',
        title: 'My held sales today',
        note: 'Open a saved invoice or resume it in POS',
        table: 'held',
      },
      {
        key: 'shift_collections',
        title: 'My shift collections',
        note: 'Across payment methods, net of refunds',
        money: true,
      },
      {
        key: 'expected_cash',
        title: 'Expected drawer cash',
        note: 'Opening cash plus cash collections less refunds',
        money: true,
      },
    ],
    sections: [
      {
        key: 'held',
        title: 'My held POS invoices today',
        columns: posColumns,
        emptyText: 'No held invoices dated today.',
      },
      {
        key: 'sales',
        title: 'My submitted POS invoices today',
        columns: posColumns,
        emptyText: 'No submitted till invoices today.',
      },
      {
        key: 'shifts',
        title: 'My recent shift reconciliations',
        columns: [
          col('name', 'Closing shift', 'Books Pos Closing Shift'),
          col('date', 'Closed'),
          amt('expected', 'Expected cash'),
          amt('counted', 'Counted cash'),
          amt('difference', 'Difference'),
        ],
        emptyText: 'No reconciled shifts for this till account.',
      },
    ],
  },
};
