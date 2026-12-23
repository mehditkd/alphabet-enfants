// A53 — French typography: a "?" "!" ":" ";" or "»" must never start a line on its own,
// and "«" must stay with the word after it. The strings in fr.ts use ordinary spaces (they
// are also spoken and listed for recording), so the no-break space is put in when drawn.

const NBSP = '\u00a0';

/** Ordinary space before ? ! : ; » (and after «) → no-break space. Other text is unchanged. */
export function frenchSpacing(text: string): string {
  return text.replace(/ +([?!:;»])/g, `${NBSP}$1`).replace(/« +/g, `«${NBSP}`);
}
