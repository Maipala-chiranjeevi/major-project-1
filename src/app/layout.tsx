import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Exam Preparation Platform",
  description: "Comprehensive exam preparation platform with AI-powered content generation",
  keywords: ["exam preparation", "education", "AI", "learning", "quiz"],
  authors: [{ name: "Exam Prep Team" }],
  openGraph: {
    title: "Exam Preparation Platform",
    description: "AI-powered exam preparation and learning platform",
    url: "https://chat.z.ai",
    siteName: "Exam Prep",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Exam Preparation Platform",
    description: "AI-powered exam preparation and learning platform",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
