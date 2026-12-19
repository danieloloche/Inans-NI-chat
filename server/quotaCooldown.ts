import crypto from "node:crypto";
import fs from "node:fs";

const COOLDOWN_FILE = "/tmp/inans-quota-cooldown.json";
const dailyQuotaCooldownUntil = new Map<string, number>();
const transientBusyUntil = new Map<string, number>();
const groundingQuotaCooldownUntil = new Map<string, number>();

export function isGroundingOnCooldown(apiKey?: string): boolean {
  const scoped = getScopedKey("__grounding__", apiKey);
  const until = groundingQuotaCooldownUntil.get(scoped);
  if (!until) return false;
  if (Date.now() >= until) {
    groundingQuotaCooldownUntil.delete(scoped);
    return false;
  }
  return true;
}

export function recordGroundingCooldown(apiKey?: string, durationMs = 10 * 60 * 1000): void {
  const scoped = getScopedKey("__grounding__", apiKey);
  groundingQuotaCooldownUntil.set(scoped, Date.now() + durationMs);
}

function getKeyFingerprint(apiKey?: string): string {
  const trimmed = String(apiKey || process.env.GEMINI_API_KEY || "").trim();
  if (!trimmed) return "default";
  return crypto.createHash("sha256").update(trimmed).digest("hex").slice(0, 12);
}

function getScopedKey(model: string, apiKey?: string): string {
  return `${getKeyFingerprint(apiKey)}::${model}`;
}

try {
  if (fs.existsSync(COOLDOWN_FILE)) {
    const raw = JSON.parse(fs.readFileSync(COOLDOWN_FILE, "utf8"));
    const now = Date.now();
    for (const [k, v] of Object.entries(raw || {})) {
      // Only load key-scoped entries (ignore legacy unscoped keys so API key updates apply cleanly)
      if (k.includes("::") && typeof v === "number" && v > now) {
        dailyQuotaCooldownUntil.set(k, v);
      }
    }
  }
} catch {}

function persistCooldowns(): void {
  try {
    const now = Date.now();
    const active: Record<string, number> = {};
    for (const [k, v] of dailyQuotaCooldownUntil.entries()) {
      if (v > now) active[k] = v;
    }
    fs.writeFileSync(COOLDOWN_FILE, JSON.stringify(active));
  } catch {}
}

export function isModelOnDailyQuotaCooldown(model: string, apiKey?: string): boolean {
  const scoped = getScopedKey(model, apiKey);
  const until = dailyQuotaCooldownUntil.get(scoped);
  if (!until) return false;
  if (Date.now() >= until) {
    dailyQuotaCooldownUntil.delete(scoped);
    return false;
  }
  return true;
}

export function isModelTemporarilyBusy(model: string, apiKey?: string): boolean {
  const scoped = getScopedKey(model, apiKey);
  const until = transientBusyUntil.get(scoped);
  if (!until) return false;
  if (Date.now() >= until) {
    transientBusyUntil.delete(scoped);
    return false;
  }
  return true;
}

export function recordTransientOverloadIfApplicable(
  model: string,
  err: any,
  apiKey?: string,
  ttlMs = 60_000
): boolean {
  const msg = String(err?.message || err || "");
  const isOverloaded =
    err?.status === 503 ||
    err?.status === "UNAVAILABLE" ||
    /503|unavailable|high demand|overloaded|timed out/i.test(msg);

  if (!isOverloaded) return false;
  const scoped = getScopedKey(model, apiKey);
  transientBusyUntil.set(scoped, Date.now() + ttlMs);
  return true;
}

export function getResilientModelChain(preferredModels: string[], apiKey?: string): string[] {
  const nonQuota = preferredModels.filter((m) => !isModelOnDailyQuotaCooldown(m, apiKey));
  if (nonQuota.length === 0) return [];
  const calm = nonQuota.filter((m) => !isModelTemporarilyBusy(m, apiKey));
  const busy = nonQuota.filter((m) => isModelTemporarilyBusy(m, apiKey));
  return [...calm, ...busy];
}

export function recordDailyQuotaIfApplicable(model: string, err: any, apiKey?: string): boolean {
  const msg = String(err?.message || err || "");
  const isDaily = /per day|generaterequestsperday|retry in \d+h/i.test(msg);
  const isRateLimit =
    err?.status === 429 ||
    err?.status === "RESOURCE_EXHAUSTED" ||
    /resource_exhausted|\b429\b|quota/i.test(msg);

  const scoped = getScopedKey(model, apiKey);

  if (isDaily) {
    let cooldownMs = 12 * 60 * 60 * 1000;
    const retrySecMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    const hourMatch = msg.match(/retry in\s+(\d+)h/i);
    if (retrySecMatch) {
      cooldownMs = Math.min(Math.max(parseInt(retrySecMatch[1], 10) * 1000, 15 * 60 * 1000), 24 * 60 * 60 * 1000);
    } else if (hourMatch) {
      cooldownMs = Math.min(Math.max(parseInt(hourMatch[1], 10) * 60 * 60 * 1000, 30 * 60 * 1000), 24 * 60 * 60 * 1000);
    }
    dailyQuotaCooldownUntil.set(scoped, Date.now() + cooldownMs);
    persistCooldowns();
    return true;
  }

  if (isRateLimit) {
    let shortCooldownMs = 45 * 1000;
    const retrySecMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    if (retrySecMatch) {
      shortCooldownMs = Math.min(Math.max(parseInt(retrySecMatch[1], 10) * 1000, 15 * 1000), 5 * 60 * 1000);
    }
    dailyQuotaCooldownUntil.set(scoped, Date.now() + shortCooldownMs);
  }
  return false;
}
