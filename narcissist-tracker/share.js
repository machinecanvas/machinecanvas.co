// The share picture. It is handed only the score, type and pattern ratings, so a name, photo,
// message or date cannot end up in it.
(function (root) {
  const cardFacts = (r, example) => ({
    score: r.score, band: r.band, type: r.type?.name || '', example: !!example,
    top: [...r.traits].filter(t => t.strength >= 1).sort((a, b) => b.strength - a.strength).slice(0, 3).map(t => ({ name: t.name, strength: Math.round(t.strength) }))
  });
  const SUN = '#ffd426', INK = '#17301f', HOT = '#c93a12', DARK = '#ab310f', GLASS = '#fff8d4';

  async function drawCard(canvas, f) {
    await Promise.all(['800 200px Gabarito', '600 40px Figtree'].map(x => document.fonts.load(x).catch(() => {})));
    canvas.width = 1080; canvas.height = 1350;
    const c = canvas.getContext('2d');
    const text = (s, x, y, font, align = 'left') => { c.font = font; c.textAlign = align; c.fillText(s, x, y); };
    const oval = (x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); };
    const big = n => `800 ${n}px Gabarito, sans-serif`, body = n => `600 ${n}px Figtree, sans-serif`;
    c.fillStyle = SUN; c.fillRect(0, 0, 1080, 1350);

    // Mirror, with the right half in shade
    const half = (x, draw) => { c.save(); c.beginPath(); c.rect(x, 0, 540, 1350); c.clip(); draw(); c.restore(); };
    const body2 = () => { c.beginPath(); c.moveTo(495, 560); c.lineTo(585, 560); c.lineTo(603, 790); c.quadraticCurveTo(606, 830, 540, 830); c.quadraticCurveTo(474, 830, 477, 790); c.fill(); oval(540, 320, 262, 272); c.fill(); };
    half(0, () => { c.fillStyle = HOT; body2(); }); half(540, () => { c.fillStyle = DARK; body2(); });
    c.save(); oval(540, 320, 214, 224); c.clip();
    c.fillStyle = GLASS; c.fillRect(300, 80, 480, 480);
    const y = 544 - 448 * f.score / 100;
    c.globalAlpha = .34; c.fillStyle = HOT; c.beginPath(); c.moveTo(300, y);
    for (let x = 300; x <= 780; x += 10) c.lineTo(x, y + (f.score > 0 && f.score < 100 ? 12 * Math.sin((x - 300) / 38) : 0));
    c.lineTo(780, 560); c.lineTo(300, 560); c.fill(); c.globalAlpha = .75;
    c.strokeStyle = '#fff'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.arc(540, 320, 178, 3.5, 4.35); c.stroke();
    c.restore();
    c.fillStyle = INK; text(f.score + '%', 540, 378, big(168), 'center');

    text(f.type || f.band, 540, 920, big(74), 'center');
    if (f.type) text(f.band, 540, 972, body(36), 'center');
    f.top.forEach((t, i) => {
      const at = 1045 + i * 80;
      c.fillStyle = INK; text(t.name, 110, at, body(38)); text(t.strength + '/10', 970, at, body(38), 'right');
      c.fillStyle = '#17301f30'; c.beginPath(); c.roundRect(110, at + 16, 860, 18, 9); c.fill();
      c.fillStyle = HOT; c.beginPath(); c.roundRect(110, at + 16, 86 * t.strength, 18, 9); c.fill();
    });
    c.fillStyle = INK; text((f.example ? 'Example from an invented chat. ' : '') + 'AI pattern match, not a diagnosis', 540, 1306, body(30), 'center');
    return new Promise(done => canvas.toBlob(done, 'image/png'));
  }
  const api = { cardFacts, drawCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Share = api;
})(globalThis);
