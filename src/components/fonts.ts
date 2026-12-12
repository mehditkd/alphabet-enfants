import { useFonts } from 'expo-font';
import { fonts } from './theme';

// One family name per weight: the most reliable way across Android, iOS and web.
// Licences and checksums: docs/DATA-SOURCES.md.
export const FONT_MAP = {
  [fonts.latin]: require('../../assets/fonts/Andika_400Regular.ttf'),
  [fonts.latinBold]: require('../../assets/fonts/Andika_700Bold.ttf'),
  [fonts.arabic]: require('../../assets/fonts/NotoNaskhArabic_400Regular.ttf'),
  [fonts.arabicBold]: require('../../assets/fonts/NotoNaskhArabic_700Bold.ttf'),
  [fonts.quran]: require('../../assets/fonts/UthmanicHafs18.ttf'),
};

/** True once the fonts are ready (or failed: the app then falls back to system fonts). */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(FONT_MAP);
  return loaded || error != null;
}
