type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const rules = new Map<string, Intl.PluralRules>();

/** Picks the word form for a count: plural("en", 2, { one: "day", other: "days" }). */
export function plural(code: string, count: number, forms: Forms) {
  if (!rules.has(code)) rules.set(code, new Intl.PluralRules(code));
  return forms[rules.get(code)!.select(count)] ?? forms.other;
}
