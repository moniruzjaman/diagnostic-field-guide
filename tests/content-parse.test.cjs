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

test('ch8 HTML keeps its prose quotes and reference-link markup intact', () => {
  const { __EBOOK_CONTENT } = loadContent();
  const ch8 = __EBOOK_CONTENT.chapters.find((c) => c.id === 'ch8');
  assert.ok(ch8, 'ch8 exists');
  // bare prose quotes must survive as literal quote characters in the HTML
  assert.match(ch8.html, /মনে রাখার প্যাটার্ন: "সব কিছু ক্ষরায়/);
  // double-escaped attribute quotes must parse to real HTML attributes
  assert.match(ch8.html, /<h3 class="symptom-h" id="s-process">/);
  assert.match(ch8.html, /<a href="https:\/\/rice-diseases\.irri\.org\/contents"/);
  // no leftover JS escape artefacts in the rendered HTML
  assert.doesNotMatch(ch8.html, /\\"/);
  assert.doesNotMatch(ch8.html, /\\n/);
});

test('home drawer button is present and wired to open the TOC drawer', () => {
  const html = read('index.html');
  const reader = read('js/reader.js');
  assert.match(html, /id="btnToc"/);
  assert.match(html, /id="tocSidebar"/);
  assert.match(reader, /\$\('#btnToc'\)\.addEventListener\('click', openToc\)/);
});
