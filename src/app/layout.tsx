import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OutBounce - Free HubSpot Email Verifier",
  description:
    "Verify your HubSpot contacts for free. Check email validity, catch disposable emails, and clean your contact list.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
