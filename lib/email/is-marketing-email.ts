export type EmailClassificationInput = {
  subject: string;
  from: string;
  body: string;
  snippet?: string;
  labelIds?: string[];
};

const MARKETING_LABELS = new Set([
  "CATEGORY_PROMOTIONS",
  "CATEGORY_UPDATES",
  "CATEGORY_SOCIAL",
  "CATEGORY_FORUMS",
]);

const MARKETING_PATTERNS = [
  /\bunsubscribe\b/i,
  /\bnewsletter\b/i,
  /\bpromo(tion)?s?\b/i,
  /\bmarketing\b/i,
  /\breceipt\b/i,
  /\border\s+(confirmed|confirmation|shipped|delivered)\b/i,
  /\byour\s+order\b/i,
  /\binvoice\b/i,
  /\bpayment\s+(received|confirmed)\b/i,
  /\bno-?reply\b/i,
  /\bnoreply\b/i,
  /\bdeal(s)?\b/i,
  /\bdiscount\b/i,
  /\b%+\s*off\b/i,
  /\bsale\b/i,
  /\bflash\s+sale\b/i,
  /\blimited\s+time\s+offer\b/i,
  /\bverify\s+your\s+email\b/i,
  /\bsubscription\s+(renewed|success)\b/i,
  /\bwelcome\s+to\b/i,
];

export function isMarketingOrIgnoredEmail(input: EmailClassificationInput): boolean {
  if (input.labelIds?.some((id) => MARKETING_LABELS.has(id))) {
    return true;
  }

  const text = `${input.subject} ${input.from} ${input.snippet ?? ""} ${input.body}`.toLowerCase();

  return MARKETING_PATTERNS.some((pattern) => pattern.test(text));
}
