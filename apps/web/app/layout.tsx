import { Analytics } from '@vercel/analytics/next';
import type { Metadata } from 'next';
import { GeistSans as geistSans } from 'geist/font/sans';
import { GeistMono as geistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'Circuit Minds | Hands-On Electronics & Robotics Courses',
  description:
    'Circuit Minds offers hands-on electronics and robotics courses for curious students through structured 6-week programs with real projects and guided labs.',
  keywords: [
    'Circuit Minds',
    'electronics classes',
    'robotics classes',
    'STEM courses',
    'kids engineering classes',
    'hands-on learning',
    'robotics for kids',
    'electronics for students',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
         <Analytics />
      </body>
    </html>
  );
}