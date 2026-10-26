import { safeExternal } from '@brief/core';
export function ChatInline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))/g).map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        const link = part.match(/^\[([^\]]+)\]\((.+)\)$/),
          url = link && safeExternal(link[2]);
        return url ? (
          <a key={index} href={url} target="_blank" rel="noopener noreferrer">
            {link![1]}
          </a>
        ) : (
          part
        );
      })}
    </>
  );
}
