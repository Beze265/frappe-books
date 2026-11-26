import { Action } from 'fyo/model/types';
import { Report } from 'reports/Report';
import { PhoneLayout } from 'reports/types';
import getCommonExportActions from 'reports/commonExporter';
import { Field } from 'schemas/types';
import { call } from 'src/web/api';
import { showDialog } from 'src/utils/interactive';
import { handleErrorWithDialog } from 'src/errorHandling';

export const ethiopianTaxMonths = [
  'Meskerem',
  'Tikimt',
  'Hidar',
  'Tahsas',
  'Tir',
  'Yekatit',
  'Megabit',
  'Miazia',
  'Ginbot',
  'Sene',
  'Hamle',
  'Nehase',
];

export class PharmacyMonthlyWithholding extends Report {
  static title = 'Monthly Withholding';
  static reportName = 'pharmacy-monthly-withholding';
  static serverReportName = 'Pharmacy Monthly Withholding';
  ethiopianYear?: number;
  ethiopianMonth?: string;
  bankAccount?: string;
  viewMode = 'Supplier summary';

  get phoneLayout(): PhoneLayout {
    if (this.viewMode === 'Payment details') {
      return {
        type: 'entries',
        date: 'date',
        title: 'supplier',
        amount: 'withheld',
        balance: 'outstanding',
        meta: ['payment', 'receipt'],
        chips: ['ethiopianYear', 'ethiopianMonth', 'viewMode'],
      };
    }
    return {
      type: 'tree',
      label: 'supplier',
      values: [
        { fieldname: 'withheld', label: 'Withheld', width: 96 },
        { fieldname: 'outstanding', label: 'To Remit', width: 96 },
      ],
      chips: ['ethiopianYear', 'ethiopianMonth', 'viewMode'],
    };
  }

  async setDefaultFilters() {
    if (!this.ethiopianYear) {
      const defaults = await this.getDefaultFilters();
      this.ethiopianYear = defaults.ethiopianYear as number;
      this.ethiopianMonth = defaults.ethiopianMonth as string;
      this.bankAccount = defaults.bankAccount as string;
    }
  }

  getFilters(): Field[] {
    return [
      {
        fieldname: 'ethiopianYear',
        fieldtype: 'Int',
        label: 'Withholding Year (E.C.)',
        required: true,
      },
      {
        fieldname: 'ethiopianMonth',
        fieldtype: 'Select',
        label: 'Withholding Month',
        required: true,
        options: ethiopianTaxMonths.map((label, index) => ({
          label,
          value: String(index + 1),
        })),
      },
      {
        fieldname: 'viewMode',
        fieldtype: 'Select',
        label: 'View',
        default: 'Supplier summary',
        options: ['Supplier summary', 'Payment details'].map((value) => ({
          label: value,
          value,
        })),
      },
      {
        fieldname: 'party',
        fieldtype: 'Link',
        target: 'Party',
        label: 'Supplier',
        placeholder: 'Supplier',
      },
      {
        fieldname: 'bankAccount',
        fieldtype: 'Link',
        target: 'Account',
        label: 'Remittance Bank',
        placeholder: 'Remittance Bank',
        linkFilters: [
          ['account_type', '=', 'Bank'],
          ['is_group', '=', 0],
        ],
      },
    ] as Field[];
  }

  getActions(): Action[] {
    const actions = getCommonExportActions(this);
    if (!this.fyo.can('JournalEntry', 'create')) return actions;
    return [
      ...actions,
      {
        label: 'Prepare monthly remittance',
        group: 'Remittance',
        action: async () => {
          if (!this.bankAccount)
            throw new Error('Choose the remittance bank account first.');
          await showDialog({
            title: 'Prepare monthly withholding remittance?',
            detail: `Create or open a draft journal for all unremitted deductions in ${ethiopianTaxMonths[Number(this.ethiopianMonth) - 1]} ${this.ethiopianYear} E.C. This includes all suppliers for that month. Enter the official receipts before preparing it.`,
            buttons: [
              { label: 'Cancel', action: () => null, isEscape: true },
              {
                label: 'Prepare draft',
                isPrimary: true,
                action: async () => {
                  try {
                    const result = await call<{ name: string }>(
                      'pharmacy_customizations.monthly.prepare_remittance',
                      {
                        ethiopian_year: this.ethiopianYear,
                        ethiopian_month: this.ethiopianMonth,
                        bank_account: this.bankAccount,
                      }
                    );
                    window.location.assign(
                      '/books/edit/JournalEntry/' +
                        encodeURIComponent(result.name)
                    );
                  } catch (error) {
                    await handleErrorWithDialog(error);
                  }
                },
              },
            ],
          });
        },
      },
    ];
  }
}
