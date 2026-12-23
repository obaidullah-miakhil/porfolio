'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyButton({
  text,
  label,
  done,
  compact = false,
}: {
  text: string;
  label: string;
  done: string;
  /** Just the icon, with the label for screen readers. */
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard access was refused; leave the label as it is
    }
  };

  return (
    <button
      type="button"
      className={compact ? 'copy-icon no-print' : 'btn-quiet no-print'}
      title={compact ? label : undefined}
      data-done={copied || undefined}
      onClick={copy}
    >
      {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span aria-live="polite" className={compact ? 'copy-icon-label' : undefined}>{copied ? done : label}</span>
    </button>
  );
}
