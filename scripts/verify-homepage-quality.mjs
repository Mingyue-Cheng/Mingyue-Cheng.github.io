import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
const awardsHtml = readFileSync(join(root, 'awards.html'), 'utf8');
const newsHtml = readFileSync(join(root, 'news.html'), 'utf8');
const publicationsHtml = readFileSync(join(root, 'publications.html'), 'utf8');
const projectsHtml = readFileSync(join(root, 'projects.html'), 'utf8');
const serviceHtml = readFileSync(join(root, 'service.html'), 'utf8');
const count = (source, pattern) => (source.match(pattern) || []).length;

function sectionBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(start >= 0, `Missing start marker: ${startMarker}`);
  assert.ok(end > start, `Missing end marker: ${endMarker}`);
  return source.slice(start, end);
}

test('Related Links is a compact list preserving the six requested profiles and their order', () => {
  const related = sectionBetween(indexHtml, '<!-- ===== Related Links ===== -->', '<!-- ===== Back to Top Button ===== -->');
  const links = [...related.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  const expected = [
    ['Prof. Enhong Chen', 'http://staff.ustc.edu.cn/~cheneh/'],
    ['Prof. Qi Liu', 'http://staff.ustc.edu.cn/~qiliuql/'],
    ['Prof. Defu Lian', 'https://faculty.ustc.edu.cn/liandefu/en/index.htm'],
    ['Prof. Le Wu', 'https://le-wu.com/'],
    ['Prof. Tong Xu', 'http://staff.ustc.edu.cn/~tongxu/'],
    ['Prof. Hongke Zhao', 'http://come.tju.edu.cn/info/1526/5697.htm']
  ];
  assert.deepEqual(links.map(([, attributes, body]) => [body.replace(/<[^>]+>/g, '').trim(), attributes.match(/href="([^"]+)"/)?.[1]]), expected);
  for (const [, attributes] of links) {
    assert.match(attributes, /target="_blank"/);
    assert.match(attributes, /rel="noopener(?: noreferrer)?"/);
  }
  assert.doesNotMatch(related, /related-card|related-card-role|related-card-badge|Fajie Yuan|fajieyuan|Westlake University/);
});

test('removing Zhenya Huang from Related Links preserves publication credits', () => {
  const related = sectionBetween(indexHtml, '<!-- ===== Related Links ===== -->', '<!-- ===== Back to Top Button ===== -->');
  assert.doesNotMatch(related, /Zhenya Huang|~huangzhy\//);
  for (const html of [indexHtml, publicationsHtml]) {
    assert.match(html, /Zhi Li, Zhenya Huang, Enhong Chen, Jun Zhou, Longfei Li, <strong>Empowering Sequential Recommendation from Collaborative Signals and Semantic Relatedness/);
  }
});

test('replacing a related-person card preserves Fajie Yuan publication credits', () => {
  for (const html of [indexHtml, publicationsHtml]) {
    assert.match(html, /Jie Wang, Fajie Yuan, <strong>Mingyue Cheng<\/strong>, et al\., <strong>TransRec:/);
    assert.match(html, /<strong>Mingyue Cheng<\/strong>, Fajie Yuan<sup>\+<\/sup>, Qi Liu\*, Xin Xin, Enhong Chen/);
  }
});

test('the removed Tencent internship award is absent from both award listings', () => {
  for (const html of [indexHtml, awardsHtml]) {
    assert.doesNotMatch(html, /腾讯科技平台与事业群实习生\s*Mini\s*项目卓越奖/);
  }
  const homepageHonors = sectionBetween(indexHtml, '<!-- ===== Honors ===== -->', '<!-- ===== Professional Activities ===== -->');
  const awardsHonors = sectionBetween(awardsHtml, '<!-- Honors and Awards -->', '<!-- Research Grants -->');
  assert.equal(count(homepageHonors, /<li\b[^>]*>/g), 5);
  assert.deepEqual([...homepageHonors.matchAll(/data-i18n="award\.([^"]+)"/g)].map(match => match[1]), ['hongzhuan', 'wsdm2025', 'ascend2024', 'kddcup2024', 'innovation2023']);
  assert.match(homepageHonors, /href="awards\.html"/);
  assert.equal(count(awardsHonors, /class="award-card"/g), 11);
  assert.match(indexHtml, /data-i18n="experience\.tencent">Jun\. 2019 ~ Oct\. 2019, Research Intern/);
});

test('homepage metadata describes the current research portfolio', () => {
  const head = sectionBetween(indexHtml, '<head>', '</head>');

  assert.match(
    head,
    /<link rel="canonical" href="https:\/\/mingyue-cheng\.github\.io\/">/
  );
  assert.match(
    head,
    /<meta name="description" content="[^"]*LLM-driven reasoning and AI agents[^"]*time-series mining[^"]*AI for Science[^"]*">/
  );
  assert.match(
    head,
    /<meta property="og:description" content="[^"]*LLM-driven reasoning and AI agents[^"]*AI for Science[^"]*">/
  );
  assert.match(
    head,
    /<meta name="twitter:description" content="[^"]*LLM-driven reasoning and AI agents[^"]*AI for Science[^"]*">/
  );
  assert.match(
    head,
    /<meta name="keywords" content="[^"]*Time Series Mining[^"]*">/
  );
  assert.match(head, /<meta property="og:image:alt" content="Portrait of Mingyue Cheng">/);
  assert.doesNotMatch(
    head,
    /Research in Time Series Analysis, LLM Agents, and (?:Table|Tabular) Mining/
  );
});

test('homepage provides keyboard-first landmarks and navigation', () => {
  assert.match(
    indexHtml,
    /<body>\s*<a class="skip-link" href="#main-content" data-i18n="nav\.skip">Skip to main content<\/a>/
  );
  assert.match(indexHtml, /<main id="main-content" tabindex="-1">/);
  assert.equal(count(indexHtml, /<main\b/g), 1);
  assert.equal(count(indexHtml, /<\/main>/g), 1);
  assert.match(
    indexHtml,
    /<nav class="nav-links" id="primary-nav" aria-label="Primary navigation" data-i18n-aria-label="a11y\.primaryNav">/
  );
  assert.match(
    indexHtml,
    /<a href="index\.html#home" class="nav-logo" aria-current="page" data-i18n="nav\.logo">/
  );
  assert.match(
    indexHtml,
    /<button class="nav-toggle" type="button" aria-label="Toggle navigation" data-i18n-aria-label="a11y\.toggleNav" aria-controls="primary-nav" aria-expanded="false">/
  );
});

test('language switching keeps accessible names synchronized', () => {
  assert.match(
    indexHtml,
    /document\.querySelectorAll\('\[data-i18n-aria-label\]'\)\.forEach\(el => \{/
  );
  assert.match(
    indexHtml,
    /const key = el\.getAttribute\('data-i18n-aria-label'\);[\s\S]*?el\.setAttribute\('aria-label', dictionary\[key\]\);/
  );

  for (const [key, english, chinese] of [
    ['a11y.primaryNav', 'Primary navigation', '主导航'],
    ['a11y.switchLanguage', 'Switch language', '切换语言'],
    ['a11y.toggleNav', 'Toggle navigation', '展开或收起导航'],
    ['a11y.profileHome', 'Mingyue Cheng — Homepage', '程明月 — 主页'],
    ['a11y.publicationFilters', 'Filter publications by research area', '按研究方向筛选论文'],
    ['a11y.backToTop', 'Back to top', '返回顶部']
  ]) {
    assert.match(indexHtml, new RegExp(`"${key}": "${english}"`));
    assert.match(indexHtml, new RegExp(`"${key}": "${chinese}"`));
  }

  assert.match(
    indexHtml,
    /class="profile-home-link"[^>]*data-i18n-aria-label="a11y\.profileHome"/
  );
  assert.match(
    indexHtml,
    /class="language-toggle"[^>]*data-i18n-aria-label="a11y\.switchLanguage"/
  );
  assert.match(
    indexHtml,
    /class="pub-filters" role="group" aria-label="Filter publications by research area" data-i18n-aria-label="a11y\.publicationFilters"/
  );
  assert.match(
    indexHtml,
    /id="back-to-top" aria-label="Back to top" data-i18n-aria-label="a11y\.backToTop"/
  );
  assert.match(
    indexHtml,
    /<a class="pub-all-link" href="publications\.html" data-i18n="pub\.viewAll">Browse publications →<\/a>/
  );
  assert.equal(count(indexHtml, /"pub\.viewAll":/g), 2);
  assert.match(indexHtml, /"pub\.viewAll": "Browse publications →"/);
  assert.match(indexHtml, /"pub\.viewAll": "浏览论文子页 →"/);
});

test('homepage selected-publication filters and year groups remain accessible', () => {
  const publications = sectionBetween(
    indexHtml,
    '<!-- ===== Selected Publications ===== -->',
    '<!-- ===== Open Source Projects ===== -->'
  );
  const filterButtons = [...publications.matchAll(/<button class="pub-filter-btn[^"]*"[^>]*>/g)]
    .map((match) => match[0]);

  assert.equal(filterButtons.length, 8);
  for (const button of filterButtons) {
    assert.match(button, /type="button"/);
    assert.match(button, /aria-pressed="(?:true|false)"/);
  }
  assert.match(publications, /data-filter="ai4science"[^>]*>AI for Science<\/button>/);
  assert.match(publications, /data-filter="recsys"[^>]*>Recommender Systems<\/button>/);

  const yearToggles = [...publications.matchAll(
    /<button\b(?=[^>]*class="pub-year-toggle")(?=[^>]*aria-expanded="true")(?=[^>]*aria-controls="([^"]+)")[^>]*>/g
  )].map((match) => match[1]);
  assert.deepEqual(yearToggles, [
    'publication-list-preprints',
    'publication-list-2027',
    'publication-list-2026',
    'publication-list-2025',
    'publication-list-2024',
    'publication-list-legacy'
  ]);
  assert.equal(new Set(yearToggles).size, yearToggles.length);
  assert.match(publications, /<ol class="pub-list" id="publication-list-preprints">/);
  for (const controlledId of yearToggles.slice(1)) {
    assert.match(publications, new RegExp(`<div class="pub-year-content" id="${controlledId}">`));
  }
  const visibleEntries = [...publications.replace(/<!--[\s\S]*?-->/g, '').matchAll(
    /<li data-tags="[^"]+">[\s\S]*?<\/li>/g
  )];
  assert.equal(visibleEntries.length, 78);
  assert.match(publications, /<a\b[^>]*href="publications\.html"[^>]*>Browse publications →<\/a>/);
  for (const [key, label] of [
    ['pub.preprint', 'Preprints'],
    ['pub.year2027', '2027'],
    ['pub.year2026', '2026'],
    ['pub.year2025', '2025'],
    ['pub.year2024', '2024'],
    ['pub.legacy', '2023 and earlier']
  ]) {
    assert.match(
      publications,
      new RegExp(`class="pub-year-toggle"[^>]*data-i18n="${key.replace('.', '\\.')}"[^>]*>${label.replace(/[()]/g, '\\$&')}<\\/button>`)
    );
  }
  assert.doesNotMatch(publications, /Representative Work|pub\.representative/);

  assert.match(indexHtml, /document\.querySelectorAll\('\.pub-year-toggle'\)/);
  assert.match(
    indexHtml,
    /collapsedState\.set\(h, h\.getAttribute\('data-default-collapsed'\) === 'true'\);/
  );
  const collapsedYears = [...publications.matchAll(/<h3\b(?=[^>]*id="(year-[^"]+)")(?=[^>]*data-default-collapsed="true")[^>]*>/g)]
    .map((match) => match[1]);
  assert.deepEqual(collapsedYears, [], 'Every publication year must be expanded by default');
  assert.doesNotMatch(indexHtml, /const startsExpanded =/);
  assert.match(indexHtml, /collapsedState\.set\(h, !collapsedState\.get\(h\)\);/);
  assert.match(
    indexHtml,
    /toggle\.setAttribute\('aria-expanded', String\(!collapsed\)\);/
  );
  assert.match(
    indexHtml,
    /button\.setAttribute\('aria-pressed', String\(button === btn\)\);/
  );
});

test('WebMind and the table-agent project are hidden from both project displays', () => {
  for (const html of [indexHtml, projectsHtml]) {
    const visible = html.replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(visible, /<h4 class="os-card-name">(?:WebMind|TabMind|TabClaw)<\/h4>/);
    assert.doesNotMatch(visible, /data-repo="(?:AgentR1\/WebMind|ustc-table-mining\/TabClaw)"/);
    assert.doesNotMatch(visible, /data-(?:page-)?i18n="opensource\.(?:webMind|tabMind|tabClaw)"/);
  }
});

test('hidden WebMind and TabClaw cards remain recoverable without removing academic records', () => {
  const openSource = sectionBetween(
    projectsHtml,
    '<!-- ===== Open Source ===== -->',
    '<!-- ===== Benchmarks & Datasets ===== -->'
  );
  const hiddenCards = [...openSource.matchAll(/<!-- Temporarily hidden: (WebMind|TabClaw) open source project\.([\s\S]*?)-->/g)];
  assert.deepEqual(hiddenCards.map(match => match[1]), ['WebMind', 'TabClaw']);
  for (const [, name, markup] of hiddenCards) {
    assert.ok(markup.includes(`<h4 class="os-card-name">${name}</h4>`));
    assert.match(markup, /class="os-card-desc"/);
    assert.match(markup, /class="os-github"/);
  }
  assert.match(publicationsHtml, /TabClaw: An Interactive and Self-Evolving Agent for Spreadsheet Manipulation and Table Reasoning/);
  assert.match(newsHtml, /<strong>TabClaw<\/strong>/);
});

test('NeoResearch appears under AI for Data Mining & Science on both project displays', () => {
  for (const [page, html] of [['index.html', indexHtml], ['projects.html', projectsHtml]]) {
    const visible = html.replace(/<!--[\s\S]*?-->/g, '');
    const timeseries = visible.match(/<section\b[^>]*data-os-category="timeseries"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(timeseries, 'Time-series projects retain their category');
    const timeSeriesNames = [...timeseries.matchAll(/<h4 class="os-card-name"[^>]*>([^<]+)<\/h4>/g)].map(match => match[1]);
    assert.deepEqual(timeSeriesNames, page === 'index.html'
      ? ['AdaCast', 'CastFSR', 'CastClaw', 'AlphaCast']
      : ['AdaCast', 'CastFSR', 'CastFactory（炼星坊）', 'CastClaw（星辰）', 'AlphaCast']);
    const timeSeriesCards = timeseries.split('<article class="os-card">').slice(1);
    const adaCastCard = timeSeriesCards[timeSeriesNames.indexOf('AdaCast')];
    assert.doesNotMatch(adaCastCard, /<a\b[^>]*>\s*Paper\s*<\/a>/, `${page}: AdaCast has no standalone paper link`);
    const science = visible.match(/<section\b[^>]*data-os-category="science"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(science, `${page} includes the AI for Data Mining & Science category`);
    assert.match(science, /<h3 id="opensource-science" class="os-category-heading" data-(?:page-)?i18n="opensource\.category\.science">AI for Data Mining &amp; Science<\/h3>/);
    const cards = science.split('<article class="os-card">').slice(1);
    const neoResearch = cards.find(card => card.includes('<h4 class="os-card-name">NeoResearch</h4>'));
    assert.ok(neoResearch, `${page} groups NeoResearch with the science projects`);
    assert.match(neoResearch, /<time class="os-date" datetime="2026-11">2026\.11<\/time>/);
    assert.equal((visible.match(/<h4 class="os-card-name"[^>]*>NeoResearch<\/h4>/g) || []).length, 1);
    assert.deepEqual([...neoResearch.matchAll(/href="([^"]+)"/g)].map(match => match[1]).sort(), [
      'https://github.com/Kawai1Angel/NeoResearch',
      'https://kawai1angel.github.io/NeoResearch/#top',
      'https://arxiv.org/html/2611.18235',
      'https://github.com/Kawai1Angel/NeoResearch/stargazers'
    ].sort());
    assert.doesNotMatch(html, /Temporarily hidden: NeoResearch|ustc-time-series\.github\.io\/star-cast\//);
  }
});

test('open-source subpage matches shared homepage projects and venue badges', () => {
  const homepageOpenSource = sectionBetween(
    indexHtml,
    '<!-- ===== Open Source Projects ===== -->',
    '<!-- ===== Datasets ===== -->'
  );
  const subpageOpenSource = sectionBetween(
    projectsHtml,
    '<!-- ===== Open Source ===== -->',
    '<!-- ===== Benchmarks & Datasets ===== -->'
  );
  const subpageOnlyCardNames = ['CastFactory（炼星坊）'];
  const visible = (source) => source.replace(/<!--[\s\S]*?-->/g, '');
  const cardNames = (source) => [...visible(source).matchAll(
    /<h4 class="os-card-name"[^>]*>([^<]+)<\/h4>/g
  )].map((match) => ({ 'CastClaw（星辰）': 'CastClaw', 'PaperScout（科言乐问）': 'PaperScout' })[match[1]] || match[1]);
  const sortedCards = (source) => visible(source)
    .split('<article class="os-card">').slice(1)
    .sort((left, right) => cardNames(left)[0].localeCompare(cardNames(right)[0]));
  const sharedSubpageOpenSource = sortedCards(subpageOpenSource)
    .filter((card) => !subpageOnlyCardNames.includes(cardNames(card)[0]))
    .join('<article class="os-card">');
  const sortedHomepageOpenSource = sortedCards(homepageOpenSource).join('<article class="os-card">');
  const normalizedMatches = (source, pattern) => [...visible(source).matchAll(pattern)]
    .map((match) => match[1].replace(/\s+/g, ' ').trim());
  const venueBadges = (source, className) => [...visible(source).matchAll(
    new RegExp(`<span class="${className}">([^<]+)<\\/span>`, 'g')
  )].map((match) => match[1]);

  assert.deepEqual(cardNames(sharedSubpageOpenSource), cardNames(sortedHomepageOpenSource));
  for (const pattern of [
    /<time class="os-date" datetime="([^"]+)">/g,
    /<a\b[^>]*href="(https?:[^"]+)"[^>]*>/g,
    /data-repo="([^"]+)"/g
  ]) {
    assert.deepEqual(
      normalizedMatches(sharedSubpageOpenSource, pattern),
      normalizedMatches(sortedHomepageOpenSource, pattern)
    );
  }
  assert.deepEqual(
    venueBadges(sharedSubpageOpenSource, 'os-venue'),
    venueBadges(sortedHomepageOpenSource, 'os-venue')
  );
  const sortedDatasetCards = (source) => [...visible(source).matchAll(
    /<article class="dataset-card">[\s\S]*?<\/article>/g
  )].map(([card]) => card).sort((left, right) => {
    const name = (card) => normalizedMatches(card, /<h4 class="dataset-name">([^<]+)<\/h4>/g)[0];
    return name(left).localeCompare(name(right));
  }).join('\n');
  const homepageDatasets = sortedDatasetCards(sectionBetween(
    indexHtml,
    '<!-- ===== Datasets ===== -->',
    '<!-- ===== Education ===== -->'
  ));
  const subpageDatasets = sortedDatasetCards(sectionBetween(
    projectsHtml,
    '<!-- ===== Benchmarks & Datasets ===== -->',
    '</main>'
  ));
  assert.deepEqual(
    venueBadges(subpageDatasets, 'dataset-venue'),
    venueBadges(homepageDatasets, 'dataset-venue')
  );
  for (const pattern of [
    /<h4 class="dataset-name">([^<]+)<\/h4>/g,
    /<time class="dataset-date" datetime="([^"]+)">/g,
    /<a\b[^>]*href="(https?:[^"]+)"[^>]*>/g,
    /data-repo="([^"]+)"/g
  ]) {
    assert.deepEqual(
      normalizedMatches(subpageDatasets, pattern),
      normalizedMatches(homepageDatasets, pattern)
    );
  }
});

test('accepted open-source cards display their venue badges', () => {
  const agentR1Meta = sectionBetween(
    indexHtml,
    '<h4 class="os-card-name">Agent-R1</h4>',
    '<div class="os-card-desc"'
  );
  const clawR1Meta = sectionBetween(
    indexHtml,
    '<h4 class="os-card-name">Claw-R1</h4>',
    '<div class="os-card-desc"'
  );
  const castClawMeta = sectionBetween(
    indexHtml,
    '<h4 class="os-card-name" data-i18n="opensource.name.castClaw">CastClaw</h4>',
    '<div class="os-card-desc"'
  );
  const tabClawMeta = sectionBetween(
    projectsHtml,
    '<h4 class="os-card-name">TabClaw</h4>',
    '<div class="os-card-desc"'
  );
  const paperScoutMeta = sectionBetween(
    indexHtml,
    '<h4 class="os-card-name" data-i18n="opensource.name.paperScout">PaperScout</h4>',
    '<div class="os-card-desc"'
  );

  assert.match(
    agentR1Meta,
    /<time class="os-date" datetime="2025-04">2025\.04<\/time>\s*<div class="os-card-meta">\s*<span class="os-venue">CIKM 2026 Demo Track<\/span>\s*<a class="os-github" href="https:\/\/github\.com\/AgentR1\/Agent-R1"/
  );
  assert.equal(count(agentR1Meta, /CIKM 2026/g), 1);
  assert.match(agentR1Meta, /href="https:\/\/doi\.org\/10\.1145\/3799682\.3840255"[^>]*>Paper<\/a>/);
  assert.match(clawR1Meta, /<span class="os-venue">ICDM 2026 Demo Track<\/span>/);
  assert.match(clawR1Meta, /href="https:\/\/arxiv\.org\/abs\/2606\.09138v2"[^>]*>Paper<\/a>/);
  assert.match(castClawMeta, /<span class="os-venue">ICDM 2026 Demo Track<\/span>/);
  assert.match(castClawMeta, /href="https:\/\/arxiv\.org\/abs\/2608\.30976"[^>]*>Paper<\/a>/);
  assert.match(
    tabClawMeta,
    /<time class="os-date" datetime="2026-03">2026\.03<\/time>\s*<div class="os-card-meta">\s*<span class="os-venue">CIKM 2026<\/span>\s*<a class="os-github" href="https:\/\/github\.com\/ustc-table-mining\/TabClaw"/
  );
  assert.equal(count(tabClawMeta, /CIKM 2026/g), 1);
  assert.match(
    paperScoutMeta,
    /<time class="os-date" datetime="2026-01">2026\.01<\/time>\s*<div class="os-card-meta">\s*<span class="os-venue">EMNLP 2026<\/span>\s*<a class="os-github" href="https:\/\/github\.com\/AgentR1\/PaperScout"/
  );
  assert.equal(count(paperScoutMeta, /EMNLP 2026/g), 1);
});

test('accepted dataset cards display their venue badges', () => {
  const chemTableMeta = sectionBetween(
    indexHtml,
    '<h4 class="dataset-name">ChemTable</h4>',
    'data-i18n="datasets.chemTable"'
  );
  const hohMeta = sectionBetween(
    indexHtml,
    '<h4 class="dataset-name">HoH</h4>',
    'data-i18n="datasets.hoh"'
  );

  assert.match(
    chemTableMeta,
    /<time class="dataset-date" datetime="2025-06">2025\.06<\/time>\s*<div class="dataset-card-meta">\s*<span class="dataset-venue">KDD 2026<\/span>\s*<a class="dataset-repo-link" href="https:\/\/github\.com\/ustc-ai4science\/ChemTable"/
  );
  assert.equal(count(chemTableMeta, /KDD 2026/g), 1);
  assert.match(
    hohMeta,
    /<time class="dataset-date" datetime="2025-06">2025\.06<\/time>\s*<div class="dataset-card-meta">\s*<span class="dataset-venue">ACL 2025<\/span>\s*<a class="dataset-repo-link" href="https:\/\/github\.com\/0russwest0\/HoH"/
  );
  assert.equal(count(hohMeta, /ACL 2025/g), 1);
  assert.match(readFileSync(join(root, 'files/assets/site-content.css'), 'utf8'), /\.os-venue,\s*\.dataset-venue\s*\{/);
});

test('homepage supports visible focus and reduced-motion preferences', () => {
  assert.match(indexHtml, /\.skip-link\s*\{[\s\S]*?transform: translateY\(-150%\);[\s\S]*?\}/);
  assert.match(indexHtml, /\.skip-link:focus\s*\{[\s\S]*?transform: translateY\(0\);[\s\S]*?\}/);
  assert.match(indexHtml, /:focus-visible\s*\{[\s\S]*?outline: 3px solid/);
  assert.match(indexHtml, /@media \(prefers-reduced-motion: reduce\)\s*\{/);
  assert.match(indexHtml, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/);
});

test('homepage content polish stays current and layout-stable', () => {
  assert.match(
    indexHtml,
    /<img class="profile-photo" src="\.\/HomePage_files\/Mycheng-6\.png" alt="Mingyue Cheng" width="358" height="441" decoding="async">/
  );
  assert.match(indexHtml, /<span class="profile-title" data-i18n="profile\.title">Ph\.D\. &nbsp;·&nbsp; Associate Researcher<\/span>/);
  assert.match(indexHtml, />Professional Experience<\/h2>/);
  assert.match(indexHtml, /Computer Science and Technology, Ph\.D\. degree,/);
  assert.match(indexHtml, /Last updated on November 7, 2026\./);
  assert.match(indexHtml, /最后更新于 2026 年 11 月 7 日。/);
  assert.match(indexHtml, /"pub\.filterKnowledge": "AI for Science"/);
  assert.match(indexHtml, /"pub\.filterKnowledge": "科学智能"/);
  for (const [key, english, chinese] of [
    ['pub.preprint', 'Preprints', '预印本'],
    ['pub.year2027', '2027', '2027'],
    ['pub.year2026', '2026', '2026'],
    ['pub.year2025', '2025', '2025'],
    ['pub.year2024', '2024', '2024'],
    ['pub.legacy', '2023 and earlier', '2023 年及以前']
  ]) {
    assert.equal(count(indexHtml, new RegExp(`"${key.replace('.', '\\.')}":`, 'g')), 2);
    assert.ok(indexHtml.includes(`"${key}": "${english}"`));
    assert.ok(indexHtml.includes(`"${key}": "${chinese}"`) || (key === 'pub.legacy' && indexHtml.includes('"pub.legacy": "2023 及以前"')));
  }
  assert.doesNotMatch(indexHtml, /"pub\.representative":/);
  assert.match(indexHtml, /"pub\.filterRec": "Recommender Systems"/);
  assert.match(indexHtml, /"pub\.filterRec": "推荐系统"/);
  assert.doesNotMatch(indexHtml, /citations\?user=74IhSx8AAAAJ&hl/);
  assert.match(indexHtml, /citations\?user=74IhSx8AAAAJ&amp;hl/);
});

test('the full service page keeps conference organization after program, journal and organization service', () => {
  const services = sectionBetween(serviceHtml, '<div class="service-main">', '</main>');
  assert.deepEqual([...services.matchAll(/class="section-heading" data-page-i18n="service\.([^"]+)"/g)].map(match => match[1]), ['pc', 'journal', 'organizations', 'conferenceOrganization']);
  assert.equal(count(services, /data-page-i18n="service\.icebePublicationChair"/g), 1);
  assert.match(services, /ICEBE[\s\S]*2026[\s\S]*Publication Chair/);
});

test('service subpage merges ICLR Area Chair into the existing conference row', () => {
  assert.equal(serviceHtml.includes('<!-- Area Chair -->'), false, 'the separate Area Chair block must be removed');
  assert.equal(serviceHtml.includes('data-page-i18n="service.areaChair"'), false);
  assert.equal(count(serviceHtml, /class="venue-abbr">ICLR<\/span>/g), 1, 'ICLR should only appear once');
  const pc = sectionBetween(serviceHtml, '<!-- Program Committee -->', '<!-- Journal Reviewer -->');
  assert.match(pc, /class="venue-abbr">ICLR<\/span>\s*<\/div>\s*<div class="venue-years">2025, 2027<\/div>/);
  assert.match(pc, /class="venue-name">International Conference on Learning Representations <span class="venue-role" data-page-i18n="service\.iclrAreaChair">Area Chair 2027<\/span><\/div>/);
});

const serviceOrder = [
  'KDD', 'TheWebConf', 'WSDM', 'CIKM', 'ICDM', 'ICML', 'ICLR', 'NeurIPS',
  'ACL', 'EMNLP', 'AAAI', 'SIGSPATIAL', 'IJCAI', 'SDM', 'DASFAA'
];



test('service archive preserves the full conference order', () => {
  const pc = sectionBetween(serviceHtml, '<!-- Program Committee -->', '<!-- Journal Reviewer -->');
  const order = [...pc.matchAll(/class="venue-abbr">([^<]+)<\/span>/g)].map((match) => match[1]);
  assert.deepEqual(order, serviceOrder);
});

test('ICDM, EMNLP and DASFAA service entries list the confirmed PC years', () => {
  const servicePc = sectionBetween(serviceHtml, '<!-- Program Committee -->', '<!-- Journal Reviewer -->');
  for (const [abbr, years, fullName] of [
    ['ICDM', '2026', 'IEEE International Conference on Data Mining'],
    ['EMNLP', '2026', 'Conference on Empirical Methods in Natural Language Processing'],
    ['DASFAA', '2024, 2025, 2026, 2027', 'Database Systems for Advanced Applications']
  ]) {
    assert.ok(servicePc.includes(`<span class="venue-abbr">${abbr}</span>\n          </div>\n          <div class="venue-years">${years}</div>\n          <div class="venue-name">${fullName}</div>`));
  }
});



test('service subpage groups IEEE, CCF and CIPS in a separate academic organization section', () => {
  const pc = sectionBetween(serviceHtml, '<!-- Program Committee -->', '<!-- Journal Reviewer -->');
  assert.doesNotMatch(pc, /IEEE Task Force|service\.(?:ccfAipr|cipsIr)/);
  const organizations = sectionBetween(serviceHtml, '<!-- Academic Organizations -->', '\n    </div>');
  assert.match(organizations, /class="section-heading" data-page-i18n="service.organizations">Academic Organization Service<\/h2>/);
  assert.deepEqual([...organizations.matchAll(/class="venue-abbr">([^<]+)<\/span>/g)].map((match) => match[1]), ['IEEE DEAL', 'IEEE TF', 'CCF', 'CIPS']);
  assert.deepEqual([...organizations.matchAll(/data-page-i18n="service\.(ieeeDeal|ieeeAi4tst|ccfAipr|cipsIr)"/g)].map((match) => match[1]), ['ieeeDeal', 'ieeeAi4tst', 'ccfAipr', 'cipsIr']);
  assert.match(organizations, /href="https:\/\/cis\.taskforce\.ieee\.org\/deal\/"[^>]*data-page-i18n="service.ieeeDeal"/);
  assert.match(organizations, /href="https:\/\/cis\.taskforce\.ieee\.org\/ai4tst\/"[^>]*data-page-i18n="service.ieeeAi4tst"/);
  assert.doesNotMatch(organizations, /class="venue-years"/, 'no appointment dates were supplied');
});

for (const [abbr, fullName, years] of [
  ['TheWebConf', 'ACM International World Wide Web Conference', '2024, 2025, 2026, 2027'],
  ['WSDM', 'International Conference on Web Search and Data Mining', '2025, 2027'],
  ['AAAI', 'AAAI Conference on Artificial Intelligence', '2026, 2027'],
  ['ICLR', 'International Conference on Learning Representations', '2025, 2027']
]) {
  test(`${abbr} 2027 conference service archive retains one record and all earlier years`, () => {
    const roleKey = { ICLR: 'iclrAreaChair', TheWebConf: 'wwwAreaChair' }[abbr];
    const servicePc = sectionBetween(serviceHtml, '<!-- Program Committee -->', '<!-- Journal Reviewer -->');
    const record = new RegExp(`class="venue-abbr">${abbr}<\\/span>\\s*<\\/div>\\s*<div class="venue-years">([^<]+)<\\/div>`, 'g');
    assert.deepEqual([...servicePc.matchAll(record)].map((match) => match[1]), [years]);
    if (roleKey) {
      assert.ok(servicePc.includes(`<div class="venue-name">${fullName} <span class="venue-role" data-page-i18n="service.${roleKey}">Area Chair 2027</span></div>`));
    }
  });
}



test('service page lists Science China Information Sciences once under journal reviewing', () => {
  const journals = sectionBetween(serviceHtml, '<!-- Journal Reviewer -->', '</main>')
    .replace(/<!--[\s\S]*?-->/g, '');
  assert.equal(count(journals, /<span class="journal-name">Science China Information Sciences \(SCIS\)<\/span>/g), 1);
});

const updatedGrants = [
  {
    key: 'casPriority', period: '2026.07–2029.06',
    english: 'Chinese Academy of Sciences Strategic Priority Research Program for Basic and Interdisciplinary Frontier Research (Category B); Mechanisms and Methods for Autonomous Interactive Learning in Large Models; Project Lead',
    chinese: '中国科学院基础与交叉前沿科研先导专项（B类），大模型自主交互学习机制及方法，项目负责人',
  },
  {
    key: 'newGenerationAI', period: '2026.08–2028.07',
    english: 'New-Generation Artificial Intelligence National Science and Technology Major Project; Scientific Data Governance Toolchain and Datasets — Chemistry; Core Project Member',
    chinese: '新一代人工智能国家科技重大专项，科学数据治理工具链与数据集-化学领域，项目骨干',
  },
  {
    key: 'nsfc', period: '2026.01–2028.12',
    english: 'National Natural Science Foundation of China — Young Scientists Fund (Category C); Cross-Domain Context-Aware Time Series Representation Learning and Forecasting; Project Lead',
    chinese: '国家自然科学基金青年科学基金C类，跨域情境感知的时间序列表征学习及预测方法，项目负责人',
  },
  {
    key: 'ustcYouth', period: '2027.01–2028.12',
    english: 'USTC Youth Innovation Fund Project; Multi-Turn Interactive Learning and Continual Evolution for Large-Model Agents: Methods and Applications; Project Lead',
    chinese: '中国科学技术大学青年创新基金项目，大模型智能体多轮交互学习与持续进化方法研究及应用，项目负责人',
  },
  {
    key: 'ustc', period: '2025.01–2026.12',
    english: 'USTC New Medicine Joint Fund Cultivation Project (Double First-Class Discipline Development Special Program); Time Series Modeling Methods and Applications Using Perioperative Physiological Data; Project Lead',
    chinese: '中国科学技术大学新医学联合基金培育项目（双一流学科建设专项），基于围术期生理数据的时序建模方法及应用研究，项目负责人',
  },
  {
    key: 'anhui', period: '2024.09–2026.08',
    english: 'Anhui Provincial Natural Science Foundation; Table Semantic Understanding and Reasoning for Scientific Literature; Project Lead',
    chinese: '安徽省自然科学基金，面向科技文献的表格语义理解与推理研究，项目负责人',
  },
].sort((a, b) => b.period.localeCompare(a.period));
const homepageGrantKeys = new Set(['ustcYouth', 'newGenerationAI', 'casPriority']);

for (const [index, grant] of updatedGrants.entries()) {
  test(`${grant.key} full Awards details remain intact with the requested homepage selection`, () => {
    const homepageGrants = sectionBetween(indexHtml, '<!-- ===== Research Grants ===== -->', '<!-- ===== Related Links ===== -->');
    const homepageEntryCopy = homepageGrants.match(new RegExp(`<span data-i18n="grants\\.${grant.key}">([^<]+)<\\/span>`))?.[1];
    const dictionary = JSON.parse(indexHtml.match(/const i18n = (\{[\s\S]*?\n\});\n\nlet currentLang/)[1]);
    const cards = [...awardsHtml.matchAll(/<div class="grant-card">[\s\S]*?<div class="grant-title"[^>]*>[\s\S]*?<\/div>\s*<\/div>/g)].map(match => match[0]);
    assert.ok(cards[index]?.includes(`<span class="grant-period">${grant.period}<br>`), 'Awards period and order match');
    assert.ok(cards[index]?.includes(`>${grant.english}</div>`), 'Awards includes full English details');
    const status = grant.key === 'ustcYouth' ? 'upcoming' : grant.key === 'anhui' ? 'completed' : 'ongoing';
    assert.ok(cards[index]?.includes(`data-page-i18n="grant.${status}"`), 'Awards status matches the grant dates');
    const homepageEntry = [...homepageGrants.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map(match => match[0]).find(entry => entry.includes(`data-i18n="grants.${grant.key}"`));
    if (homepageGrantKeys.has(grant.key)) {
      const years = grant.period.replace(/\.\d{2}/g, '');
      assert.ok(homepageEntryCopy?.includes(years), 'Homepage summary preserves the start and end years');
      assert.match(homepageEntryCopy, grant.key === 'newGenerationAI' ? /Core (?:Project )?Member/ : /Project Lead/, 'Homepage summary preserves the role');
      assert.equal(dictionary.en[`grants.${grant.key}`], homepageEntryCopy);
      assert.ok(dictionary.zh[`grants.${grant.key}`].includes(years));
      assert.match(dictionary.zh[`grants.${grant.key}`], grant.key === 'newGenerationAI' ? /项目骨干/ : /(?:项目)?负责人/);
      assert.ok(homepageEntry?.includes(`data-i18n="grant.${status}"`), 'Homepage status matches Awards');
    } else {
      assert.equal(homepageEntry, undefined, 'Unselected grant remains only in the full Awards archive');
      for (const lang of ['en', 'zh']) {
        assert.equal(dictionary[lang][`grants.${grant.key}`], undefined, `${lang}: removed homepage grant copy must not remain`);
      }
    }
  });
}

test('grant cards retain their responsive layout after the content update', () => {
  assert.match(awardsHtml, /\.grant-card\s*\{[\s\S]*?grid-template-columns: 120px 1fr;/);
  assert.match(
    awardsHtml,
    /@media \(max-width: 680px\)[\s\S]*?\.grant-card\s*\{\s*grid-template-columns: 108px 1fr;\s*\}/
  );
});

test('both publication lists keep the requested preprint order and links', () => {
  const expectedTitles = [
    'Position: Beyond Model-Centric Prediction — Agentic Time Series Forecasting',
    'CastWorld: The World Behind the Numbers — Benchmarking Context-Aware Agentic Time Series Forecasting',
    'World2TS: Real-World Event Context for Time-Series Forecasting',
    'NeoResearch: Literature- and Experience-Guided Autonomous Time Series Model Discovery',
    'CastFSR: A Fast--Slow--Reflect Agentic Reasoning Framework for Context-Aware Time Series Forecasting',
    'Learning Agentic Time Series Forecasting via Trajectory Distillation and Memory-Based Reinforcement Learning',
    'CastFlow: Learning Role-Specialized Agentic Workflows for Time Series Forecasting',
    'A Comprehensive Survey of the LLM-Based Agent: The Contextual Cognition Perspective'
  ];
  for (const [name, source] of [['homepage', indexHtml], ['publications page', publicationsHtml]]) {
    const preprints = sectionBetween(source, '<!-- ===== Preprint ===== -->', '<!-- ===== 2027 ===== -->')
      .replace(/<!--[\s\S]*?-->/g, '');
    const entries = [...preprints.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)]
      .map((match) => match[0]);
    const titles = entries.map((entry) => entry.match(/<strong>([^<]+)<\/strong>\. \((?:Preprint|under review)\)/)?.[1] || '');
    const castFsrEntry = entries.find((entry) => entry.includes('<strong>CastFSR:')) || '';

    assert.deepEqual(titles, expectedTitles, `${name} preprint order`);
    assert.match(castFsrEntry, /^<li data-tags="timeseries agent llm reasoning(?: ai4ds)?">/, `${name} tags`);
    assert.match(
      castFsrEntry,
      /Xiaoyu Tao, <strong>Mingyue Cheng<\/strong>, Bokai Pan, Ze Guo, Hao Xue, <strong>CastFSR:/,
      `${name} authors`
    );
    assert.match(
      castFsrEntry,
      /<strong>CastFSR: A Fast--Slow--Reflect Agentic Reasoning Framework for Context-Aware Time Series Forecasting<\/strong>\. \(Preprint\)/,
      `${name} title`
    );
    assert.match(
      castFsrEntry,
      /\[<a href="https:\/\/arxiv\.org\/abs\/2608\.03031" target="_blank" rel="noopener">ArXiv<\/a>\]/,
      `${name} arXiv link`
    );
    assert.equal(count(castFsrEntry, /https:\/\/arxiv\.org\/abs\/2608\.03031/g), 1, `${name} arXiv link count`);
    assert.equal(count(preprints, /CastFSR:/g), 1, `${name} CastFSR count`);
  }
});

test('PaperScout has its Findings of EMNLP 2026 proceedings citation on both publication lists', () => {
  const title = 'PaperScout: An Autonomous Agent for Academic Paper Search with Process-Aware Sequence-Level Policy Optimization';
  const authors = 'Tingyue Pan, Jie Ouyang, <strong>Mingyue Cheng*</strong>, Qingchuan Li, Zirui Liu, Daoyu Wang, Mingfan Pan, Shuo Yu, Qi Liu, Enhong Chen';
  const pdf = 'https://arxiv.org/pdf/2601.10029.pdf';
  const homepageSelected = sectionBetween(
    indexHtml,
    '<!-- ===== Selected Publications ===== -->',
    '<!-- ===== Open Source Projects ===== -->'
  );
  const publicationsPreprints = sectionBetween(
    publicationsHtml,
    '<!-- ===== Preprint ===== -->',
    '<!-- ===== 2027 ===== -->'
  );
  const locations = [
    {
      name: 'homepage',
      entries: [...homepageSelected.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0])
    },
    {
      name: 'publications page',
      entries: [...sectionBetween(publicationsHtml, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->')
        .matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0])
    }
  ];

  for (const location of locations) {
    const entry = location.entries.find((candidate) => candidate.includes(title)) || '';
    assert.match(entry, /^<li data-tags="agent llm ai4science">/, `${location.name} tags`);
    assert.equal(entry.includes(authors), true, `${location.name} authors`);
    assert.ok(entry.includes('<em>Findings of EMNLP</em>, pp. 37294–37310, Budapest, Hungary, 2026.'), `${location.name} proceedings citation`);
    assert.equal(entry.includes(`href="${pdf}"`), true, `${location.name} PDF`);
    assert.equal(location.entries.filter((candidate) => candidate.includes(title)).length, 1, `${location.name} entry count`);
  }
  assert.equal(publicationsPreprints.includes(title), false, 'publications page stale preprint placement');
});

test('table mining survey shows the ACM CSUR issue and online publication date on both publication lists', () => {
  const title = 'A Survey on Table Mining with Large Language Models: Challenges, Advancements and Prospects';

  for (const [name, source] of [
    ['homepage', indexHtml],
    ['publications page', publicationsHtml]
  ]) {
    const entries = [...source.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0]);
    const entry = entries.find((candidate) => candidate.includes(title)) || '';

    assert.ok(entry.includes('<em>ACM Computing Surveys (ACM CSUR)</em>, 2027, 59(1): 1–36 (published online Oct 30, 2026).'), `${name} citation`);
    assert.doesNotMatch(entry, /\(Preprint\)/, `${name} stale preprint status`);
    assert.equal(entries.filter((candidate) => candidate.includes(title)).length, 1, `${name} entry count`);
  }
});

test('ACM CSUR survey is filed in 2026 by online publication date on both lists', () => {
  const title = 'A Survey on Table Mining with Large Language Models: Challenges, Advancements and Prospects';
  for (const [name, source] of [['homepage', indexHtml], ['publications page', publicationsHtml]]) {
    const preprints = sectionBetween(source, '<!-- ===== Preprint ===== -->', '<!-- ===== 2027 ===== -->');
    const publications2027 = sectionBetween(source, '<!-- ===== 2027 ===== -->', '<!-- ===== 2026 ===== -->');
    const publications2026 = sectionBetween(source, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->');

    assert.equal(publications2026.includes(title), true, `${name} 2026 placement`);
    assert.equal(publications2027.includes(title), false, `${name} stale 2027 placement`);
    assert.equal(preprints.includes(title), false, `${name} stale preprint placement`);
  }
});

test('knowledge-oriented RAG survey leads the complete 2026 publication list', () => {
  const title = 'A Survey on Knowledge-Oriented Retrieval-Augmented Generation';
  const sections = [[
    'publications page',
    sectionBetween(publicationsHtml, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->')
  ]];

  for (const [name, publications2026] of sections) {
    const entries = [...publications2026.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0]);
    const surveyEntry = entries.find((entry) => entry.includes(title)) || '';

    assert.equal(entries[0], surveyEntry, `${name} leading 2026 placement`);
    assert.ok(surveyEntry.includes('<em>ACM Transactions on Information Systems (ACM TOIS)</em>, 2026, 44(8): 1–57.'), `${name} citation`);
    assert.equal(entries.filter((entry) => entry.includes(title)).length, 1, `${name} entry count`);
  }
});

test('OneCast and TKDD are hidden from the homepage and the publication and service pages', () => {
  for (const [page, source] of [
    ['homepage', indexHtml],
    ['publications page', publicationsHtml],
    ['service page', serviceHtml]
  ]) {
    const displayedSource = source.replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(displayedSource, /\b(?:OneCast|TKDD)\b|Transactions on Knowledge Discovery from Data/i, page);
  }
});

const icdmDemoPapers = [
  {
    name: 'CastClaw',
    title: 'CastClaw: A Human-in-the-Loop Autonomous Agent for Industry Time Series Forecasting',
    authors: 'Xiaoyu Tao, <strong>Mingyue Cheng</strong>, Ze Guo, Bokai Pan, Qi Liu, Shijin Wang, Enhong Chen',
    tags: 'timeseries agent llm',
    code: 'https://github.com/ustc-time-series/CastClaw',
  },
  {
    name: 'AgentWorld',
    title: 'AgentWorld: A Data Factory for Training LLM Agents from Multi-Turn Interactions',
    authors: 'Daoyu Wang, <strong>Mingyue Cheng</strong>, Qingchuan Li, Shuo Yu, Jie Ouyang, Qi Liu, Enhong Chen',
    tags: 'llm agent',
    code: 'https://github.com/AgentR1/Claw-R1',
  },
];

for (const paper of icdmDemoPapers) {
  test(`${paper.name} ICDM 2026 Demo Track acceptance matches the supplied author order on both lists`, () => {
    const expected = `<li data-tags="${paper.tags}">${paper.authors}, <strong>${paper.title}</strong>. <em>IEEE ICDM, Demo Track</em>, Shenyang, China, 2026 (accepted). [<a href="${paper.code}" target="_blank" rel="noopener">Code</a>]</li>`;
    for (const [name, source] of [['homepage', indexHtml], ['publications', publicationsHtml]]) {
      const year = sectionBetween(source, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->').replace(/<!--[\s\S]*?-->/g, '');
      const entries = [...year.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map(match => match[0]);
      assert.deepEqual(entries.filter(entry => entry.includes(`<strong>${paper.title}</strong>`)).map(entry => entry.replace(/^(<li data-tags="[^"]*) ai4ds">/, '$1">')), [expected], `${name}: exact authors, title, acceptance, original tags, and existing code link`);
      const preprints = sectionBetween(source, '<!-- ===== Preprint ===== -->', '<!-- ===== 2027 ===== -->');
      assert.ok(!preprints.includes(paper.title), `${name}: no accepted paper duplicated under preprints`);
    }
  });
}

test('CIKM 2026 Demo Track papers have distinct page ranges at the end of both 2026 lists', () => {
  const agentR1Title = 'Agent-R1: A Unified and Modular Framework for Agentic Reinforcement Learning';
  const tabClawTitle = 'TabClaw: An Interactive and Self-Evolving Agent for Spreadsheet Manipulation and Table Reasoning';
  for (const [name, html] of [['homepage', indexHtml], ['publications page', publicationsHtml]]) {
    const source = sectionBetween(html, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->');
    const entries = [...source.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0]);
    const agentR1Entry = entries.find((entry) => entry.includes(agentR1Title)) || '';
    const tabClawEntry = entries.find((entry) => entry.includes(tabClawTitle)) || '';

    assert.equal(entries.at(-2), agentR1Entry, `${name} Agent-R1 ordering`);
    assert.equal(entries.at(-1), tabClawEntry, `${name} TabClaw ordering`);
    assert.match(agentR1Entry, /^<li data-tags="llm agent">/, `${name} Agent-R1 tags`);
    assert.match(
      agentR1Entry,
      /<strong>Mingyue Cheng<\/strong>, Shuo Yu, Daoyu Wang, Qingchuan Li, Xiaoyu Tao, Jie Ouyang, Yucong Luo, Yitong Zhou, Qi Liu\*, Enhong Chen, <strong>Agent-R1: A Unified and Modular Framework for Agentic Reinforcement Learning<\/strong>\. <em>ACM CIKM, Demo Track<\/em>, pp\. 9092–9096, Rome, Italy, 2026\./,
      `${name} Agent-R1 metadata`
    );
    assert.doesNotMatch(agentR1Entry, /<a\b/, `${name} Agent-R1 links`);

    assert.match(tabClawEntry, /^<li data-tags="table agent llm reasoning(?: ai4ds)?">/, `${name} TabClaw tags`);
    assert.match(
      tabClawEntry,
      /<strong>Mingyue Cheng<\/strong>, Shuo Yu, Daoyu Wang, Qingchuan Li, Xiaoyu Tao, Qingyang Mao, Yitong Zhou, Qi Liu\*, <strong>TabClaw: An Interactive and Self-Evolving Agent for Spreadsheet Manipulation and Table Reasoning<\/strong>\. <em>ACM CIKM, Demo Track<\/em>, pp\. 9097–9101, Rome, Italy, 2026\./,
      `${name} TabClaw metadata`
    );
    assert.doesNotMatch(tabClawEntry, /<a\b/, `${name} TabClaw links`);

    assert.equal(count(source, /Agent-R1: A Unified and Modular Framework/g), 1, `${name} Agent-R1 count`);
    assert.equal(count(source, /TabClaw: An Interactive and Self-Evolving Agent/g), 1, `${name} TabClaw count`);
  }
});

test('CIKM 2026 main-track papers are synchronized and removed from Preprint', () => {
  const papers = [
    {
      title: 'Mind2Report: Expert-Level Commercial Report Synthesis via Cognitive Deep Research Agent',
      authors: '<strong>Mingyue Cheng</strong>, Daoyu Wang, Qi Liu*, Shuo Yu, Xiaoyu Tao, Yuqian Wang, Chengzhong Chu, Yu Duan, Mingkang Long, Enhong Chen',
      tags: 'llm agent',
      pages: '671–682',
      pdf: 'https://arxiv.org/pdf/2601.04879',
      code: 'https://github.com/Melmaphother/Mind2Report'
    },
    {
      title: 'Time Series Forecasting via Reasoning: A Slow-Thinking Approach with Reinforcement Fine-Tuned LLMs',
      authors: 'Yitong Zhou, Yucong Luo, <strong>Mingyue Cheng*</strong>, Qi Liu, Jiahao Wang, Daoyu Wang, Enhong Chen',
      tags: 'timeseries llm reasoning',
      pages: '6667–6678',
      pdf: 'https://arxiv.org/pdf/2506.10630',
      code: 'https://github.com/lqzxt/Time-R1'
    },
    {
      title: 'AlphaCast: A Human Wisdom-LLM Intelligence Co-Reasoning Framework for Time Series Forecasting',
      authors: 'Xiaohan Zhang, Tian Gao, <strong>Mingyue Cheng*</strong>, Bokai Pan, Ze Guo, Yaguo Liu, Xiaoyu Tao, Qi Liu',
      tags: 'timeseries agent llm reasoning',
      pages: '6322–6333',
      pdf: 'https://arxiv.org/pdf/2511.08947',
      code: 'https://github.com/SkyeGT/AlphaCast_Official'
    }
  ];
  const homepageSelected = sectionBetween(
    indexHtml,
    '<!-- ===== Selected Publications ===== -->',
    '<!-- ===== Open Source Projects ===== -->'
  );
  const locations = [
    {
      name: 'homepage',
      preprints: '',
      publications2026: homepageSelected
    },
    {
      name: 'publications page',
      preprints: sectionBetween(publicationsHtml, '<!-- ===== Preprint ===== -->', '<!-- ===== 2027 ===== -->'),
      publications2026: sectionBetween(publicationsHtml, '<!-- ===== 2026 ===== -->', '<!-- ===== 2025 ===== -->')
    }
  ];

  for (const location of locations) {
    for (const paper of papers) {
      assert.equal(location.preprints.includes(paper.title), false, `${location.name} stale preprint placement for ${paper.title}`);
      const entries = [...location.publications2026.matchAll(/<li data-tags="[^"]+">[\s\S]*?<\/li>/g)].map((match) => match[0]);
      const entry = entries.find((candidate) => candidate.includes(paper.title)) || '';
      assert.match(entry, new RegExp(`^<li data-tags="${paper.tags}(?: ai4ds)?">`), `${location.name} tags for ${paper.title}`);
      assert.equal(entry.includes(paper.authors), true, `${location.name} authors for ${paper.title}`);
      assert.ok(entry.includes(`<em>ACM CIKM</em>, pp. ${paper.pages}, Rome, Italy, 2026.`), `${location.name} proceedings citation for ${paper.title}`);
      assert.equal(entry.includes(`href="${paper.pdf}"`), true, `${location.name} PDF for ${paper.title}`);
      assert.equal(entry.includes(`href="${paper.code}"`), true, `${location.name} code for ${paper.title}`);
      assert.equal(entries.filter((candidate) => candidate.includes(paper.title)).length, 1, `${location.name} count for ${paper.title}`);
    }
  }
});

function latestNewsLists() {
  const homepageNews = sectionBetween(indexHtml, '<ul class="news-list" id="newsList">', '</ul>');
  const newsPage2026 = sectionBetween(newsHtml, '<div class="news-year-heading">2026</div>', '<div class="news-year-heading">2025</div>');
  return [
    [...homepageNews.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(match => match[1]),
    [...newsPage2026.matchAll(/<span class="news-body"[^>]*>([\s\S]*?)<\/span>/g)].map(match => match[1]),
  ];
}

test('December model releases and paper announcements lead both news surfaces', () => {
  const castMind = '<strong>[Dec. 28, 2026]</strong> 🚀 We have open-sourced <strong>CastMind (星思)</strong>, our foundation model for context-aware time series forecasting and reasoning. <a href="https://castmind.github.io/" target="_blank" rel="noopener"><strong>Project website</strong></a>';
  const xinghe = '<strong>[Dec. 17, 2026]</strong> 🚀 We have open-sourced <strong>Xinghe (星河)</strong>, our large language model for scientific reasoning, focused on <strong>scientific knowledge reasoning</strong> and <strong>reasoning through tool interaction</strong>. <a href="https://xinghe-science.github.io/" target="_blank" rel="noopener"><strong>Project website</strong></a>';
  const scholarQuest = '<strong>[Dec. 2026]</strong> 🎉 Our paper <strong>ScholarQuest</strong> has been accepted to <strong>ICLR 2027</strong>!';
  const capo = '<strong>[Dec. 2026]</strong> 🎉 Our paper <strong>CAPO</strong> has been accepted to <strong>AAAI 2027</strong>!';
  const expected = '<strong>[Nov. 2026]</strong> 🎉 Congratulations on our paper <strong>GeoMind</strong> being accepted to the <strong>ACM SIGKDD 2027 Research Track (August Cycle)</strong>!';
  for (const entries of latestNewsLists()) {
    assert.deepEqual(entries.slice(0, 5), [castMind, xinghe, scholarQuest, capo, expected]);
    assert.equal(entries.filter(entry => entry === castMind).length, 1);
    assert.equal(entries.filter(entry => entry === xinghe).length, 1);
    assert.equal(entries.filter(entry => entry === scholarQuest).length, 1);
    assert.equal(entries.filter(entry => entry === capo).length, 1);
    assert.equal(entries.filter(entry => entry === expected).length, 1);
    assert.match(entries[5], /WSDM\s*2027/);
    assert.equal(entries.filter(entry => /WSDM\s*2027/.test(entry)).length, 1);
    assert.equal(entries.filter(entry => entry.includes('🎉')).length, 7, 'Seven selected milestones carry a celebration marker');
  }
  assert.match(newsHtml, /data-page-i18n="news\.geomindPreprint"><strong>\[Apr\. 2026\]<\/strong>[\s\S]*?https:\/\/arxiv\.org\/abs\/2604\.21501/);
});

test('October 2026 ICML Area Chair announcement follows the WSDM news on both surfaces once', () => {
  const expected = '<strong>[Oct. 2026]</strong> I will serve as an <strong>Area Chair (AC)</strong> for <strong>ICML 2027</strong>.';
  for (const entries of latestNewsLists()) {
    assert.equal(entries[6], expected);
    assert.equal(entries.filter(entry => entry === expected).length, 1);
  }
});

test('October 2026 WWW Area Chair announcement remains after the ICML announcement once', () => {
  const expected = '<strong>[Oct. 2026]</strong> I will serve as an <strong>Area Chair (AC)</strong> for <strong>The Web Conference 2027 (WWW 2027)</strong>.';
  for (const entries of latestNewsLists()) {
    assert.equal(entries[7], expected);
    assert.equal(entries.filter(entry => entry === expected).length, 1);
  }
});

test('September 2026 ICDM demo acceptance follows the WWW Area Chair announcement', () => {
  const expected = '<strong>[Sep. 2026]</strong> Congratulations on our demo papers <strong>CastClaw</strong> and <strong>AgentWorld</strong> being accepted to the <strong>IEEE ICDM 2026 Demo Track</strong>!';
  for (const entries of latestNewsLists()) {
    assert.equal(entries[8], expected);
    assert.equal(entries.filter(entry => entry === expected).length, 1);
  }
});

test('September 2026 TKDE survey acceptance follows the ICDM demo news', () => {
  const expected = '<strong>[Sep. 2026]</strong> 📄 Congratulations on our survey <strong>A Comprehensive Survey of Time Series Forecasting: Concepts, Challenges, and Future Directions</strong> being accepted by <strong>IEEE Transactions on Knowledge and Data Engineering (IEEE TKDE)</strong>!';
  for (const entries of latestNewsLists()) {
    assert.equal(entries[9], expected);
    assert.equal(entries.filter((entry) => entry === expected).length, 1);
  }
  assert.ok(newsHtml.includes('<strong>[Apr. 2025]</strong> 📄 We preprinted a new survey: <strong>A Comprehensive Survey of Time Series Forecasting</strong>'), 'Keep the historical preprint announcement');
});

test('August 2026 news is synchronized across the homepage and News page', () => {
  const expected = [
    '<strong>[Aug. 2026]</strong> Congratulations on our paper <strong>PaperScout</strong> being accepted to <strong>Findings of EMNLP 2026</strong>!',
    '<strong>[Aug. 2026]</strong> 🎤 We are excited to present our tutorial, “<strong>Context-Aware Time Series Forecasting: From Pattern Extrapolation to Cognitive Reasoning</strong>,” at <strong>IEEE ICDM 2026</strong>. See you in <strong>Shenyang</strong>!',
    '<strong>[Aug. 2026]</strong> I will serve as the <strong>Publication Chair</strong> for <strong>ICEBE 2026</strong>.',
    '<strong>[Aug. 2026]</strong> 🎉 Congratulations on our papers <strong>Mind2Report</strong>, <strong>Time-R1</strong>, and <strong>AlphaCast</strong> being accepted to <strong>ACM CIKM 2026</strong>!',
    '<strong>[Aug. 2026]</strong> Congratulations on our survey <strong>A Survey on Table Mining with Large Language Models: Challenges, Advancements and Prospects</strong> being accepted by <strong>ACM Computing Surveys (ACM CSUR)</strong>!',
    '<strong>[Aug. 2026]</strong> Congratulations on our demo papers <strong>Agent-R1</strong> and <strong>TabClaw</strong> being accepted to the <strong>ACM CIKM 2026 Demo Track</strong>!'
  ];
  const homepageNews = sectionBetween(indexHtml, '<ul class="news-list" id="newsList">', '</ul>');
  const newsPage2026 = sectionBetween(
    newsHtml,
    '<div class="news-year-heading">2026</div>',
    '<div class="news-year-heading">2025</div>'
  );
  const homepageEntries = [...homepageNews.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((match) => match[1]);
  const newsPageEntries = [...newsPage2026.matchAll(/<li class="news-item"><span class="news-dot"><\/span><span class="news-body"[^>]*>([\s\S]*?)<\/span><\/li>/g)].map((match) => match[1]);

  for (const entries of [homepageEntries, newsPageEntries]) {
    const augustStart = entries.findIndex((entry) => entry.startsWith('<strong>[Aug. 2026]</strong>'));
    assert.ok(augustStart >= 0, 'August news remains present');
    assert.deepEqual(entries.slice(augustStart, augustStart + 6), expected, 'August news order and copy');
    assert.match(entries[augustStart + 6], /<strong>\[Jul\. 2026\]<\/strong>/, 'July news follows August');
  }
  assert.equal(count(homepageNews, /ACM CIKM 2026 Demo Track/g), 1, 'homepage combined CIKM news count');
  assert.equal(count(newsPage2026, /ACM CIKM 2026 Demo Track/g), 1, 'News page combined CIKM news count');
});


test('homepage separates four service summaries from four bilingual academic activities', () => {
  const service = sectionBetween(indexHtml, '<!-- ===== Professional Activities ===== -->', '<!-- ===== Academic Activities ===== -->');
  const rows = [...service.matchAll(/<li data-i18n="service\.summary\.([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.deepEqual(rows.map(match => match[1]), ['ac', 'spc', 'pc', 'review']);
  const dictionary = JSON.parse(indexHtml.match(/const i18n = (\{[\s\S]*?\n\});\n\nlet currentLang/)[1]);
  const facts = { ac: ['WWW', 'ICML', 'ICLR', '2027'], spc: ['IJCAI', '2026'], pc: ['ICDM 2026', 'EMNLP 2026', 'DASFAA 2026–2027', 'KDD', 'WWW', 'NeurIPS', 'ACL'], review: ['TKDE', 'TPAMI', 'TNNLS', 'TMLR'] };
  for (const [, key, markup] of rows) {
    assert.equal(markup, dictionary.en[`service.summary.${key}`]);
    for (const lang of ['en', 'zh']) for (const fact of facts[key]) assert.ok(dictionary[lang][`service.summary.${key}`].includes(fact), `${lang}/${key}/${fact}`);
  }
  assert.match(service, /href="service\.html"/);

  const activities = sectionBetween(indexHtml, '<!-- ===== Academic Activities ===== -->', '<!-- ===== Research Grants ===== -->');
  assert.match(activities, /<h2 id="academic-activities" class="section-heading" data-i18n="activities\.heading">Academic Activities<\/h2>/);
  assert.equal(dictionary.en['activities.heading'], 'Academic Activities');
  assert.equal(dictionary.zh['activities.heading'], '学术活动');
  const activityRows = [...activities.matchAll(/<li data-i18n="activities\.([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.deepEqual(activityRows.map(match => match[1]), ['icebe2026', 'icdm2026', 'fedkdd2026', 'www2025']);
  const activityFacts = { icebe2026: ['IEEE', 'ICEBE 2026'], icdm2026: ['ICDM', '2026'], fedkdd2026: ['FedKDD', 'KDD', '2026'], www2025: ['WebST 2025', 'WWW', 'Advancing Time Series Analysis with Deep, Transferable, and Generative Modeling'] };
  for (const [, key, markup] of activityRows) {
    assert.equal(markup, dictionary.en[`activities.${key}`]);
    for (const lang of ['en', 'zh']) {
      const copy = dictionary[lang][`activities.${key}`];
      for (const fact of activityFacts[key]) assert.ok(copy.includes(fact), `${lang}/${key}/${fact}`);
      const links = [...copy.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
      if (key === 'icebe2026') {
        assert.deepEqual(links, ['https://conferences.computer.org/icebe/2026/']);
        assert.match(copy, lang === 'en' ? /Publication Chair/ : /出版主席/);
      } else if (key === 'icdm2026') {
        assert.deepEqual(links, [lang === 'en' ? 'https://context-time.github.io/' : 'https://context-time.github.io/zh.html']);
      } else if (key === 'fedkdd2026') {
        assert.deepEqual(links, ['https://fedmas-fedkdd.github.io/fedmas-fedkdd2026/']);
        assert.match(copy, lang === 'en' ? /Program Chair/ : /程序.*主席/);
      } else {
        assert.deepEqual(links, ['https://archives.iw3c2.org/www2025/accepted-workshops/']);
        assert.match(copy, lang === 'en' ? /Workshop Speaker/ : /研讨会报告嘉宾/);
      }
    }
  }
});

test('homepage removes redundant outline and expansion hints but retains year navigation', () => {
  const visible = indexHtml.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  assert.doesNotMatch(visible, /On this page|All years are expanded|all years expanded|class="page-outline/);
  const nav = visible.match(/<nav\b[^>]*aria-labelledby="publication-year-label"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, 'Keep native year jump links');
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(match => match[1]), ['year-preprint', 'year-2027', 'year-2026', 'year-2025', 'year-2024', 'year-2023']);
});
