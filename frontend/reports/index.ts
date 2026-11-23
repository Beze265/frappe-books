import { PharmacyMonthlyVAT } from './PharmacyMonthlyVAT';
import { PharmacyMonthlyWithholding } from './PharmacyMonthly';
import { PharmacyVAT, PharmacyWithholding } from './PharmacyTax';
import { BalanceSheet } from './BalanceSheet/BalanceSheet';
import { GeneralLedger } from './GeneralLedger/GeneralLedger';
import { GSTR1 } from './GoodsAndServiceTax/GSTR1';
import { GSTR2 } from './GoodsAndServiceTax/GSTR2';
import { ProfitAndLoss } from './ProfitAndLoss/ProfitAndLoss';
import { TrialBalance } from './TrialBalance/TrialBalance';
import { StockBalance } from './inventory/StockBalance';
import { StockLedger } from './inventory/StockLedger';

export const reports = {
  PharmacyMonthlyVAT,
  PharmacyMonthlyWithholding,
  PharmacyVAT,
  PharmacyWithholding,
  GeneralLedger,
  ProfitAndLoss,
  BalanceSheet,
  TrialBalance,
  GSTR1,
  GSTR2,
  StockLedger,
  StockBalance,
} as const;
