// tidlly typefaces (brand guide v1.0): DM Sans for the UI, IBM Plex Sans Arabic for Arabic,
// Geist Mono kept for times and numbers. Bodoni Moda is the logo and landing-headline face;
// the logo is outlined SVG, so the app does not load it. Exposed as CSS variables;
// tadween.scss and the Tailwind config read them.
//
// Every Arabic font-family in the app reads `--font-arabic`, so changing the Arabic face is
// this one import. Only the `arabic` subset is loaded, so Latin text always stays on DM Sans.
import { DM_Sans, Geist_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google';

// `--font-ui` is "'DM Sans', 'DM Sans Fallback'" and that fallback is local Arial, which also
// has Arabic glyphs. So every stack names 'DM Sans' first, then --font-arabic, then
// --font-ui: Arabic must reach the Arabic face before Arial, or it renders in Arial.
const ui = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-ui', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const tadweenFont = {
  className: `${ui.variable} ${geistMono.variable} ${arabic.variable} tdw-font`,
};
