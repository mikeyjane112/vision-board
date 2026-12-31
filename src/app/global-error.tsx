"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: "1rem",
          background: "#fbf3e2",
          color: "#3d2c1e",
          fontFamily: "system-ui, -apple-system, sans-serif",
          backgroundImage: "radial-gradient(#d9c49c 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: 420,
            background: "#fffaf0",
            border: "1px solid #e3d2b4",
            borderRadius: 28,
            padding: "2rem",
            textAlign: "center",
            boxShadow: "0 10px 24px rgba(61,44,30,.18), 0 2px 6px rgba(61,44,30,.12)",
          }}
        >
          <p style={{ fontSize: 48, margin: 0 }} aria-hidden>📌</p>
          <p
            style={{
              marginTop: 12,
              fontSize: 11,
              letterSpacing: ".25em",
              textTransform: "uppercase",
              color: "#8a5a32",
              fontFamily: "monospace",
            }}
          >
            vision board · recovery
          </p>
          <h1
            style={{
              marginTop: 8,
              fontSize: 28,
              fontWeight: 900,
              fontStyle: "italic",
              fontFamily: "Georgia, serif",
            }}
          >
            A pin slipped loose
          </h1>
          <p style={{ marginTop: 8, fontSize: 14, color: "#6f5b45", lineHeight: 1.5 }}>
            Your boards stay stored locally on this device. Tap below to reload the scrapbook.
          </p>
          {error?.digest && (
            <p style={{ marginTop: 8, fontSize: 11, color: "#6f5b45", fontFamily: "monospace" }}>
              ref: {error.digest}
            </p>
          )}
          <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              onClick={reset}
              style={{
                minHeight: 48,
                borderRadius: 9999,
                border: "none",
                background: "#b5522f",
                color: "#fff",
                fontWeight: 800,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- intentional hard reload after root layout crash */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                minHeight: 48,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 9999,
                border: "1px solid #e3d2b4",
                background: "#fbf3e2",
                color: "#3d2c1e",
                fontWeight: 700,
                fontSize: 15,
                textDecoration: "none",
              }}
            >
              Back to my boards
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
