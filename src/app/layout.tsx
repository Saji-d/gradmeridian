import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { cookies, headers } from "next/headers";
import { Shell } from "@/components/shell";
import { accessCookie, refreshCookie } from "@/features/owner/auth";
import { AccountData, AccountNotice } from "@/features/sync/account";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-body" });
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: "GradMeridian", template: "%s | GradMeridian" },
  description: "Your world of academic opportunities.",
};

const themeScript = "try { const theme = localStorage.getItem('gradmeridian-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; } catch {}";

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
