import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createPoetryServer } from '../server.mjs';
import { getCurrentRelease } from './version.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, '..', 'data', 'poetry.db');
const API_CONTRACT = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'contracts', 'api-contract.json'), 'utf8'));

const server = createPoetryServer(DB_PATH);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const BASE = `http://127.0.0.1:${port}`;

async function getJson(pathname) {
  const res = await fetch(`${BASE}${pathname}`);
  assert.equal(res.status, 200, `Expected 200 for ${pathname}, got ${res.status}`);
  return res.json();
}

try {
  // 1. Stats and runtime version from the single version manifest
  const stats = await getJson('/api/stats');
  console.log(`Stats: primary=${stats.totalPrimary}, all=${stats.totalAll}, authors=${stats.totalAuthors}, collections=${stats.collections.length}`);
  assert.ok(stats.totalPrimary > 330000, `Expected >330000 primary works, got ${stats.totalPrimary}`);
  assert.ok(stats.totalAll > 370000, `Expected >370000 total rows, got ${stats.totalAll}`);
  assert.ok(stats.collections.length === 18, `Expected 18 collections, got ${stats.collections.length}`);
  const home = await fetch(`${BASE}/`);
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes(`"version":"${getCurrentRelease().version}"`), 'Boot payload must use version.json');

  // 2. Bundled license notices must be readable offline
  for (const [licensePath, marker] of [
    ['/licenses/index.html', '开源许可与数据来源'],
    ['/licenses/chinese-poetry-license.txt', 'Copyright (c) 2016 JackeyGao'],
    ['/licenses/opencc-js-license.txt', 'Copyright (c) 2020-2021 The nk2028 Project'],
    ['/licenses/apache-2.0.txt', 'END OF TERMS AND CONDITIONS'],
  ]) {
    const res = await fetch(`${BASE}${licensePath}`);
    assert.equal(res.status, 200, `Expected 200 for ${licensePath}, got ${res.status}`);
    assert.ok((await res.text()).includes(marker), `Expected license marker at ${licensePath}`);
  }
  console.log('Bundled licenses: OK');

  // 3. Exact phrase search: 床前明月光
  const jys = await getJson('/api/search?q=' + encodeURIComponent('床前明月光'));
  console.log(`Search "床前明月光": total=${jys.total}, elapsed=${jys.elapsedMs}ms, first=${jys.items[0]?.title} (${jys.items[0]?.author})`);
  assert.ok(jys.items.length >= 1, 'Expected results for 床前明月光');
  assert.equal(jys.items[0].author, '李白');
  assert.ok(jys.items[0].title.includes('静夜思'));
  assert.ok(jys.elapsedMs < 200, `Expected fast search <200ms, got ${jys.elapsedMs}ms`);

  // 3. Traditional + multi-word AND search: 長安 明月
  const tradAnd = await getJson('/api/search?q=' + encodeURIComponent('長安 明月'));
  console.log(`Search "長安 明月": total=${tradAnd.total}, elapsed=${tradAnd.elapsedMs}ms`);
  assert.ok(tradAnd.items.length > 0, 'Expected results for 長安 明月');
  const firstText = tradAnd.items[0].title + tradAnd.items[0].paragraphs.join('');
  assert.ok(firstText.includes('长安') && firstText.includes('明月'), 'Expected both 长安 and 明月 in top result');

  // 4. Single-char high-frequency search: 月
  const oneChar = await getJson('/api/search?q=' + encodeURIComponent('月'));
  console.log(`Search "月": total=${oneChar.total}, capped=${oneChar.totalCapped}, elapsed=${oneChar.elapsedMs}ms`);
  assert.equal(oneChar.items.length, 20);
  assert.ok(oneChar.elapsedMs < 300, `Expected 1-char search <300ms, got ${oneChar.elapsedMs}ms`);

  // 5. Nalan Xingde (para schema check)
  const nalan = await getJson('/api/search?q=' + encodeURIComponent('人生若只如初见'));
  console.log(`Search "人生若只如初见": first=${nalan.items[0]?.title} (${nalan.items[0]?.author})`);
  assert.ok(nalan.items.some((p) => p.author === '纳兰性德'), 'Expected 纳兰性德 result');

  // 6. Guwen Guanzhi (2-level nested mengxue schema check)
  const yueyang = await getJson('/api/search?q=' + encodeURIComponent('岳阳楼记'));
  console.log(`Search "岳阳楼记": first=${yueyang.items[0]?.title} (${yueyang.items[0]?.author}, ${yueyang.items[0]?.collection})`);
  assert.ok(yueyang.items.some((p) => p.author === '范仲淹' && p.collection === '蒙学经典'), 'Expected 范仲淹 岳阳楼记');

  // 7. Shijing (content schema check)
  const shijing = await getJson('/api/search?q=' + encodeURIComponent('关关雎鸠'));
  console.log(`Search "关关雎鸠": first=${shijing.items[0]?.title} (${shijing.items[0]?.collection})`);
  assert.ok(shijing.items.some((p) => p.collection === '诗经'), 'Expected 诗经 result');

  // 8. Poem detail in Traditional Chinese must come from the preserved source text
  const detailTrad = await getJson(`/api/poems/${jys.items[0].id}?script=trad`);
  console.log(`Detail trad: ${detailTrad.poem.title} | ${detailTrad.poem.paragraphs[0]}`);
  const sourceDb = new DatabaseSync(DB_PATH, { readOnly: true });
  const sourceRow = sourceDb.prepare('SELECT source_script, paragraphs_o FROM poems WHERE id = ?').get(jys.items[0].id);
  sourceDb.close();
  assert.equal(sourceRow.source_script, 'trad');
  assert.deepEqual(detailTrad.poem.paragraphs, JSON.parse(sourceRow.paragraphs_o), 'Traditional display must use preserved source text');
  assert.equal(detailTrad.poem.sourceScript, 'trad');

  // 9. Authors directory: 苏轼
  const sushi = await getJson('/api/authors?q=' + encodeURIComponent('苏轼'));
  console.log(`Author "苏轼": count=${sushi.items[0]?.poemCount}, bioLen=${sushi.items[0]?.bio?.length}`);
  assert.ok(sushi.items.some((a) => a.name === '苏轼' && a.poemCount > 2000 && a.bio.length > 50));

  // 10. Random poem: shared Node/Android contract; filters must never fall back to the full database
  const rnd = await getJson('/api/random?mode=featured');
  assert.ok(rnd.poem && rnd.poem.id > 0 && rnd.poem.paragraphs.length > 0);
  for (const contract of API_CONTRACT.cases) {
    const res = await fetch(`${BASE}${contract.path}`);
    assert.equal(res.status, contract.status, `${contract.name}: unexpected status`);
    if (contract.poem) {
      const data = await res.json();
      for (const [field, expected] of Object.entries(contract.poem)) {
        assert.equal(data.poem[field], expected, `${contract.name}: unexpected poem.${field}`);
      }
    }
  }

  // 11. Recommend endpoint (any / shi / ci + exclude + bio dedup)
  const recAny = await getJson('/api/recommend?genre=any');
  assert.ok(recAny.poem && recAny.poem.id > 0);
  assert.ok(recAny.genre === 'shi' || recAny.genre === 'ci', `Expected genre shi or ci, got ${recAny.genre}`);

  const recShi = await getJson('/api/recommend?genre=shi');
  assert.equal(recShi.genre, 'shi');
  assert.ok(['唐诗三百首', '水墨唐诗', '曹操诗集', '诗经'].includes(recShi.poem.collection), `Unexpected shi collection: ${recShi.poem.collection}`);

  const recCi = await getJson('/api/recommend?genre=ci');
  assert.equal(recCi.genre, 'ci');
  assert.ok(['宋词三百首', '南唐二主词', '纳兰性德', '花间集'].includes(recCi.poem.collection), `Unexpected ci collection: ${recCi.poem.collection}`);

  for (let i = 0; i < 5; i++) {
    const nextShi = await getJson(`/api/recommend?genre=shi&exclude=${recShi.poem.id}`);
    assert.notEqual(nextShi.poem.id, recShi.poem.id, 'Excluded poem ID should not be returned');
  }

  const bai = await getJson('/api/authors?q=' + encodeURIComponent('白居易'));
  const baiBio = bai.items.find((a) => a.name === '白居易')?.bio || '';
  assert.ok(baiBio.length > 50, 'Expected 白居易 biography');
  assert.equal(baiBio.indexOf('白居易，字乐天'), baiBio.lastIndexOf('白居易，字乐天'), 'Expected deduplicated biography');
  console.log(`Recommend check OK: any=${recAny.genreLabel}:${recAny.poem.title}, shi=${recShi.poem.title}, ci=${recCi.poem.title}, bioDedupLen=${baiBio.length}`);

  // 12. Security & robustness regressions (malformed URL, LIKE wildcards, pure-ci sampling)
  const badUrlRes = await fetch(`${BASE}/%E0%A4%A`);
  assert.equal(badUrlRes.status, 400, `Expected 400 for malformed URL, got ${badUrlRes.status}`);
  const likeWildcard = await getJson('/api/authors?q=%25&has_bio=0');
  assert.equal(likeWildcard.total, 0, 'Unescaped % wildcard should not match all authors');
  const likeUnderscore = await getJson('/api/authors?q=_&has_bio=0');
  assert.equal(likeUnderscore.total, 0, 'Unescaped _ wildcard should not match all authors');
  for (let i = 0; i < 40; i++) {
    const ci = await getJson('/api/recommend?genre=ci');
    assert.ok(
      Boolean(ci.poem.rhythmic) || ['宋词三百首', '南唐二主词', '花间集'].includes(ci.poem.collection),
      `CI recommend leaked non-ci poem: ${ci.poem.collection} ${ci.poem.title}`
    );
  }

  console.log('ALL VERIFICATIONS PASSED!');
} finally {
  server.close();
}
