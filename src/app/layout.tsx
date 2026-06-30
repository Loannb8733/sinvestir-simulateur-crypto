import type { Metadata } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";

// Police de marque S'investir (cf. ADR-0005). Variable font → graisses 300–700.
const lexend = Lexend({
  subsets: ["latin"],
  variable: "--font-lexend",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Simulateur Crypto — S'investir",
  description:
    "Simulez ce que votre investissement crypto aurait réellement rapporté, sur données de marché historiques. Un outil S'investir.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${lexend.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
