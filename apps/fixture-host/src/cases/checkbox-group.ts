// checkbox-group: the lists of a request with several parts, with every region and option of CheckboxGroup that can show
// together: a required group whose first option is not available and whose other options have descriptions, with a long
// label and a long description; a horizontal group with two choices; an error of the application; a disabled and a
// read-only group; a group that a Field names; and a group with a hidden legend inside a narrow card.
import type { FixtureContext } from '../host';
import { choiceGroups, type ChoiceForm } from '../shared/choice-groups';

const form = (t: FixtureContext['t']): ChoiceForm => ({
  groups: [
    {
      id: 'documents', required: true, requiredMessage: t('Choose at least one document.', 'اختر وثيقة واحدة على الأقل.'), label: t('Which documents do you need?', 'ما الوثائق التي تحتاج إليها؟'), hint: t('Choose one or more.', 'اختر واحدة أو أكثر.'),
      options: [
        { value: 'statement', label: t('Statement of account', 'كشف حساب'), description: t('Not available this month.', 'غير متاح هذا الشهر.'), disabled: true },
        {
          value: 'certificate', label: t('Certified copy of the certificate, in the language of the authority that receives it', 'نسخة مصدقة من الشهادة بلغة الجهة التي ستُقدَّم إليها'),
          description: t('The copy carries a verification code, and the authority that receives it can check the code for ninety days from the date of issue.', 'تحمل النسخة رمز تحقق، ويمكن للجهة التي تتسلمها التحقق منه خلال تسعين يومًا من تاريخ الإصدار.'),
        },
        { value: 'record', label: t('Service record', 'سجل الخدمة'), description: t('Lists the last five years.', 'يعرض السنوات الخمس الأخيرة.') },
      ],
    },
    {
      id: 'channels', orientation: 'horizontal', value: ['mail', 'message'], label: t('Send me updates', 'أرسلوا لي المستجدات'),
      options: [{ value: 'mail', label: t('By email', 'بالبريد الإلكتروني') }, { value: 'message', label: t('By text message', 'برسالة نصية') }, { value: 'call', label: t('By phone', 'هاتفيًا') }],
    },
    {
      id: 'copies', value: ['branch'], label: t('Send a paper copy to', 'إرسال نسخة ورقية إلى'), error: t('The branch no longer accepts paper copies.', 'لم يعد الفرع يستقبل النسخ الورقية.'),
      options: [{ value: 'branch', label: t('The branch', 'الفرع') }, { value: 'employer', label: t('The employer', 'جهة العمل') }],
    },
    {
      id: 'services', value: ['translation'], disabled: true, label: t('Additional services', 'خدمات إضافية'),
      options: [{ value: 'translation', label: t('Certified translation', 'ترجمة معتمدة') }, { value: 'delivery', label: t('Delivery by courier', 'توصيل بالناقل'), description: t('Needs a national address.', 'يلزم وجود عنوان وطني.') }],
    },
    {
      id: 'checks', value: ['identity'], readOnly: true, label: t('Completed checks', 'التحققات المنجزة'), hint: t('Set by the reviewer.', 'يحددها المراجع.'),
      options: [{ value: 'identity', label: t('Identity', 'الهوية') }, { value: 'signature', label: t('Signature', 'التوقيع'), description: t('Waits for the applicant.', 'بانتظار مقدم الطلب.') }],
    },
  ],
  field: { label: t('Accessibility needs', 'احتياجات إمكانية الوصول'), hint: t('For the visit to the branch.', 'لزيارة الفرع.') },
  named: { id: 'needs', options: [{ value: 'sign', label: t('Sign language interpreter', 'مترجم لغة إشارة') }, { value: 'chair', label: t('Wheelchair', 'كرسي متحرك') }] },
  card: {
    id: 'consent', value: ['reminders'], label: t('Consent', 'الموافقات'), labelHidden: true,
    options: [{ value: 'reminders', label: t('Remind me before a document expires', 'تذكيري قبل انتهاء صلاحية الوثيقة') }, { value: 'survey', label: t('Ask me about the service', 'سؤالي عن رأيي في الخدمة') }],
  },
  submit: t('Send the request', 'إرسال الطلب'),
  reset: t('Clear the form', 'مسح النموذج'),
});

export default choiceGroups('checkbox', form);
