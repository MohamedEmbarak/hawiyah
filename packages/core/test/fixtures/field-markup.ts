// The markup that the four adapters render for DateFields and IdentifierField, and the application text of their tests.
// Attributes are compared by name in order. `value` is left out: a framework writes it as a property. So are the
// attributes an adapter keeps for itself, and the comments and empty text nodes a framework leaves as anchors.
const own = /^(?:value|data-hw(?:-.*)?|data-v-.*|ng.*|_ng.*)$/u;
export function fieldMarkup(node: Node): string {
  if (node.nodeType === 3) return (node.textContent ?? '').trim() === '' && node.textContent !== ' *' ? '' : node.textContent!;
  if (node.nodeType !== 1) return '';
  const element = node as Element;
  const attributes = [...element.attributes].filter(({ name }) => !own.test(name)).map(({ name, value }) => ` ${name}="${value}"`).sort().join('');
  return `<${element.localName}${attributes}>${[...element.childNodes].map(fieldMarkup).join('')}</${element.localName}>`;
}

/** Text of a birth date in Arabic. */
export const birthDate = {
  label: 'تاريخ الميلاد', dayLabel: 'اليوم', monthLabel: 'الشهر', yearLabel: 'السنة',
  requiredMessage: 'أدخل تاريخ الميلاد.', incompleteMessage: 'أدخل اليوم والشهر والسنة.', invalidMessage: 'أدخل تاريخًا صحيحًا.', unsupportedMessage: 'أدخل تاريخًا هجريًا من 1924-08-01 إلى 2077-11-16.',
} as const;
/** DateFields with id "dob", name "dob", a hint and `required`, before the reader has acted. */
export const birthDateMarkup = '<fieldset aria-describedby="dob-hint" class="hw-field hw-date-fields" data-size="md" data-variant="outline" id="dob">'
  + '<legend class="hw-label">تاريخ الميلاد<span aria-hidden="true" class="hw-required-marker"> *</span></legend>'
  + '<div class="hw-date-fields-inputs">'
  + ([['day', 'اليوم'], ['month', 'الشهر'], ['year', 'السنة']] as const).map(([part, label]) =>
    `<label class="hw-date-fields-part" data-part="${part}"><span class="hw-label">${label}</span><input aria-required="true" class="hw-input" data-size="md" data-variant="outline" id="dob-${part}" inputmode="numeric" type="text"></input></label>`).join('')
  + '</div><input name="dob" type="hidden"></input><p class="hw-hint" id="dob-hint">مثال: 5 3 1990</p></fieldset>';

/** Text of an account number in Arabic. */
export const account = { label: 'رقم الآيبان', hint: 'يبدأ بالحرفين SA', invalidMessage: 'أدخل رقم آيبان صحيح الصيغة.' } as const;
/** IdentifierField with id "account", name "iban", format "iban", a hint and `required`, before the reader has acted. */
export const accountMarkup = '<div class="hw-field"><label class="hw-label" for="account" id="account-label">رقم الآيبان<span aria-hidden="true" class="hw-required-marker"> *</span></label>'
  + '<input aria-describedby="account-hint" aria-labelledby="account-label" autocapitalize="characters" class="hw-input hw-identifier-field" data-size="md" data-variant="outline" dir="ltr" id="account" inputmode="text" required="" spellcheck="false" type="text"></input>'
  + '<input name="iban" type="hidden"></input><p class="hw-hint" id="account-hint">يبدأ بالحرفين SA</p></div>';
