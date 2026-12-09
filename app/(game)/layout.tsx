import type { Metadata, Viewport } from 'next';
import { Crimson_Text } from 'next/font/google';
import localFont from 'next/font/local';

import './game.css';

const crimson = Crimson_Text({ weight: ['400', '600'], subsets: ['latin'], variable: '--font-crimson' });
const bootzy = localFont({ src: '../fonts/bootzy_tm-webfont.woff2', variable: '--font-bootzy', display: 'swap' });
const bootzyCondensed = localFont({
  src: '../fonts/bootzy_condensed_tm-webfont.woff2',
  variable: '--font-bootzy-condensed',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Zero Vision Cinema Game Show',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#1f1f1f', width: 'device-width', initialScale: 1 };

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${crimson.variable} ${bootzy.variable} ${bootzyCondensed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
