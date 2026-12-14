import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_CREDITS,
  CREDIT_SECTIONS,
  copyrightLine,
  fontLicenceText,
  LICENCE_TEXTS,
  PACKAGES,
  pendingCount,
  shortHash,
  softwareGroups,
} from '../src/core/credits';
import { FONT_LICENCES } from '../src/core/licenses.generated';
import { fr } from '../src/i18n/fr';
import { buildLicenses, OUT } from '../scripts/make-licenses.mjs';

const ROOT = join(__dirname, '..');
const sha = (p: string) => createHash('sha256').update(readFileSync(join(ROOT, p))).digest('hex');
const dataSources = readFileSync(join(ROOT, 'docs/DATA-SOURCES.md'), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
}

describe('credits (A32)', () => {
  it('every listed file exists, folders hold the announced number of files', () => {
    for (const e of ALL_CREDITS) {
      for (const f of e.files) {
        expect(existsSync(join(ROOT, f.path)), f.path).toBe(true);
        if (f.count !== undefined) expect(readdirSync(join(ROOT, f.path)).filter((n) => !n.startsWith('.')).length, f.path).toBe(f.count);
      }
    }
  });

  it('fingerprints match the files and docs/DATA-SOURCES.md', () => {
    const hashed = ALL_CREDITS.flatMap((e) => e.files).filter((f) => f.sha256);
    expect(hashed.length).toBeGreaterThanOrEqual(13);
    for (const f of hashed) {
      expect(sha(f.path), f.path).toBe(f.sha256);
      expect(dataSources, f.path).toContain(f.sha256!);
    }
  });

  it('every asset of the app is credited', () => {
    const listed = ALL_CREDITS.flatMap((e) => e.files.map((f) => f.path));
    const covered = (p: string) => listed.some((l) => l === p || (l.endsWith('/') && p.startsWith(l)));
    const missing = walk('assets').filter((p) => !p.split('/').pop()!.startsWith('.') && !covered(p));
    expect(missing).toEqual([]);
  });

  it('every entry and section has its French texts, ids are unique', () => {
    const ids = ALL_CREDITS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const t = fr.parents.credits;
    for (const s of CREDIT_SECTIONS) expect(t.sections[s.id]).toBeTruthy();
    for (const id of ids) {
      const e = t.entries[id];
      for (const k of ['title', 'by', 'detail', 'licence'] as const) expect(e[k].trim().length, `${id}.${k}`).toBeGreaterThan(0);
    }
    expect(Object.keys(t.entries).sort()).toEqual([...ids].sort());
    for (const s of ['ok', 'confirm', 'validate', 'temporary'] as const) expect(t.status[s]).toBeTruthy();
  });

  it('the Quran text and its font stay « à confirmer » until Mehdi confirms the conditions of use', () => {
    const quran = CREDIT_SECTIONS.find((s) => s.id === 'quran')!;
    expect(quran.entries.map((e) => e.status)).toEqual(['confirm', 'confirm']);
    expect(dataSources).toContain('Conditions d\'usage à faire confirmer');
  });

  it('pedagogy, recorded voice and stroke models are « à valider »; icons are the project’s own (A50)', () => {
    const status = Object.fromEntries(ALL_CREDITS.map((e) => [e.id, e.status]));
    expect(status.curriculum).toBe('validate');
    expect(status.strokes).toBe('validate');
    expect(status.voiceRecorded).toBe('validate');
    expect(status.appIcons).toBe('ok');
    expect(pendingCount()).toBe(ALL_CREDITS.filter((e) => e.status !== 'ok').length);
    expect(fr.parents.credits.pending(0)).toMatch(/vérifiées/);
    expect(fr.parents.credits.pending(2)).toMatch(/^2 points/);
    expect(fr.parents.credits.pending(1)).toMatch(/^1 point /);
  });

  it('fonts show their full OFL text, read from the file shipped next to them', () => {
    for (const e of ALL_CREDITS.filter((x) => x.licenceFile)) {
      const text = fontLicenceText(e.licenceFile!);
      expect(text, e.id).toBe(readFileSync(join(ROOT, e.licenceFile!), 'utf8').replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim());
      expect(text).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
      expect(e.files.map((f) => f.path)).toContain(e.licenceFile);
    }
    expect(FONT_LICENCES).toHaveLength(2);
    expect(fontLicenceText('nope.txt')).toBeUndefined();
  });

  it('the generated licence file is up to date with package.json and node_modules', () => {
    expect(readFileSync(OUT, 'utf8')).toBe(buildLicenses());
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(PACKAGES.map((p) => p.name)).toEqual(Object.keys(pkg.dependencies).sort());
    for (const p of PACKAGES) {
      expect(LICENCE_TEXTS[p.text], p.name).toMatch(/Permission is hereby granted|Licensed under/);
      expect(p.license, p.name).toBe(JSON.parse(readFileSync(join(ROOT, 'node_modules', p.name, 'package.json'), 'utf8')).license);
    }
  });

  it('software is grouped by identical licence text, each package once, each group with its rights holder', () => {
    const groups = softwareGroups();
    expect(groups.flatMap((g) => g.packages)).toHaveLength(PACKAGES.length);
    expect(new Set(groups.map((g) => g.text)).size).toBe(groups.length);
    const expo = groups.find((g) => g.packages.some((p) => p.name === 'expo'))!;
    expect(expo.packages.map((p) => p.name)).toContain('expo-router');
    for (const g of groups) expect(copyrightLine(LICENCE_TEXTS[g.text]), g.packages[0].name).toMatch(/^Copyright/i);
  });

  it('helpers', () => {
    expect(shortHash('5d8bb91726e482839d0057633cb1973031e4d706fa9604eea5e08892f20ba140')).toBe('5d8bb917…a140');
    expect(shortHash('abc')).toBe('abc');
    expect(copyrightLine('MIT License\n\nCopyright (c) Someone\n\nThe above copyright notice')).toBe('Copyright (c) Someone');
    expect(copyrightLine('no rights line')).toBeUndefined();
    const g = softwareGroups([
      { name: 'a', version: '1', license: 'MIT', text: 'x' },
      { name: 'b', version: '1', license: 'MIT', text: 'y' },
      { name: 'c', version: '1', license: 'MIT', text: 'x' },
    ]);
    expect(g.map((x) => x.packages.map((p) => p.name))).toEqual([['a', 'c'], ['b']]);
  });

  it('nothing in the credits points to the network', () => {
    const t = JSON.stringify(fr.parents.credits);
    expect(t).not.toMatch(/https?:\/\//);
  });
});
