import { Fragment } from 'react';
import type { ComponentProps } from 'react';
import { textLinks } from '../../../packages/core/src/textLinks';
import { colors, fonts } from '../design/tokens';
import { Text } from './Text';

type Props = Omit<ComponentProps<typeof Text>, 'children'> & {
  children: string;
  onLinkPress?: (href: string) => void;
};

export function MarkdownText({ children, onLinkPress, ...props }: Props) {
  const parts = children.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  const renderText = (text: string) => onLinkPress ? textLinks(text).map(({ text, href }, index) => href ? (
    <Text key={index} size={props.size} weight={props.weight} accessibilityRole="link" onPress={() => onLinkPress(href)} color={colors.live} style={{ textDecorationLine: 'underline' }}>
      {text}
    </Text>
  ) : text) : text;

  return <Text {...props}>{parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <Text key={index} size={props.size} color={props.color} style={{ fontFamily: fonts.semibold }}>{renderText(part.slice(2, -2))}</Text>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <Text key={index} size={props.size} color={props.color} style={{ fontStyle: 'italic' }}>{renderText(part.slice(1, -1))}</Text>;
    }
    return <Fragment key={index}>{renderText(part)}</Fragment>;
  })}</Text>;
}
