// Small home page effects with no animation library, like useReveal.
// Styles are .arc-word and .arc-spot in index.css.
import { Fragment } from 'react';

// Splits by WORD only: splitting Arabic by letter breaks the joined script.
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <Fragment key={`${i}-${word}`}>
          {i > 0 && ' '}
          <span className="arc-word" style={{ animationDelay: `${(from + i) * 90}ms` }}>
            {word}
          </span>
        </Fragment>
      ))}
    </>
  );
}
