import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AapdaTriage AI — Disaster Control-Room Triage Assistant",
  description:
    "Decision-support prototype for flood and cyclone emergency control-room triage using Gemini 2.5 Flash.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0d0d0f] text-[#f4f4f6] font-sans">
        {children}
      </body>
    </html>
  );
}
