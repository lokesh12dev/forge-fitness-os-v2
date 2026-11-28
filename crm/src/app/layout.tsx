import type { Metadata, Viewport } from "next";
import { Archivo_Black, Space_Grotesk } from "next/font/google";
import "./globals.css";

const archivoBlack = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-archivo-black",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

function resolveCrmMetadataBase(): URL {
  const candidates = [process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_CONSUMER_APP_URL];
  for (const raw of candidates) {
    if (raw && /^https?:\/\//i.test(raw)) {
      try {
        return new URL(raw);
      } catch {
        // continue
      }
    }
  }
  return new URL("https://forgefitness.app");
}

export const metadata: Metadata = {
  metadataBase: resolveCrmMetadataBase(),
  title: "FORGE CRM — Gym Operations & Revenue OS",
  description:
    "India-first multi-branch gym CRM, GST billing, QR access control, and member operations platform.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#151515",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${archivoBlack.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased selection:bg-[#EBC95B] selection:text-[#151515]">
        {children}
      </body>
    </html>
  );
}
