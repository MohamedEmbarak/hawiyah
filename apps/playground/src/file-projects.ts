import type {Locale} from './data';
import type {ProjectExample} from './project-examples';
import type {ProjectFramework, ProjectLanguage} from './project-compiler';

export const fileProjectIds = ['upload', 'file-dropzone'] as const;
type FileProjectId = typeof fileProjectIds[number];
export function isFileProjectId(id: string): id is FileProjectId {
  return fileProjectIds.some(value => value === id);
}

export function fileProject(id: FileProjectId, framework: ProjectFramework, language: ProjectLanguage, locale: Locale): ProjectExample {
  const ar = locale === 'ar', typed = language === 'typescript', drop = id === 'file-dropzone';
  const component = drop ? 'FileDropzone' : 'FileUpload';
  const selector = drop ? 'hw-file-dropzone' : 'hw-file-upload';
  const dir = ar ? 'rtl' : 'ltr';
  const label = ar ? 'أرفق المستندات' : 'Attach documents';
  const help = !drop
    ? (ar ? 'يقترح منتقي الملفات مستندات PDF وصور PNG.' : 'The file chooser suggests PDF documents and PNG images.')
    : (ar ? 'إذا احتوت الدفعة على ملف بغير صيغة PDF أو PNG، يُرفض الاختيار بالكامل.' : 'If any file is outside PDF or PNG, the entire selection is cleared.');
  const disabled = ar ? 'تعطيل اختيار الملفات' : 'Disable file selection';
  const rejected = ar ? 'رُفضت ملفات لا تطابق الأنواع المسموحة.' : 'Some files did not match the permitted types.';
  const count = ar ? 'عدد الملفات المختارة' : 'Selected files';
  const submit = ar ? 'تحقّق من بيانات النموذج محليًا' : 'Inspect form data locally';
  const reset = ar ? 'إعادة ضبط' : 'Reset';
  const result = ar ? 'الملفات في بيانات النموذج' : 'Files in form data';
  const local = ar ? 'تُعرض أسماء الملفات محليًا فقط.' : 'Filenames are displayed locally.';
  const statesTitle = ar ? 'أمثلة حالات الرفع' : 'Upload state examples';
  const statesHint = ar ? 'حالات توضيحية. يزوّد التطبيق حالة الرفع الفعلية ونسبته، ويعالج طلب الإزالة.' : 'Illustrative states. The application supplies actual upload status and progress, and handles removal requests.';
  const statusText = ar ? {selected:'جاهز للرفع',uploading:'جارٍ الرفع',complete:'اكتمل الرفع',error:'تعذر الرفع',remove:'إزالة الملف',retry:'إعادة المحاولة'} : {selected:'Ready to upload',uploading:'Uploading',complete:'Upload complete',error:'Upload failed',remove:'Remove file',retry:'Try again'};
  // The accessible names of the progress bar and the two buttons name the file.
  const nameParameter = typed || framework === 'angular' ? '(name: string)' : 'name';
  const nameFunction = (word: string) => `${nameParameter} => '${word} ' + name`;
  const selectedName = ar ? 'الملفات المختارة' : 'Files to attach';
  const unsupportedDrop = ar ? 'استخدم اختيار الملفات لإرفاق المستندات.' : 'Use the file chooser to attach documents.';
  const filesParameter = typed || framework === 'angular' ? '(files: readonly File[])' : 'files';
  // Single-quoted so the same source also fits inside a Vue attribute.
  const selectedMessage = `${filesParameter} => '${count} ' + files.length`;
  const rejectedMessage = `() => ${JSON.stringify(rejected)}`;
  const statusItems = JSON.stringify([
    {id:'selected',name:'document.pdf',status:'selected'},
    {id:'uploading',name:'attachment.png',status:'uploading',progress:45},
    {id:'complete',name:'approved.pdf',status:'complete'},
    {id:'error',name:'retry.pdf',status:'error',message:ar ? 'تعذر الاتصال. أعد المحاولة.' : 'Connection failed. Please retry.'},
  ]);
  const css = `@import '@hawiyah/styles/styles.css';\n\n.demo { display: grid; gap: 1rem; max-inline-size: 34rem; margin-inline: auto; }\n.demo ul { margin: 0; overflow-wrap: anywhere; }\n.demo output { overflow-wrap: anywhere; }\n`;
  const ext = typed ? 'ts' : 'js';
  const formDataHelper = `function submittedNames(form${typed || framework === 'angular' ? ': HTMLFormElement' : ''}) {
  return new FormData(form).getAll('documents')
    .flatMap(entry => entry instanceof File && entry.name ? [entry.name] : []).join(', ') || '—';
}

function removeSelectedFile(id${typed || framework === 'angular' ? ': string' : ''}) {
  // Scope the native FileList update to this example's owning form.
  const input = document.querySelector('#${id}-example-form input[type="file"]');
  if (!(input instanceof HTMLInputElement) || input.matches(':disabled')) return;
  const files = Array.from(input.files || []);
  const index = Number(id);
  if (!Number.isInteger(index) || index < 0 || index >= files.length) return;
  const transfer = new DataTransfer();
  files.forEach((file, position) => { if (position !== index) transfer.items.add(file); });
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', {bubbles: true}));
  input.focus();
}`;
  const formAttrs = `id="${id}-example-form" class="demo" data-file-project="${id}" lang="${locale}" dir="${dir}"`;
  const inputAttrs = 'name="documents" multiple accept=".pdf,.png"';
  const buttons = `<div class="hw-inline"><button class="hw-button" type="submit">${submit}</button><button class="hw-button" data-variant="secondary" type="reset">${reset}</button></div>`;

  if (framework === 'vanilla') {
    const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label}</title></head>
<body><form ${formAttrs}>
  <div class="hw-field ${drop ? 'hw-file-dropzone' : 'hw-upload'}"${drop ? ' data-file-dropzone' : ' data-hw="file-upload"'}>
    <label class="hw-label" for="documents">${label}</label>
    <input id="documents" class="hw-input" type="file" ${inputAttrs} aria-describedby="file-hint"${drop ? ' data-hw-file-input' : ''}>
    <p id="file-hint" class="hw-hint">${help}</p>${drop ? '\n    <p role="status" data-hw-file-status></p>' : ''}
  </div>
  <label><input type="checkbox" class="hw-checkbox" data-file-disable> ${disabled}</label>
  <div>${count} <output data-file-count>0</output><div class="hw-file-upload-list" data-file-names><ul class="hw-upload-list" role="list" aria-label="${selectedName}"></ul></div></div>
  ${buttons}
  <div>${result} <output data-file-submitted>—</output></div>
  <p class="hw-hint">${local}</p>
</form><section class="demo"><h2>${statesTitle}</h2><p>${statesHint}</p><div class="hw-file-upload-list" data-upload-states><ul class="hw-upload-list" role="list" aria-label="${statesTitle}"></ul></div></section><script type="module" src="./main.${ext}"></script></body></html>`;
    const js = `import { createFileUploadList, ${drop ? 'createFileDropzone' : 'createFileUpload'} } from '@hawiyah/vanilla';
${typed ? "import type { FileUploadItem } from '@hawiyah/core';" : ''}
import './style.css';

const texts = ${JSON.stringify(statusText)};
function element(tag${typed ? ': string' : ''}, className${typed ? ': string' : ''}, text${typed ? '?: string' : ''}) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function action(kind${typed ? ": 'remove' | 'retry'" : ''}, name${typed ? ': string' : ''}) {
  const button = element('button', 'hw-button hw-upload-' + kind, texts[kind]);
  button.setAttribute('type', 'button');
  button.setAttribute('data-variant', 'ghost');
  button.setAttribute('data-size', 'sm');
  button.setAttribute('data-hw-' + kind, '');
  button.setAttribute('aria-label', texts[kind] + ' ' + name);
  return button;
}
// The application writes the rows; createFileUploadList enhances what is written.
function fileRow(file${typed ? ': FileUploadItem' : ''}, retry = false) {
  const row = element('li', 'hw-upload-item');
  row.dataset.hwFile = file.id;
  row.dataset.status = file.status;
  if (file.message) row.dataset.message = 'true';
  const name = element('span', 'hw-upload-name');
  name.append(element('bdi', '', file.name));
  row.append(name, element('span', 'hw-upload-status', file.message || texts[file.status]));
  if (file.status === 'uploading') {
    const progress = document.createElement('progress');
    progress.max = 100;
    if (file.progress !== undefined) progress.value = file.progress;
    progress.setAttribute('aria-label', texts.uploading + ' ' + file.name);
    row.append(progress);
  }
  if (retry && file.status === 'error') row.append(action('retry', file.name));
  row.append(action('remove', file.name));
  return row;
}

const transferItems${typed ? ': FileUploadItem[]' : ''} = ${statusItems};
const transferRoot = document.querySelector('[data-upload-states]');
if (!(transferRoot instanceof HTMLElement)) throw new Error('Missing upload list');
const transferRow = (id${typed ? ': string' : ''}) => transferRoot.querySelector('[data-hw-file="' + id + '"]');
transferRoot.querySelector('ul')?.append(...transferItems.map(file => fileRow(file, true)));
const transferList = createFileUploadList(transferRoot, {
  onRemove(id) { transferRow(id)?.remove(); },
  onRetry(id) {
    const file = transferItems.find(item => item.id === id);
    if (file) transferRow(id)?.replaceWith(fileRow({...file, status: 'uploading', message: undefined}));
  },
});
window.addEventListener('pagehide', () => transferList.destroy(), {once: true});

${formDataHelper}

const form = document.querySelector('form');
const input = document.querySelector('input[type="file"]');
const toggle = document.querySelector('[data-file-disable]');
const count = document.querySelector('[data-file-count]');
const names = document.querySelector('[data-file-names]');
const submitted = document.querySelector('[data-file-submitted]');
if (!(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement) ||
    !(toggle instanceof HTMLInputElement) || !count || !(names instanceof HTMLElement) || !submitted) throw new Error('Missing form controls');
const selectedList = createFileUploadList(names, {onRemove: removeSelectedFile});

function showFiles(files${typed ? ': readonly File[]' : ''}) {
  count${typed ? '!' : ''}.textContent = String(files.length);
  names${typed ? '!' : ''}.querySelector('ul')?.replaceChildren(...files.map((file, index) => fileRow({id: String(index), name: file.name, status: 'selected'})));
}
const setDisabled = (value${typed ? ': boolean' : ''}) => {
  input.disabled = value;
  names.querySelectorAll('button').forEach(button => { button.disabled = value; });
};

const listeners = new AbortController();
const events = {signal: listeners.signal};
${drop ? `const zone = form.querySelector('[data-file-dropzone]');
if (!(zone instanceof HTMLElement)) throw new Error('Missing dropzone');
const controller = createFileDropzone(zone, {
  getSelectedMessage: ${selectedMessage},
  getRejectedMessage: ${rejectedMessage},
  unsupportedDropMessage: ${JSON.stringify(unsupportedDrop)},
  onFilesChange: showFiles,
});` : `const upload = form.querySelector('[data-hw="file-upload"]');
if (!(upload instanceof HTMLElement)) throw new Error('Missing file upload');
const controller = createFileUpload(upload, {onFilesChange: showFiles});`}
toggle.addEventListener('change', () => setDisabled(toggle.checked), events);
form.addEventListener('submit', event => {
  event.preventDefault();
  submitted.textContent = submittedNames(form);
}, events);
form.addEventListener('reset', () => {
  setDisabled(false);
  showFiles([]);
  submitted.textContent = '—';
}, events);
window.addEventListener('pagehide', () => { listeners.abort(); selectedList.destroy(); controller.destroy(); }, {once: true});
`;
    return {names:{html:'index.html', css:'style.css', js:`main.${ext}`}, files:{html,css,js}, entry:`main.${ext}`, host:''};
  }

  if (framework === 'react') {
    const jsx = typed ? 'tsx' : 'jsx';
    const html = `import { useState } from 'react';
import { Button, FileUploadList, ${component} } from '@hawiyah/react';
${typed ? "import type { FileUploadItem } from '@hawiyah/react';" : ''}

${formDataHelper}

export default function App() {
  const [transfers, setTransfers] = useState${typed ? '<FileUploadItem[]>' : ''}(${statusItems});
  const [files, setFiles] = useState${typed ? '<File[]>' : ''}([]);
  const [disabled, setDisabled] = useState(false);
  const [submitted, setSubmitted] = useState('—');
  return <><form ${formAttrs.replace('class=', 'className=')} onSubmit={event => {
    event.preventDefault();
    setSubmitted(submittedNames(event.currentTarget));
  }} onReset={() => { setFiles([]); setDisabled(false); setSubmitted('—'); }}>
    <${component} label="${label}" hint="${help}" ${inputAttrs} disabled={disabled} onFilesChange={setFiles}${drop ? ` dropLabel="${label}" getSelectedMessage={${selectedMessage}} getRejectedMessage={${rejectedMessage}}` : ''} />
    <label><input className="hw-checkbox" type="checkbox" checked={disabled} onChange={event => setDisabled(event.target.checked)} /> ${disabled}</label>
    <div>${count} <output data-file-count>{files.length}</output><div data-file-names><FileUploadList label="${selectedName}" files={files.map((file, index) => ({id: String(index), name: file.name, status: 'selected'}))} selectedLabel="${statusText.selected}" removeLabel="${statusText.remove}" getRemoveLabel={${nameFunction(statusText.remove)}} disabled={disabled} onRemove={removeSelectedFile} /></div></div>
    <div className="hw-inline"><Button type="submit">${submit}</Button><Button type="reset" variant="secondary">${reset}</Button></div>
    <div>${result} <output data-file-submitted>{submitted}</output></div>
    <p className="hw-hint">${local}</p>
  </form><section className="demo"><h2>${statesTitle}</h2><p>${statesHint}</p><FileUploadList label="${statesTitle}" files={transfers} selectedLabel="${statusText.selected}" uploadingLabel="${statusText.uploading}" completeLabel="${statusText.complete}" errorLabel="${statusText.error}" getProgressLabel={${nameFunction(statusText.uploading)}}
    removeLabel="${statusText.remove}" getRemoveLabel={${nameFunction(statusText.remove)}} onRemove={id => setTransfers(items => items.filter(item => item.id !== id))}
    retryLabel="${statusText.retry}" getRetryLabel={${nameFunction(statusText.retry)}} onRetry={id => setTransfers(items => items.map(item => item.id === id ? {...item, status: 'uploading', message: undefined} : item))} /></section></>;
}
`;
    return {names:{html:`App.${jsx}`, css:'style.css', js:`main.${jsx}`}, files:{html,css,js:`import { createRoot } from 'react-dom/client';\nimport App from './App';\nimport './style.css';\n\ncreateRoot(document.getElementById('app')${typed ? '!' : ''}).render(<App />);\n`},entry:`main.${jsx}`,host:'<div id="app"></div>'};
  }

  if (framework === 'vue') {
    const html = `<script setup${typed ? ' lang="ts"' : ''}>
import { ref, computed } from 'vue';
import { Button, FileUploadList, ${component} } from '@hawiyah/vue';
${typed ? "import type { FileUploadItem } from '@hawiyah/vue';" : ''}
const transfers = ref${typed ? '<FileUploadItem[]>' : ''}(${statusItems});
function removeTransfer(id${typed ? ': string' : ''}) { transfers.value = transfers.value.filter(item => item.id !== id); }
function retryTransfer(id${typed ? ': string' : ''}) { transfers.value = transfers.value.map(item => item.id === id ? {...item, status: 'uploading', message: undefined} : item); }

${formDataHelper}

const files = ref${typed ? '<File[]>' : ''}([]);
const selectedItems = computed(() => files.value.map((file, index) => ({id: String(index), name: file.name, status: 'selected'${typed ? ' as const' : ''}})));
const disabled = ref(false);
const submitted = ref('—');
function inspect(event${typed ? ': Event' : ''}) {
  if (event.currentTarget instanceof HTMLFormElement) submitted.value = submittedNames(event.currentTarget);
}
function reset() {
  files.value = [];
  disabled.value = false;
  submitted.value = '—';
}
</script>

<template>
  <form ${formAttrs} @submit.prevent="inspect" @reset="reset">
    <${component} label="${label}" hint="${help}" ${inputAttrs} :disabled="disabled" @update:files="files = $event"${drop ? ` drop-label="${label}" :get-selected-message="${selectedMessage}" :get-rejected-message="${rejectedMessage.replaceAll('"', "'")}"` : ''} />
    <label><input class="hw-checkbox" type="checkbox" v-model="disabled"> ${disabled}</label>
    <div>${count} <output data-file-count>{{ files.length }}</output><div data-file-names><FileUploadList label="${selectedName}" :files="selectedItems" selected-label="${statusText.selected}" remove-label="${statusText.remove}" :get-remove-label="${nameFunction(statusText.remove)}" :disabled="disabled" @remove="removeSelectedFile" /></div></div>
    <div class="hw-inline"><Button type="submit">${submit}</Button><Button type="reset" variant="secondary">${reset}</Button></div>
    <div>${result} <output data-file-submitted>{{ submitted }}</output></div>
    <p class="hw-hint">${local}</p>
  </form>
  <section class="demo"><h2>${statesTitle}</h2><p>${statesHint}</p><FileUploadList label="${statesTitle}" :files="transfers" selected-label="${statusText.selected}" uploading-label="${statusText.uploading}" complete-label="${statusText.complete}" error-label="${statusText.error}" :get-progress-label="${nameFunction(statusText.uploading)}"
    remove-label="${statusText.remove}" :get-remove-label="${nameFunction(statusText.remove)}" @remove="removeTransfer" retry-label="${statusText.retry}" :get-retry-label="${nameFunction(statusText.retry)}" @retry="retryTransfer" /></section>
</template>
`;
    return {names:{html:'App.vue',css:'style.css',js:`main.${ext}`},files:{html,css,js:"import { createApp } from 'vue';\nimport App from './App.vue';\nimport './style.css';\n\ncreateApp(App).mount('#app');\n"},entry:`main.${ext}`,host:'<div id="app"></div>'};
  }

  const html = `import { Component } from '@angular/core';
import { HwButtonComponent, HwFileUploadListComponent, Hw${component}Component } from '@hawiyah/angular';
import type { HwFileUploadItem } from '@hawiyah/angular';

${formDataHelper}

@Component({
  selector: 'app-root', standalone: true, imports: [HwButtonComponent, HwFileUploadListComponent, Hw${component}Component],
  template: \`<form ${formAttrs} (submit)="inspect($event)" (reset)="reset()">
    <${selector} label="${label}" hint="${help}" ${inputAttrs} [disabled]="disabled" [value]="files" (valueChange)="files = $event"${drop ? ` dropLabel="${label}" [getSelectedMessage]="selectionMessage" [getRejectedMessage]="rejectionMessage"` : ''} />
    <label><input class="hw-checkbox" type="checkbox" [checked]="disabled" (change)="disabled = $any($event.target).checked"> ${disabled}</label>
    <div>${count} <output data-file-count>{{ files.length }}</output><div data-file-names><hw-file-upload-list label="${selectedName}" [files]="selectedItems" selectedLabel="${statusText.selected}" removeLabel="${statusText.remove}" [getRemoveLabel]="removeName" [disabled]="disabled" (removed)="removeSelectedFile($event)" /></div></div>
    <div class="hw-inline"><button hwButton type="submit">${submit}</button><button hwButton type="reset" variant="secondary">${reset}</button></div>
    <div>${result} <output data-file-submitted>{{ submitted }}</output></div>
    <p class="hw-hint">${local}</p>
  </form><section class="demo"><h2>${statesTitle}</h2><p>${statesHint}</p><hw-file-upload-list label="${statesTitle}" [files]="transfers" selectedLabel="${statusText.selected}" uploadingLabel="${statusText.uploading}" completeLabel="${statusText.complete}" errorLabel="${statusText.error}" [getProgressLabel]="progressName"
    removeLabel="${statusText.remove}" [getRemoveLabel]="removeName" (removed)="removeTransfer($event)" retryLabel="${statusText.retry}" [getRetryLabel]="retryName" (retried)="retryTransfer($event)" /></section>\`,
})
export class AppComponent {
  transfers: HwFileUploadItem[] = ${statusItems};
  progressName = ${nameFunction(statusText.uploading)};
  removeName = ${nameFunction(statusText.remove)};
  retryName = ${nameFunction(statusText.retry)};
  removeTransfer(id: string) { this.transfers = this.transfers.filter(item => item.id !== id); }
  retryTransfer(id: string) { this.transfers = this.transfers.map(item => item.id === id ? {...item, status: 'uploading', message: undefined} : item); }
  files: ${drop ? '' : 'readonly '}File[] = [];
  removeSelectedFile = removeSelectedFile;
  get selectedItems(): HwFileUploadItem[] { return this.files.map((file, index) => ({id: String(index), name: file.name, status: 'selected'})); }
  disabled = false;
  submitted = '—';${drop ? `
  selectionMessage = ${selectedMessage};
  rejectionMessage = ${rejectedMessage};` : ''}
  inspect(event: Event) {
    event.preventDefault();
    if (event.currentTarget instanceof HTMLFormElement) this.submitted = submittedNames(event.currentTarget);
  }
  reset() {
    this.files = [];
    this.disabled = false;
    this.submitted = '—';
  }
}
`;
  return {names:{html:'app.component.ts',css:'style.css',js:'main.ts'},files:{html,css,js:"import '@angular/compiler';\nimport { bootstrapApplication } from '@angular/platform-browser';\nimport { AppComponent } from './app.component';\nimport './style.css';\n\nbootstrapApplication(AppComponent).catch(error => console.error(error));\n"},entry:'main.ts',host:'<app-root></app-root>'};
}
