import { linkedChats } from '@brief/core';
import { useStore } from '../../data/Store';
export function ChatRecords({ id }: { id: string }) {
  const store = useStore(),
    ids = store.data.briefs
      .filter((brief) => linkedChats(brief.id, store.data).some((chat) => chat.id === id))
      .map((brief) => brief.id),
    questions = store.data.questions.filter(
      (question) => ids.includes(question.brief_id) && (question.answered_at || question.dismissed_at),
    ),
    approvals = store.data.approvals.filter((approval) => approval.chat_id === id && approval.state !== 'waiting');
  return (
    <>
      {questions.map((question) => (
        <article className={'settled-record' + (question.dismissed_at ? ' muted' : '')} key={question.id}>
          <span>
            {question.dismissed_at ? 'waved off' : 'answered'} · {question.agent ?? 'agent'}
          </span>
          <p>{question.question}</p>
          {question.answer_picks?.length ? <p>{question.answer_picks.join(' · ')}</p> : null}
          {question.answer_note && <p>— {question.answer_note}</p>}
        </article>
      ))}
      {approvals.map((approval) => (
        <article className="settled-record" key={approval.id}>
          <span>{approval.state === 'allowed' ? 'allowed once' : 'denied'} · decision saved</span>
          <p>{approval.command}</p>
        </article>
      ))}
    </>
  );
}
