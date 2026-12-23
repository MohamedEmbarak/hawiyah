// The page of tests/host/content-policy.spec.ts, the same in every adapter: each kind of component that writes a style
// attribute on the server, and components that open, move or measure something in the browser. The modules beside this one
// render it on the server, in the spec, and start it in the browser.
export const cells = ['Submitted', 'In review', 'Completed'];
export const rating = { value: 3.5, max: 5, getValueLabel: (value: number, max: number) => `${value} of ${max}` };
export const progress = {
  label: 'Progress of the request', completeLabel: 'Complete', upcomingLabel: 'Not started', display: 'radial' as const, current: 'documents',
  getProgressLabel: (position: number, total: number) => `Step ${position} of ${total}`,
  items: [{ value: 'applicant', label: 'Applicant' }, { value: 'documents', label: 'Documents' }, { value: 'review', label: 'Review' }],
};
export const carousel = {
  label: 'News', previousLabel: 'Previous item', nextLabel: 'Next item', indicatorsLabel: 'Choose an item', emptyLabel: 'No news',
  getSlideLabel: (position: number, total: number) => `Item ${position} of ${total}`,
};
export const slides = [{ id: 'hours', content: 'Opening hours' }, { id: 'branch', content: 'New branch' }, { id: 'holiday', content: 'Holiday' }];
export const files = {
  label: 'Files', emptyMessage: 'No files', getExpandLabel: () => 'Expand Documents', getCollapseLabel: () => 'Collapse Documents',
  items: [{ id: 'documents', label: 'Documents', children: [{ id: 'form', label: 'Application form' }] }],
};
export const questions = [
  { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document.' },
  { value: 'duration', title: 'How long a review takes', content: 'A review takes five working days.' },
];
export const dialog = { title: 'New request', closeLabel: 'Close' };
export const dialogText = 'Prepare a copy of the identity document.';
export const menu = { label: 'Actions of the request', items: [{ value: 'print', label: 'Print' }, { value: 'withdraw', label: 'Withdraw' }] };
export const menuTrigger = 'Actions';
export const city = {
  label: 'City', emptyMessage: 'No city matches', getResultsMessage: (count: number) => `${count} cities`,
  options: [{ value: 'riyadh', label: 'Riyadh' }, { value: 'jeddah', label: 'Jeddah' }],
};
export const appointment = {
  label: 'Appointment', locale: 'en', calendarLabel: 'Choose a date', openLabel: 'Open the calendar', closeLabel: 'Close', previousLabel: 'Previous month', nextLabel: 'Next month',
  calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', rangeLabel: 'Supported dates', invalidMessage: 'Enter a date as YYYY-MM-DD', unsupportedMessage: 'The date is out of range',
};
export const day = '2026-03-12';
