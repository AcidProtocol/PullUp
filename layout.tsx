import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "PullUp", description: "See where Eastside students are pulling up.", applicationName: "PullUp",
  appleWebApp: { capable: true, title: "PullUp", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#FAF9F6", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Applies a saved Evening theme before first paint.
const boot = `try{if(localStorage.getItem("pullup.theme")==="evening")document.documentElement.dataset.theme="evening"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>
      <body>{children}</body>
    </html>
  );
}
