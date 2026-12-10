const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

function loadContent() {
  const src = read('js/content.js');
  const sandbox = {};
  vm.createContext(sandbox);
  // content.js declares top-level consts; expose them for assertions
  vm.runInContext(
    src + '\n;globalThis.__EBOOK_CONTENT = EBOOK_CONTENT; globalThis.__EBOOK_TOC = EBOOK_TOC;',
    sandbox,
    { filename: 'js/content.js' }
  );
  return sandbox;
}

test('home page book data (js/content.js) parses and evaluates', () => {
  // Regression: unescaped/double-escaped quotes in the ch8 HTML string made
  // content.js a SyntaxError, so EBOOK_CONTENT never loaded and reader.js
  // died in init() before wiring #btnToc — the home drawer button was dead.
  assert.doesNotThrow(() => new vm.Script(read('js/content.js'), { filename: 'js/content.js' }));
  const { __EBOOK_CONTENT, __EBOOK_TOC } = loadContent();
  assert.equal(__EBOOK_CONTENT.chapters.length, 9);
  assert.ok(Array.isArray(__EBOOK_TOC) && __EBOOK_TOC.length > 0);
});

test('Chapter 8 is a concise direct launch to the standalone diagnostic quiz', () => {
  const { __EBOOK_CONTENT, __EBOOK_TOC } = loadContent();
  const ch8 = __EBOOK_CONTENT.chapters.find((c) => c.id === 'ch8');
  assert.ok(ch8, 'ch8 exists');
  assert.equal(ch8.title, 'রোগনির্ণয় অনুশীলন');
  assert.match(ch8.html, /href="diagnosis-quiz\.html"/);
  assert.match(ch8.html, /রোগনির্ণয় অনুশীলন শুরু করুন/);
  assert.doesNotMatch(ch8.html, /বইয়ের ইতিহাস|ছবির সংখ্যা|গ্লসারি|রেফারেন্স তালিকা/);
  const toc = __EBOOK_TOC.find((item) => item.id === 'ch8');
  assert.equal(toc.title, 'রোগনির্ণয় অনুশীলন');
  assert.ok(__EBOOK_CONTENT.chapters.some((c) => c.id === 'ch9'), 'Chapter 9 remains intact');
});
test('home drawer button is present and wired to open the TOC drawer', () => {
  const html = read('index.html');
  const reader = read('js/reader.js');
  assert.match(html, /id="btnToc"/);
  assert.match(html, /id="tocSidebar"/);
  assert.match(reader, /\$\('#btnToc'\)\.addEventListener\('click', openToc\)/);
});
