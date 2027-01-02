import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/shell";
import { SITE } from "@/lib/site";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["800"], variable: "--font-montserrat" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Free chess game review, no limits, no login | NoobFish", template: "%s | NoobFish" },
  description: SITE.description,
  openGraph: { siteName: "NoobFish", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
