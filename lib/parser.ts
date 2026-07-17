import type { Country, Customer, EntityMatch, ParseResult, Product, Project, WorkspaceData } from "./types";
import { classifyText, deriveWritePolicy, materializeActions } from "./rules";

export function parseWithLocalRules(rawText: string, activityTime: string, workspace: WorkspaceData): ParseResult {
  const language = detectLanguage(rawText);
  const country = resolveCountry(rawText, workspace.countries);
  const customer = resolveCustomer(rawText, workspace.customers, workspace.countries, country.matchedId);
  const product = resolveProduct(rawText, workspace.products);
  const project = resolveProject(rawText, workspace.projects, customer.matchedId, country.matchedId, product.matchedId);
  const selectedCountry = workspace.countries.find((item) => item.id === (country.matchedId ?? projectCountryId(project, workspace.projects)));
  const plan = classifyText(rawText);

  const partial = {
    parserMode: "local_rules" as const,
    parserNote: "已使用本地业务规则解析。配置 OpenAI 密钥后可启用语义解析。",
    rawActivity: {
      rawText,
      sourceChannel: "Manual" as const,
      activityTime,
      language
    },
    entityResolution: {
      customer,
      project,
      country,
      product
    },
    structuredEvent: {
      eventType: plan.eventType,
      suggestedStage: plan.suggestedStage,
      customerIntent: plan.customerIntent,
      customerCommitment: plan.customerCommitment,
      blockedReason: plan.blockedReason,
      commitmentDate: null,
      riskSignals: plan.riskSignals,
      missingInfo: plan.missingInfo
    },
    recommendedActions: materializeActions(plan, activityTime, selectedCountry)
  };

  return {
    ...partial,
    writePolicy: deriveWritePolicy(partial)
  };
}

function resolveCountry(rawText: string, countries: Country[]): EntityMatch {
  const text = normalize(rawText);
  const matches = countries
    .map((country) => {
      const names = [country.name, country.chineseName, ...country.aliases].map(normalize);
      const matched = names.some((name) => text.includes(name));
      return { country, matched };
    })
    .filter((item) => item.matched);

  if (matches.length === 1) {
    return match(matches[0].country.id, matches[0].country.name, 0.92, [], "文本中明确提到了该国家。");
  }

  if (matches.length > 1) {
    return match(
      matches[0].country.id,
      matches[0].country.name,
      0.74,
      matches.slice(1).map((item) => item.country.name),
      "文本中出现了多个国家信号。"
    );
  }

  return match(null, null, 0.2, countries.slice(0, 4).map((country) => country.name), "未识别到明确国家。");
}

function resolveCustomer(rawText: string, customers: Customer[], countries: Country[], matchedCountryId: string | null): EntityMatch {
  const text = normalize(rawText);
  const direct = customers.find((customer) => text.includes(normalize(customer.companyName)));
  if (direct) return match(direct.id, direct.companyName, 0.94, [], "文本中明确提到了客户名称。");

  if (matchedCountryId) {
    const candidates = customers.filter((customer) => customer.countryId === matchedCountryId);
    if (candidates.length === 1) {
      return match(candidates[0].id, candidates[0].companyName, 0.72, [], "该国家当前只有一个活跃客户候选。");
    }

    if (candidates.length > 1) {
      return match(
        candidates[0].id,
        candidates[0].companyName,
        0.55,
        candidates.slice(1).map((customer) => customer.companyName),
        "已识别国家，但存在多个可能客户。"
      );
    }
  }

  return match(
    null,
    null,
    0.25,
    customers.slice(0, 5).map((customer) => customer.companyName),
    countryFallbackNote(matchedCountryId, countries)
  );
}

function resolveProduct(rawText: string, products: Product[]): EntityMatch {
  const text = normalize(rawText);
  const matches = products.filter((product) => {
    const names = [product.name, ...product.aliases].map(normalize);
    return names.some((name) => text.includes(name));
  });

  if (matches.length === 1) return match(matches[0].id, matches[0].name, 0.9, [], "文本中明确提到了产品。");

  if (matches.length > 1) {
    return match(matches[0].id, matches[0].name, 0.7, matches.slice(1).map((product) => product.name), "文本中出现多个产品信号。");
  }

  return match(null, null, 0.35, products.map((product) => product.name), "未识别到明确产品。");
}

function resolveProject(
  rawText: string,
  projects: Project[],
  customerId: string | null,
  countryId: string | null,
  productId: string | null
): EntityMatch {
  const text = normalize(rawText);
  const direct = projects.find((project) => text.includes(normalize(project.name)));
  if (direct) return match(direct.id, direct.name, 0.94, [], "文本中明确提到了项目名称。");

  const candidates = projects.filter((project) => {
    if (customerId && project.customerId !== customerId) return false;
    if (countryId && project.countryId !== countryId) return false;
    if (productId && project.productId !== productId) return false;
    return customerId || countryId || productId;
  });

  if (candidates.length === 1) return match(candidates[0].id, candidates[0].name, 0.84, [], "根据已识别实体匹配到唯一项目。");

  if (candidates.length > 1) {
    return match(candidates[0].id, candidates[0].name, 0.56, candidates.slice(1).map((project) => project.name), "存在多个可能项目。");
  }

  return match(null, null, 0.22, projects.slice(0, 5).map((project) => project.name), "未能高置信度匹配项目。");
}

function detectLanguage(rawText: string): ParseResult["rawActivity"]["language"] {
  const hasChinese = /[\u4e00-\u9fff]/.test(rawText);
  const hasLatin = /[a-z]/i.test(rawText);
  if (hasChinese && hasLatin) return "mixed";
  return hasChinese ? "zh" : "en";
}

function projectCountryId(project: EntityMatch, projects: Project[]) {
  return projects.find((item) => item.id === project.matchedId)?.countryId ?? null;
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function match(matchedId: string | null, displayName: string | null, confidence: number, alternatives: string[], resolutionNote: string): EntityMatch {
  return {
    matchedId,
    displayName,
    confidence,
    alternatives,
    resolutionNote
  };
}

function countryFallbackNote(countryId: string | null, countries: Country[]) {
  const country = countries.find((item) => item.id === countryId);
  return country ? `已匹配到 ${country.name}，但客户仍不明确。` : "未识别到客户信号。";
}
