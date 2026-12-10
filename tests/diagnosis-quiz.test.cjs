const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const quiz = read('diagnosis-quiz.html');

test('book content parses and Chapter 8 remains a valid launch card', () => {
  const source = read('js/content.js');
  const context = {};
  vm.runInNewContext(source + '\\nglobalThis.__testContent = EBOOK_CONTENT;', context, { filename: 'js/content.js' });
  assert.ok(context.__testContent);
  const chapter = context.__testContent.chapters.find((item) => item.id === 'ch8');
  assert.ok(chapter);
  assert.match(chapter.html, /href="diagnosis-quiz\.html"/);
  assert.ok(context.__testContent.chapters.some((item) => item.id === 'ch9'));
});

test('quiz contains 12 complete questions with four unique choices each', () => {
  const cards = [...quiz.matchAll(/<article class="question"([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 12);
  cards.forEach(([card]) => {
    const correct = card.match(/data-correct="([a-d])"/)?.[1];
    assert.ok(correct, 'each question has one declared correct key');
    assert.match(card, /data-answer="[^"]+"/);
    assert.match(card, /data-explanation="[^"]+"/);
    const choices = [...card.matchAll(/<input type="radio" name="(q\d+)" value="([a-d])"/g)];
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices.map(([, , value]) => value)).size, 4);
    assert.ok(choices.some(([, , value]) => value === correct));
  });
});

test('quiz feedback uses text nodes and supports unanswered questions', () => {
  assert.match(quiz, /আগে একটি উত্তর নির্বাচন করুন/);
  assert.match(quiz, /replaceChildren\(heading,document\.createTextNode\(card\.dataset\.explanation\)\)/);
  assert.doesNotMatch(quiz, /result\.innerHTML/);
});

test('quiz is reachable from reader, TOC, PWA shortcut and offline shell', () => {
  const index = read('index.html');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const sw = read('sw.js');
  assert.match(index, /id="btnQuiz"[^>]*href="diagnosis-quiz\.html"/);
  assert.match(index, /href="diagnosis-quiz\.html"[^>]*>রোগনির্ণয় অনুশীলন/);
  assert.ok(manifest.shortcuts.some((item) => item.url === './diagnosis-quiz.html'));
  assert.match(sw, /['"]\.\/diagnosis-quiz\.html['"]/);
  assert.match(index, /CURRENT_VERSION = 'v2\.1\.11'/);
  assert.match(sw, /VERSION = 'v2\.1\.11'/);
});
