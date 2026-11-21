import { Fragment } from 'react';
import { textLinks } from '@brief/core';
import { Highlight } from '../../ui/Highlight';

export function BriefText({ text, query = '' }: { text: string; query?: string }) {
  return textLinks(text).map((part, index) => {
    const content = query ? <Highlight text={part.text} query={query} /> : part.text;
    return part.href ? (
      <a key={index} className="brief-text-link" href={part.href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    ) : (
      <Fragment key={index}>{content}</Fragment>
    );
  });
}
