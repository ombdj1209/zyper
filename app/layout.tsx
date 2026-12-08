import type { Metadata } from 'next';
import './globals.css';
// ponytail: fonts are plain @font-face in globals.css. next/font under vinext emitted
// absolute Windows paths (url(C:/...)) that browsers can't load, so every face fell back.
export const metadata: Metadata = {
  title: 'Zyper — A typing skill that stays',
  description:
    'Build a steadier typing rhythm with focused practice, unfamiliar-word transfer checks, a responsive mechanical keyboard, and private local progress.',
  metadataBase: new URL('https://ombdj1209.github.io/zyper/'),
  openGraph: {
    title: 'Zyper — A typing skill that stays',
    description: 'Less noise. More rhythm. Focused typing practice with honest progress and a tactile mechanical keyboard.',
    type: 'website',
  },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-cadence="paper">
      <head>
        <link rel="preload" href="/fonts/jetbrains-mono.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/bricolage.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
