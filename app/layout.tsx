import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Event Alerter Prototype",
  description: "Prototype of service that notifies you of new hearings in your area",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
