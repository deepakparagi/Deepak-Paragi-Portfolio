import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const BASE_URL = "https://deepakparagi.github.io/Deepak-Paragi-Portfolio";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "Deepak Paragi — AI Engineer | DeepCipher",
  description:
    "Explore the engineering work, AI systems, machine learning applications and experimental digital experiences of Deepak Paragi.",
  keywords: [
    "Deepak Paragi",
    "DeepCipher",
    "AI Engineer",
    "GenAI",
    "LLM Applications",
    "RAG Systems",
    "Machine Learning",
    "Three.js",
    "Python",
    "FastAPI",
    "Next.js",
  ],
  openGraph: {
    title: "Deepak Paragi — AI Engineer | DeepCipher",
    description:
      "The Cipher Instrument: interactive 3D optical engineering experience & verified AI systems portfolio by Deepak Paragi.",
    url: BASE_URL,
    siteName: "DeepCipher // Deepak Paragi",
    type: "website",
    images: [
      {
        url: `${BASE_URL}/og-cipher.jpg`,
        width: 1408,
        height: 768,
        alt: "DeepCipher — The Cipher Instrument optical chamber",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deepak Paragi — AI Engineer | DeepCipher",
    description:
      "Interactive 3D optical portfolio & verified AI systems architecture by Deepak Paragi.",
    creator: "@Deepak_Paragi",
    images: [`${BASE_URL}/og-cipher.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-mono antialiased bg-[#11100e] text-[#f2ede4] selection:bg-[#c87b42]/25 selection:text-[#f2ede4]">
        {children}
      </body>
    </html>
  );
}
