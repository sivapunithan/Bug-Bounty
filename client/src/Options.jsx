import { Check, X } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'];

// Phones: tap to select, in this student's own order. Projector: results with how many chose each.
export default function Options({ options, order = options.map((_, i) => i), chosen = null, results = null, closed = false, onPick = null }) {
  const answered = results ? results.counts.reduce((sum, n) => sum + n, 0) : 0;

  return (
    <div className={`options ${results ? 'done' : ''}`} role={onPick ? 'radiogroup' : undefined} aria-label="Answers">
      {order.map((i, position) => {
        const right = results?.correct === i;
        const wrong = results && !right && chosen === i;
        const classes = ['option', chosen === i && 'chosen', right && 'right'].filter(Boolean).join(' ');
        const Tag = onPick ? 'button' : 'div';
        return (
          <Tag
            key={i}
            className={classes}
            {...(onPick && { type: 'button', role: 'radio', 'aria-checked': chosen === i, disabled: closed, onClick: () => onPick(i) })}
          >
            {/* no letters on the projector: they differ from phone to phone */}
            {onPick && <span className="letter">{LETTERS[position]}</span>}
            <code>{options[i]}</code>
            {/* phones: say in words what happened, not only by colour */}
            {onPick && results && (right || wrong) && (
              <span className="tag">{right ? (chosen === i ? 'Your answer, correct' : 'Correct answer') : 'Your answer'}</span>
            )}
            {(right || (onPick && chosen === i && !results)) && <Check className="mark-icon" size="1.5em" aria-hidden="true" />}
            {wrong && onPick && <X className="mark-icon" size="1.5em" aria-hidden="true" />}
            {results && !onPick && (
              <>
                <span className="count">{results.counts[i]}</span>
                <span className="share" style={{ width: `${answered ? (results.counts[i] / answered) * 100 : 0}%` }} />
              </>
            )}
          </Tag>
        );
      })}
    </div>
  );
}
