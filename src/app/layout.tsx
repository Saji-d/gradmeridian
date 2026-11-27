import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import { Shell } from "@/components/shell";
import { accessCookie, refreshCookie } from "@/features/owner/auth";
import { AccountData, AccountNotice } from "@/features/sync/account";
import "./globals.css";
import "./workbench.css";

const body = localFont({ src: "./fonts/dm-sans.woff2", weight: "100 1000", variable: "--font-body" });
const display = localFont({ src: "./fonts/source-serif-4.woff2", weight: "400 700", variable: "--font-display", adjustFontFallback: "Times New Roman" });

export const metadata: Metadata = {
  title: { default: "GradMeridian", template: "%s | GradMeridian" },
  description: "Graduate funding, application planning and IELTS practice.",
};

const themeScript = "try { const theme = localStorage.getItem('gradmeridian-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; if (localStorage.getItem('gradmeridian-motion') === 'reduced') document.documentElement.dataset.motion = 'reduced'; } catch {}";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const policy = (await headers()).get("content-security-policy");
  const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
  // Only whether a session exists. Records are fetched after mounting and are never part of the page markup.
  const jar = await cookies();
  const signedIn = jar.has(accessCookie) || jar.has(refreshCookie);
  return <html lang="en" className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
    <head><script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><AccountData signedIn={signedIn}><Shell><AccountNotice />{children}</Shell></AccountData></body>
  </html>;
}
