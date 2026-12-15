// Worked examples for the old vs new regime calculator. Expected figures were worked out by hand
// from the slab tables (not from the code), so a wrong constant or formula fails here.
import { describe, it, expect } from 'vitest';
import { compare, computeNew, computeOld, hraExemption, round10, EMPTY_INPUTS, type TaxInputs } from '../../src/lib/taxRegime';

const inp = (p: Partial<TaxInputs>): TaxInputs => ({ ...EMPTY_INPUTS, ...p });

describe('rounding (section 516 / 288A-288B)', () => {
  it('drops paise and rounds to the nearest ten, five going up', () => {
    expect(round10(73412.04)).toBe(73410);
    expect(round10(73415)).toBe(73420);
    expect(round10(73414.99)).toBe(73410);
  });
});

describe('new regime', () => {
  it('₹12,75,000 salary: taxable ₹12,00,000, fully covered by the ₹60,000 rebate', () => {
    const r = computeNew(inp({ grossSalary: 1275000 }));
    expect(r.taxableIncome).toBe(1200000);
    expect(r.slabTax).toBe(60000);
    expect(r.rebate).toBe(60000);
    expect(r.totalTax).toBe(0);
  });

  it('₹12,10,000 taxable: marginal relief limits tax to the ₹10,000 above ₹12 lakh, plus cess', () => {
    const r = computeNew(inp({ grossSalary: 1285000 }));
    expect(r.taxableIncome).toBe(1210000);
    expect(r.slabTax).toBe(61500);
    expect(r.rebate).toBe(51500);
    expect(r.totalTax).toBe(10400);
  });

  it('marginal relief ends between ₹12,70,580 and ₹12,70,590 taxable', () => {
    const a = computeNew(inp({ grossSalary: 1345580 }));
    expect(a.taxableIncome).toBe(1270580);
    expect(a.rebate).toBeCloseTo(7, 6);
    expect(a.totalTax).toBe(73400); // 70,580 + 4% cess 2,823.20 = 73,403.20
    const b = computeNew(inp({ grossSalary: 1345590 }));
    expect(b.rebate).toBe(0);
    expect(b.totalTax).toBe(73410); // 70,588.50 + 2,823.54 = 73,412.04
  });

  it('₹50,10,000 taxable: surcharge marginal relief at ₹50 lakh', () => {
    const r = computeNew(inp({ grossSalary: 5085000 }));
    expect(r.taxableIncome).toBe(5010000);
    expect(r.slabTax).toBe(1083000);
    expect(r.surcharge).toBe(7000); // capped at 10,80,000 + 10,000 - 10,83,000
    expect(r.totalTax).toBe(1133600);
  });

  it('uses 25% surcharge as the top rate above ₹5 crore', () => {
    const r = computeNew(inp({ grossSalary: 60075000 }));
    expect(r.taxableIncome).toBe(60000000);
    expect(r.surcharge).toBeCloseTo(r.slabTax * 0.25, 6);
  });

  it('allows employer NPS up to 14% of basic + DA, and ignores HRA, 80C, home loan and professional tax', () => {
    const r = computeNew(inp({ grossSalary: 2000000, basicDa: 800000, employerNps: 100000, sec80C: 150000, hraReceived: 300000, rentPaid: 300000, homeLoanInterest: 200000, professionalTax: 2500 }));
    expect(r.taxableIncome).toBe(1825000);
    expect(r.slabTax).toBe(165000);
    expect(r.totalTax).toBe(171600);
  });
});

describe('old regime', () => {
  it('₹12,75,000 salary, no deductions: ₹1,87,200', () => {
    const r = computeOld(inp({ grossSalary: 1275000 }));
    expect(r.taxableIncome).toBe(1225000);
    expect(r.slabTax).toBe(180000);
    expect(r.totalTax).toBe(187200);
  });

  it('rebate of up to ₹12,500 stops at ₹5 lakh taxable, with no marginal relief', () => {
    expect(computeOld(inp({ grossSalary: 550000 })).totalTax).toBe(0);
    const r = computeOld(inp({ grossSalary: 550010 }));
    expect(r.taxableIncome).toBe(500010);
    expect(r.rebate).toBe(0);
    expect(r.totalTax).toBe(13000); // 12,502 + 500.08 = 13,002.08
  });

  it('full set of deductions with HRA in a 50% city', () => {
    const r = computeOld(inp({
      grossSalary: 1500000, basicDa: 750000, hraReceived: 300000, rentPaid: 300000, hraCity50: true,
      professionalTax: 2400, sec80C: 150000, npsOwn: 50000, healthSelf: 25000, healthParents: 30000, healthParentsSenior: true,
      homeLoanInterest: 200000,
    }));
    expect(r.hraExemption).toBe(225000);
    expect(r.grossTotalIncome).toBe(1022600);
    expect(r.totalDeductions).toBe(255000);
    expect(r.taxableIncome).toBe(767600);
    expect(r.slabTax).toBe(66020);
    expect(r.totalTax).toBe(68660);
  });

  it('caps each deduction at its legal limit', () => {
    const r = computeOld(inp({ grossSalary: 3000000, sec80C: 300000, npsOwn: 100000, healthSelf: 60000, healthParents: 60000, homeLoanInterest: 500000, professionalTax: 6000 }));
    expect(r.professionalTax).toBe(2500);
    expect(r.homeLoanInterest).toBe(200000);
    expect(r.totalDeductions).toBe(150000 + 50000 + 25000 + 25000);
  });

  it('employer NPS: 10% for a private employer, 14% for government', () => {
    const base = { grossSalary: 2000000, basicDa: 800000, employerNps: 120000 };
    expect(computeOld(inp(base)).deductions[2].amount).toBe(80000);
    expect(computeOld(inp({ ...base, govtEmployer: true })).deductions[2].amount).toBe(112000);
    const r = computeOld(inp({ grossSalary: 2000000, basicDa: 800000, employerNps: 100000 }));
    expect(r.taxableIncome).toBe(1870000);
    expect(r.totalTax).toBe(388440);
  });

  it('senior (60 to 79) and super senior (80+) slabs', () => {
    expect(computeOld(inp({ age: '60to79', grossSalary: 900000 })).totalTax).toBe(83200);
    expect(computeOld(inp({ age: '80plus', grossSalary: 550000 })).totalTax).toBe(0);
    expect(computeOld(inp({ age: '80plus', grossSalary: 1050000 })).totalTax).toBe(104000);
  });

  it('₹50,35,000 taxable: surcharge marginal relief at ₹50 lakh', () => {
    const r = computeOld(inp({ grossSalary: 5085000 }));
    expect(r.taxableIncome).toBe(5035000);
    expect(r.surcharge).toBe(24500); // capped at 13,12,500 + 35,000 - 13,23,000
    expect(r.totalTax).toBe(1401400);
  });

  it('37% surcharge applies above ₹5 crore', () => {
    const r = computeOld(inp({ grossSalary: 60050000 }));
    expect(r.taxableIncome).toBe(60000000);
    expect(r.surcharge).toBeCloseTo(r.slabTax * 0.37, 6);
  });
});

describe('HRA exemption', () => {
  it('is the least of HRA received, rent less 10% of salary, and 50% or 40% of salary', () => {
    const b = { hraReceived: 240000, rentPaid: 300000, basicDa: 500000 };
    expect(hraExemption({ ...b, hraCity50: true })).toBe(240000);
    expect(hraExemption({ ...b, hraCity50: false })).toBe(200000);
    expect(hraExemption({ ...b, rentPaid: 40000, hraCity50: true })).toBe(0);
  });
});

describe('comparison', () => {
  it('says which regime is cheaper and by how much', () => {
    const c = compare(inp({ grossSalary: 1275000 }));
    expect(c.better).toBe('new');
    expect(c.saving).toBe(187200);
    const d = compare(inp({
      grossSalary: 1500000, basicDa: 750000, hraReceived: 300000, rentPaid: 300000, hraCity50: true,
      professionalTax: 2400, sec80C: 150000, npsOwn: 50000, healthSelf: 25000, healthParents: 30000, healthParentsSenior: true,
      homeLoanInterest: 200000,
    }));
    expect(d.new.totalTax).toBe(97500);
    expect(d.better).toBe('old');
    expect(d.saving).toBe(28840);
  });
});
