import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import ThemeProvider from "@/components/ThemeProvider";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "KAVACH | Connected Audit Management",
  description: "Secure audit management by AnanTTattva Private Limited.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={nunito.variable} suppressHydrationWarning>
      <body suppressHydrationWarning><AntdRegistry><ThemeProvider>{children}</ThemeProvider></AntdRegistry></body>
    </html>
  );
}
