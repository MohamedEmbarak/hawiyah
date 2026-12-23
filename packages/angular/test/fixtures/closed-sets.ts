// Compiled by public-members.test.ts with the Angular compiler; no test imports it.
// Known holds values of each set and compiles; each line of Unknown has one that is not in its set and does not.
import { Component } from '@angular/core';
import { HwContainerComponent, HwGridItemDirective, HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent, HwStackComponent } from '@hawiyah/angular';

@Component({ selector: 'app-known', standalone: true, imports: [HwContainerComponent, HwGridItemDirective, HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent, HwStackComponent], template: `
<hw-icon-button label="Search" /><hw-icon-button label="Search" variant="secondary" size="lg" />
<hw-service-card title="Permit" variant="elevated" /><hw-service-card title="Permit" variant="compact" /><hw-service-card title="Permit" variant="featured" />
<hw-results-view title="Requests" [headingLevel]="3" />
<hw-container size="narrow" hideBelow="md" queryContainer><ul hwStack dividers direction="row" [rowGap]="{md: 6}" [wrap]="{base: false, md: true}"><li hwGridItem [span]="{base: 'full', md: 2}" [start]="{md: 3}">Text</li></ul></hw-container>` })
export class Known {}

@Component({ selector: 'app-unknown', standalone: true, imports: [HwContainerComponent, HwIconButtonComponent, HwResultsViewComponent, HwServiceCardComponent, HwStackComponent], template: `
<hw-icon-button label="Search" variant="round" />
<hw-icon-button label="Search" size="xl" />
<hw-service-card title="Permit" variant="large" />
<hw-results-view title="Requests" [headingLevel]="7" />
<hw-container size="wide" />
<hw-stack direction="reverse" />
<hw-stack hideBelow="tablet" />` })
export class Unknown {}
