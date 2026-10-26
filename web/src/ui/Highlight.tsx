export function Highlight({ text, query }: { text: string; query: string }) {
  const words =
    query
      .replace(/\b\w+:("[^"]+"|\S+)/g, '')
      .match(/\S+/g)
      ?.map((word) => word.replaceAll('"', '').toLowerCase())
      .filter((word) => !!word && !word.startsWith('-')) ?? [];
  const pieces: { text: string; match: boolean }[] = [];
  let remaining = text;
  while (remaining && words.length) {
    const matches = words
      .map((word) => ({ word, at: remaining.toLowerCase().indexOf(word) }))
      .filter((match) => match.at >= 0)
      .sort((a, b) => a.at - b.at);
    if (!matches.length) break;
    const { word, at } = matches[0];
    if (at) pieces.push({ text: remaining.slice(0, at), match: false });
    pieces.push({ text: remaining.slice(at, at + word.length), match: true });
    remaining = remaining.slice(at + word.length);
  }
  if (remaining) pieces.push({ text: remaining, match: false });
  return <>{pieces.map((piece, index) => (piece.match ? <mark key={index}>{piece.text}</mark> : piece.text))}</>;
}
