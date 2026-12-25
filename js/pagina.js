import { lerNome, linguagens, pulso, tempo, vertebras } from './exame.js';
import { desenhar, lugares } from './chapa.js';

const $ = id => document.getElementById(id);
const PADRAO = 'AdamGabriel1', HORA = 36e5;
const num = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
const data = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

class Falha extends Error {}
async function api(caminho) {
  let r;
  try { r = await fetch('https://api.github.com/users/' + caminho, { headers: { Accept: 'application/vnd.github+json' } }); }
  catch { throw new Falha('Não consegui falar com o GitHub. Confira a internet e tente de novo.'); }
  if (r.status === 404) throw new Falha('Não existe usuário com esse nome no GitHub.');
  if (r.status === 403 || r.status === 429) {
    const volta = +r.headers.get('x-ratelimit-reset') * 1000;
    throw new Falha('O GitHub limita as consultas por hora e o limite acabou.' + (volta ? ` Tente depois das ${new Date(volta).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : ''));
  }
  if (!r.ok) throw new Falha(`O GitHub respondeu com erro ${r.status}. Tente de novo mais tarde.`);
  return r.json();
}
const magro = r => ({ name: r.name, html_url: r.html_url, description: r.description, language: r.language, size: r.size, fork: r.fork, archived: r.archived, created_at: r.created_at, pushed_at: r.pushed_at ?? r.created_at, stargazers_count: r.stargazers_count, license: r.license && {} });

/** Três consultas por exame, guardadas por uma hora para poupar o limite. */
async function buscar(nome) {
  const chave = 'raio-x:' + nome.toLowerCase();
  try { const g = JSON.parse(sessionStorage.getItem(chave)); if (g && Date.now() - Date.parse(g.quando) < HORA) return g; } catch { /* guardado ilegível: busca de novo */ }
  const u = await api(nome);
  const [repos, eventos] = await Promise.all([api(nome + '/repos?per_page=100&sort=pushed'), api(nome + '/events/public?per_page=100')]);
  const g = { quando: new Date().toISOString(), usuario: { login: u.login, name: u.name, public_repos: u.public_repos }, repos: repos.map(magro), eventos: eventos.map(e => ({ type: e.type, created_at: e.created_at, repo: { name: e.repo.name } })) };
  try { sessionStorage.setItem(chave, JSON.stringify(g)); } catch { /* sem espaço: segue sem guardar */ }
  return g;
}

let vs = [], dono = '', vez = 0;
async function examinar(nome) {
  const minha = ++vez;
  $('estado').className = ''; $('estado').textContent = `Examinando ${nome}…`;
  let g, aviso = '';
  try { g = await buscar(nome); }
  catch (e) {
    if (minha !== vez) return;
    if (!(e instanceof Falha)) throw e;
    if (nome !== PADRAO) { $('estado').className = 'erro'; $('estado').textContent = e.message; return; }
    g = await (await fetch('dados/exemplo.json')).json();
    aviso = `${e.message} Esta é a chapa guardada em ${data(g.quando)}.`;
  }
  if (minha !== vez) return; // a pessoa já pediu outro exame
  $('estado').textContent = aviso;
  history.replaceState(null, '', '#' + g.usuario.login);
  laudo(g);
}

function laudo(g) {
  const agora = Date.parse(g.quando);
  dono = g.usuario.login; vs = vertebras(g.repos, agora);
  $('resultado').hidden = false; $('ficha').hidden = true;
  $('quem').textContent = g.usuario.name || dono;
  const forks = vs.filter(v => v.fork).length, arq = vs.filter(v => v.arquivado).length, proprios = vs.length - forks;
  $('geral').textContent = !vs.length ? 'Nenhum repositório público. Não há ossos para ver nesta chapa.'
    : `${num(proprios, 'repositório próprio', 'repositórios próprios')}${forks ? ` e ${num(forks, 'cópia de outro projeto', 'cópias de outros projetos')}` : ''}${arq ? `. ${num(arq, 'está arquivado', 'estão arquivados')}` : ''}. O mais antigo é de ${data(vs[0].criado)}.`
      + (g.usuario.public_repos > vs.length ? ` A chapa mostra os ${vs.length} com envio mais recente, de ${g.usuario.public_repos}.` : '');

  const quebrados = vs.filter(v => v.fratura).sort((a, b) => b.parado - a.parado);
  $('fraturas').textContent = quebrados.length ? `${num(quebrados.length, 'repositório está', 'repositórios estão')} sem envio há mais de um ano: ` : vs.length ? 'Nenhuma. Todo repositório próprio e não arquivado recebeu envio no último ano.' : 'Nada a examinar.';
  quebrados.slice(0, 8).forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nome'; b.textContent = v.nome; b.onclick = () => abrir(vs.indexOf(v), true); $('fraturas').append(i ? ', ' : '', b); });
  if (quebrados.length > 8) $('fraturas').append(` e mais ${quebrados.length - 8}.`); else if (quebrados.length) $('fraturas').append('.');

  const p = pulso(g.eventos, agora), max = Math.max(...p.dias, 1);
  let d = 'M0 105';
  p.dias.forEach((n, i) => { const x = i * 10; if (!n) { d += `H${x + 10}`; return; } const h = 22 + 74 * Math.sqrt(n / max); d += `L${x + 2} 105L${x + 3.5} 113L${x + 5} ${105 - h}L${x + 7} ${105 + h * .33}L${x + 8.5} 105H${x + 10}`; });
  $('pulso').innerHTML = `<path d="${d}" fill="none" stroke="var(--cyan)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  $('pulso').setAttribute('aria-label', `Envios por dia nos últimos 90 dias, ${p.total} no total`);
  const ativos = p.dias.filter(Boolean).length;
  $('ritmo').textContent = !p.total ? 'Nenhum envio público recente. A linha está reta.'
    : `${num(p.total, 'envio público', 'envios públicos')} em ${num(ativos, 'dia', 'dias')}, desde ${data(p.desde)}${p.cheio ? ', que é até onde a consulta alcança' : ''}. A hora mais comum é ${p.hora}h, no seu fuso. O gráfico vai de 90 dias atrás até hoje, e um envio pode levar vários commits.`;

  const ls = linguagens(vs), topo = ls[0]?.[1] ?? 1;
  $('tecido').replaceChildren(...ls.slice(0, 7).map(([l, n]) => { const li = document.createElement('li'), s = document.createElement('span'), i = document.createElement('i'), b = document.createElement('b'); s.textContent = l; i.style.width = n / topo * 100 + '%'; b.textContent = n; li.append(s, i, b); return li; }));
  const meus = vs.filter(v => !v.fork), semD = meus.filter(v => !v.descricao).length, semL = meus.filter(v => v.semLicenca).length;
  $('falta').textContent = !meus.length ? 'Nada a examinar.' : !semD && !semL ? 'Todos têm descrição e licença.' : `${[semD && `${semD} sem descrição`, semL && `${semL} sem licença reconhecida pelo GitHub`].filter(Boolean).join(' e ')}, de ${meus.length} próprios.`;

  const chapa = $('chapa'); chapa.style.height = `max(86vh, ${vs.length * 34 + 160}px)`;
  chapa.classList.remove('acesa'); void chapa.offsetWidth; chapa.classList.add('acesa');
  revelar();
}

function revelar() {
  const chapa = $('chapa'), w = chapa.clientWidth, h = chapa.clientHeight, tela = $('tela');
  // telas têm limite de área; chapas longas usam menos pontos por pixel
  const k = Math.min(devicePixelRatio, 2, 8000 / h);
  tela.width = w * k; tela.height = h * k;
  const c = tela.getContext('2d'); c.scale(k, k); desenhar(c, vs, w, h);
  const { passo, em } = lugares(vs.length, w, h);
  $('ossos').style.setProperty('--passo', passo + 'px');
  let ano = 0;
  const lis = vs.map((v, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span');
    s.textContent = v.nome; b.type = 'button'; b.append(s); b.style.top = em(i).y - passo / 2 + 'px'; b.onclick = () => abrir(i); b.setAttribute('aria-pressed', false);
    li.append(b);
    const a = new Date(v.criado).getFullYear();
    if (a !== ano) { ano = a; const y = document.createElement('span'); y.className = 'ano'; y.textContent = a; y.style.top = em(i).y + 'px'; li.append(y); }
    return li;
  });
  $('ossos').replaceChildren(...lis.reverse());
}
function abrir(i, rolar) {
  const v = vs[i], f = $('ficha'), y = lugares(vs.length, $('chapa').clientWidth, $('chapa').clientHeight).em(i).y;
  const h = document.createElement('h4'), p = t => { const e = document.createElement('p'); e.textContent = t; return e; }, a = document.createElement('a');
  h.textContent = v.nome; a.href = v.url; a.textContent = 'Abrir no GitHub';
  f.replaceChildren(h, p(v.descricao || 'Sem descrição.'), p(`${v.linguagem ?? 'Sem linguagem'}. ${num(v.estrelas, 'estrela', 'estrelas')}. ${v.fork ? 'Cópia de outro projeto. ' : ''}${v.arquivado ? 'Arquivado. ' : ''}`), p(`Criado em ${data(v.criado)}. Último envio ${v.parado < 1 ? 'há menos de um dia' : `há ${tempo(v.parado)}`}.`), a);
  f.hidden = false;
  f.style.top = Math.min(y + 24, $('chapa').clientHeight - f.offsetHeight - 16) + 'px';
  [...$('ossos').children].forEach((li, k) => li.firstChild.setAttribute('aria-pressed', k === vs.length - 1 - i));
  if (rolar) { f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); a.focus({ preventScroll: true }); }
}
addEventListener('keydown', e => { if (e.key === 'Escape') $('ficha').hidden = true; });
let largura = 0;
new ResizeObserver(([e]) => { if (vs.length && e.contentRect.width !== largura) { largura = e.contentRect.width; $('ficha').hidden = true; revelar(); } }).observe($('chapa'));

$('salvar').onclick = () => {
  const o = $('tela'), c = document.createElement('canvas'), x = c.getContext('2d'), k = o.width / $('chapa').clientWidth, w = $('chapa').clientWidth, h = $('chapa').clientHeight, l = lugares(vs.length, w, h);
  c.width = o.width; c.height = o.height; x.drawImage(o, 0, 0); x.scale(k, k); x.fillStyle = '#eef2f6'; x.textBaseline = 'middle';
  x.font = '700 26px "Space Grotesk"'; x.fillText(dono, 24, 40); x.font = '500 15px "Space Grotesk"'; x.textAlign = 'right';
  vs.forEach((v, i) => x.fillText(v.nome.length > 28 ? v.nome.slice(0, 27) + '…' : v.nome, w - 24, l.em(i).y));
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `raio-x-${dono}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); });
};
$('busca').onsubmit = e => {
  e.preventDefault(); const n = lerNome($('nome').value);
  if (!n) { $('estado').className = 'erro'; $('estado').textContent = 'Digite um usuário do GitHub, como torvalds, ou o endereço do perfil.'; return; }
  examinar(n);
};
const doEndereco = () => lerNome(decodeURIComponent(location.hash.slice(1)));
document.querySelector('.desce').onclick = e => { e.preventDefault(); $('chapa').scrollIntoView(); };
addEventListener('hashchange', () => { const n = doEndereco(); if (n && n !== dono) examinar(n); });
await document.fonts.load('500 16px "Space Grotesk"');
examinar(doEndereco() ?? PADRAO);
