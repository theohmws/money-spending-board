import localFont from 'next/font/local';

// The font files live in the repo (Google Fonts' own subsets) so a build never
// has to download them. next/font only accepts literal values here, and one
// `unicode-range` per call, hence one call per subset.

export const fontPlex = localFont({
  src: './IBMPlexSans-latin.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-plex',
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
});

// Rarely needed (accented names, some currency signs), so loaded on demand.
export const fontPlexExt = localFont({
  src: './IBMPlexSans-latin-ext.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-plex-ext',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
});

export const fontPlexThai = localFont({
  src: [
    { path: './IBMPlexSansThai-thai-400.woff2', weight: '400' },
    { path: './IBMPlexSansThai-thai-500.woff2', weight: '500' },
    { path: './IBMPlexSansThai-thai-600.woff2', weight: '600' },
    { path: './IBMPlexSansThai-thai-700.woff2', weight: '700' },
  ],
  variable: '--font-plex-thai',
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value: 'U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC',
    },
  ],
});
