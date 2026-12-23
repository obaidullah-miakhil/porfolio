import React from 'react';
import '@/styles/globals.css';

/** Only reached by paths outside the localised routes, such as a missing file. */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <main className="page">
          <p className="chapter-eyebrow">404</p>
          <h1 className="page-title">Nothing here.</h1>
          {/* Leaves this bare document, so a full page load is right */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="btn-primary self-start">
            Back to home
          </a>
        </main>
      </body>
    </html>
  );
}
