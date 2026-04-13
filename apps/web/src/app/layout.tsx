import type { Metadata } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import { ToastProvider } from '@/components/ui/toast-provider';
import { QuickNav } from '@/components/quick-nav';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-heading',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'SkillWin - Win Real Properties with Your Skills',
  description:
    'Play skill-based games and win real properties. India\'s premier gaming platform.',
  manifest: '/manifest.json',
  themeColor: '#6366f1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className={`${inter.className} min-h-screen bg-bg-base text-slate-100`}>
        {children}
        <ToastProvider />
        <QuickNav />
      </body>
    </html>
  );
}
