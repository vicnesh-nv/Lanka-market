import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, Noto_Sans_Sinhala, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import "./i18n.css";
import { I18nProvider } from "@/lib/i18n/client";
import { getLocale } from "@/lib/i18n/server";
import { MESSAGES } from "@/lib/i18n/messages";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });
// These two are only downloaded by a visitor's browser when it actually shows Sinhala or Tamil text.
const sinhala = Noto_Sans_Sinhala({ subsets: ["sinhala"], weight: ["400", "500", "600", "700"], variable: "--font-sinhala", display: "swap", preload: false });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "500", "600", "700"], variable: "--font-tamil", display: "swap", preload: false });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "LankaMarket",
  description: "Buy and sell with people across Sri Lanka. Free to list, priced in rupees.",
  openGraph: { siteName: "LankaMarket", locale: "en_LK", type: "website" },
};

export const viewport: Viewport = { themeColor: "#1d6b4e" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${display.variable} ${body.variable} ${sinhala.variable} ${tamil.variable}`}>
      <body>
        <I18nProvider locale={locale} messages={MESSAGES[locale]}>{children}</I18nProvider>
      </body>
    </html>
  );
}
