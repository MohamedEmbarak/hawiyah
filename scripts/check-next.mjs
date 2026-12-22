// Builds a small Next.js application (App Router) with the packed React package and reads the page it prerendered.
// A server component imports components directly, and a client component holds the ones that need state or callbacks.
// Run it after `pnpm check:packages`, which writes the tarballs. It installs Next.js from the registry and publishes nothing.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const NEXT = '16.5.3', REACT = '19.3.1';
const root = fileURLToPath(new URL('../', import.meta.url)), packed = resolve(root, '.artifacts/package-check'), app = resolve(root, '.artifacts/next-check');
const tarballs = ['tokens', 'styles', 'core', 'react'].map(name => {
  const file = readdirSync(packed).find(entry => new RegExp(`^hawiyah-${name}-\\d.*\\.tgz$`).test(entry));
  if (!file) throw new Error(`No tarball of ${name}: run pnpm check:packages first`);
  return resolve(packed, file);
});
rmSync(app, { recursive: true, force: true });
const write = (file, text) => { mkdirSync(dirname(resolve(app, file)), { recursive: true }); writeFileSync(resolve(app, file), text); };
const run = (command, args) => {
  const result = spawnSync(command, args, { cwd: app, encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
  if (result.error || result.status !== 0) {
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim();
    console.error(output);
    // On GitHub the page of the run shows this line without the log.
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=Next.js check::${`${command} ${args.join(' ')}\n${output.slice(-1500)}`.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A')}`);
    throw result.error ?? new Error(`${command} ${args[0]} failed (${result.status})`);
  }
  return result.stdout;
};
write('package.json', JSON.stringify({
  name: 'hawiyah-next-consumer', private: true, type: 'module',
  dependencies: { next: NEXT, react: REACT, 'react-dom': REACT },
  devDependencies: { typescript: '5.9.3', '@types/node': '^24.0.0', '@types/react': '^19.0.0', '@types/react-dom': '^19.0.0' },
}));
write('next.config.mjs', `import { fileURLToPath } from 'node:url';\nexport default { turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) } };\n`);
write('tsconfig.json', JSON.stringify({
  compilerOptions: { target: 'ES2022', lib: ['dom', 'dom.iterable', 'esnext'], strict: true, noEmit: true, esModuleInterop: true, module: 'esnext', moduleResolution: 'bundler', resolveJsonModule: true, isolatedModules: true, jsx: 'react-jsx', incremental: true, plugins: [{ name: 'next' }] },
  include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'], exclude: ['node_modules'],
}));
write('app/layout.tsx', `import type { ReactNode } from 'react';
import '@hawiyah/styles/styles.css';
export const metadata = { title: 'هوية' };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
`);
write('app/page.tsx', `import { Alert, Button, Card, SearchField, Stack, SummaryList, TextField } from '@hawiyah/react';
import { RequestForm } from './request-form';
// A server component: it passes text, elements and plain data, and no functions.
export default function Page() {
  return <Stack gap={4}>
    <h1>طلب خدمة</h1>
    <Alert tone="info" title="مواعيد العمل">من الأحد إلى الخميس.</Alert>
    <Card><TextField label="الاسم" name="name" hint="كما في الهوية" /></Card>
    <SummaryList missingMessage="لم يُدخل" items={[{ id: 'city', term: 'المدينة', value: 'الرياض' }, { id: 'district', term: 'الحي' }]} />
    <SearchField label="البحث" clearLabel="مسح" showSearchButton searchLabel="بحث" name="q" />
    <Button type="submit">متابعة</Button>
    <RequestForm />
  </Stack>;
}
`);
write('app/request-form.tsx', `'use client';
import { useState } from 'react';
import { Button, CheckboxGroup, Dialog, RadioGroup } from '@hawiyah/react';
export function RequestForm() {
  const [open, setOpen] = useState(false), [delivery, setDelivery] = useState('post');
  return <form>
    <RadioGroup label="طريقة الاستلام" name="delivery" value={delivery} onValueChange={setDelivery} options={[{ value: 'post', label: 'البريد' }, { value: 'branch', label: 'الفرع' }]} />
    <CheckboxGroup label="التنبيهات" name="alerts" options={[{ value: 'sms', label: 'رسالة نصية' }]} />
    <Button type="button" onClick={() => setOpen(true)}>مراجعة</Button>
    <Dialog open={open} onOpenChange={setOpen} title="مراجعة الطلب" closeLabel="إغلاق">{delivery}</Dialog>
  </form>;
}
`);
run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...tarballs]);
run('npx', ['--no-install', 'next', 'build']);
const html = readFileSync(resolve(app, '.next/server/app/index.html'), 'utf8');
for (const part of ['hw-alert', 'hw-card', 'hw-input', 'hw-summary-list', 'لم يُدخل', 'hw-search-field', 'hw-button', 'hw-radio-group', 'hw-checkbox-group', 'dir="rtl"'])
  if (!html.includes(part)) throw new Error(`The prerendered page has no ${part}`);
console.log(`Next.js ${NEXT} with React ${REACT}: server and client components built and prerendered.`);
