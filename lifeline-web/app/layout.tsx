import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIFELINE AI — Proactive Productivity",
  description: "LIFELINE is a psychologically-aware productivity AI that detects when you've drifted, understands why, and re-engages you with precision. Built for Vibe2Ship Hackathon.",
  keywords: ["productivity", "AI", "task management", "procrastination", "focus"],
  openGraph: {
    title: "LIFELINE AI",
    description: "Proactive AI that re-engages you before deadlines slip",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
