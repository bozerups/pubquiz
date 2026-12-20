import type { Metadata } from "next";
import { Nunito, Shrikhand } from "next/font/google";
import { ThemeDecor } from "@/components/ThemeDecor";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const shrikhand = Shrikhand({
  variable: "--font-shrikhand",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Pubquiz",
  description: "Speel een pubquiz zoals Kahoot: scan de QR-code, kies een naam en speel mee.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl" data-theme="seventies" className={`${nunito.variable} ${shrikhand.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ThemeDecor />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
