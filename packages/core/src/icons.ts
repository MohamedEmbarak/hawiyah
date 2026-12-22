/**
 * The name of an icon, as `data-icon` takes it. The editor offers the packaged ones; any other text is accepted too, for an
 * icon that the application adds with a rule of its own for `--hw-icon-image`. A test compares the names with the stylesheet.
 */
export type IconName =
  | 'add-01' | 'alert-02' | 'arrow-data-transfer-vertical' | 'arrow-down-01' | 'arrow-down-02' | 'arrow-left-01'
  | 'arrow-left-02' | 'arrow-right-01' | 'arrow-right-02' | 'arrow-up-01' | 'arrow-up-02' | 'arrow-up-right-01'
  | 'book-open-01' | 'briefcase-01' | 'building-03' | 'calendar-03' | 'cancel-01' | 'cancel-circle'
  | 'certificate-01' | 'checkmark-circle-02' | 'clock-01' | 'code' | 'copy-01' | 'download-01' | 'exclamation-mark'
  | 'file-01' | 'filter-horizontal' | 'folder-01' | 'github' | 'globe-02' | 'grid-view' | 'home-01'
  | 'information-circle' | 'layers-01' | 'left-to-right-list-bullet' | 'link-04' | 'link-square-02' | 'location-01'
  | 'lock-password' | 'menu-01' | 'message-01' | 'minus-sign' | 'minus-sign-circle' | 'moon-02' | 'paint-board'
  | 'play' | 'reload' | 'right-to-left-list-bullet' | 'saudi-riyal' | 'search-01' | 'shield-01' | 'sorting-05'
  | 'source-code' | 'sparkles' | 'star' | 'sun-03' | 'thumbs-down' | 'thumbs-up' | 'tick-02' | 'translate'
  | 'upload-01' | 'view' | 'view-off-slash'
  | (string & {});

/** The packaged icon of each tone, the same in every component that shows what kind of message it is. The icon is decoration
 * beside a text that says so in words. */
export const toneIcons = {
  info: 'information-circle',
  success: 'checkmark-circle-02',
  warning: 'alert-02',
  danger: 'cancel-circle',
  neutral: 'minus-sign-circle',
} as const satisfies Readonly<Record<string, IconName>>;
