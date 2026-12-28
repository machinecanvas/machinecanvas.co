// node --test narcissist-tracker/tests/run.test.js
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../parse.js'), A = require('../analyse.js');
const D = (...a) => new Date(...a).getTime();
const one = (n, s) => P.parseText(n, s)[0].msgs;

test('WhatsApp iPhone: seconds, hidden marks, multi-line, media and notices dropped', () => {
  const m = one('_chat.txt', '\u200e[12/03/2024, 21:14:05] Sam: \u200eMessages and calls are end-to-end encrypted. x\n[12/03/2024, 21:14:05] Sam: hi: there\nline two\n[13/03/2024, 9:00:00\u202fpm] Jo Smith: \u200eimage omitted\n[13/03/2024, 9:01:00\u202fpm] Jo Smith: ok');
  assert.deepEqual(m, [{ who: 'Sam', text: 'hi: there\nline two', t: D(2024, 2, 12, 21, 14, 5) }, { who: 'Jo Smith', text: 'ok', t: D(2024, 2, 13, 21, 1) }]);
});
test('WhatsApp Android: day first by default, month first when proven, 12am', () => {
  assert.equal(one('a.txt', '03/04/2024, 21:14 - Sam: hi')[0].t, D(2024, 3, 3, 21, 14));
  const us = one('a.txt', '3/4/24, 12:14 AM - Sam: hi\n3/25/24, 1:05 PM - Sam: yo\n3/25/24, 1:06 PM - Sam changed the subject\nstray');
  assert.deepEqual(us.map(m => m.t), [D(2024, 2, 4, 0, 14), D(2024, 2, 25, 13, 5)]);
  assert.equal(us[1].text, 'yo');
});
test('Messenger: old mangled text, new format, parts of one chat merge without repeats', () => {
  const f = msgs => JSON.stringify({ participants: [], title: 'x', messages: msgs });
  const a = P.parseText('inbox/sam_1/message_1.json', f([{ sender_name: 'Zo\u00c3\u00ab', timestamp_ms: 2000, content: 'it\u00e2\u0080\u0099s' }]));
  const b = P.parseText('inbox/sam_1/message_2.json', f([{ sender_name: 'Zo\u00c3\u00ab', timestamp_ms: 1000, content: 'caf\u00e9' }]));
  const all = P.merge(P.merge(P.merge([], a), b), a);
  assert.equal(all.length, 1);
  assert.deepEqual(all[0].msgs, [{ who: 'Zoë', text: 'café', t: 1000 }, { who: 'Zoë', text: 'it’s', t: 2000 }]);
  assert.deepEqual(one('Sam.json', JSON.stringify({ threadName: 'Sam', messages: [{ senderName: 'Sam', text: 'hey', timestamp: 5, isUnsent: false }, { senderName: 'Sam', text: 'x', timestamp: 6, isUnsent: true }] })), [{ who: 'Sam', text: 'hey', t: 5 }]);
  assert.deepEqual(P.parseText('settings.json', '{"a":1}'), []);
});
test('Android text backup: sent, received, emoji pairs, raw >, MMS', () => {
  const c = P.parseText('sms.xml', `<smses><sms protocol="0" address="+44" date="1000" type="1" body="a &gt; b > c &#55357;&#56842; &amp;lt;" contact_name="Sam" /><sms address="+44" date="2000" type="2" body="ok" contact_name="Sam" /><sms address="+441" date="3" type="1" body="hi" contact_name="(Unknown)" />
  <mms date="4000" msg_box="1" address="+44" contact_name="Sam"><parts><part ct="image/jpeg" text="null" data="AA" /><part ct="text/plain" text="look" /></parts></mms></smses>`);
  assert.deepEqual(c.map(x => x.key), ['Sam', '+441']);
  assert.deepEqual(c[0].msgs.map(m => [m.who, m.text]), [['Sam', 'a > b > c 😊 &lt;'], ['Me', 'ok'], ['Sam', 'look']]);
});
test('iPhone CSV and pasted text', () => {
  const m = one('m.csv', 'Chat Session,Message Date,Type,Sender ID,Sender Name,Text\nSam,2024-03-12 21:14:05,Incoming,+44,Sam,"hi, ""you""\nthere"\nSam,2024-03-12 21:15:05,Outgoing,,,ok\n');
  assert.deepEqual(m.map(x => [x.who, x.text]), [['Sam', 'hi, "you"\nthere'], ['Me', 'ok']]);
  assert.deepEqual(one('Pasted.txt', 'Sam: you never listen\nand another thing\nMe: ok').map(x => [x.who, x.text]), [['Sam', 'you never listen\nand another thing'], ['Me', 'ok']]);
});
test('guesses the user and selects only chats with the person, names removed', () => {
  const c = (key, ...w) => ({ key, app: 'x', msgs: w.map((who, i) => ({ who, text: 't', t: i })) });
  const chats = [c('1', 'Sam', 'Jo'), c('2', 'Ann', 'Jo'), c('3', 'Sam', 'Ann', 'Jo')];
  assert.deepEqual(P.guessMe(chats), ['Jo']);
  const s = P.select(chats, ['Sam'], ['Jo']);
  assert.equal(s.length, 5);
  assert.deepEqual([...new Set(s.map(m => m.role))].sort(), ['ME', 'OTHER1', 'THEM']);
  assert.deepEqual(s.map(m => m.id), [0, 1, 2, 3, 4]);
});

const chat = n => Array.from({ length: n }, (_, id) => ({ id, role: id % 2 ? 'ME' : 'THEM', text: 'message ' + id, t: id * 6e4, app: 'x' }));
const full = (s, ids = [0, 2, 4]) => ({ traits: Object.fromEntries(A.TRAITS.map(t => [t.id, { strength: s, ids, why: 'w' }])), types: { covert: 8 }, summary: 's' });
test('score: full range, and ratings are capped by real evidence from them', () => {
  const m = chat(10), go = r => A.buildReport(r, m, { read: 10, total: 10 });
  assert.equal(go(full(10)).score, 100);
  assert.equal(go(full(0)).score, 0);
  assert.equal(go(full(10, [])).score, 0);
  assert.equal(go(full(10, [1, 3, 5, 999, '2'])).score, 30);
  assert.equal(go(full(10, [2, 2, 2])).score, 30);
  assert.equal(go(full(10)).type.name, 'Covert narcissist');
  assert.equal(go(full(3)).type, null);
  assert.throws(() => go([]));
});
test('nasty but not narcissistic cannot pass 40', () => {
  const r = full(10); for (const t of A.TRAITS) if (t.core) r.traits[t.id].strength = 0;
  assert.equal(A.buildReport(r, chat(10), { read: 1, total: 1 }).score, 40);
});
test('long chats: parts fit the request limit, cover start to end, and a retry resumes', async () => {
  const m = chat(60000), s = A.split(m);
  assert.equal(s.parts.length, 6);
  assert.ok(s.read < s.total && s.parts[0].startsWith('[0]') && s.parts[5].includes('[59999]'));
  let calls = 0, fail = true;
  const ask = async p => { calls++; assert.ok(Buffer.byteLength(p) < 262144); if (calls === 3 && fail) { fail = false; throw { code: 'upstream_error' }; } return full(5); };
  const done = [];
  await assert.rejects(A.analyse(m, ask, undefined, done));
  assert.equal(done.length, 2);
  assert.equal((await A.analyse(m, ask, undefined, done)).score, 50);
  assert.equal(calls, 3 + 5);
});

test('share picture gets no messages, dates, explanations or names', () => {
  const m = chat(10).map(x => ({ ...x, text: 'SECRET Sam', t: 1234567 })), r = A.buildReport({ ...full(7), summary: 'SECRET' }, m, { read: 10, total: 10 });
  const f = require('../share.js').cardFacts(r);
  assert.deepEqual(Object.keys(f).sort(), ['band', 'example', 'score', 'top', 'type']);
  assert.deepEqual(f.top.map(t => Object.keys(t).join()), Array(3).fill('name,strength'));
  assert.ok(!/SECRET|Sam|1234567/.test(JSON.stringify(f)));
});
