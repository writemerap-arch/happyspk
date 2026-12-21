#!/usr/bin/env node
// Builds every client into dist/<slug>/ so one deploy serves yoursite.com/<slug>/
import { readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
// Hosting under a sub-path (e.g. GitHub Pages project site: /<repo>) → BASE_PREFIX=/<repo>
const prefix = (process.env.BASE_PREFIX || '').replace(/\/$/, '');
const clients = readdirSync(join(root, 'clients')).filter(
  (d) => !d.startsWith('_') && existsSync(join(root, 'clients', d, 'config.ts')) && (!only || d === only),
);
for (const slug of clients) {
  console.log(`\n▸ building ${slug}`);
  execSync('npx vite build', {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, CLIENT: slug, BASE: `${prefix}/${slug}/`, OUT_DIR: `dist/${slug}` },
  });
}
mkdirSync(join(root, 'dist'), { recursive: true });
// With one client, the site's root address forwards to it. With several there's no index page on purpose,
// so visitors can't browse from one client's site to another's.
if (clients.length === 1) {
  const to = `${prefix}/${clients[0]}/`;
  writeFileSync(
    join(root, 'dist', 'index.html'),
    `<!doctype html><meta charset="utf-8"><title>Redirecting…</title><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${to}"><script>location.replace(${JSON.stringify(to)} + location.search + location.hash)</script><a href="${to}">Continue</a>\n`,
  );
}
writeFileSync(join(root, 'dist', 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`\n✓ built ${clients.length} demo(s) into dist/`);
