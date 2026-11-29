'use strict';

/**
 * Normalize publish rules to { block: string[], warn: string[] }.
 * Legacy array form is treated as hard blocks only.
 */
function normalizeRules(rules) {
  if (!rules) {
    return { block: [], warn: [] };
  }

  if (Array.isArray(rules)) {
    return {
      block: rules.filter(Boolean),
      warn: [],
    };
  }

  if (typeof rules === 'object') {
    return {
      block: Array.isArray(rules.block) ? rules.block.filter(Boolean) : [],
      warn: Array.isArray(rules.warn) ? rules.warn.filter(Boolean) : [],
    };
  }

  return { block: [], warn: [] };
}

function deepPopulateFromPaths(paths) {
  const populate = {};

  for (const rule of paths) {
    const [root] = rule.split('.');
    if (rule.includes('.')) {
      populate[root] = true;
    }
  }

  return Object.keys(populate).length > 0 ? populate : undefined;
}

function isEmptyPath(obj, path) {
  const value = path.split('.').reduce((acc, key) => {
    if (acc == null) return undefined;
    return acc[key];
  }, obj);

  if (value == null) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;

  return false;
}

function evaluateDocument(draft, rulesInput) {
  const rules = normalizeRules(rulesInput);
  const missingBlock = rules.block.filter((path) => isEmptyPath(draft, path));
  const missingWarn = rules.warn.filter((path) => isEmptyPath(draft, path));

  return {
    rules,
    missingBlock,
    missingWarn,
    canPublish: missingBlock.length === 0,
  };
}

module.exports = {
  normalizeRules,
  deepPopulateFromPaths,
  isEmptyPath,
  evaluateDocument,
};
