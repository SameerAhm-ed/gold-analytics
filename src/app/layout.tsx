import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { InstallButton } from "@/components/install-button";
import { config, headline } from "@/lib/config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${config.appName} — ${headline}`,
  description: `Live ${config.assetName.toLowerCase()} price, macro cockpit (dollar & real yields), risk desk and event radar for ${config.assetName.toLowerCase()} traders.`,
  applicationName: config.appName,
  appleWebApp: {
    capable: true,
    title: config.appName,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070a",
  width: "device-width",
  initialScale: 1,
  // No maximumScale — let users pinch-zoom for accessibility.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ServiceWorkerRegister />
        {/* App-like centered mobile frame, safe-area aware */}
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-36 [padding-top:max(2rem,env(safe-area-inset-top))]">
          <InstallButton />
          {children}
        </div>
      </body>
    </html>
  );
}
