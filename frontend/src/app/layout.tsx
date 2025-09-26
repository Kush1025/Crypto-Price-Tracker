import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Project Pluto - Crypto Price Tracker',
  description: 'Real-time cryptocurrency price tracking',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
