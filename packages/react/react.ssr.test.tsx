// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import * as Hawiyah from './src/index.js';

describe('React server rendering', () => {
  it('imports and renders the complete catalog without browser globals', () => {
    expect(typeof window).toBe('undefined');
    const html = renderToString(<>
      <Hawiyah.Button>Continue</Hawiyah.Button>
      <Hawiyah.Field label="Reference"><Hawiyah.TextField name="reference" /></Hawiyah.Field>
      <Hawiyah.Textarea label="Notes" /><Hawiyah.Select label="Service" options={[{ value: 'permit', label: 'Permit' }]} />
      <Hawiyah.Checkbox label="Agree" /><Hawiyah.Radio name="kind" label="Person" /><Hawiyah.Switch label="Alerts" />
      <Hawiyah.Tabs label="Details" overflowLabel="More tabs" items={[{ value: 'one', label: 'One', content: 'First' }]} />
      <Hawiyah.Dialog title="Confirm" closeLabel="Close" defaultOpen>Ready</Hawiyah.Dialog>
      <Hawiyah.Combobox label="City" emptyMessage="No options found" getResultsMessage={count => `${count} results available`} options={[{ value: 'riyadh', label: 'Riyadh' }]} />
      <Hawiyah.Accordion items={[{ value: 'faq', title: 'Question', content: 'Answer' }]} />
      <Hawiyah.Card header="Card">Body</Hawiyah.Card><Hawiyah.Badge>New</Hawiyah.Badge><Hawiyah.Alert>Update</Hawiyah.Alert>
      <Hawiyah.Table caption="Requests"><tbody><tr><td>One</td></tr></tbody></Hawiyah.Table>
      <Hawiyah.Pagination label="Pages" previousLabel="Previous page" nextLabel="Next page" getPageLabel={page => `Page ${page}`} getGapLabel={(start, end) => `Pages ${start} to ${end}`} jumpLabel="Go to page" goLabel="Go" totalPages={2} /><Hawiyah.Breadcrumb label="Breadcrumb" items={[{ label: 'Home' }]} />
      <Hawiyah.Progress label="Complete" value={50} /><Hawiyah.Skeleton /><Hawiyah.Spinner label="Loading" />
      <Hawiyah.Avatar name="Demo User" /><Hawiyah.Divider />
      <Hawiyah.Tooltip content="Help"><Hawiyah.Button>Info</Hawiyah.Button></Hawiyah.Tooltip>
      <Hawiyah.FileUpload label="Attachment" /><Hawiyah.Stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" current="start" items={[{ value: 'start', label: 'Start' }]} />
      <Hawiyah.EmptyState title="No requests" />
    </>);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('type="file"');
    expect(html).not.toMatch(/<dialog[^>]*\sopen(?:=|\s|>)/u);
  });
  // The box around the side areas ends before the footer, and with it an area that stays in view.
  it('[LAYOUT-01][SHELL-03] AppShell renders the side areas and the main region in one body between the header and the footer', () => {
    const html = renderToString(<Hawiyah.AppShell skipLabel="Skip to content" header="Header" sidebar="Side" footer="Footer">Main</Hawiyah.AppShell>);
    expect(html).toMatch(/^<div class="hw-app-shell"><a [^>]*class="hw-skip-link"[^>]*>Skip to content<\/a><div class="hw-app-shell-header">Header<\/div><div class="hw-app-shell-body"><aside class="hw-app-shell-sidebar">Side<\/aside><main [^>]*class="hw-app-shell-main">Main<\/main><\/div><div class="hw-app-shell-footer">Footer<\/div><\/div>$/u);
  });
});
