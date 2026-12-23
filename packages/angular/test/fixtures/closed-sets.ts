// Compiled by public-members.test.ts with the Angular compiler; no test imports it.
// Known holds values of each set and compiles; each line of Unknown has one that is not in its set and does not.
import { Component } from '@angular/core';
import { HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent } from '@hawiyah/angular';

@Component({ selector: 'app-known', standalone: true, imports: [HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent], template: `
<hw-icon-button label="Search" /><hw-icon-button label="Search" variant="secondary" size="lg" />
<hw-service-card title="Permit" variant="elevated" /><hw-service-card title="Permit" variant="compact" /><hw-service-card title="Permit" variant="featured" />
<hw-results-view title="Requests" [headingLevel]="3" />` })
export class Known {}

@Component({ selector: 'app-unknown', standalone: true, imports: [HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent], template: `
<hw-icon-button label="Search" variant="round" />
<hw-icon-button label="Search" size="xl" />
<hw-service-card title="Permit" variant="large" />
<hw-results-view title="Requests" [headingLevel]="7" />` })
export class Unknown {}
