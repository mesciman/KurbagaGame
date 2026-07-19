import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const baseMetadata: Metadata = {
  title: "Kurbağanın Eve Dönüşü | Mino'nun Gölet Macerası",
  description:
    "Mino'yu nilüferlerden zıplatarak üç sevimli bölüm boyunca yuvasına ulaştır.",
  applicationName: "Kurbağanın Eve Dönüşü",
  keywords: ["Three.js", "web oyunu", "kurbağa", "Mino", "low-poly"],
  openGraph: {
    title: "Kurbağanın Eve Dönüşü",
    description: "Nilüferden nilüfere sıçra ve Mino'yu yuvasına ulaştır.",
    type: "website",
    locale: "tr_TR",
    images: [
      {
        url: "/og.png",
        width: 1536,
        height: 908,
        alt: "Mino nilüferlerin üzerinden yuvasına doğru zıplıyor.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kurbağanın Eve Dönüşü",
    description: "Mino'nun sıcak, sevimli ve sürprizlerle dolu gölet macerası.",
    images: ["/og.png"],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000"
  )
    .split(",")[0]
    .trim();
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  let metadataBase = new URL("http://localhost:3000");
  try {
    metadataBase = new URL(`${protocol}://${host}`);
  } catch {
    // Geçersiz ara sunucu başlığında güvenli yerel taban kullanılır.
  }
  return { ...baseMetadata, metadataBase };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
