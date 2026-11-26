import { Action } from 'fyo/model/types';
import { Report } from 'reports/Report';
import { PhoneLayout } from 'reports/types';
import getCommonExportActions from 'reports/commonExporter';
import { Field } from 'schemas/types';
import { ethiopianTaxMonths } from './PharmacyMonthly';

export class PharmacyMonthlyVAT extends Report {
  static title = 'Monthly VAT';
  static reportName = 'pharmacy-monthly-vat';
  static serverReportName = 'Pharmacy Monthly VAT';
  ethiopianYear?: number;
  ethiopianMonth?: string;
  viewMode = 'Tax summary';

  get phoneLayout(): PhoneLayout {
    return {
      type: 'tree',
      label: this.viewMode === 'Tax summary' ? 'period' : 'party',
      values: [
        { fieldname: 'output_vat', label: 'Output VAT', width: 100 },
        { fieldname: 'input_vat', label: 'Input VAT', width: 100 },
      ],
      chips: ['ethiopianYear', 'ethiopianMonth', 'viewMode'],
    };
  }

  async setDefaultFilters() {
    if (!this.ethiopianYear) {
      const defaults = await this.getDefaultFilters();
      this.ethiopianYear = defaults.ethiopianYear as number;
      this.ethiopianMonth = defaults.ethiopianMonth as string;
    }
  }

  getFilters(): Field[] {
    return [
      {
        fieldname: 'ethiopianYear',
        fieldtype: 'Int',
        label: 'Transaction Year (E.C.)',
        required: true,
      },
      {
        fieldname: 'ethiopianMonth',
        fieldtype: 'Select',
        label: 'Transaction Month',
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
        default: 'Tax summary',
        options: [
          'Tax summary',
          'All invoices',
          'Sales invoices',
          'Purchase invoices',
        ].map((value) => ({ label: value, value })),
      },
    ] as Field[];
  }

  getActions(): Action[] {
    return getCommonExportActions(this);
  }
}
