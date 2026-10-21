import { Text } from './Text';
import { fonts } from '../design/tokens';
import type { ComponentProps } from 'react';

export function MarkdownText({ children, ...props }: Omit<ComponentProps<typeof Text>, 'children'> & { children: string }) {
  const parts = children.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  return <Text {...props}>{parts.map((part, index) => part.startsWith('**') && part.endsWith('**') ? <Text key={index} size={props.size} color={props.color} style={{ fontFamily: fonts.semibold }}>{part.slice(2, -2)}</Text> : part.startsWith('*') && part.endsWith('*') ? <Text key={index} size={props.size} color={props.color} style={{ fontStyle: 'italic' }}>{part.slice(1, -1)}</Text> : part)}</Text>;
}
