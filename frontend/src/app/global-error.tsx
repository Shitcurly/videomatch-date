"use client";

// Replaces the root layout when the layout itself throws, so it must render its
// own <html>/<body> and cannot rely on the app's CSS. Colors mirror the light
// design tokens for brand consistency.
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
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#faf8f5",
          color: "#1a1614",
          fontFamily:
            "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
          textAlign: "center",
          padding: "1.5rem",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", fontWeight: 600, margin: 0 }}>
          Something went wrong
        </h1>
        <p
          style={{
            maxWidth: "28rem",
            marginTop: "0.75rem",
            fontSize: "0.875rem",
            lineHeight: 1.6,
            color: "#6b6560",
          }}
        >
          A critical error interrupted the app. Please try again — if it persists,
          reload the page.
        </p>
        <button
          onClick={() => reset()}
          style={{
            marginTop: "1.5rem",
            padding: "0.7rem 1.75rem",
            borderRadius: "9999px",
            border: "none",
            background: "#c4a574",
            color: "#1a1614",
            fontWeight: 500,
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
        {error.digest && (
          <p style={{ marginTop: "1.5rem", fontSize: "0.75rem", color: "#6b6560" }}>
            Reference: {error.digest}
          </p>
        )}
      </body>
    </html>
  );
}
