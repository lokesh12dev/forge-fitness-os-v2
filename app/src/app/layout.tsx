import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";
import { PwaRegistrar } from "@/components/pwa-registrar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
  adjustFontFallback: true,
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
  preload: false,
});

const tamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "600", "700"],
  variable: "--font-tamil",
  display: "swap",
  preload: false,
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
});

function resolveMetadataBase(): URL {
  const candidates = [
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.BETTER_AUTH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];
  for (const raw of candidates) {
    if (raw && /^https?:\/\//i.test(raw)) {
      try {
        return new URL(raw);
      } catch {
        // continue
      }
    }
  }
  return new URL("http://127.0.0.1:3000");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: "FORGE — Train, Check Form, Fuel Right",
  description:
    "Track workouts and nutrition, connect with a coach and book gym visits.",
  applicationName: "FORGE",
  keywords: [
    "workout tracker",
    "strength training",
    "form check",
    "IFCT nutrition",
    "Indian food tracker",
  ],
  appleWebApp: {
    capable: true,
    title: "FORGE",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "FORGE",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "FORGE",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/icons/icon-512.png"],
    title: "FORGE",
    description:
      "Fast workout logging, private camera form checks, and IFCT Indian nutrition.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F5F7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
};

const PREPAINT_THEME_SCRIPT = `(function(){try{
var d=document.documentElement;
var t=localStorage.getItem('forge_theme')||'system';
var resolved=t==='light'||t==='dark'?t:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
d.setAttribute('data-theme',resolved);
d.style.colorScheme=resolved;
var c=localStorage.getItem('forge_contrast')||(window.matchMedia('(prefers-contrast: more)').matches?'more':'normal');
if(c==='more')d.setAttribute('data-contrast','more');else d.removeAttribute('data-contrast');
var ts=localStorage.getItem('forge_text_scale');
if(ts==='large'||ts==='125')d.setAttribute('data-text-scale','125');else if(ts==='150'||ts==='200')d.setAttribute('data-text-scale',ts);else d.removeAttribute('data-text-scale');
var rm=localStorage.getItem('forge_reduce_motion');
if(rm==='true'||(rm===null&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))d.setAttribute('data-reduce-motion','true');else d.removeAttribute('data-reduce-motion');
var meta=document.querySelector('meta[name="theme-color"]');
if(meta)meta.setAttribute('content',resolved==='dark'?'#000000':'#F5F5F7');
}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${devanagari.variable} ${tamil.variable} ${mono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-fg antialiased">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
