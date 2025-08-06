
import type { Metadata } from "next";
import React from 'react';
import './globals.css';
import { AuthProvider } from '@/hooks/use-auth';
import { SettingsProvider } from '@/hooks/use-settings';
import RootLayoutClient from "@/components/root-layout-client";

export const metadata: Metadata = {
  title: "3D PrintFlow",
  description: "Manage your 3D printing business with ease.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <SettingsProvider>
            <RootLayoutClient>{children}</RootLayoutClient>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
