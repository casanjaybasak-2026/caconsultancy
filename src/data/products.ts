/**
 * Books and courses, one entry per public page (/books/<slug>, /courses/<slug>).
 * When a book goes live on Amazon, paste its link in `amazonUrl`: the "Coming soon"
 * label becomes a buy button on every page.
 */
export interface Book {
  slug: string; title: string; subtitle: string; metaTitle: string; metaDescription: string;
  audience: string; description: string; points: string[]; price: string; spec: string; pages: number;
  cover: string; coverAlt: string; promoUrl: string; amazonUrl: string;
}
export const BOOKS: Book[] = [
  {
    slug: 'our-final-affairs-money-organizer',
    title: 'Our Final Affairs Money Organizer',
    subtitle: 'A Large-Print Workbook for Couples to Record Accounts, Bills, Documents, and Final Wishes',
    metaTitle: 'Our Final Affairs Money Organizer: Large-Print Workbook for Couples',
    metaDescription: 'A large-print workbook for couples 60+ to record accounts, bills, documents and final wishes together, without writing down a single password.',
    audience: 'For couples 60+ · Large print',
    description: 'Record accounts, income dates, bills, documents and final wishes together, in short calm sessions — without ever writing a password in the book.',
    points: ['Couples conversation prompts before the paperwork', 'Accounts register, income calendar, survivor-change table', 'Bills & subscriptions keep-or-cancel sweep', 'Executor guide: first 72 hours, 30 days, first year'],
    price: 'Paperback $16.99 · Kindle $6.99', spec: '82 pages · 8.5×11 in · 14pt large print', pages: 82,
    cover: '/images/book1-cover.jpg', coverAlt: 'Cover of Our Final Affairs Money Organizer, a large-print workbook for couples',
    promoUrl: 'https://youtube.com/shorts/zrKNa4hC8K4', amazonUrl: '',
  },
  {
    slug: 'digital-accounts-organizer-for-seniors',
    title: 'Digital Accounts Organizer for Seniors',
    subtitle: 'A Large-Print Password-Hint Workbook — Without Writing Full Passwords',
    metaTitle: 'Digital Accounts Organizer for Seniors: Large-Print Password-Hint Book',
    metaDescription: 'A large-print workbook for seniors to map bank, pension, insurance and online accounts using password hints only, never full passwords or PINs.',
    audience: 'For seniors · Large print',
    description: 'Map bank, pension, insurance and online accounts in one calm place using password hints only — never full passwords, PINs or account numbers.',
    points: ['The five master accounts that control the rest', 'Autopay list and subscription keep-or-cancel sweep', 'Two-step verification, recovery codes, legacy contacts', 'Scam checks and an official who-to-call page'],
    price: 'Paperback $12.99 · Kindle $5.99', spec: '128 pages · 8.5×11 in · 14pt large print', pages: 128,
    cover: '/images/book2-cover.jpg', coverAlt: 'Cover of Digital Accounts Organizer for Seniors, a large-print password-hint workbook',
    promoUrl: 'https://youtube.com/shorts/TDHEdaXAV64', amazonUrl: '',
  },
];

export interface Course { slug: string; title: string; metaTitle: string; metaDescription: string; audience: string; description: string; syllabus: string[]; status: string }
export const COURSES: Course[] = [
  {
    slug: 'salary-tax-basics', title: 'Salary Tax Basics', audience: 'Salaried employees & pensioners',
    metaTitle: 'Salary Tax Basics Course: Payslip, Form 16 & Tax Regimes Explained',
    metaDescription: 'An education-only course for salaried employees and pensioners in India: CTC, Form 16, TDS, old vs new tax regime and common deductions in plain language.',
    description: 'Understand your payslip and tax papers in plain language — concepts only, so you ask better questions.',
    syllabus: ['CTC vs in-hand: PF, NPS, gratuity', 'Form 16, TDS, investment-proof season', 'Old vs new regime concepts + calculator', '80C and common deductions, honestly', 'January–March salary TDS checklist'],
    status: 'Free starter lessons · Paid course waitlist open',
  },
  {
    slug: 'daily-accounts-money-habits', title: 'Daily Accounts & Money Habits', audience: 'Salaried families & small shops',
    metaTitle: 'Daily Accounts & Money Habits Course for Families and Small Shops',
    metaDescription: 'Learn one notebook calculation a day: salary-day division, daily shop accounts, EMI and credit-card clarity, with a free 7-day English–Bengali tracker.',
    description: 'One notebook calculation a day: salary-day division, daily shop accounts, weekly money review.',
    syllabus: ['Salary-day system: divide first, spend later', '7-Day Money Clarity Tracker (English–Bengali)', 'Shop daily accounts + GST buffer habit', 'EMI & credit-card minimum-due clarity', 'Emergency-fund stairs, festival funds'],
    status: 'Free 7-Day Tracker · Paid course waitlist open',
  },
  {
    slug: 'gst-basics-for-shop-owners', title: 'GST Basics for Shop Owners', audience: 'Small traders & shop owners',
    metaTitle: 'GST Basics for Shop Owners: A Plain-Language Course',
    metaDescription: 'An education-only GST course for small traders and shop owners in India: GST collected vs profit, input tax credit, composition scheme and daily records.',
    description: 'What GST collection really means for your cash and profit. Concepts only — no filing service.',
    syllabus: ['GST collected is not your profit', 'Invoice, input tax credit, buffer habit', 'Composition vs regular scheme concepts', 'Records a shop keeps every day', 'Common GST mistakes to avoid'],
    status: 'Free intro lessons · Paid course waitlist open',
  },
  {
    slug: 'retirement-money-organiser', title: 'Retirement Money Organiser', audience: 'Retirees, couples 60+, adult children',
    metaTitle: 'Retirement Money Organiser Course: Pension, Accounts & Documents',
    metaDescription: 'A calm, education-only course for retirees and couples 60+ to organise pension, bank, insurance and documents, with a yearly review routine.',
    description: 'Organise pension, bank, insurance and documents calmly, workbook in hand.',
    syllabus: ['Income calendar: what arrives, when', 'Accounts, bills, subscription sweep', 'Documents locator, beneficiary checks', 'Digital accounts without passwords', 'Annual review routine for couples'],
    status: 'Free checklist · Paid course waitlist open',
  },
];
export const waitlistHref = (title: string) => `mailto:casanjaybasak@gmail.com?subject=${encodeURIComponent(`Course waitlist: ${title}`)}`;
