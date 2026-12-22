import type { Metadata } from "next";
import { Inter, Phudu, Caveat, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import StorageNotice from "@/components/StorageNotice";
import ColorModeController from "@/components/ColorModeController";
import CustomScrollbar from "@/components/CustomScrollbar";
import { COLOR_MODE_INIT_SCRIPT } from "@/lib/color-mode";
import { CATALOG_IDS } from "@/data/catalog-ids";

import { SITE_URL } from "@/lib/site";
import MotionProvider from "@/components/MotionProvider";
import StudioToast from "@/components/StudioToast";
import PrivacySpeedInsights from "@/components/PrivacySpeedInsights";
import PageClientWrapper from "@/components/PageClientWrapper";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const phudu = Phudu({
  subsets: ["latin"],
  variable: "--font-phudu",
  display: "swap",
  weight: ["700", "800", "900"],
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
  preload: false,
  weight: ["700"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
  weight: ["500", "600", "700"],
});

const catalogDescription = `Directory of ${CATALOG_IDS.length} handpicked websites, desktop apps, and CLI scripts for builders and creators.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "RANDOM STUFF",
    template: "%s | RANDOM STUFF",
  },
  description: catalogDescription,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  openGraph: {
    title: "Random Stuff - Curated Directory for Builders",
    description: catalogDescription,
    url: SITE_URL,
    siteName: "Random Stuff",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Random Stuff - Curated Directory for Builders",
    description: catalogDescription,
    creator: "@nipunyatawara",
  },
};

const shouldRenderVercelInsights =
  process.env.NODE_ENV === "production" && process.env.VERCEL === "1";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${phudu.variable} ${caveat.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased bg-canvas text-studio-navy min-h-screen selection:bg-[#9DF71F] selection:text-studio-ink">
        <MotionProvider>
          <ColorModeController />
          <CustomScrollbar />
          <StorageNotice />
          <StudioToast />
          <a className="skip-link" href="#main-content">
            Skip to main content
          </a>
          <PageClientWrapper>{children}</PageClientWrapper>
        </MotionProvider>
        {shouldRenderVercelInsights ? <PrivacySpeedInsights /> : null}
      </body>
    </html>
  );
}
