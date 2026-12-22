// radio-group: the choices of a request for an issued document, with every region and option of RadioGroup that can show
// together: a required group whose options have descriptions, with a long label, a long description and an option that
// is not available; a horizontal group; an error of the application on a group with a choice; a disabled and a
// read-only group; a group that a Field names; and a group with a hidden legend inside a narrow card.
import type { FixtureContext } from '../host';
import { choiceGroups, type ChoiceForm } from '../shared/choice-groups';

const form = (t: FixtureContext['t']): ChoiceForm => ({
  groups: [
    {
      id: 'delivery', required: true, label: t('How would you like to receive the document?', 'كيف تود استلام الوثيقة؟'), hint: t('You can change this until the document is printed.', 'يمكنك تغيير ذلك إلى أن تُطبع الوثيقة.'),
      options: [
        { value: 'wallet', label: t('In the digital wallet', 'في المحفظة الرقمية'), description: t('Available as soon as the request is approved.', 'تتاح فور الموافقة على الطلب.') },
        { value: 'embassy', label: t('At an embassy', 'من إحدى السفارات'), description: t('Not available for this document.', 'غير متاح لهذه الوثيقة.'), disabled: true },
        {
          value: 'post', label: t('By post to the national address that is registered for the applicant, with a signature on delivery', 'بالبريد إلى العنوان الوطني المسجل باسم مقدم الطلب، على أن يوقّع المستلم عند التسليم'),
          description: t('Takes three to five working days inside the cities and up to ten working days elsewhere. The carrier calls once before the visit.', 'تصل خلال ثلاثة إلى خمسة أيام عمل داخل المدن، وخلال عشرة أيام عمل كحد أقصى خارجها. يتصل الناقل مرة واحدة قبل الزيارة.'),
        },
      ],
    },
    {
      id: 'language', orientation: 'horizontal', value: 'ar', label: t('Language of the document', 'لغة الوثيقة'),
      options: [{ value: 'ar', label: t('Arabic', 'العربية') }, { value: 'en', label: t('English', 'الإنجليزية') }, { value: 'both', label: t('Arabic and English', 'العربية والإنجليزية') }],
    },
    {
      id: 'validity', value: '10', label: t('Validity', 'مدة الصلاحية'), error: t('Ten years are for applicants of 18 years and older.', 'مدة عشر سنوات متاحة لمن أتم 18 عامًا.'),
      options: [{ value: '5', label: t('5 years', '5 سنوات') }, { value: '10', label: t('10 years', '10 سنوات') }],
    },
    {
      id: 'applicant', value: 'self', disabled: true, label: t('Applicant', 'مقدم الطلب'),
      options: [{ value: 'self', label: t('The holder of the document', 'صاحب الوثيقة') }, { value: 'guardian', label: t('The guardian', 'ولي الأمر'), description: t('Needs a guardianship document.', 'يلزم إرفاق وثيقة الولاية.') }],
    },
    {
      id: 'priority', value: 'normal', readOnly: true, label: t('Priority', 'الأولوية'), hint: t('Set by the reviewer.', 'يحددها المراجع.'),
      options: [{ value: 'normal', label: t('Normal', 'عادية') }, { value: 'urgent', label: t('Urgent', 'عاجلة'), description: t('Handled within one working day.', 'تُعالج خلال يوم عمل واحد.') }],
    },
  ],
  field: { label: t('Reason for the request', 'سبب الطلب'), hint: t('Choose the closest one.', 'اختر الأقرب.') },
  named: { id: 'reason', options: [{ value: 'expired', label: t('It has expired', 'انتهت صلاحيتها') }, { value: 'lost', label: t('It is lost', 'مفقودة') }] },
  card: {
    id: 'photo', value: 'keep', label: t('Personal photo', 'الصورة الشخصية'), labelHidden: true,
    options: [{ value: 'keep', label: t('Keep the photo on record', 'الإبقاء على الصورة المسجلة') }, { value: 'new', label: t('Take a new photo at the branch', 'التقاط صورة جديدة في الفرع') }],
  },
  submit: t('Send the request', 'إرسال الطلب'),
  reset: t('Clear the form', 'مسح النموذج'),
});

export default choiceGroups('radio', form);
