import assert from 'node:assert/strict';
import { PageSpecSchema, validatePageSemantics } from '@ui-forge/contracts';

// 1. Reject plain <select> with > 5 options
const badLargeSelect = PageSpecSchema.parse({
  id: 'bad-select-page',
  route: '/bad',
  title: 'Bad Page',
  layout: 'single-column',
  widgets: [
    {
      id: 'bad-form',
      type: 'form',
      skeleton: 'form',
      mutation: { endpoint: '/v1/test', method: 'POST', invalidateKeys: [] },
      sections: [
        {
          id: 's1',
          title: 'Section',
          fields: [
            {
              name: 'country',
              label: 'Country',
              control: 'select',
              options: [
                { value: 'ae', label: 'UAE' },
                { value: 'in', label: 'India' },
                { value: 'uk', label: 'UK' },
                { value: 'us', label: 'USA' },
                { value: 'fr', label: 'France' },
                { value: 'de', label: 'Germany' },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const d1 = validatePageSemantics(badLargeSelect);
assert.ok(
  d1.some((d) => d.level === 'error' && d.rule === 'no-large-select'),
  'Expected no-large-select compile error for >5 options in plain <select>',
);

// 2. Reject plain <select> backed by a remoteSource
const badRemoteSelect = PageSpecSchema.parse({
  id: 'bad-remote-select',
  route: '/bad2',
  title: 'Bad Remote',
  layout: 'single-column',
  widgets: [
    {
      id: 'bad-form-2',
      type: 'form',
      skeleton: 'form',
      mutation: { endpoint: '/v1/test', method: 'POST', invalidateKeys: [] },
      sections: [
        {
          id: 's1',
          title: 'Section',
          fields: [
            {
              name: 'domain',
              label: 'Domain',
              control: 'select',
              remoteSource: { endpoint: '/v1/simulation-domains', queryKey: 'domains' },
            },
          ],
        },
      ],
    },
  ],
});

const d2 = validatePageSemantics(badRemoteSelect);
assert.ok(
  d2.some((d) => d.level === 'error' && d.rule === 'no-remote-select'),
  'Expected no-remote-select compile error for remote list in plain <select>',
);

// 3. Reject wrong layout slot
const badSlot = PageSpecSchema.parse({
  id: 'bad-slot-page',
  route: '/bad3',
  title: 'Bad Slot',
  layout: 'single-column',
  widgets: [
    {
      id: 'bad-kpi',
      type: 'kpi-grid',
      slot: 'aside',
      skeleton: 'kpi-row',
      dataSource: { endpoint: '/v1/dashboard/kpis', queryKey: ['kpis'] },
      metrics: [{ key: 'humanRiskScore', label: 'Risk' }],
    },
  ],
});

const d3 = validatePageSemantics(badSlot);
assert.ok(
  d3.some((d) => d.level === 'error' && d.rule === 'valid-layout-slot'),
  'Expected valid-layout-slot error when putting aside widget in single-column layout',
);

console.log('PASSED: Semantic spec rules enforce no-large-select, no-remote-select, and valid-layout-slot.');
