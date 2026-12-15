/**
 * Old vs new tax regime calculator for resident salaried individuals.
 *
 * Every figure here was checked against official sources on 15 Dec 2026:
 * - FY 2025-26 (AY 2026-27), Income-tax Act 1961: section 115BAC(1A) slabs (inserted by Finance Act 2025),
 *   section 87A rebate, section 16(ia) standard deduction, section 80CCD, Rule 2A (HRA), surcharge and
 *   cess per the Finance Act — incometaxindia.gov.in "Tax rates for individuals" and the Act pages.
 * - Tax year 2026-27, Income-tax Act 2025: section 202(1) slabs, section 156 rebate, section 19 standard
 *   deduction, section 22 home-loan interest, sections 123/124/126 deductions, Rule 279 HRA (Income-tax
 *   Rules 2026), section 516 rounding, and the First Schedule to the Finance Act 2026 (old-regime slabs,
 *   surcharge, 4% Health and Education Cess).
 * Rates for tax year 2027-28 are not known until the Union Budget on 1 Feb 2027.
 */

export type YearKey = 'ty2026-27' | 'fy2025-26';
export type AgeBand = 'below60' | '60to79' | '80plus';

export interface YearInfo {
  key: YearKey;
  label: string;
  act: string;
  hra50Cities: string[];
}

export const YEARS: YearInfo[] = [
  {
    key: 'ty2026-27',
    label: 'Tax year 2026-27 (1 Apr 2026 to 31 Mar 2027)',
    act: 'Income-tax Act, 2025',
    hra50Cities: ['Mumbai', 'Kolkata', 'Delhi', 'Chennai', 'Hyderabad', 'Pune', 'Ahmedabad', 'Bengaluru'],
  },
  {
    key: 'fy2025-26',
    label: 'FY 2025-26 (AY 2026-27)',
    act: 'Income-tax Act, 1961',
    hra50Cities: ['Mumbai', 'Kolkata', 'Delhi', 'Chennai'],
  },
];

/** Slab: income above `from` up to `to` is taxed at `rate`. */
type Slab = { from: number; rate: number };

// New regime: section 202(1) of the 2025 Act; identical in section 115BAC(1A) of the 1961 Act from AY 2026-27.
const NEW_SLABS: Slab[] = [
  { from: 0, rate: 0 },
  { from: 400000, rate: 0.05 },
  { from: 800000, rate: 0.1 },
  { from: 1200000, rate: 0.15 },
  { from: 1600000, rate: 0.2 },
  { from: 2000000, rate: 0.25 },
  { from: 2400000, rate: 0.3 },
];

// Old regime: Part I of the First Schedule (same in both years).
const OLD_SLABS: Record<AgeBand, Slab[]> = {
  below60: [
    { from: 0, rate: 0 },
    { from: 250000, rate: 0.05 },
    { from: 500000, rate: 0.2 },
    { from: 1000000, rate: 0.3 },
  ],
  '60to79': [
    { from: 0, rate: 0 },
    { from: 300000, rate: 0.05 },
    { from: 500000, rate: 0.2 },
    { from: 1000000, rate: 0.3 },
  ],
  '80plus': [
    { from: 0, rate: 0 },
    { from: 500000, rate: 0.2 },
    { from: 1000000, rate: 0.3 },
  ],
};

type Band = { above: number; rate: number };
// Surcharge on income-tax (salary and other normal income; no dividend or capital gains in this calculator).
const OLD_SURCHARGE: Band[] = [
  { above: 5000000, rate: 0.1 },
  { above: 10000000, rate: 0.15 },
  { above: 20000000, rate: 0.25 },
  { above: 50000000, rate: 0.37 },
];
const NEW_SURCHARGE: Band[] = [
  { above: 5000000, rate: 0.1 },
  { above: 10000000, rate: 0.15 },
  { above: 20000000, rate: 0.25 },
];

export const LIMITS = {
  stdDeductionNew: 75000,
  stdDeductionOld: 50000,
  professionalTaxMax: 2500, // Article 276(2) of the Constitution
  sec80C: 150000, // section 123 (2025 Act) / 80C (1961 Act)
  npsOwnExtra: 50000, // section 124(3) / 80CCD(1B)
  health: 25000, // section 126 / 80D, per group
  healthSenior: 50000,
  homeLoanInterest: 200000, // section 22(2) / 24(b), self-occupied
  employerNpsGovt: 0.14,
  employerNpsOtherOld: 0.1,
  employerNpsNew: 0.14, // section 124(2) / 80CCD(2) proviso: 14% for any employer under the new regime
  rebateOldLimit: 500000,
  rebateOldMax: 12500,
  rebateNewLimit: 1200000,
  rebateNewMax: 60000,
  cess: 0.04,
};

export interface TaxInputs {
  year: YearKey;
  age: AgeBand;
  /** Gross annual salary including all allowances (HRA included) and any employer NPS contribution. */
  grossSalary: number;
  /** Other income taxed at normal slab rates: savings/FD interest, rent already net etc. */
  otherIncome: number;
  /** Basic pay + DA (DA only where it counts for retirement benefits). Needed for HRA and employer NPS limits. */
  basicDa: number;
  hraReceived: number;
  rentPaid: number;
  /** True if you live in a city where 50% applies for the chosen year. */
  hraCity50: boolean;
  professionalTax: number;
  sec80C: number;
  npsOwn: number;
  healthSelf: number;
  healthSelfSenior: boolean;
  healthParents: number;
  healthParentsSenior: boolean;
  homeLoanInterest: number;
  otherDeductions: number;
  employerNps: number;
  govtEmployer: boolean;
}

export interface RegimeResult {
  hraExemption: number;
  standardDeduction: number;
  professionalTax: number;
  incomeFromSalary: number;
  homeLoanInterest: number;
  otherIncome: number;
  grossTotalIncome: number;
  deductions: { label: string; amount: number }[];
  totalDeductions: number;
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  surcharge: number;
  cess: number;
  totalTax: number;
}

export interface Comparison {
  old: RegimeResult;
  new: RegimeResult;
  better: 'old' | 'new' | 'same';
  saving: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
/** A percentage cap in whole rupees (avoids 0.14 × 8,00,000 = 1,12,000.00000000001). */
const pctCap = (rate: number, base: number) => Math.floor(rate * pos(base) + 1e-6);

/** Section 516 (2025 Act) / sections 288A and 288B (1961 Act): drop paise, then round to the nearest ₹10 (5 goes up). */
export const round10 = (n: number) => Math.round(Math.floor(n) / 10) * 10;

export function slabTax(income: number, slabs: Slab[]): number {
  let tax = 0;
  for (let i = 0; i < slabs.length; i++) {
    const lo = slabs[i].from;
    const hi = i + 1 < slabs.length ? slabs[i + 1].from : Infinity;
    if (income > lo) tax += (Math.min(income, hi) - lo) * slabs[i].rate;
  }
  return tax;
}

/** Surcharge with marginal relief: tax + surcharge may not exceed tax + surcharge at the threshold plus the income above it. */
export function surchargeWithRelief(income: number, taxAfterRebate: number, bands: Band[], taxAt: (i: number) => number): number {
  let idx = -1;
  for (let i = 0; i < bands.length; i++) if (income > bands[i].above) idx = i;
  if (idx < 0) return 0;
  const rate = bands[idx].rate;
  const raw = taxAfterRebate * rate;
  const threshold = bands[idx].above;
  const rateAtThreshold = idx > 0 ? bands[idx - 1].rate : 0;
  const capTotal = taxAt(threshold) * (1 + rateAtThreshold) + (income - threshold);
  return Math.max(0, Math.min(raw, capTotal - taxAfterRebate));
}

export function hraExemption(i: Pick<TaxInputs, 'hraReceived' | 'rentPaid' | 'basicDa' | 'hraCity50'>): number {
  const hra = pos(i.hraReceived);
  const rent = pos(i.rentPaid);
  if (!hra || !rent) return 0;
  const salary = pos(i.basicDa);
  return Math.max(0, Math.min(hra, rent - salary / 10, (salary * (i.hraCity50 ? 5 : 4)) / 10));
}

function finish(
  base: Omit<RegimeResult, 'taxableIncome' | 'slabTax' | 'rebate' | 'surcharge' | 'cess' | 'totalTax' | 'totalDeductions'>,
  slabs: Slab[],
  rebateFn: (ti: number, tax: number) => number,
  bands: Band[],
): RegimeResult {
  const totalDeductions = Math.min(base.grossTotalIncome, base.deductions.reduce((s, d) => s + d.amount, 0));
  const taxableIncome = round10(base.grossTotalIncome - totalDeductions);
  const tax = slabTax(taxableIncome, slabs);
  const rebate = rebateFn(taxableIncome, tax);
  const afterRebate = tax - rebate;
  const surcharge = surchargeWithRelief(taxableIncome, afterRebate, bands, (t) => slabTax(t, slabs));
  const cess = (afterRebate + surcharge) * LIMITS.cess;
  return {
    ...base,
    totalDeductions,
    taxableIncome,
    slabTax: tax,
    rebate,
    surcharge,
    cess,
    totalTax: round10(afterRebate + surcharge + cess),
  };
}

export function computeOld(i: TaxInputs): RegimeResult {
  const gross = pos(i.grossSalary);
  const hra = Math.min(hraExemption(i), gross);
  const afterExempt = gross - hra;
  const standardDeduction = Math.min(LIMITS.stdDeductionOld, afterExempt);
  const professionalTax = Math.min(pos(i.professionalTax), LIMITS.professionalTaxMax, afterExempt - standardDeduction);
  const incomeFromSalary = afterExempt - standardDeduction - professionalTax;
  const homeLoanInterest = Math.min(pos(i.homeLoanInterest), LIMITS.homeLoanInterest);
  const otherIncome = pos(i.otherIncome);
  const grossTotalIncome = Math.max(0, incomeFromSalary - homeLoanInterest + otherIncome);
  const npsCap = pctCap(i.govtEmployer ? LIMITS.employerNpsGovt : LIMITS.employerNpsOtherOld, i.basicDa);
  const deductions = [
    { label: '80C / section 123 (PF, PPF, LIC, ELSS, home-loan principal, tuition fees)', amount: Math.min(pos(i.sec80C), LIMITS.sec80C) },
    { label: 'Own NPS, extra (80CCD(1B) / section 124(3))', amount: Math.min(pos(i.npsOwn), LIMITS.npsOwnExtra) },
    { label: 'Employer NPS (80CCD(2) / section 124(1))', amount: Math.min(pos(i.employerNps), npsCap) },
    {
      label: 'Health insurance (80D / section 126)',
      amount:
        Math.min(pos(i.healthSelf), i.healthSelfSenior ? LIMITS.healthSenior : LIMITS.health) +
        Math.min(pos(i.healthParents), i.healthParentsSenior ? LIMITS.healthSenior : LIMITS.health),
    },
    { label: 'Other deductions you entered', amount: pos(i.otherDeductions) },
  ];
  return finish(
    { hraExemption: hra, standardDeduction, professionalTax, incomeFromSalary, homeLoanInterest, otherIncome, grossTotalIncome, deductions },
    OLD_SLABS[i.age],
    (ti, tax) => (ti <= LIMITS.rebateOldLimit ? Math.min(tax, LIMITS.rebateOldMax) : 0),
    OLD_SURCHARGE,
  );
}

export function computeNew(i: TaxInputs): RegimeResult {
  const gross = pos(i.grossSalary);
  const standardDeduction = Math.min(LIMITS.stdDeductionNew, gross);
  const incomeFromSalary = gross - standardDeduction;
  const otherIncome = pos(i.otherIncome);
  const grossTotalIncome = incomeFromSalary + otherIncome;
  const deductions = [
    { label: 'Employer NPS (80CCD(2) / section 124(1))', amount: Math.min(pos(i.employerNps), pctCap(LIMITS.employerNpsNew, i.basicDa)) },
  ];
  return finish(
    { hraExemption: 0, standardDeduction, professionalTax: 0, incomeFromSalary, homeLoanInterest: 0, otherIncome, grossTotalIncome, deductions },
    NEW_SLABS,
    (ti, tax) => {
      if (ti <= LIMITS.rebateNewLimit) return Math.min(tax, LIMITS.rebateNewMax);
      // Marginal relief: tax may not exceed the income above ₹12 lakh.
      const excess = ti - LIMITS.rebateNewLimit;
      return tax > excess ? tax - excess : 0;
    },
    NEW_SURCHARGE,
  );
}

export function compare(i: TaxInputs): Comparison {
  const o = computeOld(i);
  const n = computeNew(i);
  const diff = o.totalTax - n.totalTax;
  return { old: o, new: n, better: diff > 0 ? 'new' : diff < 0 ? 'old' : 'same', saving: Math.abs(diff) };
}

export const EMPTY_INPUTS: TaxInputs = {
  year: 'ty2026-27',
  age: 'below60',
  grossSalary: 0,
  otherIncome: 0,
  basicDa: 0,
  hraReceived: 0,
  rentPaid: 0,
  hraCity50: false,
  professionalTax: 0,
  sec80C: 0,
  npsOwn: 0,
  healthSelf: 0,
  healthSelfSenior: false,
  healthParents: 0,
  healthParentsSenior: false,
  homeLoanInterest: 0,
  otherDeductions: 0,
  employerNps: 0,
  govtEmployer: false,
};

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
/** Shows paise when an amount has them, so a breakdown adds up before rounding. */
export const inrExact = (n: number) => {
  const p = Math.round(n * 100) / 100;
  return '₹' + p.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(p) ? 0 : 2, maximumFractionDigits: 2 });
};
