import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { inboxBriefs, waitingBriefQuestions } from '@brief/core/briefPresentation';
import { colors } from '../../design/tokens';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Text } from '../../ui/Text';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { AnswerSheet } from './AnswerSheet';
import { BriefAnswerChip } from './BriefAnswerChip';
import { BriefRow } from './BriefRow';
import { FileSheet } from './FileSheet';
import { useBriefActions } from './useBriefActions';

export function BriefList({ waiting, unfiled, groups }: ReturnType<typeof inboxBriefs>) {
  const { data } = useData();
  const nav = useNavigation();
  const actions = useBriefActions();
  const [held, setHeld] = useState<string[]>([]);
  const [answerId, setAnswerId] = useState<string>();
  const [fileIds, setFileIds] = useState<string[]>();
  const [folded, setFolded] = useState<string[]>([]);
  const activeSelection = [...waiting, ...unfiled].filter(brief => held.includes(brief.id));
  const filingSelection = unfiled.filter(brief => held.includes(brief.id)).map(brief => brief.id);
  const toggleHeld = (id: string) => setHeld(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id]);
  const section = (label: string, count: number, needsYou = false) => (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: !folded.includes(label) }}
      accessibilityLabel={label + ', ' + count} onPress={() => setFolded(old => old.includes(label) ? old.filter(value => value !== label) : [...old, label])}
      style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Icon name={needsYou ? 'question' : 'inbox'} size={15} color={needsYou ? colors.amber : colors.muted} />
      <Text accessibilityRole="header" size={15} weight="semibold" color={needsYou ? colors.amber : colors.text}>{label}</Text>
      <Text mono muted size={12}>{count}</Text>
    </Pressable>
  );
  const row = (brief: (typeof waiting)[number], filing = false) => (
    <BriefRow key={brief.id} brief={brief} inbox selecting={!!activeSelection.length} held={held.includes(brief.id)}
      onHold={() => toggleHeld(brief.id)} onMenu={() => actions.menu(brief)}
      file={filing ? () => setFileIds([brief.id]) : undefined} />
  );
  return (
    <View style={{ gap: 16 }}>
      {!!waiting.length && <View style={{ gap: 2 }}>
        {section('needs you', waiting.length, true)}
        {!folded.includes('needs you') && waiting.map(brief => {
          const questions = waitingBriefQuestions(data.questions, brief.id);
          return <View key={brief.id}>
            {row(brief)}
            {!!questions.length && <View style={{ marginLeft: 40, marginBottom: 10 }}>
              <BriefAnswerChip optionCount={questions[0]!.options.length} questionCount={questions.length} onPress={() => setAnswerId(brief.id)} />
            </View>}
          </View>;
        })}
      </View>}
      {!!unfiled.length && <View style={{ gap: 2 }}>
        {section('to brief', unfiled.length)}
        {!folded.includes('to brief') && groups.map(group => <View key={group.id}>
          <Text accessibilityRole="header" mono muted size={12} style={{ paddingVertical: 10 }}>{group.label}</Text>
          {group.briefs.map(brief => row(brief, true))}
        </View>)}
      </View>}
      {!!activeSelection.length && <View style={{ padding: 8, gap: 8, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.panel, borderRadius: 20 }}>
        <Text mono muted size={12}>{activeSelection.length} held</Text>
        <Button label="file" tone="live" disabled={!filingSelection.length} onPress={() => setFileIds(filingSelection)} />
        <Button label="send" onPress={() => nav.go({ screen: 'new-chat', briefIds: activeSelection.map(brief => brief.id) })} />
        <Button label="copy prompt" onPress={() => { void actions.copyPrompt(activeSelection); }} />
        <Button label="set state" onPress={() => actions.setState(activeSelection)} />
        <Button label="drop" tone="rose" onPress={() => { void actions.drop(activeSelection); setHeld([]); }} />
        <IconButton name="close" label="clear held" onPress={() => setHeld([])} />
      </View>}
      {answerId && <AnswerSheet questions={waitingBriefQuestions(data.questions, answerId)} onClose={() => setAnswerId(undefined)} />}
      {fileIds && <FileSheet ids={fileIds} onClose={() => { setFileIds(undefined); setHeld([]); }} />}
    </View>
  );
}
