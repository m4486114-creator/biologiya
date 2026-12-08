import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BIOLOGIYA · 3D Inson Anatomiyasi Laboratoriyasi",
  description:
    "Interaktiv 3D inson tanasi, skelet, anatomik hududlar va barcha ichki organlar laboratoriyasi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className="dark">
      <body
        className={`${inter.className} h-dvh w-screen overflow-hidden bg-[#050a14] text-slate-100 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
