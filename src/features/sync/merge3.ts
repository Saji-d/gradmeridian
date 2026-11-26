/**
 * Three-way merge for recovering changes made while a save could not be sent. `mine` and `theirs` both started
 * from `base`. A change on one side applies; where both changed the same value, theirs (already saved) stays and
 * the clash is reported so the other value is not discarded unseen. Something deleted in the saved copy is never
 * brought back.
 */
export const canonical = (value: unknown): string => JSON.stringify(value, (_, entry) =>
  entry && typeof entry === "object" && !Array.isArray(entry)
    ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))) : entry) ?? "";

type Plain = Record<string, unknown>;
const isPlain = (value: unknown): value is Plain => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const identity = (item: unknown) => isPlain(item) && typeof item.id === "string" ? item.id : canonical(item);

export function merge3(base: unknown, mine: unknown, theirs: unknown, path = ""): { value: unknown; clashes: string[] } {
  const same = (a: unknown, b: unknown) => canonical(a) === canonical(b);
  if (same(mine, theirs) || same(mine, base)) return { value: theirs, clashes: [] };
  if (same(theirs, base)) return { value: mine, clashes: [] };
  const clashes: string[] = [];
  const nested = (before: unknown, a: unknown, b: unknown, at: string) => {
    const result = merge3(before, a, b, at);
    clashes.push(...result.clashes);
    return result.value;
  };
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const index = (list: unknown) => new Map((Array.isArray(list) ? list : []).map((item) => [identity(item), item]));
    const [was, here, there] = [index(base), index(mine), index(theirs)];
    const value = [...new Set([...there.keys(), ...here.keys()])].flatMap((key) => {
      const [before, a, b] = [was.get(key), here.get(key), there.get(key)];
      if (a !== undefined && b !== undefined) return [nested(before, a, b, `${path}.${key}`)];
      // New on one side.
      if (before === undefined) return [a ?? b];
      // Removed here and untouched there, or the reverse: the removal applies.
      if (same(a ?? b, before)) return [];
      // Removed on one side and edited on the other: what is saved stays as it is, present or deleted.
      clashes.push(`${path}.${key}`);
      return b === undefined ? [] : [b];
    });
    return { value, clashes };
  }
  if (isPlain(mine) && isPlain(theirs)) {
    const before = isPlain(base) ? base : {};
    const value = Object.fromEntries([...new Set([...Object.keys(theirs), ...Object.keys(mine)])]
      .map((key) => [key, nested(before[key], mine[key], theirs[key], `${path}.${key}`)])
      .filter(([, entry]) => entry !== undefined));
    return { value, clashes };
  }
  return { value: theirs, clashes: [path || "record"] };
}
