// Type fixture for react.text-contract.test.tsx. It is compiled, never run: every element marked
// with @ts-expect-error must be rejected by the compiler (an unused marker is itself an error),
// and every unmarked element must compile.
import { Calendar, CookieConsent, DataTable, DatePicker, HawiyahProvider, Pagination } from '../src/index.js';
import type { HawiyahTexts } from '../src/index.js';

const columns = [{ key: 'name' as const, label: 'الاسم', sortable: true }], rows = [{ name: 'أ' }];
const consent = { title: 'ملفات تعريف الارتباط', description: 'وصف', acceptLabel: 'قبول', rejectLabel: 'رفض' };
const texts: HawiyahTexts = { closeLabel: 'إغلاق', getPageLabel: 'الصفحة {page}', getGapLabel: (start, end) => `${start.toFixed()}–${end.toFixed()}`, components: { Dialog: { closeLabel: 'إغلاق النافذة' } } };
// As a translation file is imported: every text is a string.
const file = { closeLabel: 'إغلاق', getPageLabel: 'الصفحة {page}', components: { Dialog: { closeLabel: 'إغلاق النافذة' } } };

export const accepted = <HawiyahProvider texts={texts} locale="ar-SA" calendar="islamic-umalqura">
  <HawiyahProvider texts={file}><Pagination label="الصفحات" totalPages={9} /></HawiyahProvider>
  <Calendar label="التقويم" />
  <Calendar label="التقويم" previousLabel="الشهر السابق" nextLabel="الشهر التالي" locale="ar-SA" getDayLabel="{value}" />
  <DatePicker label="التاريخ" invalidMessage="تاريخ غير صالح" />
  <DataTable caption="الطلبات" emptyMessage="لا توجد سجلات" columns={columns} rows={rows} getSortLabel="ترتيب حسب {label}" />
  <Pagination label="الصفحات" totalPages={9} getPageLabel="الصفحة {page}" getGapLabel={(start, end) => `${start.toFixed()}–${end.toFixed()}`} />
  <CookieConsent {...consent} />
  <CookieConsent {...consent} onPreferences={() => undefined} preferencesLabel="التفضيلات" />
</HawiyahProvider>;

export const rejected = <>
  {/* @ts-expect-error a label, an aria-label or an aria-labelledby is required */}
  <Calendar />
  {/* @ts-expect-error invalidMessage is given at the component alone, so it is required */}
  <DatePicker label="التاريخ" />
  {/* @ts-expect-error emptyMessage is given at the component alone, so it is required */}
  <DataTable caption="الطلبات" columns={columns} rows={rows} />
  {/* @ts-expect-error preferencesLabel is required with onPreferences */}
  <CookieConsent {...consent} onPreferences={() => undefined} />
  {/* @ts-expect-error label means something else in each component */}
  <HawiyahProvider texts={{ label: 'التقويم' }} />
  {/* @ts-expect-error a function of the provider receives the page as a number */}
  <HawiyahProvider texts={{ getPageLabel: (page: string) => page }} />
  {/* @ts-expect-error the calendar has the name that Intl gives it */}
  <HawiyahProvider calendar="umalqura" />
  {/* @ts-expect-error an exception holds common texts only */}
  <HawiyahProvider texts={{ components: { Dialog: { title: 'نافذة' } } }} />
</>;
