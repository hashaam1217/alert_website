import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Signup Form - Next.js App",
  description: "A modern signup form with location preferences",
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
