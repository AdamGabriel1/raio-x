import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lerNome, linguagens, pulso, tempo, vertebras } from '../js/exame.js';

const ex = JSON.parse(readFileSync(new URL('../dados/exemplo.json', import.meta.url)));
const agora = Date.parse('2026-12-24T20:00:00Z');
const repo = o => ({ name: 'a', html_url: '', description: null, language: 'Go', size: 10, fork: false, archived: false, stargazers_count: 0, license: null, created_at: '2020-01-01T00:00:00Z', pushed_at: '2020-06-01T00:00:00Z', ...o });

test('aceita nome, @nome e endereço; recusa o resto', () => {
  assert.equal(lerNome(' https://github.com/torvalds/linux '), 'torvalds');
  assert.equal(lerNome('@AdamGabriel1'), 'AdamGabriel1');
  for (const ruim of ['', '../x', 'a b', '-a', 'a--b', '<img>']) assert.equal(lerNome(ruim), null, ruim);
});
test('fratura só em repositório próprio, parado e não arquivado', () => {
  const v = vertebras([repo(), repo({ archived: true }), repo({ fork: true }), repo({ pushed_at: '2026-12-01T00:00:00Z' })], agora);
  assert.deepEqual(v.map(x => x.fratura).sort(), [false, false, false, true]);
});
test('ordem do mais antigo ao mais novo e OFS reconhecida', () => {
  const v = vertebras(ex.repos, agora);
  assert.ok(v.every((x, i) => !i || v[i - 1].criado <= x.criado));
  assert.ok(linguagens(v).some(([l]) => l === 'OFS'));
  assert.ok(v.every(x => x.largura <= 1 && x.costela <= 1 && x.brilho <= 1));
});
test('pulso conta só envios dentro de 90 dias', () => {
  const p = pulso([{ type: 'PushEvent', created_at: '2026-12-24T12:00:00Z' }, { type: 'WatchEvent', created_at: '2026-12-24T12:00:00Z' }], agora);
  assert.equal(p.total, 1); assert.equal(p.dias.reduce((a, b) => a + b), 1);
  assert.equal(pulso([], agora).hora, null);
});
test('conta vazia não quebra', () => { assert.deepEqual(vertebras([], agora), []); assert.equal(tempo(800), '2 anos'); });
