import '@angular/compiler';
import { supplyText } from './fixtures/texts';
import { text } from './fixtures/application-text';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { HwComboboxComponent } from '@hawiyah/angular';
import { reach } from '../../core/test/fixtures/reader-focus';
beforeAll(()=>TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting()));
afterEach(()=>{TestBed.resetTestingModule();document.body.replaceChildren();});
const options=[{value:'riyadh',label:'Riyadh'},{value:'jeddah',label:'Jeddah'}];
/** The state as the reader and the form see it; the options stay in the document while the list is hidden. */
const view=(root:ParentNode)=>{
  const input=root.querySelector<HTMLInputElement>('[role=combobox]')!;
  return {input,open:()=>input.getAttribute('aria-expanded')==='true',value:()=>root.querySelector<HTMLInputElement>('input[type=hidden]')!.value,pick:(label:string)=>[...root.querySelectorAll<HTMLElement>('[role=option]')].find(option=>option.textContent===label)!.click()};
};
it('keeps readonly selection focusable/submittable, closes popup and guards all edit paths',async()=>{
  const fixture=TestBed.createComponent(HwComboboxComponent); supplyText(fixture, text.combobox);const form=document.createElement('form');const fieldset=document.createElement('fieldset');document.body.append(form);form.append(fieldset);fieldset.append(fixture.nativeElement);
  fixture.componentRef.setInput('label','City');fixture.componentRef.setInput('name','city');fixture.componentRef.setInput('options',options);fixture.componentRef.setInput('value','riyadh');fixture.detectChanges();const component=fixture.componentInstance;const changed=vi.fn();component.registerOnChange(changed);const {input,open,value,pick}=view(fieldset);
  reach(input);fixture.detectChanges();expect(open()).toBe(true);fixture.componentRef.setInput('readOnly',true);fixture.detectChanges();expect(input.readOnly).toBe(true);expect(input.getAttribute('aria-readonly')).toBe('true');expect(open()).toBe(false);
  input.value='invalid';input.dispatchEvent(new Event('input',{bubbles:true}));pick('Jeddah');input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));fixture.detectChanges();expect(open()).toBe(false);expect(input.value).toBe('Riyadh');expect(value()).toBe('riyadh');expect(changed).not.toHaveBeenCalled();expect(new FormData(form).get('city')).toBe('riyadh');expect(document.activeElement).toBe(input);
  component.writeValue('');fixture.detectChanges();expect(value()).toBe('');component.writeValue('riyadh');fixture.componentRef.setInput('readOnly',false);fixture.detectChanges();expect(open()).toBe(false);input.click();fixture.detectChanges();expect(open()).toBe(true);fieldset.disabled=true;await Promise.resolve();fixture.detectChanges();expect(open()).toBe(false);pick('Jeddah');fixture.detectChanges();expect(value()).toBe('riyadh');expect(changed).not.toHaveBeenCalled();expect(new FormData(form).has('city')).toBe(false);
});
it('preserves the first-legend disabled-fieldset exception',()=>{
  const fixture=TestBed.createComponent(HwComboboxComponent); supplyText(fixture, text.combobox);const fieldset=document.createElement('fieldset');fieldset.disabled=true;const legend=document.createElement('legend');fieldset.append(legend);legend.append(fixture.nativeElement);document.body.append(fieldset);fixture.componentRef.setInput('options',options);fixture.detectChanges();const {value,pick}=view(fieldset);pick('Riyadh');fixture.detectChanges();expect(value()).toBe('riyadh');
});
