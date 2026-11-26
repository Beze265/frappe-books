import { Action } from 'fyo/model/types';
import { Report } from 'reports/Report';
import getCommonExportActions from 'reports/commonExporter';
import { Field } from 'schemas/types';

class PharmacyTaxReport extends Report {
  fromDate?: string;
  toDate?: string;

  async setDefaultFilters() {
    if (!this.toDate) {
      const defaults = await this.getDefaultFilters();
      this.fromDate = defaults.fromDate as string;
      this.toDate = defaults.toDate as string;
    }
  }

  getFilters(): Field[] {
    return [
      {
        fieldname: 'fromDate',
        fieldtype: 'Date',
        label: 'From Date',
        placeholder: 'From Date',
      },
      {
        fieldname: 'toDate',
        fieldtype: 'Date',
        label: 'To Date',
        placeholder: 'To Date',
      },
      {
        fieldname: 'party',
        fieldtype: 'Link',
        target: 'Party',
        label: 'Party',
        placeholder: 'Party',
      },
    ] as Field[];
  }

  getActions(): Action[] {
    return getCommonExportActions(this);
  }
}

export class PharmacyVAT extends PharmacyTaxReport {
  static title = 'VAT Register';
  static reportName = 'pharmacy-vat';
  static serverReportName = 'Pharmacy VAT Register';
  direction = 'Sales';

  getFilters(): Field[] {
    return [
      ...super.getFilters(),
      {
        fieldname: 'direction',
        fieldtype: 'Select',
        label: 'Transactions',
        default: 'Sales',
        options: [
          { label: 'Sales', value: 'Sales' },
          { label: 'Purchases', value: 'Purchases' },
        ],
      },
      {
        fieldname: 'location',
        fieldtype: 'Link',
        target: 'Location',
        label: 'Reporting Location',
        placeholder: 'Reporting Location',
      },
      {
        fieldname: 'classification',
        fieldtype: 'Select',
        label: 'VAT Classification',
        options: ['', 'VAT-Exempt', 'VAT-Applicable', 'Unclassified'].map(
          (value) => ({ label: value || 'All classifications', value })
        ),
      },
    ] as Field[];
  }
}

export class PharmacyWithholding extends PharmacyTaxReport {
  static title = 'Withholding Register';
  static reportName = 'pharmacy-withholding';
  static serverReportName = 'Pharmacy Withholding Register';

  getFilters(): Field[] {
    return [
      ...super.getFilters(),
      {
        fieldname: 'remittanceStatus',
        fieldtype: 'Select',
        label: 'Remittance Status',
        options: ['', 'Awaiting remittance', 'Remitted'].map((value) => ({
          label: value || 'All remittances',
          value,
        })),
      },
      {
        fieldname: 'missingReceipt',
        fieldtype: 'Check',
        label: 'Missing Receipt',
        placeholder: 'Missing Receipt',
      },
    ] as Field[];
  }
}
