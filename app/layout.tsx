import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const display = Archivo({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap"
});

const body = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap"
});

// Runs before paint: picks the 3D room only for wide screens with a fine pointer,
// no reduced-motion preference, working WebGL, and no saved "simple view" choice.
const modeScript = `(function(){try{
var m=function(q){return window.matchMedia(q).matches};
if(localStorage.getItem('view')==='simple')return;
if(m('(max-width: 899px)')||!m('(hover: hover) and (pointer: fine)'))return;
if(m('(prefers-reduced-motion: reduce)'))return;
var c=document.createElement('canvas');
if(!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl'))))return;
document.documentElement.dataset.mode='3d';
}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL("https://amine-telouani.vercel.app"),
  title: "Amine Telouani | Computer Engineering & AI",
  description:
    "Portfolio of Amine Telouani, an engineering student building applied AI, data, and web systems in Casablanca.",
  openGraph: {
    title: "Amine Telouani | Computer Engineering & AI",
    description:
      "Applied AI, data engineering, and web systems by Amine Telouani.",
    url: "https://amine-telouani.vercel.app",
    siteName: "Amine Telouani",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Amine Telouani | Computer Engineering & AI",
    description:
      "Applied AI, data engineering, and web systems by Amine Telouani."
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: modeScript }} />
      </head>
      <body className={`${display.variable} ${body.variable}`}>{children}</body>
    </html>
  );
}
