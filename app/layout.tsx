import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "RigMarket",
  description: "The ultimate PC hardware marketplace",
};

import { NavBar } from "@/components/NavBar";
import { RigProvider } from "@/context/rig-context";

// ... imports

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable
        )}
      >
        <RigProvider>
          <NavBar />
          <main className="pt-16">
            {children}
          </main>
        </RigProvider>
      </body>
    </html>
  );
}
