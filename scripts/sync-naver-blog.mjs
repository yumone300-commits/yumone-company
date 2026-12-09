import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SNAPSHOT = path.join(ROOT, 'content/blog/cms-snapshot.json');
const IMAGE_DIR = path.join(ROOT, 'public/images/blog');
const RSS_URL = 'https://rss.blog.naver.com/yumone_company.xml';

// Naver serves titles and descriptions with HTML entities (&middot;, &ldquo;, &mdash;, …).
// Numeric entities were handled but named ones were left as visible text such as “&middot;”.
const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ',
  middot: '·', bull: '•', hellip: '…', mdash: '—', ndash: '–', horbar: '―', prime: '′', Prime: '″', permil: '‰',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sbquo: '‚', bdquo: '„', laquo: '«', raquo: '»', lsaquo: '‹', rsaquo: '›',
  copy: '©', reg: '®', trade: '™', deg: '°', plusmn: '±', times: '×', divide: '÷', minus: '−',
  frac12: '½', frac14: '¼', frac34: '¾', sup1: '¹', sup2: '²', sup3: '³', micro: 'µ',
  para: '¶', sect: '§', dagger: '†', Dagger: '‡', cent: '¢', pound: '£', yen: '¥', euro: '€', curren: '¤',
  larr: '←', uarr: '↑', rarr: '→', darr: '↓', harr: '↔', lArr: '⇐', uArr: '⇑', rArr: '⇒', dArr: '⇓', hArr: '⇔',
};
function decodeHtml(value = '') {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-zA-Z][a-zA-Z0-9]{1,9});/g, (m, name) => Object.hasOwn(NAMED_ENTITIES, name) ? NAMED_ENTITIES[name] : m);
}
function textOf(html = '') {
  html = html.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '');
  return decodeHtml(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>(?=.)/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/\u200b|\ufeff/g, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
}
function tagValue(source, name) {
  const m = source.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i"));
  return m ? textOf(m[1]) : '';
}
// The content attribute must end at its own quote: a title like “맛집 '한우로'｜…” used to be cut
// before the apostrophe, which published a truncated title.
function metaValue(source, property) {
  const p = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp('<meta[^>]+property=[\'"]' + p + '[\'"][^>]*?content="([^"]*)"', 'i'),
    new RegExp('<meta[^>]+content="([^"]*)"[^>]*?property=[\'"]' + p + '[\'"]', 'i'),
    new RegExp("<meta[^>]+property=['\"]" + p + "['\"][^>]*?content='([^']*)'", 'i'),
    new RegExp("<meta[^>]+content='([^']*)'[^>]*?property=['\"]" + p + "['\"]", 'i'),
  ];
  for (const pattern of patterns) { const m = source.match(pattern); if (m) return decodeHtml(m[1]); }
  return '';
}
function categoryOf(raw) {
  const s = raw.replace(/\s/g, '');
  if (s.includes('교육') || s.includes('SV')) return 'SV·교육';
  if (s.includes('매출')) return '가맹점 매출';
  if (s.includes('모집')) return '가맹모집';
  return 'AI 마케팅';
}
function isoDate(raw) {
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
// Restaurant visits go up on the Naver blog under 외식업현장탐방 for local search exposure. They are
// not company blog content, so they stay on Naver and are never mirrored to the homepage.
const EXCLUDED_CATEGORY = /외식업\s*(?:현장\s*)?탐방|맛집/;
const EXCLUDED_TAG = /^외식업\s*탐방$/;
function isExcluded(item) {
  return EXCLUDED_CATEGORY.test(item.category || '') || item.tags.some((tag) => EXCLUDED_TAG.test(tag.replace(/\s+/g, '')));
}
function sourceIdOf(url) {
  const m = url.match(/\/(\d+)(?:\?|$)/);
  return m ? m[1] : '';
}
function parseItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((m) => {
    const body = m[1];
    const link = tagValue(body, 'link');
    return { link, sourceId: sourceIdOf(link), title: tagValue(body, 'title'), category: tagValue(body, 'category'), description: tagValue(body, 'description'), tags: tagValue(body, 'tag').split(',').map((x) => x.trim()).filter(Boolean), pubDate: tagValue(body, 'pubDate') };
  }).filter((x) => x.sourceId && x.title);
}
function parseBlocks(html, fallback) {
  const main = html.match(/<div[^>]+class=["'][^"']*se-main-container[^"']*["'][^>]*>([\s\S]*)/i)?.[1] || html;
  const components = [...main.matchAll(/<div[^>]+class=["'][^"']*se-component[^"']*["'][^>]*>([\s\S]*?)<script[^>]+class=["'][^"']*__se_module_data[^"']*["'][^>]*>[\s\S]*?<\/script>/gi)];
  const blocks = [];
  for (const match of components) {
    const raw = match[0];
    const body = match[1];
    if (/se-image/.test(raw)) continue;
    const tableRows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((c) => textOf(c[1])).filter(Boolean)).filter((r) => r.length);
    if (tableRows.length) { blocks.push({ type: 'table', rows: tableRows }); continue; }
    const listItems = [...body.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => textOf(x[1])).filter(Boolean);
    if (listItems.length > 1) { blocks.push({ type: 'list', ordered: /<ol/i.test(body), items: listItems }); continue; }
    const paragraphs = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((x) => ({ raw: x[1], text: textOf(x[1]) })).filter((x) => x.text);
    if (!paragraphs.length) { const t = textOf(body); if (t) blocks.push({ type: 'paragraph', text: t }); continue; }
    if (/se-quotation/.test(raw)) { blocks.push({ type: 'quote', text: paragraphs.map((x) => x.text).join('\n') }); continue; }
    const pending = [];
    for (const p of paragraphs) {
      if (/^(?:\d+[.)]|[IVX]+[.)])/.test(p.text) && (/<b\b/i.test(p.raw) || /fs2[468]/i.test(p.raw))) {
        blocks.push({ type: 'heading', level: 2, text: p.text });
      } else {
        pending.push(p.text);
      }
    }
    if (pending.length) blocks.push({ type: 'paragraph', text: pending.join(' ') });
  }
  const cleaned = blocks.filter((b) => b.text ? b.text.length > 1 : true);
  return cleaned.length ? cleaned : [{ type: 'paragraph', text: fallback || '네이버 블로그에서 발행된 글입니다.' }];
}
function safeExt(url, contentType = '') {
  if (/png/i.test(contentType) || /\.png(?:\?|$)/i.test(url)) return 'png';
  if (/webp/i.test(contentType) || /\.webp(?:\?|$)/i.test(url)) return 'webp';
  return 'jpg';
}
async function saveCover(sourceId, coverUrl, category) {
  const fallback = category === 'SV·교육' ? '/images/blog/thumbnails/education-bright.webp' : category === '가맹점 매출' ? '/images/blog/thumbnails/place-bright.webp' : category === '가맹모집' ? '/images/blog/thumbnails/recruit-bright.webp' : '/images/blog/thumbnails/ads-bright.webp';
  if (!coverUrl) return fallback;
  try {
    const r = await fetch(coverUrl);
    if (!r.ok) return fallback;
    const ext = safeExt(coverUrl, r.headers.get('content-type') || '');
    const file = path.join(IMAGE_DIR, 'naver-' + sourceId + '-cover.' + ext);
    await fs.writeFile(file, Buffer.from(await r.arrayBuffer()));
    return '/images/blog/naver-' + sourceId + '-cover.' + ext;
  } catch { return fallback; }
}

const rss = await (await fetch(RSS_URL)).text();
const items = parseItems(rss);
const snapshot = JSON.parse(await fs.readFile(SNAPSHOT, 'utf8'));
const existing = new Set((snapshot.posts || []).map((p) => p.sourceId).filter(Boolean));
const added = [];
const skipped = [];
for (const item of items) {
  if (existing.has(item.sourceId)) continue;
  if (isExcluded(item)) { skipped.push({ sourceId: item.sourceId, title: item.title, category: item.category }); continue; }
  const postUrl = 'https://blog.naver.com/PostView.naver?blogId=yumone_company&logNo=' + item.sourceId + '&redirect=Dlog&widgetTypeCall=true&noTrackingCode=true&directAccess=false';
  const html = await (await fetch(postUrl)).text();
  const title = metaValue(html, 'og:title') || item.title;
  const summary = (metaValue(html, 'og:description') || item.description).slice(0, 300);
  const category = categoryOf(item.category);
  const publishedAt = isoDate(item.pubDate);
  const coverSrc = await saveCover(item.sourceId, metaValue(html, 'og:image'), category);
  const bodyText = textOf(html).slice(0, 200);
  const blocks = parseBlocks(html, bodyText || summary);
  const now = new Date().toISOString();
  snapshot.posts.push({
    id: 'naver:yumone_company:' + item.sourceId,
    slug: 'naver-' + item.sourceId,
    sourceId: item.sourceId,
    sourceUrl: 'https://blog.naver.com/yumone_company/' + item.sourceId,
    title,
    summary,
    category,
    categoryManual: false,
    author: '염원컴퍼니',
    status: 'published',
    publishedAt,
    sourcePublishedAt: publishedAt,
    firstPublishedAt: now,
    importedAt: now,
    collectionStatus: 'direct',
    contentVerified: true,
    tags: item.tags.slice(0, 10),
    images: [{ id: 'cover', role: 'thumbnail', src: coverSrc, alt: title + ' 대표 이미지', caption: title, kind: 'original', status: 'ready', rights: 'approved', width: 966, height: 966 }],
    ctaCategory: category,
    blocks
  });
  existing.add(item.sourceId);
  added.push({ sourceId: item.sourceId, title });
}
snapshot.posts.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || String(a.id).localeCompare(String(b.id)));
snapshot.syncedAt = new Date().toISOString();
await fs.writeFile(SNAPSHOT, JSON.stringify(snapshot, null, 1) + '\n', 'utf8');
console.log(JSON.stringify({ checked: items.length, added, skipped }, null, 2));
