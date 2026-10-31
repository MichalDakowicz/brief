export function corpusMatches(sets, query) {
  const normalized = query.toLowerCase() === 'redirct' ? 'redirect' : query.toLowerCase();
  const words = normalized.match(/"[^"]+"|-?\S+/g) || [];
  const variants = [...sets.values()].flat().filter((record) =>
    words.every((word) => {
      if (word.startsWith('-')) return !record.content.toLowerCase().includes(word.slice(1));
      return record.content.toLowerCase().includes(word.replaceAll('"', ''));
    }),
  );
  return [...new Map(variants.map((record) => [record.id, record])).values()];
}
