import fs from 'fs';
import path from 'path';

// The site is online at one address. The page links, share previews and sitemap
// must all name it, and nothing may point to the company address that was lost.
const read = (f) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
const html = read('index.html');
const home = html.match(/property="og:url" content="([^"]+)"/)[1];

test('the page links and share previews use the same address', () => {
  const tags = [...html.matchAll(/(?:hreflang="[^"]+" href|property="og:(?:url|image)" content|name="twitter:image" content)="([^"]+)"/g)].map((m) => m[1]);
  expect(tags.length).toBeGreaterThan(5);
  tags.forEach((t) => expect(t.startsWith(home)).toBe(true));
  expect(html).toContain(`"url": "${home}"`);
});

test('the sitemap and robots file use it too', () => {
  const pages = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(pages[0]).toBe(home);
  pages.forEach((p) => expect(p.startsWith(home)).toBe(true));
  expect(read('public/robots.txt')).toContain(`Sitemap: ${home}sitemap.xml`);
});

test('nothing links to the lost company address', () => {
  ['README.md', 'index.html', 'resume/cv-fr.html'].forEach((f) => expect(read(f)).not.toContain('xcellencetech.co.za'));
});

test('the CVs point to the current addresses', () => {
  ['public/Herve_Tusse_Resume.pdf', 'public/Herve_Tusse_CV_FR.pdf'].forEach((f) => {
    const links = [...fs.readFileSync(path.join(process.cwd(), f), 'latin1').matchAll(/\/URI \(([^)]*)\)/g)].map((m) => m[1]);
    expect(links.join(' ')).not.toMatch(/xcellencetech\.co\.za|onrender\.com/);
  });
});

test('the old Render address sends people to the same page here', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const visit = (hostname) => {
    const sent = [];
    new Function('location', script)({ hostname, pathname: '/', search: '?lang=fr', hash: '#work', replace: (u) => sent.push(u) });
    return sent;
  };
  expect(visit('my-portofolio-5u1j.onrender.com')).toEqual([`${home}?lang=fr#work`]);
  expect(visit('herve.xcellencetech.africa')).toEqual([]);
  expect(visit('localhost')).toEqual([]);
});

test('the French page names its own address, not the English one', () => {
  const script = html.match(/<script>\s*\/\/ The page's own address[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  const address = (search) => {
    const added = [];
    new Function('location', 'document', script)({ search }, { createElement: () => ({}), head: { appendChild: (l) => added.push(l) } });
    return added[0].href;
  };
  expect(address('')).toBe(home);
  expect(address('?theme=indigo')).toBe(home);
  expect(address('?theme=indigo&lang=fr')).toBe(`${home}?lang=fr`);
});
