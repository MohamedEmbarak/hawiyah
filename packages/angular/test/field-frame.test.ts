import '@angular/compiler';
import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { HW_FIELD } from '@hawiyah/angular';
import * as hawiyah from '@hawiyah/angular';
import { afterEach, beforeAll } from 'vitest';
import { describeFieldFrame, type Props, type ShownControl } from '../../core/test/fixtures/field-frame';
import { labelledControls } from '../../core/test/fixtures/labelled-controls';

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const imports = Object.values(hawiyah).filter(value => typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)) as never[];
/** The inputs of the frame are bound in every page, so that a message can come later. */
const absent: Props = { label: '', hint: '', error: '', required: false };
const bind = (source: 'own' | 'field', props: Props) => Object.keys({ ...absent, ...props }).map(name => `[${name === 'id' ? 'controlId' : name}]="${source}['${name}']"`).join(' ');
let pages = 0;
async function open(template: string, props: Props, field: Props = {}, more: never[] = []): Promise<ShownControl> {
  class Host { own: Props = { ...absent, ...props }; field: Props = { ...absent, ...field }; }
  Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, host: { 'data-page': String(++pages) }, imports: [...imports, ...more], template })(Host);
  const fixture = TestBed.createComponent(Host), host = fixture.nativeElement as HTMLElement, settle = async () => { fixture.detectChanges(); await fixture.whenStable(); };
  document.body.append(host); await settle();
  return {
    host,
    async show(next, around = {}) { Object.assign(fixture.componentInstance, { own: { ...props, ...absent, ...next }, field: { ...field, ...absent, ...around } }); fixture.changeDetectorRef.markForCheck(); await settle(); },
    async focus(element) { element.focus(); await settle(); },
  };
}

describeFieldFrame({
  // disabled and readOnly are Boolean inputs: one that is false says nothing.
  ownFalseWins: false,
  show(control, props, field) {
    const own = { ...control.props, ...props }, element = `<${control.tag} ${bind('own', own)} />`;
    return open(field ? `<hw-field ${bind('field', field)}>${element}</hw-field>` : element, own, field);
  },
  showInside(control, props, state) {
    class Around { controlId = 'field'; label = ''; labelId = null; descriptionIds = null; required = false; invalid = false; constructor() { Object.assign(this, state); } }
    Directive({ selector: 'around-control', standalone: true, providers: [{ provide: HW_FIELD, useExisting: Around }] })(Around);
    const own = { ...control.props, ...props }; return open(`<around-control><${control.tag} ${bind('own', own)} /></around-control>`, own, {}, [Around as never]);
  },
}, labelledControls.filter(control => control.tag));
