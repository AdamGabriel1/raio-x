// Desenha a coluna. Tudo é luz somada sobre o filme, como numa radiografia.
const rnd = s => { const x = Math.sin(s * 78.23 + 1.7) * 43758.5453; return x - Math.floor(x); };

/** Onde cada vértebra fica: a mais nova no alto. */
export function lugares(n, larg, alt) {
  const topo = 90, base = 70, passo = (alt - topo - base) / Math.max(n, 1);
  const eixo = larg < 560 ? larg * .36 : larg * .42;
  return { passo, em: i => { const q = (n - 1 - i + .5) / Math.max(n, 1); return { x: eixo + Math.sin(q * Math.PI * 1.9 + .5) * larg * .035, y: topo + q * (alt - topo - base), g: Math.cos(q * Math.PI * 1.9 + .5) * .1 }; } };
}

export function desenhar(c, vs, larg, alt) {
  c.globalCompositeOperation = 'source-over';
  const f = c.createLinearGradient(0, 0, larg, 0);
  f.addColorStop(0, '#090b0f'); f.addColorStop(.42, '#1c2735'); f.addColorStop(1, '#090b0f');
  c.fillStyle = f; c.fillRect(0, 0, larg, alt);
  c.globalCompositeOperation = 'lighter';
  // partes moles em volta da coluna
  const { passo, em } = lugares(vs.length, larg, alt), escala = Math.min(1, larg / 760);
  for (let i = 0; i < 46; i++) { const y = rnd(i) * alt, r = (120 + rnd(i + 7) * 170) * escala, x = larg * .4 + (rnd(i + 3) - .5) * larg * .45, m = c.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, '#6c84a316'); m.addColorStop(1, '#6c84a300'); c.fillStyle = m; c.fillRect(x - r, y - r, 2 * r, 2 * r); }

  const luz = a => `rgba(200,234,241,${a})`;
  vs.forEach((v, i) => {
    const { x, y, g } = em(i), h = Math.min(passo * .72, 44), w = v.largura * 74 * escala, b = v.brilho;
    c.save(); c.translate(x, y); c.rotate(g); c.lineCap = 'round';
    // costelas: tempo de vida
    if (v.costela > .02) for (const s of [-1, 1]) {
      const l = (30 + v.costela * (s < 0 ? 215 : 190)) * escala, curva = () => { c.beginPath(); c.moveTo(s * w * .42, -h * .15); c.bezierCurveTo(s * (w * .5 + l * .35), -h * .95, s * (w * .5 + l * .85), -h * .3, s * (w * .5 + l), h * .15 + l * .2); };
      for (const [t, a] of [[h * .5, .07], [h * .34, .1], [h * .24, .12]]) { c.strokeStyle = luz(a * b); c.lineWidth = t; curva(); c.stroke(); }
      c.strokeStyle = luz(.2 * b); c.lineWidth = 1.2; c.save(); c.translate(0, -h * .13); curva(); c.stroke(); c.restore();
    }
    const corpo = new Path2D(`M${-w / 2} ${-h / 2}Q0 ${-h * .38} ${w / 2} ${-h / 2}Q${w * .38} 0 ${w / 2} ${h / 2}Q0 ${h * .38} ${-w / 2} ${h / 2}Q${-w * .38} 0 ${-w / 2} ${-h / 2}Z`);
    if (v.fork) { c.strokeStyle = luz(.75 * b); c.lineWidth = 1.6; c.setLineDash([4, 3]); c.stroke(corpo); c.setLineDash([]); }
    else {
      const d = c.createLinearGradient(-w / 2, 0, w / 2, 0);
      d.addColorStop(0, luz(.95 * b)); d.addColorStop(.22, luz(.42 * b)); d.addColorStop(.78, luz(.4 * b)); d.addColorStop(1, luz(.95 * b));
      c.fillStyle = d; c.fill(corpo);
      c.strokeStyle = luz(.6 * b); c.lineWidth = 2; c.stroke(corpo);
      // trama do osso
      c.save(); c.clip(corpo); c.strokeStyle = luz(.13 * b); c.lineWidth = 1; c.beginPath();
      for (let k = 0; k < 16; k++) { const X = (rnd(i * 31 + k) - .5) * w, Y = (rnd(i * 17 + k) - .5) * h; c.moveTo(X, Y); c.lineTo(X + (rnd(k + i) - .5) * 14, Y + 7); } c.stroke(); c.restore();
      // processos laterais e espinha
      for (const s of [-1, 1]) { c.fillStyle = luz(.3 * b); c.beginPath(); c.ellipse(s * w * .56, -h * .06, w * .17, h * .17, s * .3, 0, 7); c.fill(); c.strokeStyle = luz(.3 * b); c.lineWidth = 1.5; c.beginPath(); c.ellipse(s * w * .33, -h * .04, w * .055, h * .26, 0, 0, 7); c.stroke(); }
      c.fillStyle = luz(.42 * b); c.beginPath(); c.ellipse(0, h * .16, w * .045 + 1, h * .42, 0, 0, 7); c.fill();
    }
    c.restore();
  });
  // fraturas: rachadura no filme e lápis dermatográfico por cima
  c.globalCompositeOperation = 'source-over';
  vs.forEach((v, i) => {
    if (!v.fratura) return;
    const { x, y } = em(i), h = Math.min(passo * .72, 44), w = v.largura * 74 * escala;
    c.strokeStyle = '#090b0f'; c.lineWidth = 3; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(x - w * .1, y - h * .6);
    [[.12, -.25], [-.12, -.02], [.14, .2], [-.03, .62]].forEach(([a, b]) => c.lineTo(x + w * a, y + h * b)); c.stroke();
    c.strokeStyle = '#b9a6f0'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath();
    const rx = w * .78 + 7, ry = h * .72; for (let k = 0; k <= 26; k++) { const a = k / 24 * 6.283 - 2, z = 1 + k * .003 + (rnd(i) - .5) * .06; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * z, y + Math.sin(a) * ry * z); } c.stroke();
  });
}
