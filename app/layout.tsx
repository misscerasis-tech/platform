import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "海外 BD AI 操作系统",
  description: "用于海外渠道业务推进的 AI 执行工作台。"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
