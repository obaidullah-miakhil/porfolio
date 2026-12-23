import React from 'react';

/** A number whose digits rise into place on load. No script, no layout shift. */
export function Digits({ value }: { value: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {Array.from(value).map((digit, i) => (
          <span className="w digit" key={i}>
            <span style={{ '--i': i } as React.CSSProperties}>{digit}</span>
          </span>
        ))}
      </span>
    </>
  );
}
