// Reads exported chats into one shape: [{key, app, msgs: [{who, text, t}]}]
// t is a local time in ms, or null when the file gives none. Runs in the browser and in Node (tests).
(function (root) {
  const ME = 'Me';
  const MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
  const clean = s => String(s ?? '').replace(MARKS, '').replace(/[\u202f\u00a0]/g, ' ').trim();
  const NOISE = /^(<?media omitted>?|<attached: .*>|(image|video|audio|sticker|gif|document|contact card) omitted|.*\(file attached\)|null|you sent an attachment\.?|.* sent (an attachment|a photo|a video|a sticker)\.?|(liked|loved|reacted .* to) (a|your) message|messages and calls are end-to-end encrypted.*)$/i;
  const keep = m => m.who && m.text && !NOISE.test(m.text);

  // ---- WhatsApp .txt: "[12/03/2024, 21:14:05] Sam: hi" or "12/03/2024, 21:14 - Sam: hi"
  const LINE = /^\[?(\d{1,4})[/.\-](\d{1,2})[/.\-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([ap])?\.?\s?(?:m\.?)?(?:\]\s*|\s+-\s+)(.*)$/i;
  function whatsapp(text) {
    const rows = [];
    let last = null;
    for (const raw of text.split(/\r?\n/)) {
      const line = clean(raw), m = LINE.exec(line);
      if (m) {
        const cut = m[8].indexOf(': ');
        // A dated line with no "Name: " is WhatsApp's own notice, e.g. "Sam changed the subject".
        last = cut > 0 ? { d: m, who: m[8].slice(0, cut).replace(/^~\s*/, ''), text: m[8].slice(cut + 2) } : null;
        if (last) rows.push(last); else rows.push({ skip: 1 });
      } else if (last) last.text += '\n' + line;
    }
    const real = rows.filter(r => !r.skip);
    // Day first unless the file itself proves otherwise (a second number above 12).
    const monthFirst = real.some(r => +r.d[2] > 12 && r.d[1].length < 3) && !real.some(r => +r.d[1] > 12 && r.d[1].length < 3);
    return real.map(({ d, who, text }) => {
      let [y, mo, day] = d[1].length === 4 ? [d[1], d[2], d[3]] : monthFirst ? [d[3], d[1], d[2]] : [d[3], d[2], d[1]];
      y = +y < 100 ? 2000 + +y : +y;
      let h = +d[4];
      if (d[7]) h = h % 12 + (/p/i.test(d[7]) ? 12 : 0);
      return { who: who.trim(), text: text.trim(), t: new Date(y, mo - 1, +day, h, +d[5], +(d[6] || 0)).getTime() };
    });
  }

  // ---- Undated "Name: message" lines, for pasted chats
  function plain(text) {
    const out = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = clean(raw), m = /^([^:\n]{1,40}):\s+(.+)$/.exec(line);
      if (m && !/https?$/i.test(m[1])) out.push({ who: m[1].trim(), text: m[2], t: null });
      else if (out.length && line) out[out.length - 1].text += '\n' + line;
    }
    return out;
  }

  // ---- Messenger / Instagram JSON. Older exports store UTF-8 bytes as Latin-1 characters.
  function unmangle(s) {
    s = String(s ?? '');
    if (!/[\x80-\xff]/.test(s) || /[^\x00-\xff]/.test(s)) return s;
    try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, c => c.charCodeAt(0))); }
    catch { return s; }
  }
  function messenger(data) {
    if (!data || !Array.isArray(data.messages)) return null;
    return data.messages.filter(m => m && !m.isUnsent && !m.is_unsent).map(m => ({
      who: clean(unmangle(m.sender_name ?? m.senderName)),
      text: clean(unmangle(m.content ?? m.text)),
      t: Number(m.timestamp_ms ?? m.timestamp) || null
    })).sort((a, b) => (a.t || 0) - (b.t || 0));
  }

  // ---- Android "SMS Backup & Restore" XML
  const ATTRS = `((?:\\s+[\\w:-]+\\s*=\\s*(?:"[^"]*"|'[^']*'))*)`;
  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  // The app writes an emoji as two numeric entities (a surrogate pair), which fromCharCode joins again.
  const entity = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, x, d, n) => {
    if (n) return NAMED[n.toLowerCase()];
    const c = x ? parseInt(x, 16) : +d;
    return c > 0x10ffff ? '' : c > 0xffff ? String.fromCodePoint(c) : String.fromCharCode(c);
  });
  function attrs(s) {
    const o = {};
    for (const m of s.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) o[m[1]] = entity(m[2] ?? m[3]);
    return o;
  }
  function smsXml(xml) {
    const chats = new Map();
    const add = (a, sent, text) => {
      const named = a.contact_name && !/^(\(unknown\)|null)$/i.test(a.contact_name);
      const other = clean(named ? a.contact_name : a.address) || 'Unknown number';
      if (!chats.has(other)) chats.set(other, []);
      chats.get(other).push({ who: sent ? ME : other, text: clean(text), t: +a.date || null });
    };
    for (const m of xml.matchAll(new RegExp('<sms' + ATTRS + '\\s*/?>', 'g'))) {
      const a = attrs(m[1]);
      if (a.type === '1' || a.type === '2') add(a, a.type === '2', a.body);
    }
    for (const m of xml.matchAll(new RegExp('<mms' + ATTRS + '\\s*>([\\s\\S]*?)</mms>', 'g'))) {
      const a = attrs(m[1]);
      const text = [...m[2].matchAll(new RegExp('<part' + ATTRS + '\\s*/?>', 'g'))].map(p => attrs(p[1]))
        .filter(p => p.ct === 'text/plain' && p.text !== 'null').map(p => p.text).join('\n');
      if (text) add(a, a.msg_box === '2', text);
    }
    return [...chats].map(([key, msgs]) => ({ key, app: 'Texts', msgs }));
  }

  // ---- CSV from iPhone backup tools such as iMazing
  function csvRows(s) {
    const rows = [[]];
    let cell = '', q = false;
    const head = s.slice(0, s.indexOf('\n') + 1 || s.length);
    const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { rows.at(-1).push(cell); cell = ''; }
      else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows.at(-1).push(cell);
    return rows.filter(r => r.some(x => x.trim()));
  }
  function csvDate(s) {
    const m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/.exec(s.trim());
    const t = m ? new Date(+m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime() : Date.parse(s);
    return Number.isNaN(t) ? null : t;
  }
  function csv(text) {
    const [head, ...rows] = csvRows(clean(text));
    const find = (...res) => { for (const re of res) { const i = head.findIndex(h => re.test(h.trim())); if (i >= 0) return i; } return -1; };
    const iText = find(/^(text|message|body|content|message text)$/i), iWho = find(/^sender name$/i, /^(sender|from|name|contact)$/i, /^sender/i);
    const iDate = find(/^message date$/i, /date|time/i), iDir = find(/^(type|direction)$/i), iChat = find(/^(chat session|chat|conversation|thread)$/i);
    if (iText < 0 || (iWho < 0 && iDir < 0)) return null;
    const chats = new Map();
    for (const r of rows) {
      const sent = /^(outgoing|sent)$/i.test((r[iDir] || '').trim()), chat = clean(r[iChat]) || 'Chat';
      if (!chats.has(chat)) chats.set(chat, []);
      chats.get(chat).push({ who: sent ? ME : clean(r[iWho]) || (iChat < 0 ? 'Them' : chat), text: clean(r[iText]), t: iDate < 0 ? null : csvDate(r[iDate] || '') });
    }
    return [...chats].map(([key, msgs]) => ({ key, app: 'Texts', msgs }));
  }

  // One file's text -> chats. Returns [] when nothing in it looks like messages.
  function parseText(name, text) {
    let chats = [];
    const ext = (/\.(\w+)$/.exec(name) || [])[1]?.toLowerCase();
    if (ext === 'json') {
      let data; try { data = JSON.parse(text); } catch { return []; }
      const msgs = messenger(data);
      // message_1.json, message_2.json ... in one folder are one chat.
      const dir = name.split('/').slice(0, -1).join('/');
      if (msgs) chats = [{ key: dir || clean(unmangle(data.title ?? data.threadName)) || name, app: /instagram/i.test(name) ? 'Instagram' : 'Messenger', msgs }];
    } else if (ext === 'xml') chats = smsXml(text);
    else if (ext === 'csv' || ext === 'tsv') chats = csv(text) || [];
    else if (ext === 'txt') {
      const wa = whatsapp(text);
      chats = [wa.length ? { key: name, app: 'WhatsApp', msgs: wa } : { key: name, app: 'Pasted', msgs: plain(text) }];
    }
    return chats.map(c => ({ ...c, msgs: c.msgs.filter(keep) })).filter(c => c.msgs.length);
  }

  // Add newly read chats to those already loaded, dropping messages uploaded twice.
  function merge(have, more) {
    const all = new Map(have.map(c => [c.app + '|' + c.key, c]));
    for (const c of more) {
      const k = c.app + '|' + c.key, old = all.get(k);
      const seen = new Set(), msgs = [...(old ? old.msgs : []), ...c.msgs].filter(m => {
        if (m.t == null) return true;
        const id = m.t + '|' + m.who + '|' + m.text;
        return !seen.has(id) && seen.add(id);
      });
      if (old && msgs.every(m => m.t != null)) msgs.sort((a, b) => a.t - b.t);
      all.set(k, { ...c, msgs });
    }
    return [...all.values()];
  }

  // Everyone who wrote something, busiest first.
  function people(chats) {
    const p = new Map();
    for (const c of chats) {
      const here = new Set();
      for (const m of c.msgs) {
        const x = p.get(m.who) || p.set(m.who, { name: m.who, count: 0, chats: 0, apps: new Set() }).get(m.who);
        x.count++; x.apps.add(c.app);
        if (!here.has(m.who)) { here.add(m.who); x.chats++; }
      }
    }
    return [...p.values()].map(x => ({ ...x, apps: [...x.apps] })).sort((a, b) => b.count - a.count);
  }

  // Best guess at which names are the user: "Me", or whoever turns up in the most chats.
  function guessMe(chats) {
    const all = people(chats), top = [...all].sort((a, b) => b.chats - a.chats);
    const me = all.filter(p => /^(me|you)$/i.test(p.name)).map(p => p.name);
    if (top.length > 1 && top[0].chats > 1 && top[0].chats > top[1].chats && !me.includes(top[0].name)) me.push(top[0].name);
    return me;
  }

  // Messages from every chat the person is in, in time order, with names swapped for roles.
  function select(chats, them, me) {
    const T = new Set(them), M = new Set(me), others = new Map(), out = [];
    for (const c of chats) {
      if (!c.msgs.some(m => T.has(m.who))) continue;
      let at = c.msgs.find(m => m.t != null)?.t ?? 0;
      for (const m of c.msgs) {
        at = m.t ?? at;
        if (!T.has(m.who) && !M.has(m.who) && !others.has(m.who)) others.set(m.who, 'OTHER' + (others.size + 1));
        out.push({ role: T.has(m.who) ? 'THEM' : M.has(m.who) ? 'ME' : others.get(m.who), text: m.text, t: m.t, app: c.app, at });
      }
    }
    return out.sort((a, b) => a.at - b.at).map(({ at, ...m }, id) => ({ id, ...m }));
  }

  const api = { ME, parseText, merge, people, guessMe, select };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Parse = api;
})(globalThis);
