import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "PullUp",
  description: "See where Eastside students are pulling up.",
  applicationName: "PullUp",
  appleWebApp: { capable: true, title: "PullUp", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#FAF9F6", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Applies saved theme preset or custom palette before first paint to prevent FOUC.
const boot = `try{var r=localStorage.getItem("pullup.theme.v2");if(r){var c=JSON.parse(r);if(c&&c.kind==="preset"&&(c.presetId==="midnight"||c.presetId==="neon"))document.documentElement.dataset.theme="evening";else if(c&&c.kind==="custom"&&c.custom&&c.custom.mapMode==="dark")document.documentElement.dataset.theme="evening";}else if(localStorage.getItem("pullup.theme")==="evening")document.documentElement.dataset.theme="evening"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}