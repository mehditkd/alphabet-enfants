// A53 — French punctuation never starts a line on its own.
import { describe, expect, it } from 'vitest';
import { frenchSpacing } from '../src/core/frenchSpacing';
import { fr } from '../src/i18n/fr';

const NBSP = '\u00a0';

describe('frenchSpacing', () => {
  it('ties ? ! : ; » to the word before, and « to the word after', () => {
    expect(frenchSpacing(fr.parents.gate.question('six', 'huit'))).toBe(`Combien font six fois huit${NBSP}?`);
    expect(frenchSpacing('Bravo !')).toBe(`Bravo${NBSP}!`);
    expect(frenchSpacing('Réglages : voix')).toBe(`Réglages${NBSP}: voix`);
    expect(frenchSpacing('« Alif »')).toBe(`«${NBSP}Alif${NBSP}»`);
  });

  it('leaves other text, times and links alone', () => {
    for (const s of ['Découvre Alif', 'à 18:30', 'https://example.org', 'Lettre 3/28', '']) expect(frenchSpacing(s)).toBe(s);
  });

  it('is idempotent', () => {
    const once = frenchSpacing('On révise ! Touche « Réviser » : prêt ?');
    expect(frenchSpacing(once)).toBe(once);
    expect(once).not.toMatch(/ [?!:;»]|« /);
  });
});
