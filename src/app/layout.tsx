import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shayona LIMS",
  description: "Shayona Laboratory Information Management System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
