import type { Fixture } from './support';

const table = { caption: 'Requests', variant: 'striped' as const, size: 'sm' as const, locale: 'en', emptyMessage: 'None', getSortLabel: 'Sort', columns: [{ key: 'city' as const, label: 'City', sortable: true }], rows: [{ city: 'Abha' }] };

export default {
  vanilla: `<div class="hw-table-wrap hw-data-table" tabindex="0" role="region" aria-labelledby="requests" data-hw="data-table" data-hw-locale="en"><table class="hw-table" data-variant="striped" data-size="sm"><caption id="requests">Requests</caption><thead><tr>
    <th scope="col" data-hw-key="city" aria-sort="ascending"><button class="hw-button" type="button" data-variant="ghost" data-size="md" data-hw-sort="city">City<span class="hw-icon" data-icon="arrow-up-02" data-size="sm" aria-hidden="true"></span></button></th></tr></thead><tbody><tr><td>Abha</td></tr></tbody></table></div>`,
  react: ({ DataTable }, h) => [h(DataTable<{ city: string }>, { ...table, defaultSortKey: 'city', defaultSortDirection: 'ascending' })],
  vue: ({ DataTable }, h) => [h(DataTable, { ...table, defaultSortKey: 'city', defaultSortDirection: 'ascending' })],
  angular: '<hw-data-table caption="Requests" variant="striped" size="sm" locale="en" emptyMessage="None" getSortLabel="Sort" sortKey="city" sortDirection="ascending" [columns]="table.columns" [rows]="table.rows" />',
  state: { table },
} satisfies Fixture;
