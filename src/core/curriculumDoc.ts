// Renders docs/CURRICULUM.md from the curriculum data, so Mehdi can check the whole
// progression in one page. Kept in sync by tests/curriculum.test.ts.

import { wordText } from './joinedWords';
import { fr } from '../i18n/fr';

const curriculumFr = fr.curriculum;
import { CURRICULUM, exercisesFor, type Section } from './curriculum';
import { getLetter } from './letters';
import { getOpening } from './openings';
import { getSurah } from './quran';
import { isSyllableId, syllableText } from './syllables';
import { isVerseId } from './verses';

const KIND_FR = curriculumFr.review.kinds;
const POS_FR = curriculumFr.review.positions;

const letters = (ids: readonly string[]) => ids.map((id) => getLetter(id).char).join(' ');

export function renderCurriculumDoc(c: readonly Section[] = CURRICULUM): string {
  const out: string[] = [
    '# Programme (curriculum) — à valider',
    '',
    'Fichier généré depuis `src/core/curriculum.ts` : ne pas modifier à la main',
    '(`UPDATE_CURRICULUM=1 npx vitest run tests/curriculum.test.ts`).',
    '',
    'Tout ce programme est **à valider par Mehdi** : ordre des lettres et des unités, regroupements,',
    'exercices, et compétences à maîtriser pour débloquer l’unité suivante.',
    '',
    'Légende : *P* = nombre d’exercices pour les Petits, *G* = pour les Grands.',
    'Une unité se débloque quand toutes ses leçons sont finies **et** que ses compétences « verrou » sont maîtrisées (probabilité ≥ 0,9).',
    '',
  ];
  for (const s of c) {
    out.push(`## Section ${s.id} — ${s.title} (${s.detail === 'detailed' ? 'détaillée' : 'squelette'}, ${s.pedagogy})`, '', s.goal, '');
    for (const u of s.units) {
      out.push(`### ${u.id} — ${u.title}${u.letters.length ? ` — ${letters(u.letters)}` : ''}`, '');
      if (u.gate.length && u.gate.every((g) => g.startsWith('opening:'))) {
        // A40b: section 3 gates on reading each opening.
        out.push(`Verrou : lire chaque ouverture (${u.gate.map((g) => g.slice('opening:'.length).replace('-', ':')).join(', ')})`, '');
      } else if (u.gate.length && u.gate.every((g) => g.startsWith('verse:'))) {
        // A41: section 9 gates on reading each verse alone.
        out.push(`Verrou : lire seul chaque verset (${u.gate.length} versets)`, '');
      } else if (u.gate.length && u.gate.every((g) => g.startsWith('rule:'))) {
        // A40c: section 4 gates on reading each vowel.
        out.push(`Verrou : ${u.gate.map((g) => g.slice('rule:'.length)).join(', ')}`, '');
      } else if (u.gate.length) {
        const kinds = [...new Set(u.gate.map((g) => g.split(':')[1]))].join(', ');
        out.push(`Verrou : ${kinds} des lettres ${letters([...new Set(u.gate.map((g) => g.split(':')[0]))])}`, '');
      }
      for (const mq of u.muqattaat ?? []) {
        out.push(`- Sourate ${mq.ref.surah} (${getSurah(mq.ref.surah).nameEn}), verset ${mq.ref.ayah} : ${letters(mq.letters)}`);
      }
      if (u.surah) out.push(`- Sourate ${u.surah} (${getSurah(u.surah).nameEn}), ${getSurah(u.surah).ayahCount} versets`);
      if (u.rules) out.push(`- Règles : ${u.rules.join(', ')}`);
      if (u.muqattaat || u.surah || u.rules) out.push('');
      for (const l of u.lessons) {
        const p = exercisesFor(l, 'petits').length;
        const g = exercisesFor(l, 'grands').length;
        const steps = l.exercises.map((e) => {
          const op = e.kind.endsWith('-opening') ? getOpening(e.target) : undefined;
          const what = op ? `${letters(op.letters)} (${op.ref.surah}:${op.ref.ayah})`
            : isVerseId(e.target) ? `${e.target}${e.part ? ` mots ${e.part[0] + 1}–${e.part[1]}` : ''}${e.guided ? ' (guidé)' : ''}`
            : isSyllableId(e.target)
            ? `${syllableText(e.target)}${e.contrast ? ` (${curriculumFr.review.contrast[e.contrast]})` : ''}`
            : e.kind === 'assemble' ? letters(e.letters ?? [])
            : e.kind === 'find-in-word' ? `${getLetter(e.target).char} (${POS_FR[e.position!]}) dans ${wordText(e.letters ?? [])}`
            : `${getLetter(e.target).char}${e.position ? ` (${POS_FR[e.position]})` : ''}`;
          return `${KIND_FR[e.kind]} ${what}${e.grandsOnly ? ' *(G)*' : ''}`;
        });
        out.push(`- **${l.title}** \`${l.id}\` — P ${p} · G ${g}${l.tutorial ? ' — tutoriel' : ''}`);
        out.push(`  ${steps.join(' ; ')}`);
      }
      if (u.lessons.length) out.push('');
    }
  }
  return out.join('\n');
}
