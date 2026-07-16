import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Overseas BD AI Operating System",
  description: "AI operating system for overseas business development execution."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

