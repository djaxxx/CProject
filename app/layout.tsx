import type { Metadata } from "next";
import { Inter, Orbitron } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const orbitron = Orbitron({ subsets: ["latin"], variable: "--font-orbitron" });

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
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable,
          orbitron.variable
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
