// The Tidlly faces (brand guide): Bodoni Moda for the logo and English headlines, DM Sans for
// English body text, IBM Plex Sans Arabic for Arabic, and Geist Mono (as in the app) for times
// and numbers. Self-hosted by next/font at build time, swapped in with font-display: swap, and
// exposed as CSS variables (tokens.css maps them to --font-sans, --font-arabic, --font-display
// and --font-mono). Bodoni Moda and DM Sans are variable fonts, so every weight (Bodoni's 500
// and 600 included) and Bodoni's optical size axis come in one file each. Bodoni Moda is only
// for English display headings, never for Arabic (landing.css, "Type").
import { Bodoni_Moda, DM_Sans, Geist_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google';

const bodoni = Bodoni_Moda({ subsets: ['latin'], axes: ['opsz'], variable: '--font-bodoni', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm-sans', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap', preload: false });
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

export const fontVars = `${bodoni.variable} ${dmSans.variable} ${geistMono.variable} ${plexArabic.variable}`;
