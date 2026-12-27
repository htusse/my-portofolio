import { toApp, toDesign, toWorkflow, withPm } from './fromPm';

const entry = (extra) => ({ id: 'pm-app-1', title: 'Bread shop', line: 'Product · 2026', summary: 'Sells bread', points: ['Orders'], stack: ['React'], ...extra });

describe('work added from Xcellence PM', () => {
  test('becomes records the sections can draw, also with almost nothing in them', () => {
    expect(toApp(entry({ link: 'https://shop.example.com' }), 0)).toMatchObject({ name: 'Bread shop', status: 'live', started: '2026', links: { demo: 'https://shop.example.com' } });
    expect(toApp({ id: 'a', title: 'A', summary: 'B' }, 7)).toMatchObject({ status: 'inProgress', started: '', features: [], stack: [], links: {} });
    expect(toDesign(entry({ link: 'javascript:alert(1)' }), 1).link).toBeNull();
    expect(toWorkflow(entry({ line: 'Weekdays at 08:50', points: ['Collect: reads the notices', 'Score'] }), 0)).toMatchObject({
      cadence: 'Weekdays at 08:50',
      stages: [{ label: 'Collect', detail: 'reads the notices' }, { label: 'Score', detail: '' }],
    });
  });

  test('leaves out what is broken, twice there, or here by hand already', () => {
    const own = [{ id: 'x', links: { demo: 'https://own.example.com' } }];
    const list = withPm(own, [entry({}), entry({}), entry({ id: 'pm-2', summary: ' ' }), null, entry({ id: 'pm-3', link: 'https://own.example.com' })], toApp, (app) => app.links?.demo);
    expect(list.map((app) => app.id)).toEqual(['x', 'pm-app-1']);
    expect(withPm(own, undefined, toApp, (app) => app.links?.demo)).toEqual(own);
  });
});
