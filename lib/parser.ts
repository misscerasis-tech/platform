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
    parserNote: "Parsed with local business rules. Add OpenAI credentials to enable semantic parsing.",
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
    return match(matches[0].country.id, matches[0].country.name, 0.92, [], "Country mentioned in text.");
  }

  if (matches.length > 1) {
    return match(
      matches[0].country.id,
      matches[0].country.name,
      0.74,
      matches.slice(1).map((item) => item.country.name),
      "Multiple country signals found."
    );
  }

  return match(null, null, 0.2, countries.slice(0, 4).map((country) => country.name), "No explicit country found.");
}

function resolveCustomer(rawText: string, customers: Customer[], countries: Country[], matchedCountryId: string | null): EntityMatch {
  const text = normalize(rawText);
  const direct = customers.find((customer) => text.includes(normalize(customer.companyName)));
  if (direct) return match(direct.id, direct.companyName, 0.94, [], "Customer name found in text.");

  if (matchedCountryId) {
    const candidates = customers.filter((customer) => customer.countryId === matchedCountryId);
    if (candidates.length === 1) {
      return match(candidates[0].id, candidates[0].companyName, 0.72, [], "Single active customer in matched country.");
    }

    if (candidates.length > 1) {
      return match(
        candidates[0].id,
        candidates[0].companyName,
        0.55,
        candidates.slice(1).map((customer) => customer.companyName),
        "Country matched, but multiple customers are possible."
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

  if (matches.length === 1) return match(matches[0].id, matches[0].name, 0.9, [], "Product mentioned in text.");

  if (matches.length > 1) {
    return match(matches[0].id, matches[0].name, 0.7, matches.slice(1).map((product) => product.name), "Multiple product signals found.");
  }

  return match(null, null, 0.35, products.map((product) => product.name), "No explicit product found.");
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
  if (direct) return match(direct.id, direct.name, 0.94, [], "Project name found in text.");

  const candidates = projects.filter((project) => {
    if (customerId && project.customerId !== customerId) return false;
    if (countryId && project.countryId !== countryId) return false;
    if (productId && project.productId !== productId) return false;
    return customerId || countryId || productId;
  });

  if (candidates.length === 1) return match(candidates[0].id, candidates[0].name, 0.84, [], "Unique project matched from available entities.");

  if (candidates.length > 1) {
    return match(candidates[0].id, candidates[0].name, 0.56, candidates.slice(1).map((project) => project.name), "Multiple projects are possible.");
  }

  return match(null, null, 0.22, projects.slice(0, 5).map((project) => project.name), "No project could be matched confidently.");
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
  return country ? `Country matched to ${country.name}, but no customer could be selected confidently.` : "No customer signal found.";
}

