import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

// IP-mode deploys (no DEPLOY_DOMAIN) serve plain HTTP with no TLS listener at
// all — forcing HTTPS upgrades there breaks every asset request, not just the
// page load. Only opt in once the site is actually reachable over HTTPS.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
const isHttps = siteUrl.startsWith("https://");

const reverbScheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http";
const reverbHost = process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost";
const reverbPort = process.env.NEXT_PUBLIC_REVERB_PORT ?? "8080";
const wsScheme = reverbScheme === "https" ? "wss" : "ws";
const reverbHttp = `${reverbScheme}://${reverbHost}:${reverbPort}`;
const reverbWs = `${wsScheme}://${reverbHost}:${reverbPort}`;

// Hosts the app legitimately talks to. Anything outside this list is blocked
// by the connect-src directive, which limits exfiltration via injected script.
const connectSrc = [
  "'self'",
  apiUrl,
  reverbHttp,
  reverbWs,
  "https://accounts.google.com",
  ...(isDev ? ["ws://localhost:*", "ws://127.0.0.1:*"] : []),
];

const csp = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; dev/HMR additionally needs eval.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://accounts.google.com https://apis.google.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https: ${apiUrl}`,
  `media-src 'self' blob: https: ${apiUrl}`,
  "font-src 'self' data:",
  `connect-src ${connectSrc.join(" ")}`,
  // Google Identity Services renders its button/consent inside an iframe.
  "frame-src 'self' https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), browsing-topics=()",
  },
  ...(isHttps
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  // Emit .next/standalone for the Docker image (self-contained server.js).
  output: "standalone",
  devIndicators: false,
  // Proxy API + broadcasting to the Laravel backend so the browser talks to the
  // app same-origin. This makes the httpOnly auth cookie first-party (no
  // SameSite=None/Secure needed) and keeps the token out of JS entirely.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiUrl}/api/:path*` },
      { source: "/broadcasting/:path*", destination: `${apiUrl}/broadcasting/:path*` },
      { source: "/storage/:path*", destination: `${apiUrl}/storage/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
