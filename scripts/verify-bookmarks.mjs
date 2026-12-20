import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const marker = 'bootstrap().catch(';
const bootstrapIndex = source.lastIndexOf(marker);
assert.ok(bootstrapIndex > 0, 'Unable to isolate bookmark logic from bootstrap');
const testSource = `${source.slice(0, bootstrapIndex)}
globalThis.__bookmarkTest = {
  state,
  loadPrefs,
  toggleBookmark,
  importBookmarksFromText,
  renderBookmarksView,
  clearBookmarksWithConfirmation,
  convertPayloadToTrad,
};`;

const elements = new Map();
const element = (id) => {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      hidden: true,
      textContent: '',
      innerHTML: '',
      classList: { toggle() {}, add() {}, remove() {} },
      addEventListener() {},
    });
  }
  return elements.get(id);
};
const storage = new Map([
  ['cpv_bookmarks_v1', JSON.stringify([{ id: 1, title: '旧显示文字' }])],
]);
const localStorage = {
  failWrites: false,
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => {
    if (localStorage.failWrites) throw new Error('quota exceeded');
    storage.set(key, value);
  },
};
const requested = [];
const context = vm.createContext({
  window: {},
  document: { getElementById: element },
  localStorage,
  console,
  setTimeout: () => 0,
  clearTimeout: () => {},
  Date,
  fetch: async (url) => {
    requested.push(url);
    const id = Number(url.match(/\/api\/poems\/(\d+)/)[1]);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        poem: {
          id,
          title: `作品${id}`,
          author: '作者',
          authorKey: '作者',
          dynasty: '唐',
          collection: '全唐诗',
          rhythmic: '',
          section: '',
          paragraphs: ['正文'],
          preview: '正文',
          tags: [],
        },
      }),
    };
  },
});
vm.runInContext(testSource, context);

const test = context.__bookmarkTest;
test.loadPrefs();
assert.deepEqual(JSON.parse(JSON.stringify(Array.from(test.state.bookmarks.values()))), [{ id: 1 }], 'Legacy bookmarks must be reduced to canonical IDs');

test.importBookmarksFromText(JSON.stringify({ poems: [{ id: 1 }, { id: 2 }, { id: 2 }, { id: 'bad' }, { id: -1 }] }));
assert.deepEqual(Array.from(test.state.bookmarks.keys()), [1, 2]);
assert.deepEqual(JSON.parse(storage.get('cpv_bookmarks_v1')), [{ id: 1 }, { id: 2 }]);

test.state.script = 'trad';
await test.renderBookmarksView();
assert.ok(requested.slice(-2).every((url) => url.endsWith('?script=trad')), 'Bookmarks must be reloaded in the current script');
assert.match(element('bookmark-grid').innerHTML, /作品1/);

localStorage.failWrites = true;
test.toggleBookmark(3);
assert.equal(test.state.bookmarks.has(3), false, 'A failed write must roll back the bookmark');
test.importBookmarksFromText(JSON.stringify({ poems: [{ id: 3 }] }));
assert.equal(test.state.bookmarks.has(3), false, 'A failed import must roll back imported IDs');
localStorage.failWrites = false;

const clearButton = element('btn-clear-bookmarks');
test.clearBookmarksWithConfirmation(clearButton);
assert.equal(test.state.bookmarks.size, 2, 'The first clear click must only arm confirmation');
assert.equal(clearButton.textContent, '再次点击确认清空');
test.clearBookmarksWithConfirmation(clearButton);
assert.equal(test.state.bookmarks.size, 0, 'The second clear click must clear bookmarks');
assert.equal(clearButton.textContent, '清空收藏');

const converted = test.convertPayloadToTrad({
  poem: {
    sourceScript: 'trad',
    original: { title: '靜夜思', author: '李白', rhythmic: '', section: '', prologue: '', preview: '牀前明月光', paragraphs: ['牀前明月光'], notes: [], tags: [] },
    title: '静夜思',
    author: '李白',
    collection: '全唐诗',
    dynasty: '唐',
    rhythmic: '',
    section: '',
    prologue: '',
    preview: '床前明月光',
    paragraphs: ['床前明月光'],
    notes: [],
    tags: [],
  },
}, (value) => value.replace(/[床静]/g, '误'));
assert.equal(converted.poem.title, '靜夜思', 'Traditional source titles must not be converted again');
assert.deepEqual(JSON.parse(JSON.stringify(converted.poem.paragraphs)), ['牀前明月光'], 'Traditional source text must not be converted again');

console.log('BOOKMARK VERIFICATIONS PASSED!');
