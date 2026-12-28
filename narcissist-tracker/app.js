{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const day = t => t == null ? '' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const n = x => x.toLocaleString('en-GB');
  const KEY = 'narc-tracker-saved';
  const S = { chats: [], them: new Set(), me: new Set(), meTouched: false, report: null, ctl: null, busy: false, done: [], sig: '' };
  let sample = null, maxShots = 0, downloads = null, card = null;

  const say = t => { $('msg').textContent = t || ''; $('msg').hidden = !t; };
  const WHY = {
    not_granted: 'Claude was not allowed to read the messages, so there is no score. Reload the page to be asked again.',
    rate_limited: 'Claude is busy, or you have reached your usage limit. Wait a while, then press the button again. Finished parts are kept.',
    session_expired: 'You have been signed out of Claude. Sign in again, then retry.',
    sampling_disabled: 'Claude is not available on this account.',
    refused: 'Claude declined to read this set of messages. Trying again with a different chat may work.',
    invalid_json: 'The answer came back incomplete. Press the button to try again.',
    image_rejected: 'One of those pictures could not be read. Use PNG or JPEG screenshots.'
  };
  const whyNot = e => WHY[e?.code] || 'Something went wrong while asking Claude. Press the button to try again. Finished parts are kept.';

  // ---- The mirror: the glass fills to the score
  function mirror(r, example) {
    const y = 190 - 170 * r.score / 100;
    $('mirror').innerHTML = `<svg viewBox="0 0 240 360" role="img" aria-label="${r.score}% match. ${esc(r.band)}">
      <defs><clipPath id="g"><ellipse cx="120" cy="105" rx="80" ry="85"/></clipPath></defs>
      <path d="M106 200h28l7 120q2 26-21 26t-21-26z" fill="var(--hot)"/><path d="M120 200h14l7 120q2 26-21 26z" fill="#0002"/>
      <ellipse cx="120" cy="105" rx="98" ry="103" fill="var(--hot)"/><path d="M120 2a98 103 0 0 1 0 206z" fill="#0002"/>
      <g clip-path="url(#g)"><rect width="240" height="200" fill="var(--glass)"/>
      <g class="fill" style="transform:translateY(${y}px)"><path d="M0 6q30-12 60 0t60 0 60 0 60 0v220H0z" fill="var(--hot)" opacity=".34"/></g>
      <path d="M62 72q14-34 46-42" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".75"/></g>
      <text class="big" x="120" y="126" text-anchor="middle" fill="var(--ink)">${r.score}%</text></svg>`;
    $('mirrorcap').innerHTML = `<b>${esc(r.band)}${r.type ? '. ' + esc(r.type.name) : ''}</b><br>${example ? 'Example, from an invented chat' : '100% would be a full match'}`;
  }

  const bubble = q => `<div class="bub"><small>${esc([day(q.t), q.app].filter(Boolean).join(', '))}</small>${esc(q.text.length > 500 ? q.text.slice(0, 500) + '…' : q.text)}</div>`;
  const bar = (v, max) => `<div class="bar"><i style="width:${100 * v / max}%"></i></div>`;
  const TRUST = { low: 'That is a small amount to go on, so treat the score as a rough guess.', fair: 'That is a fair amount to go on. More messages would make it steadier.', good: 'That is plenty to go on.' };

  function render(r, example) {
    mirror(r, example);
    const span = r.from ? ` from ${day(r.from)} to ${day(r.to)}` : '';
    $('report').innerHTML = `
    <section class="band"><div class="stack">
      <h2>${example ? 'Example report: ' : ''}${r.score}%, ${esc(r.type ? r.type.name.toLowerCase() : 'no clear type')}</h2>
      ${r.safety.level === 'none' ? '' : `<div class="err"><b>${r.safety.level === 'urgent' ? 'Some of these messages may mean you are in danger.' : 'Some of these messages are controlling or frightening.'}</b> ${esc(r.safety.why)} There are numbers to call at the bottom of this page. Showing them this report could make things worse.</div>`}
      <p>${esc(r.summary)}</p>
      <p class="sub">${example ? 'This chat is invented. A real report looks like this. ' : ''}Based on ${n(r.theirs)} messages from them${span}. ${TRUST[r.trust]}${r.read < r.total ? ` The history was too long to read whole, so ${n(r.read)} of ${n(r.total)} messages were read, in stretches spread from start to end.` : ''}</p>
      ${example ? '' : `<div class="row"><input type="text" id="nick" maxlength="40" placeholder="Label for this score" aria-label="Label for this score" style="max-width:260px"><button id="save">Save score</button><button id="copy">Copy report</button><button class="plain" id="wipe">Clear everything</button></div><p id="did" role="status" class="sub"></p>`}
    </div></section>
    <section class="band"><div class="split"><div class="stack">
      <h2>${r.type ? esc(r.type.name) : 'No clear type'}</h2>
      ${r.type ? `<p class="sub">${esc(r.type.aka)}</p><p>${esc(r.typeWhy)}</p>` : '<p>The match is too weak to name a type. The bars show which one came closest.</p>'}
    </div><div class="stack">${r.types.map(t => `<div><div class="lab"><span>${esc(t.name)}</span><b>${t.fit}/10</b></div>${bar(t.fit, 10)}</div>`).join('')}</div></div></section>
    <section class="band"><div class="stack"><h2>What the score is made of</h2>
      <p>Open a pattern to see the messages. The strongest three at the heart of narcissism count for 60%, and the strongest three in how they treat you for 40%.</p>
      <div class="traits">${[1, 0].map(core => `<div><h3 style="margin:14px 0 4px">${core ? 'Heart of narcissism' : 'How they treat you'}</h3>${r.traits.filter(t => t.core == core).sort((a, b) => b.strength - a.strength).map((t, i) => `<details${i ? '' : ' open'}><summary><div class="lab"><span>${esc(t.name)}</span><b>${t.strength}/10</b></div>${bar(t.strength, 10)}</summary><div class="inner"><p>${esc(t.why || 'Nothing clear found.')}</p>${t.quotes.map(bubble).join('')}</div></details>`).join('')}</div>`).join('')}</div></div></section>
    <section class="band"><div class="split"><div class="stack"><h2>Turning points</h2><ul class="time">${r.moments.map(m => `<li><b>${esc(day(m.t) || 'No date')}</b><div>${esc(m.what)}<div class="bub"><small>${m.role === 'THEM' ? 'Them' : m.role === 'ME' ? 'You' : 'Someone else'}</small>${esc(m.text.slice(0, 300))}</div></div></li>`).join('') || '<li>None stood out.</li>'}</ul></div>
      <div class="stack"><h2>What points the other way</h2><ul>${r.against.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing was found.</li>'}</ul><h3>Other things it could be</h3><ul>${r.otherReasons.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing else was suggested.</li>'}</ul></div></div></section>
    <section class="band"><div class="split"><div class="stack"><h2>Share it without naming anyone</h2>
      <p>This picture has the score, the type and the top patterns. It has no name, photo, messages or dates.</p>
      <p><b>People may still guess who it is</b> if you post it from your own account or add a comment about them. If this person frightens you, posting it could make things worse.</p>
      <div class="row"><button class="go" id="savecard"${downloads ? '' : ' hidden'}>Save picture</button></div>
      <p class="sub" id="cardmsg" role="status">${downloads ? '' : HOLD}</p></div>
      <div><img class="card" id="card" alt="Share picture: ${r.score}%, ${esc(r.type?.name || r.band)}"></div></div></section>`;
    makeCard(r, example);
    if (!example) {
      $('save').onclick = () => {
        try {
          const all = saved(); all.push({ at: Date.now(), nick: $('nick').value.trim() || 'No label', score: r.score, type: r.type?.name || 'No clear type', count: r.theirs });
          localStorage.setItem(KEY, JSON.stringify(all)); showSaved(); $('did').textContent = 'Saved in this browser.';
        } catch { $('did').textContent = 'This browser would not save it.'; }
      };
      $('copy').onclick = () => navigator.clipboard.writeText(asText(r)).then(() => { $('did').textContent = 'Copied.'; }, () => { $('did').textContent = 'This browser would not copy it.'; });
      $('wipe').onclick = wipe;
    }
  }
  const HOLD = 'To save it, press and hold the picture, or right-click it on a computer.';
  let cardNo = 0;
  async function makeCard(r, example) {
    const mine = ++cardNo; card = null;
    const blob = await Share.drawCard(document.createElement('canvas'), Share.cardFacts(r, example));
    if (mine !== cardNo || !blob) return;
    card = blob;
    const rd = new FileReader(); rd.onload = () => { if (mine === cardNo) $('card').src = rd.result; }; rd.readAsDataURL(blob);
    $('savecard').onclick = async () => {
      try { await downloads.save({ filename: 'my-score.png', data: card }); $('cardmsg').textContent = 'Done. You can now post it from your photos or files.'; }
      catch (e) { $('cardmsg').textContent = e?.code === 'declined' ? 'Not saved.' : HOLD; }
    };
  }
  const asText = r => [`Narcissist tracker: ${r.score}% (${r.band})`, `Type: ${r.type?.name || 'No clear type'}`, '', r.summary, r.type ? r.typeWhy : '', '',
    ...r.traits.flatMap(t => [`${t.name}: ${t.strength}/10. ${t.why}`, ...t.quotes.map(q => `   ${day(q.t)} "${q.text}"`)]), '',
    'Points the other way:', ...r.against.map(x => '- ' + x), 'Other things it could be:', ...r.otherReasons.map(x => '- ' + x), '',
    `Based on ${n(r.theirs)} messages from them. ${n(r.read)} of ${n(r.total)} messages read.`, 'This is a pattern match by AI, not a diagnosis.'].join('\n');

  // ---- Saved scores
  function saved() { try { const x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x) ? x : []; } catch { return []; } }
  function showSaved() {
    const all = saved().sort((a, b) => b.at - a.at);
    $('savedbox').hidden = !all.length;
    $('saved').innerHTML = all.map(x => `<li><div><div class="lab"><span>${esc(x.nick)}, ${esc(day(x.at))}. ${esc(x.type)}</span><b>${Number(x.score) || 0}%</b></div>${bar(Number(x.score) || 0, 100)}</div><button data-at="${Number(x.at)}" aria-label="Delete ${esc(x.nick)}">Delete</button></li>`).join('');
  }
  $('saved').onclick = e => {
    const at = +e.target.dataset?.at; if (!at) return;
    try { localStorage.setItem(KEY, JSON.stringify(saved().filter(x => x.at !== at))); } catch {}
    showSaved();
  };

  // ---- Loading messages
  async function readFile(f) {
    if (/\.html?$/i.test(f.name)) return { html: 1 };
    if (!/\.zip$/i.test(f.name)) return { chats: Parse.parseText(f.name, await f.text()) };
    const zip = await JSZip.loadAsync(f);
    let chats = [], html = 0;
    for (const e of Object.values(zip.files)) {
      if (e.dir || /__MACOSX/.test(e.name)) continue;
      if (/message.*\.html$/i.test(e.name)) html = 1;
      if (!/\.(json|txt|xml|csv)$/i.test(e.name)) continue;
      const name = /\.json$/i.test(e.name) ? e.name : f.name + '/' + e.name;
      chats = Parse.merge(chats, Parse.parseText(name, await e.async('string')));
    }
    return { chats, html };
  }
  async function addFiles(files) {
    if (S.busy || !files.length) return;
    const bad = []; let html = 0, big = 0;
    for (const f of files) {
      say(`Reading ${f.name}…`);
      try {
        const r = await readFile(f);
        if (r.chats?.length) addChats(r.chats); else if (r.html) html = 1; else bad.push(f.name);
      } catch (e) { if (f.size > 3e8) big = 1; bad.push(f.name); }
    }
    say([html && 'That Meta download is in HTML. Ask for it again and choose JSON as the format.',
      bad.length && `No messages were found in ${bad.join(', ')}.${big ? ' It is very large, so try an export without photos and videos.' : ' Check the steps under “Getting your messages out”.'}`].filter(Boolean).join(' '));
  }
  function addChats(more) {
    S.chats = Parse.merge(S.chats, more);
    if (!S.meTouched) S.me = new Set(guess());
    const ppl = Parse.people(S.chats).filter(p => !S.me.has(p.name));
    if (!S.them.size && ppl.length === 1 && S.me.size) S.them.add(ppl[0].name);
    setup();
    $('setup').scrollIntoView({ block: 'start' });
  }
  // In a chat between two people, whoever is not them must be the user.
  const guess = () => [...Parse.guessMe(S.chats), ...S.chats.flatMap(c => {
    const names = [...new Set(c.msgs.map(m => m.who))];
    return names.length === 2 && names.some(x => S.them.has(x)) ? names : [];
  })].filter(x => !S.them.has(x));
  const inTheirChats = () => Parse.people(S.chats.filter(c => c.msgs.some(m => S.them.has(m.who)))).filter(p => !S.them.has(p.name));
  const pick = (p, on) => `<label><input type="checkbox" value="${esc(p.name)}"${on ? ' checked' : ''}${S.busy ? ' disabled' : ''}><span><b>${esc(p.name)}</b><br><span class="sub">${n(p.count)} ${p.count === 1 ? 'message' : 'messages'}, ${esc(p.apps.join(', '))}</span></span></label>`;
  function setup() {
    const all = Parse.people(S.chats), q = $('find').value.trim().toLowerCase();
    $('setup').hidden = !all.length;
    if (!all.length) return;
    $('loaded').textContent = `${n(all.reduce((a, p) => a + p.count, 0))} messages loaded from ${n(S.chats.length)} ${S.chats.length === 1 ? 'chat' : 'chats'}. Add more above if you have them.`;
    $('find').hidden = all.length < 9;
    if (!S.meTouched) S.me = new Set(guess());
    const list = all.filter(p => S.them.has(p.name) || !S.me.has(p.name) && p.name.toLowerCase().includes(q));
    $('them').innerHTML = list.slice(0, 200).map(p => pick(p, S.them.has(p.name))).join('') || '<p>No names match.</p>';
    const rest = inTheirChats();
    $('mebox').hidden = !S.them.size;
    $('me').innerHTML = rest.map(p => pick(p, S.me.has(p.name))).join('') || '<p>Only their messages are here. Add the full chat for a fairer score.</p>';
    $('run').disabled = S.busy || !S.them.size;
  }
  $('find').oninput = setup;
  $('them').onchange = e => { const v = e.target.value; if (e.target.checked) { S.them.add(v); S.me.delete(v); } else S.them.delete(v); setup(); };
  $('me').onchange = e => { S.meTouched = true; e.target.checked ? S.me.add(e.target.value) : S.me.delete(e.target.value); setup(); };
  $('files').onchange = async e => { await addFiles([...e.target.files]); e.target.value = ''; };
  $('pastebtn').onclick = () => { const o = $('pastebox').hidden; $('pastebox').hidden = !o; $('pastebtn').setAttribute('aria-expanded', o); if (o) $('paste').focus(); };
  $('addpaste').onclick = () => {
    const c = Parse.parseText(`Pasted ${S.chats.length + 1}.txt`, $('paste').value);
    if (!c.length) return say('Put a name and a colon before each message, like “Sam: you never listen”.');
    say(''); $('paste').value = ''; addChats(c);
  };
  const drop = $('drop');
  for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, e => {
    e.preventDefault(); drop.classList.toggle('over', t === 'dragover');
    if (t === 'drop') { const f = [...e.dataTransfer.files], pics = f.filter(x => x.type.startsWith('image/')); addFiles(f.filter(x => !pics.includes(x))).then(() => pics.length && addShots(pics)); }
  });

  // ---- Asking Claude
  const ask = (prompt, { tier, images }) => sample.json(prompt, { modelTier: tier, cache: false, signal: S.ctl.signal, ...(images && { images }) });
  function working(on) { S.busy = on; $('stop').hidden = !on; $('files').disabled = $('shots').disabled = $('addpaste').disabled = $('clear').disabled = on; if (on) S.ctl = new AbortController(); else $('prog').textContent = ''; setup(); }
  async function addShots(files) {
    if (S.busy) return;
    if (!maxShots) return say('Screenshots cannot be read here. Paste the messages or add a chat file.');
    working(true);
    try {
      files.sort((a, b) => a.lastModified - b.lastModified || a.name.localeCompare(b.name, undefined, { numeric: true }));
      for (let i = 0; i < files.length; i += maxShots) {
        say(`Claude is reading screenshots ${i + 1} to ${Math.min(i + maxShots, files.length)} of ${files.length}…`);
        const msgs = Analyse.fromShots(await ask(Analyse.SHOTS, { tier: 'default', images: files.slice(i, i + maxShots) }));
        if (msgs.length) addChats([{ key: `Screenshots ${Date.now()}`, app: 'Screenshots', msgs }]);
      }
      say(S.chats.some(c => c.app === 'Screenshots') ? '' : 'No chat messages were found in those screenshots.');
    } catch (e) { say(e?.code === 'cancelled' ? '' : whyNot(e)); }
    working(false);
  }
  $('shots').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) await addShots(f); };

  $('run').onclick = async () => {
    if (S.busy) return;
    const msgs = Parse.select(S.chats, [...S.them], [...S.me]), theirs = msgs.filter(m => m.role === 'THEM').length;
    if (theirs < 15) return say(`There are only ${theirs} messages from them. Add at least 15, and ideally a few hundred.`);
    if (!S.me.size && inTheirChats().length) return say('Tick which name is you, so your messages are not mixed up with anyone else’s.');
    if (!sample) return say('Claude cannot be reached from this view. Open the page on claude.ai while signed in.');
    const sig = [[...S.them], [...S.me], msgs.length].join('|');
    if (sig !== S.sig) { S.sig = sig; S.done = []; }
    say(''); working(true);
    const started = Date.now(); let step = '';
    const tick = setInterval(show, 1000);
    function show() { const s = Math.round((Date.now() - started) / 1000); $('prog').textContent = `${step} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
    try {
      const r = await Analyse.analyse(msgs, ask, (i, of) => { step = of === 1 ? 'Claude is reading the messages. This can take a few minutes.' : i === of - 1 ? 'Putting it all together.' : `Reading part ${i + 1} of ${of - 1}. Each can take a few minutes.`; show(); }, S.done);
      S.report = r; S.done = []; S.sig = ''; render(r);
      $('report').scrollIntoView({ block: 'start' });
    } catch (e) { if (e?.code !== 'cancelled') { say(whyNot(e)); $('msg').scrollIntoView({ block: 'center' }); } }
    clearInterval(tick); working(false);
  };
  $('stop').onclick = () => S.ctl?.abort();

  function reset() { S.chats = []; S.them.clear(); S.me.clear(); S.meTouched = false; S.done = []; S.sig = ''; $('find').value = $('paste').value = ''; say(''); setup(); }
  function wipe() { if (S.busy) return; reset(); S.report = null; example(); scrollTo(0, 0); }
  $('clear').onclick = reset;
  const example = () => render(Analyse.buildReport(EXAMPLE.raw, EXAMPLE.msgs, { read: EXAMPLE.msgs.length, total: EXAMPLE.msgs.length }), true);

  // A new version reloads the page: put back typed text, loaded chats when small enough, and the report.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ paste: $('paste').value, report: S.report, them: [...S.them], me: [...S.me], meTouched: S.meTouched, chats: S.chats.reduce((a, c) => a + c.msgs.length, 0) < 5000 ? S.chats : [] }));
  function start(d) {
    if (d?.paste) { $('paste').value = d.paste; $('pastebox').hidden = false; }
    if (d?.chats?.length) { S.chats = d.chats; S.them = new Set(d.them); S.me = new Set(d.me); S.meTouched = d.meTouched; setup(); }
    if (d?.report) { S.report = d.report; render(d.report); } else example();
    showSaved();
  }
  if (hot?.ready) hot.ready(start); else start(hot?.data);

  window.claude?.use?.('downloads').then(d => { downloads = d; if (d) { $('savecard').hidden = false; $('cardmsg').textContent = ''; } });
  window.claude?.use?.('sample').then(async s => {
    sample = s; if (!s) return;
    const lim = await s.limits().catch(() => null);
    maxShots = lim?.images?.maxCount || 0;
    $('shotbtn').hidden = !maxShots;
    if (maxShots) $('shots').accept = lim.images.mediaTypes.join(',');
  });
}
