// text-field: what can stand inside a text field beside its text. Fields with an icon at the start, at the end and on both
// sides, in the three sizes, with a text that is longer than the field, disabled and read-only, an identity number, whose
// input is always written from left to right, and a password. The numbers and names are made up.
import { enhance } from '@hawiyah/vanilla';
import { html, type FixtureCase, type FixtureContext } from '../host';
import { fieldMarkup, iconMarkup, mountFields, type FieldItem } from '../shared/fields';

const long = (t: FixtureContext['t']) => t('Building 12, the second street behind the municipality, the northern gate, third floor, office number 305', 'المبنى رقم 12 في الشارع الثاني خلف مبنى البلدية، البوابة الشمالية، الدور الثالث، المكتب رقم 305');
const fields = (t: FixtureContext['t']): FieldItem[] => [
  { kind: 'text', id: 'name', label: t('Name', 'الاسم'), hint: t('A field without an icon.', 'حقل بلا أيقونة.') },
  { kind: 'text', id: 'email', label: t('Email', 'البريد الإلكتروني'), hint: t('We write to this address.', 'نراسلك على هذا العنوان.'), icon: 'message-01', type: 'email', required: true },
  { kind: 'text', id: 'address', label: t('Address', 'العنوان'), iconEnd: 'location-01', defaultValue: long(t) },
  ...(['sm', 'md', 'lg'] as const).map((size): FieldItem => ({ kind: 'text', id: `both-${size}`, size, label: t(`Way to the office (${size})`, `الطريق إلى المكتب (${size})`), icon: 'location-01', iconEnd: 'arrow-right-01', defaultValue: long(t) })),
  { kind: 'text', id: 'locked', label: t('Establishment', 'المنشأة'), icon: 'building-03', defaultValue: t('First Trading Company', 'الشركة الأولى للتجارة'), disabled: true },
  { kind: 'text', id: 'fixed', label: t('Branch', 'الفرع'), icon: 'building-03', defaultValue: t('Riyadh', 'الرياض'), readOnly: true },
  { kind: 'identifier', id: 'identity', label: t('National ID number', 'رقم الهوية الوطنية'), icon: 'file-01', format: 'national-id', invalidMessage: t('Enter the 10 digits of a national ID. The first digit is 1.', 'أدخل أرقام الهوية الوطنية العشرة، وأولها الرقم 1.'), error: t('No person has this number.', 'لا يوجد شخص بهذا الرقم.'), defaultValue: '1000000000' },
  { kind: 'password', id: 'password', label: t('Password', 'كلمة المرور'), icon: 'lock-password', autoComplete: 'off', showLabel: t('Show password', 'إظهار كلمة المرور'), hideLabel: t('Hide password', 'إخفاء كلمة المرور') },
];

/** The documented markup of one field. */
function markup(item: FieldItem): string {
  const { label, native, value, messages } = fieldMarkup(item), { icon, iconEnd, type } = item;
  if (item.kind === 'password') return `<div class="hw-field hw-password-field" data-hw="password-field" data-hw-hide-label="${item.hideLabel as string}">${label}<div class="hw-password-control">${iconMarkup(icon, 'start')}<input class="hw-input" type="password" autocomplete="off" ${native} data-hw-password-input><button type="button" class="hw-button hw-password-toggle" data-variant="ghost" data-size="md" data-hw-password-toggle>${item.showLabel as string}</button></div>${messages}</div>`;
  const input = `<input class="hw-input" ${type ? `type="${type as string}" ` : ''}${native} value="${value}"${item.kind === 'identifier' ? ' data-hw-identifier-input' : ''}>`;
  const box = icon || iconEnd ? `<div class="hw-input-control">${iconMarkup(icon, 'start')}${input}${iconMarkup(iconEnd, 'end', iconEnd === 'arrow-right-01')}</div>` : input;
  return `<div class="hw-field"${item.kind === 'identifier' ? ` data-hw="identifier-field" data-hw-format="${item.format as string}" data-hw-invalid-message="${item.invalidMessage as string}"` : ''}>${label}${box}${messages}</div>`;
}

const fixture: FixtureCase = {
  vanilla(root, { t }) { html(root, `<form class="hw-stack">${fields(t).map(markup).join('')}</form>`); return enhance(root); },
  react: (root, { t }) => mountFields(root, 'react', fields(t)),
  vue: (root, { t }) => mountFields(root, 'vue', fields(t)),
  angular: (root, { t }) => mountFields(root, 'angular', fields(t)),
};

export default fixture;
