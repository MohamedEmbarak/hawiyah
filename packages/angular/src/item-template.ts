

/** The application's `itemTemplate`, displayed for each item of a list. */
export const itemOutlet = '<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" />';
