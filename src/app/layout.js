import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "QuantumGround | Prompt-to-App Generator",
  description:
    "QuantumGround is an AI-powered Telegram Mini-App that turns natural language prompts into full app or game concepts. Save, manage, and share your AI-generated creations instantly.",
  keywords:
    "AI app generator, Telegram mini-app, prompt to app, app idea generator, game ideas, AI app assistant, QuantumGround, AI prompt engine, creative AI, app concept creator",
  authors: [{ name: "QuantumGround" }],
  creator: "QuantumGround",
  publisher: "QuantumGround",
  robots: "index, follow",
  openGraph: {
    title: "QuantumGround | Prompt-to-App Generator",
    description:
      "Turn simple prompts into full app ideas. Explore, save, and share game and app concepts using AI — right inside Telegram.",
    url: "https://quantumground.vercel.app/",
    siteName: "QuantumGround",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QuantumGround | Prompt-to-App Generator",
    description:
      "Generate app ideas with AI directly from your Telegram. Save, manage, and share your creative prompts effortlessly.",
    creator: "@QuantumGroundAI",
  },
  viewport:
    "width=device-width, initial-scale=1.0, user-scalable=no, viewport-fit=cover",
  category: "AI Tools, App Generation",
  classification:
    "Telegram Mini App, Prompt-to-App Generator, AI App Creator, App Ideation Tool",
  other: {
    "application-name": "QuantumGround",
    "mobile-web-app-capable": "yes",
    "mobile-web-app-status-bar-style": "black-translucent",
    "format-detection": "telephone=no",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="true"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,100;0,300;0,400;0,700;0,900;1,100;1,300;1,400;1,700;1,900&display=swap"
          rel="stylesheet"
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, user-scalable=no"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-[#1a1a2e] flex flex-col`}
      >
        {children}
      </body>
    </html>
  );
}
