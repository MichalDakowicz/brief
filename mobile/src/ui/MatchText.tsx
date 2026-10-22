import type { ComponentProps } from 'react';
import { Text } from './Text';
import { colors } from '../design/tokens';

export function MatchText({ children, query, ...props }: ComponentProps<typeof Text> & { children: string; query: string }) {
  const search = query.trim().toLocaleLowerCase(); if (!search) return <Text {...props}>{children}</Text>;
  const parts: React.ReactNode[] = []; const lower = children.toLocaleLowerCase(); let start = 0; let index: number;
  while ((index = lower.indexOf(search, start)) >= 0) { parts.push(children.slice(start, index)); parts.push(<Text key={index} {...props} style={{ backgroundColor: '#A3E63333', textDecorationLine: 'underline', textDecorationColor: colors.live }}>{children.slice(index, index + search.length)}</Text>); start = index + search.length; }
  parts.push(children.slice(start)); return <Text {...props}>{parts}</Text>;
}
