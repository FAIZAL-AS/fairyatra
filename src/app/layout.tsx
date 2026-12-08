import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "FairYatra — Know what things should cost",
  description: "Recent, comparable local travel prices to help you make confident choices across India.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const language = requestHeaders.get("x-fairyatra-language") === "ta" ? "ta" : "en";
  return (
    <html lang={language}>
      <body>{children}</body>
    </html>
  );
}
