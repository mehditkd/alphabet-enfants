// A52 — store configuration for a children's app (Apple Kids category, Google Play Families).
// These checks keep app.json / eas.json / package.json honest: no tracking, no ads SDK,
// no data collected, no extra Android permissions, and a privacy manifest that covers the
// "required reason" APIs declared by the native libraries we ship.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..');
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const app = read('app.json').expo;
const eas = read('eas.json');
const pkg = read('package.json');

describe('A52 — app identity', () => {
  it('has the same reverse-domain id on iOS and Android', () => {
    expect(app.ios.bundleIdentifier).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/);
    expect(app.android.package).toBe(app.ios.bundleIdentifier);
  });
  it('has a version, a French description and the icon files it points to', () => {
    expect(app.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(app.description.length).toBeGreaterThan(20);
    for (const f of [app.icon, app.android.adaptiveIcon.foregroundImage, app.android.adaptiveIcon.backgroundImage]) {
      expect(existsSync(join(root, f))).toBe(true);
    }
  });
});

describe('A52 — iOS privacy (Kids category)', () => {
  const pm = app.ios.privacyManifests;
  it('declares no tracking and no collected data', () => {
    expect(pm.NSPrivacyTracking).toBe(false);
    expect(pm.NSPrivacyTrackingDomains).toEqual([]);
    expect(pm.NSPrivacyCollectedDataTypes).toEqual([]);
  });
  it('declares no non-exempt encryption (no export paperwork)', () => {
    expect(app.ios.config.usesNonExemptEncryption).toBe(false);
  });

  it('covers every required-reason API declared by installed native libraries', () => {
    const declared = new Map<string, Set<string>>();
    for (const t of pm.NSPrivacyAccessedAPITypes) declared.set(t.NSPrivacyAccessedAPIType, new Set(t.NSPrivacyAccessedAPITypeReasons));
    const files: string[] = [];
    const walk = (dir: string, depth: number) => {
      if (depth > 6) return;
      for (const name of readdirSync(dir)) {
        if (name === 'example' || name === '.bin' || name === '__tests__') continue;
        const p = join(dir, name);
        let st;
        try { st = statSync(p); } catch { continue; }
        if (st.isDirectory()) walk(p, depth + 1);
        else if (name === 'PrivacyInfo.xcprivacy') files.push(p);
      }
    };
    const nm = join(root, 'node_modules');
    if (!existsSync(nm)) return; // dependencies not installed: nothing to compare against
    walk(nm, 0);
    expect(files.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const f of files) {
      const xml = readFileSync(f, 'utf8');
      // <key>NSPrivacyAccessedAPIType</key><string>CATEGORY</string> ... <array><string>REASON</string>...</array>
      const re = /<key>NSPrivacyAccessedAPIType<\/key>\s*<string>([^<]+)<\/string>\s*<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>([\s\S]*?)<\/array>/g;
      const re2 = /<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>([\s\S]*?)<\/array>\s*<key>NSPrivacyAccessedAPIType<\/key>\s*<string>([^<]+)<\/string>/g;
      const pairs: [string, string][] = [];
      for (const m of xml.matchAll(re)) pairs.push([m[1].trim(), m[2]]);
      for (const m of xml.matchAll(re2)) pairs.push([m[2].trim(), m[1]]);
      for (const [cat, body] of pairs) {
        for (const r of body.matchAll(/<string>([^<]+)<\/string>/g)) {
          if (!declared.get(cat)?.has(r[1].trim())) missing.push(`${cat} ${r[1].trim()} (${f.slice(nm.length + 1)})`);
        }
      }
      expect(/<key>NSPrivacyTracking<\/key>\s*<true\s*\/>/.test(xml), `${f} declares tracking`).toBe(false);
    }
    expect(missing).toEqual([]);
  });
});

describe('A52 — Android (Families policy)', () => {
  it('blocks the advertising id and permissions the app never needs', () => {
    for (const p of [
      'com.google.android.gms.permission.AD_ID',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ]) expect(app.android.blockedPermissions).toContain(p);
  });
  it('adds no permission by hand and keeps the child data off cloud backup', () => {
    expect(app.android.permissions ?? []).toEqual([]);
    expect(app.android.allowBackup).toBe(false);
  });
  it('never plays or records audio in the background', () => {
    const audio = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-audio');
    expect(audio[1].enableBackgroundPlayback).toBe(false);
    expect(audio[1].enableBackgroundRecording).toBe(false);
  });
});

describe('A52 — no ads, analytics or network SDK', () => {
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  it('has no ads / analytics / crash-reporting / push-server dependency', () => {
    const banned = /(admob|ads|analytics|firebase|sentry|bugsnag|amplitude|mixpanel|segment|appsflyer|adjust|branch|onesignal|facebook|tracking-transparency|expo-updates|expo-insights)/i;
    expect(deps.filter((d) => banned.test(d))).toEqual([]);
  });
  it('src never opens a network connection (only the web player reads its bundled files)', () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(name)) {
          const src = readFileSync(p, 'utf8');
          if (/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|Linking\.openURL/.test(src)) hits.push(p.slice(root.length + 1));
        }
      }
    };
    walk(join(root, 'src'));
    expect(hits).toEqual(['src/voice/recordedBackend.web.ts']);
  });
});

describe('A52 — EAS (configured, never run by the agents)', () => {
  it('has an internal Android preview (APK) and a production profile, nothing auto-submitted', () => {
    expect(eas.cli.appVersionSource).toBe('remote');
    expect(eas.build.preview.distribution).toBe('internal');
    expect(eas.build.preview.android.buildType).toBe('apk');
    expect(eas.build.production.autoIncrement).toBe(true);
    expect(JSON.stringify(eas.build)).not.toMatch(/autoSubmit|submit/);
  });
  it('has no EAS command in the npm scripts (no build can start by accident)', () => {
    expect(Object.values(pkg.scripts as Record<string, string>).join(' ')).not.toMatch(/\beas(-cli)?\b/);
  });
});

describe('A52 — privacy policy', () => {
  it('docs/CONFIDENTIALITE.md is the text shown in the parent area', async () => {
    const { writeFileSync } = await import('node:fs');
    const { privacyMarkdown } = await import('../src/core/privacy');
    const expected = privacyMarkdown(app.name);
    const path = join(root, 'docs/CONFIDENTIALITE.md');
    if (process.env.UPDATE_PRIVACY) writeFileSync(path, expected);
    expect(readFileSync(path, 'utf8'), 'run: UPDATE_PRIVACY=1 npx vitest run tests/store-compliance.test.ts').toBe(expected);
  });
  it('states the facts the configuration guarantees', async () => {
    const { privacyMarkdown } = await import('../src/core/privacy');
    const md = privacyMarkdown(app.name);
    expect(md).toMatch(/aucune donnée/);
    expect(md).toMatch(/micro/);
    expect(md).toMatch(/sauvegarde automatique dans le cloud est désactivée/);
    expect(app.android.allowBackup).toBe(false);
  });
  it('is reachable from the parent hub', () => {
    expect(readFileSync(join(root, 'src/app/parents/index.tsx'), 'utf8')).toContain("'/parents/confidentialite'");
    expect(existsSync(join(root, 'src/app/parents/confidentialite.tsx'))).toBe(true);
  });
});
