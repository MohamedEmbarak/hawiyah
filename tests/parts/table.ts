import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="requests"><table class="hw-table" data-variant="striped" data-size="sm"><caption id="requests">Requests</caption><thead><tr><th scope="col">City</th></tr></thead><tbody><tr><td>Abha</td></tr></tbody></table></div>',
  react: ({ Table }, h) => [h(Table<{ city: string }>, { caption: 'Requests', variant: 'striped', size: 'sm', emptyMessage: 'None', columns: [{ key: 'city', label: 'City' }], rows: [{ city: 'Abha' }] })],
  vue: ({ Table }, h) => [h(Table, { caption: 'Requests', variant: 'striped', size: 'sm', emptyMessage: 'None', columns: [{ key: 'city', label: 'City' }], rows: [{ city: 'Abha' }] })],
  angular: `<hw-table caption="Requests" variant="striped" size="sm" emptyMessage="None" [columns]="[{key: 'city', label: 'City'}]" [rows]="[{city: 'Abha'}]" />`,
} satisfies Fixture;
