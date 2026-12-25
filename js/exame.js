// Leitura dos dados do GitHub. Sem DOM, para poder testar.
export const DIA = 864e5;
export const PARADO = 365; // dias sem envio para contar como fratura
// O GitHub não conhece a OFS e a classifica como Shell, HTML etc. (mesma regra do sistema-solar).
const eDaOfs = r => /(^|-)ofs|obsidian[- ]fault/i.test(r.name) || /\bofs\b|obsidian fault/i.test(r.description ?? '');

/** Usuário do GitHub a partir de um nome, @nome ou endereço. null se não parecer um. */
export function lerNome(texto) {
  const n = texto.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(n) ? n : null;
}

/** Uma vértebra por repositório, da mais antiga para a mais nova. */
export function vertebras(repos, agora) {
  const tam = repos.map(r => Math.log2(r.size + 2)), maior = Math.max(...tam, 1);
  const vidas = repos.map(r => Math.max(0, Date.parse(r.pushed_at) - Date.parse(r.created_at)) / DIA), vida = Math.max(...vidas, 1);
  return repos.map((r, i) => {
    const parado = Math.max(0, (agora - Date.parse(r.pushed_at)) / DIA);
    return {
      nome: r.name, url: r.html_url, descricao: r.description, linguagem: eDaOfs(r) ? 'OFS' : r.language, estrelas: r.stargazers_count, fork: r.fork, arquivado: r.archived,
      criado: Date.parse(r.created_at), enviado: Date.parse(r.pushed_at), parado: Math.floor(parado), vida: Math.floor(vidas[i]), semLicenca: !r.license,
      largura: .35 + .65 * tam[i] / maior, costela: Math.sqrt(vidas[i] / vida), brilho: Math.max(.3, 1 - parado / 900),
      fratura: parado > PARADO && !r.archived && !r.fork,
    };
  }).sort((a, b) => a.criado - b.criado);
}

export function linguagens(vs) {
  const n = {};
  for (const v of vs) if (!v.fork) { const l = v.linguagem ?? 'Sem linguagem'; n[l] = (n[l] ?? 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
}

/** Envios por dia nos últimos 90 dias, no fuso de quem olha, e a hora mais comum. */
export function pulso(eventos, agora) {
  const envios = eventos.filter(e => e.type === 'PushEvent').map(e => new Date(e.created_at));
  const dias = Array(90).fill(0), horas = Array(24).fill(0);
  const hoje = new Date(agora).setHours(0, 0, 0, 0);
  for (const d of envios) {
    const atras = Math.round((hoje - new Date(d).setHours(0, 0, 0, 0)) / DIA);
    if (atras >= 0 && atras < 90) dias[89 - atras]++;
    horas[d.getHours()]++;
  }
  // a API devolve no máximo 100 eventos por página: o que é mais antigo que o último não foi visto
  const desde = eventos.length ? Math.min(...eventos.map(e => Date.parse(e.created_at))) : null;
  return { total: envios.length, dias, hora: envios.length ? horas.indexOf(Math.max(...horas)) : null, desde, cheio: eventos.length >= 100 };
}

export function tempo(dias) {
  if (dias < 1) return 'hoje'; if (dias < 2) return 'um dia'; if (dias < 60) return `${Math.floor(dias)} dias`;
  if (dias < 730) return `${Math.floor(dias / 30.4)} meses`;
  return `${Math.floor(dias / 365)} anos`;
}
