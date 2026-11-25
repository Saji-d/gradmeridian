import type { Metadata } from "next";
import { headers } from "next/headers";
import { Shell } from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GradMeridian", template: "%s | GradMeridian" },
  description: "Your world of academic opportunities.",
};

const themeScript = "try { const theme = localStorage.getItem('gradmeridian-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; } catch {}";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const policy = (await headers()).get("content-security-policy");
  const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
  return <html lang="en" suppressHydrationWarning>
    <head><script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><Shell>{children}</Shell></body>
  </html>;
}
