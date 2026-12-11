import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { NavBar } from "@/components/nav-bar";
import { Footer } from "@/components/footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AeroIntent | Consumer Booking Behavior Prediction",
  description:
    "Enterprise airline booking conversion prediction & commercial decision intelligence.",
  openGraph: {
    title: "AeroIntent Intelligence — Airline Booking Conversion SaaS",
    description:
      "Real-time ML booking intent scoring, TreeSHAP explainability, SSE radar, and multi-tenant governance.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} flex min-h-screen flex-col text-[#1a211e] antialiased`}>
        <Providers>
          <NavBar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
