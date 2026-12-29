import { ImageResponse } from "next/og";

// Replaces the default Next.js favicon with the UrbanGrowlyst brand
// roundel — the same forest-paper-marigold mark the public website
// uses (`src/marketing/components/layout/logo.tsx`). Next.js renders
// this at build time and auto-injects <link rel="icon"> into <head>.
//
// This route takes precedence over src/app/favicon.ico, which is the
// Next.js default and can stay on disk harmlessly (or be removed).

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f3ebdb",
        }}
      >
        <svg width="30" height="30" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="#0e2b20"
            stroke="#1c1913"
            strokeWidth="4"
          />
          <circle
            cx="32"
            cy="32"
            r="21.5"
            fill="none"
            stroke="#f3ebdb"
            strokeWidth="1.6"
            strokeDasharray="1.6 3.2"
            opacity="0.6"
          />
          <path
            d="M42 23a14.5 14.5 0 1 0 2.4 13.6v-5.6h-9"
            fill="none"
            stroke="#f3ebdb"
            strokeWidth="5.6"
          />
          <path d="M43.6 20.8l3.4-4.6" stroke="#e8ac3a" strokeWidth="2.6" />
          <path
            d="M47 16.2c.3-4.8 3.9-8.2 8.7-8.4-.3 4.8-3.9 8.2-8.7 8.4z"
            fill="#e8ac3a"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
