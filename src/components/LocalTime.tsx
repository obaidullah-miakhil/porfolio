'use client';

import React, { useEffect, useState } from 'react';

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });

/** His local time, so people abroad know when to expect an answer. `template` holds {time}. */
export function LocalTime({ template }: { template: string }) {
  const [time, setTime] = useState('');
  const [before, after] = template.split('{time}');

  useEffect(() => {
    let timer = 0;
    const show = () => {
      setTime(clock.format(new Date()));
      timer = window.setTimeout(show, 60_050 - (Date.now() % 60_000));
    };
    show();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <p className="meta-line local-time" data-ready={time ? '' : undefined} dir="auto">
      {before}
      <bdi>{time || '00:00'}</bdi>
      {after}
    </p>
  );
}
