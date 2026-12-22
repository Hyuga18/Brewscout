"use client";

/** Shown when the café data can't load at all, for example while the database is paused. Has no access to globals.css. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 24, font: "18px/1.5 system-ui, sans-serif", color: "#161314", background: "#fff" }}>
        <title>Brewscout can&apos;t load right now</title>
        <h1 style={{ margin: "0 0 8px", fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>The café list can&apos;t load right now</h1>
        <p style={{ margin: "0 0 20px" }}>The problem is on our side. Try again in a few minutes.</p>
        <button
          onClick={() => retry()}
          style={{ minHeight: 48, padding: "0 20px", border: 0, borderRadius: 6, font: "inherit", fontWeight: 600, color: "#fff", background: "#c1121f", cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
