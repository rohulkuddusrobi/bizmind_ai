import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans_Bengali, Plus_Jakarta_Sans } from "next/font/google";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BizMind AI — Intelligent Business Decision Assistant",
    template: "%s · BizMind AI",
  },
  description:
    "BizMind AI brings sales, expenses, inventory, analytics and AI-assisted guidance into one calm workspace for small product businesses.",
  applicationName: "BizMind AI",
  keywords: [
    "BizMind AI",
    "small business analytics",
    "inventory management",
    "sales tracking",
    "expense management",
    "AI business assistant",
    "retail dashboard",
  ],
  authors: [{ name: "BizMind AI" }],
  openGraph: {
    title: "BizMind AI — Intelligent Business Decision Assistant",
    description:
      "Sales, expenses, inventory and clear business insight in one modern workspace built for small businesses.",
    siteName: "BizMind AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BizMind AI — Intelligent Business Decision Assistant",
    description:
      "Sales, expenses, inventory and clear business insight in one modern workspace built for small businesses.",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrains.variable} ${notoBengali.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <TooltipProvider delayDuration={150}>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </TooltipProvider>
      </body>
    </html>
  );
}
