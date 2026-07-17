import type { DbContact, DbCustomer, MatchKind, WorkflowContext } from "./models";

export interface EntityMatch<T> {
  kind: MatchKind;
  entity: T | null;
  candidates: Array<{ entity: T; score: number; reasons: string[] }>;
  confidence: number;
  reasons: string[];
}

export interface ExtractedEntities {
  customerName?: string;
  contactName?: string;
  countryName?: string;
  quantity?: number;
  dateHint?: string;
}

const countries = [
  { name: "韩国", aliases: ["韩国", "korea", "south korea", "kr"] },
  { name: "沙特", aliases: ["沙特", "saudi", "ksa"] },
  { name: "巴西", aliases: ["巴西", "brazil"] },
  { name: "墨西哥", aliases: ["墨西哥", "mexico"] },
  { name: "俄罗斯", aliases: ["俄罗斯", "russia"] }
];

export function extractEntities(rawText: string): ExtractedEntities {
  const text = rawText.trim();
  const relationship = text.match(/([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,40})\s*(?:是|说)\s*([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\s-]{1,50})\s*(?:客户|的老板|老板|代理)/i);
  const contactName =
    relationship?.[1] ??
    matchFirst(text, [
      /(?:联系|找|跟进)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})(?:，|,|。|\.|\s|$)/i,
      /和\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,40})\s*(?:约|会议|见面)/i,
      /约(?!会)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,40}?)(?:会议|见面|约会|，|,|\s|$)/i
    ]) ??
    matchFirst(text, [/([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{1,40})\s*是/]);

  const explicitCustomer =
    relationship?.[2] ??
    matchFirst(text, [/是\s*([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\s-]{1,50})\s*客户/, /([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\s-]{1,50})\s*客户/]);
  const country = countries.find((item) => item.aliases.some((alias) => text.toLowerCase().includes(alias.toLowerCase())));
  const quantityMatch = text.match(/(\d+)\s*台/);

  return {
    customerName: cleanupCustomerName(explicitCustomer, country?.name),
    contactName: cleanupContactName(contactName),
    countryName: country?.name,
    quantity: quantityMatch ? Number(quantityMatch[1]) : undefined,
    dateHint: text.includes("下周二") ? "下周二" : text.includes("下周") ? "下周" : undefined
  };
}

export function resolveCustomer(context: WorkflowContext, extracted: ExtractedEntities): EntityMatch<DbCustomer> {
  const needle = normalize(extracted.customerName ?? extracted.countryName ?? "");
  const scored = context.recentCustomers.concat(context.provisionalCustomers).map((customer) => scoreCustomer(customer, needle, extracted));
  return pick(scored);
}

export function resolveContact(context: WorkflowContext, extracted: ExtractedEntities): EntityMatch<DbContact> {
  const needle = normalize(extracted.contactName ?? "");
  const scored = context.recentContacts.map((contact) => scoreContact(contact, needle, extracted));
  return pick(scored);
}

function scoreCustomer(customer: DbCustomer, needle: string, extracted: ExtractedEntities) {
  const reasons: string[] = [];
  let score = 0;
  const names = [customer.companyName, ...customer.aliases].map(normalize);

  if (needle && names.includes(needle)) {
    score += 90;
    reasons.push("名称完全匹配");
  } else if (needle && names.some((name) => name.includes(needle) || needle.includes(name))) {
    score += 65;
    reasons.push("名称高度相似");
  }

  if (extracted.countryName && names.some((name) => name.includes(normalize(extracted.countryName!)))) {
    score += 20;
    reasons.push("国家线索匹配");
  }

  if (customer.entityStatus === "confirmed") {
    score += 5;
    reasons.push("已确认客户");
  }

  return { entity: customer, score, reasons };
}

function scoreContact(contact: DbContact, needle: string, extracted: ExtractedEntities) {
  const reasons: string[] = [];
  let score = 0;
  const names = [contact.name, ...contact.aliases].map(normalize);

  if (needle && names.includes(needle)) {
    score += 90;
    reasons.push("联系人名称完全匹配");
  } else if (needle && names.some((name) => name.includes(needle) || needle.includes(name))) {
    score += 65;
    reasons.push("联系人名称相似");
  }

  if (extracted.customerName && contact.customerId) {
    score += 5;
    reasons.push("联系人已有客户关系");
  }

  return { entity: contact, score, reasons };
}

function pick<T>(scored: Array<{ entity: T; score: number; reasons: string[] }>): EntityMatch<T> {
  const candidates = scored.filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
  if (!candidates.length) return { kind: "no_match", entity: null, candidates: [], confidence: 0, reasons: ["没有合理匹配"] };
  const [first, second] = candidates;

  if (first.score >= 80 && (!second || first.score - second.score >= 20)) {
    return { kind: "exact_match", entity: first.entity, candidates, confidence: first.score / 100, reasons: first.reasons };
  }

  if (first.score >= 55 && (!second || first.score - second.score >= 15)) {
    return { kind: "likely_match", entity: first.entity, candidates, confidence: first.score / 100, reasons: first.reasons };
  }

  return { kind: "multiple_matches", entity: null, candidates: candidates.slice(0, 5), confidence: first.score / 100, reasons: ["存在多个合理匹配"] };
}

function matchFirst(text: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function cleanupCustomerName(value: string | undefined, countryName: string | undefined) {
  if (!value && countryName) return `${countryName}客户`;
  if (!value) return undefined;
  const cleaned = value.replace(/下周|约|和|跟进|的|老板|表示|确认/g, "").trim();
  if (countryName && normalize(cleaned) === normalize(countryName)) return `${countryName}客户`;
  return cleaned;
}

function cleanupContactName(value: string | undefined) {
  if (!value) return undefined;
  const cleaned = value.replace(/下周|约|和|联系|找|跟进|会议|见面|约会|的具体时间|具体时间/g, "").trim();
  return cleaned || undefined;
}

export function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
