/** A nation and the houses in it. A house belongs to exactly one nation. */
export interface Nation {
  name: string;
  houses: string[];
}

/** Shape of the saved list. Only the GM ever receives it. */
export interface WorldNationsFile {
  nations: Nation[];
}

/** The GM's list, plus anything people already belong to that isn't on it (from an import). */
export function nationTree(
  listed: readonly Nation[],
  people: readonly { house: string; nation: string }[],
): Nation[] {
  const tree = new Map<string, Set<string>>(listed.map(({ name, houses }) => [name, new Set(houses)]));
  for (const { house, nation } of people) {
    if (nation === '') continue;
    const houses = tree.get(nation) ?? new Set<string>();
    if (house !== '') houses.add(house);
    tree.set(nation, houses);
  }
  return [...tree]
    .map(([name, houses]) => ({ name, houses: [...houses].sort((a, b) => a.localeCompare(b)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
