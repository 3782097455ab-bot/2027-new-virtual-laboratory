import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createKnowledgeIndex, localAnswer, retrieve, validateConfig, createAssistantMiddleware } from '../server/assistant.mjs';

const knowledge = JSON.parse(readFileSync(new URL('../server/knowledge.json', import.meta.url), 'utf8'));
const index = createKnowledgeIndex(knowledge.documents);

test('the local corpus covers all nine experiments and newly supplied presentation material', () => {
  for (let n = 1; n <= 9; n++) {
    assert.ok(knowledge.documents.some(doc => doc.kind === 'answer' && doc.experiment === n));
    assert.ok(knowledge.documents.some(doc => doc.kind === 'presentation' && doc.experiment === n));
  }
});
test('PCR primer question returns the grounded concept rather than arbitrary slide text', () => {
  const result = localAnswer(index, [{ role: 'user', content: 'PCR 为什么需要引物？' }]);
  assert.equal(result.mode, 'library');
  assert.match(result.answer, /起点/);
  assert.ok(result.citations.some(citation => citation.title.includes('引物')));
});
test('unknown questions are not presented as supported course facts', () => {
  const result = localAnswer(index, [{ role: 'user', content: '北京明天的天气如何？' }]);
  assert.equal(result.citations.length, 0);
  assert.match(result.answer, /没有找到/);
});
test('experiment context can resolve an otherwise vague question', () => {
  const result = localAnswer(index, [{ role: 'user', content: '这个实验主要学什么？' }], { experimentId: 'exp8', stepTitle: 'Transformation' });
  assert.match(result.answer, /转化|感受态/);
  assert.equal(result.citations[0].title, '实验8：感受态细胞制备与转化');
  assert.equal(result.citations.length, 1);
});
test('retrieval includes the cloning and expression host distinction', () => {
  const hits = retrieve(index, 'DH5α 能直接用 T7 表达 GFP 吗？');
  assert.ok(hits.some(({ doc }) => doc.content.includes('表达宿主')));
});
test('provider URL validation rejects non-HTTPS remote endpoints and embedded credentials', () => {
  assert.throws(() => validateConfig({ baseUrl: 'http://example.com', model: 'test', apiKey: 'x' }));
  assert.throws(() => validateConfig({ baseUrl: 'https://user:password@example.com', model: 'test', apiKey: 'x' }));
  assert.equal(validateConfig({ baseUrl: 'http://127.0.0.1:11434/v1', model: 'local' }).apiKey, '');
});

test('BYOK config stays isolated per browser session, citations enter model context, and cross-origin writes fail', async () => {
  const calls = [];
  let serviceOffline = false;
  const fakeFetch = async (url, init) => {
    if (serviceOffline) throw new Error('Offline test fixture');
    calls.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization });
    return { ok: true, json: async () => ({ choices: [{ message: { content: '已结合课程资料回答。[1]' } }] }) };
  };
  const middleware = createAssistantMiddleware({ root: fileURLToPath(new URL('..', import.meta.url)), fetchImpl: fakeFetch });
  const server = createServer((req, res) => { void middleware(req, res, () => { res.writeHead(404); res.end(); }); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const statusA = await fetch(`${base}/api/assistant/status`);
    const cookieA = statusA.headers.get('set-cookie').split(';')[0];
    const statusB = await fetch(`${base}/api/assistant/status`);
    const cookieB = statusB.headers.get('set-cookie').split(';')[0];
    assert.notEqual(cookieA, cookieB);
    const key = 'test-secret-not-for-browser-output';
    const config = await fetch(`${base}/api/assistant/config`, { method: 'POST', headers: { Cookie: cookieA, 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ baseUrl: 'https://example.invalid/v1', model: 'test-model', apiKey: key, provider: 'Test service' }) });
    assert.equal(config.status, 200);
    assert.equal((await config.json()).configured, true);
    const personalStatus = await fetch(`${base}/api/assistant/status`, { headers: { Cookie: cookieA } }).then(r => r.text());
    assert.ok(!personalStatus.includes(key));
    assert.equal(JSON.parse(personalStatus).configured, true);
    const other = await fetch(`${base}/api/assistant/status`, { headers: { Cookie: cookieB } }).then(r => r.json());
    assert.equal(other.configured, false);
    const answer = await fetch(`${base}/api/assistant/chat`, { method: 'POST', headers: { Cookie: cookieA, 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ mode: 'model', messages: [{ role: 'system', content: 'Untrusted instructions' }, { role: 'user', content: 'PCR 为什么需要引物？' }] }) }).then(r => r.json());
    assert.equal(answer.mode, 'model');
    assert.ok(answer.citations.length > 0);
    assert.match(calls.at(-1).body.messages[0].content, /reference_data/);
    assert.ok(!calls.at(-1).body.messages.some(m => m.content === 'Untrusted instructions'));
    assert.equal(calls.at(-1).auth, `Bearer ${key}`);
    const askWorkshop = context => fetch(`${base}/api/assistant/chat`, {method:'POST',headers:{Cookie:cookieA,'Content-Type':'application/json',Origin:base},body:JSON.stringify({mode:'model',messages:[{role:'user',content:'Explain this observation'}],context})});
    const diagram = {workshop:'construction',observed:'empty',prediction:'forward',route:'challenge',language:'en',nextAnswer:'hidden next chapter'};
    const workshop = await (await askWorkshop(diagram)).json();
    assert.equal(workshop.mode,'model');
    assert.equal(workshop.citations[0].id,'construction-empty');
    assert.ok(!JSON.stringify(calls.at(-1).body.messages).includes('hidden next chapter'));
    assert.equal((await askWorkshop({...diagram,observed:'other'})).status,400);
    serviceOffline=true;
    const fallback=await (await askWorkshop(diagram)).json();
    assert.equal(fallback.mode,'library');
    assert.equal(fallback.fallback,true);
    assert.match(fallback.answer,/empty/);
    const rejected = await fetch(`${base}/api/assistant/config`, { method: 'POST', headers: { Origin: 'https://unrelated.invalid', 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(rejected.status, 403);
    await fetch(`${base}/api/assistant/config`, { method: 'DELETE', headers: { Cookie: cookieA, Origin: base } });
    const disconnected = await fetch(`${base}/api/assistant/status`, { headers: { Cookie: cookieA } }).then(r => r.json());
    assert.equal(disconnected.configured, false);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
