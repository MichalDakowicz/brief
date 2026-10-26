import { age, type Question } from '@brief/core';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function BriefQuestions({ questions, answer }: { questions: Question[]; answer: (id: string) => void }) {
  if (!questions.length) return null;
  const waiting = questions.filter((q) => !q.answered_at && !q.dismissed_at).length;
  const settled = [
    questions.filter((q) => q.answered_at).length + ' answered',
    questions.filter((q) => q.dismissed_at).length + ' waved off',
  ].filter((s) => !s.startsWith('0'));
  return (
    <section className="thread-section thread-questions">
      <h2 className={'section-label ' + (waiting ? 'amber' : '')}>
        questions <span>{waiting ? waiting + ' waiting' : settled.join(' · ')}</span>
      </h2>
      {questions.map((q) => {
        const pending = !q.answered_at && !q.dismissed_at;
        return (
          <article
            className={'thread-question ' + (pending ? 'waiting' : q.dismissed_at ? 'off' : 'answered')}
            key={q.id}
          >
            <span className="question-stamp">
              <PrototypeIcon source="brief" name={pending ? 'fail' : q.answered_at ? 'check' : 'x'} size={12} />
              {pending ? 'waiting' : q.answered_at ? 'answered' : 'waved off'} · {q.agent ?? 'agent'} ·{' '}
              {age(q.created_at)}
            </span>
            <p className="question-copy">{q.question}</p>
            {pending ? (
              <button className="question-answer" onClick={() => answer(q.id)}>
                <PrototypeIcon name="v-state" size={14} />
                {q.options.length ? q.options.length + ' choices' : 'write an answer'} <kbd>a</kbd>
              </button>
            ) : q.answered_at ? (
              <>
                {q.options.map((option) => (
                  <div key={option} className={'question-option ' + (q.answer_picks?.includes(option) ? 'picked' : '')}>
                    <PrototypeIcon source="brief" name={q.answer_picks?.includes(option) ? 'tick' : 'box'} size={16} />
                    <span>{option}</span>
                  </div>
                ))}
                {q.answer_note && <p className="question-note">— {q.answer_note}</p>}
              </>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
