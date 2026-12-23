// Teste do Copiloto sem rede: WhatsApp, Redis e IA falsos. Uso: node scripts/copiloto-teste.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { processar, itemDoWebhook, chave } from '../copiloto/fluxo.js';
import { assinaturaValida } from '../copiloto/whatsapp.js';
import { validar } from '../copiloto/cerebro.js';
import { GET } from '../api/whatsapp.js';

const banco = new Map();
const estado = {
  usuarioVazio: () => ({ nome: '', ativa: '', mulheres: {}, criado: 0 }),
  lerUsuario: async (wa) => (banco.has(wa) ? structuredClone(banco.get(wa)) : null),
  salvarUsuario: async (wa, u) => void banco.set(wa, structuredClone(u)),
  apagarUsuario: async (wa) => void banco.delete(wa),
  contarUso: async () => 1,
};
let enviadas = [];
const zap = {
  enviarTexto: async (wa, t) => void enviadas.push({ tipo: 'texto', t }),
  enviarBotoes: async (wa, t, b) => void enviadas.push({ tipo: 'botoes', t, b: b.map((x) => x.titulo) }),
  baixarMidia: async () => ({ bytes: Buffer.from('png falso'), mime: 'image/jpeg' }),
};
let pedidos = [];
let proxima;
const cerebro = {
  pensar: async (conteudo) => (pedidos.push(conteudo), validar(structuredClone(proxima))),
  transcrever: async () => 'oi, saí agora do plantão',
};
const dep = { estado, zap, cerebro };
const WA = '5511999990000';
let ok = 0;
const teste = async (nome, f) => {
  enviadas = [];
  pedidos = [];
  await f();
  ok++;
  console.log('ok -', nome);
};

await teste('primeiro "oi" recebe boas-vindas e não gasta IA', async () => {
  await processar(WA, [{ id: '1', tipo: 'texto', texto: 'Oi!', encaminhada: false, ts: 0 }], dep);
  assert.equal(enviadas.length, 1);
  assert.match(enviadas[0].t, /Copiloto do Protocolo Hermes/);
  assert.equal(pedidos.length, 0);
  assert.ok(banco.has(WA));
});

proxima = {
  nome_usuario: 'Rafael', mulher: 'Camila', mulher_nova: true, notas_novas: ['conheceram no mercado, abacate', 'gosta de massa caseira'],
  lidas: [{ de: 'ela', texto: 'cozinho sim, sou meio viciada em fazer massa caseira kkk' }],
  tipo: 'sugestoes', termometro: 'QUENTE', sinais: 'riu e contou algo dela', agora: 'puxar o fio da massa',
  opcoes: [{ estilo: 'leve', texto: '"massa caseira? qual é a sua especialidade?"' }, { estilo: 'puxa o fio', texto: 'viciada nível fazer o macarrão na mão?' }, { estilo: 'direta', texto: 'tem uma cantina que vai passar no seu teste. sexta 20h?' }],
  quando: 'agora', nao_mande: 'textão', texto: '',
};
await teste('mensagem encaminhada + foto viram 3 opções e memória da Camila', async () => {
  await processar(WA, [
    { id: '2', tipo: 'texto', texto: 'sou o Rafael, ela é a Camila do mercado', encaminhada: false, ts: 0 },
    { id: '3', tipo: 'texto', texto: 'cozinho sim, sou meio viciada em fazer massa caseira kkk', encaminhada: true, ts: 0 },
    { id: '4', tipo: 'imagem', midia: 'm1', texto: '', encaminhada: true, ts: 0 },
    { id: '5', tipo: 'audio', midia: 'm2', encaminhada: true, ts: 0 },
  ], dep);
  const texto = pedidos[0].filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  assert.match(texto, /1\. \[DIGITADA\] sou o Rafael/);
  assert.match(texto, /2\. \[ENCAMINHADA\] cozinho sim/);
  assert.match(texto, /3\. \[IMAGEM ENCAMINHADA\]/);
  assert.match(texto, /\[ÁUDIO ENCAMINHADA, transcrição\] oi, saí agora do plantão/);
  assert.equal(pedidos[0].filter((b) => b.type === 'image').length, 1);
  assert.deepEqual(enviadas.map((e) => e.tipo), ['texto', 'texto', 'texto', 'texto', 'botoes']);
  assert.match(enviadas[0].t, /QUENTE/);
  assert.equal(enviadas[1].t, 'massa caseira? qual é a sua especialidade?', 'tira as aspas');
  assert.deepEqual(enviadas[4].b, ['Mandei a 1ª', 'Mandei a 2ª', 'Mandei a 3ª']);
  const u = banco.get(WA);
  assert.equal(u.nome, 'Rafael');
  assert.equal(u.ativa, 'camila');
  assert.equal(u.mulheres.camila.hist.length, 1);
  assert.equal(u.mulheres.camila.sugestao.length, 3);
});

await teste('botão "Mandei a 2ª" anota a mensagem dele sem gastar IA', async () => {
  await processar(WA, [{ id: '6', tipo: 'botao', botao: 'mandei_1', encaminhada: false, ts: 0 }], dep);
  assert.equal(pedidos.length, 0);
  assert.match(enviadas[0].t, /Anotado/);
  const m = banco.get(WA).mulheres.camila;
  assert.deepEqual(m.hist.at(-1), { de: 'ele', texto: 'viciada nível fazer o macarrão na mão?', ts: 0 });
  assert.equal(m.sugestao, null);
});

await teste('a próxima rodada leva a conversa e as notas para a IA', async () => {
  proxima = { ...proxima, mulher_nova: false, notas_novas: [], lidas: [], tipo: 'esperar', opcoes: [{ estilo: 'leve', texto: 'e aí, a massa de domingo saiu?' }], texto: 'A última mensagem é sua. Espera ela responder.', quando: 'só se ela não responder em 2 dias' };
  await processar(WA, [{ id: '7', tipo: 'texto', texto: 'e agora?', encaminhada: false, ts: 0 }], dep);
  const texto = pedidos[0].map((b) => b.text).join('\n');
  assert.match(texto, /MULHER ATUAL: Camila/);
  assert.match(texto, /ELE: viciada nível/);
  assert.match(texto, /gosta de massa caseira/);
  assert.match(enviadas[0].t, /Espera ela responder/);
  assert.equal(enviadas[1].t, 'e aí, a massa de domingo saiu?');
  assert.deepEqual(enviadas[2].b, ['Mandei']);
});

await teste('IA recusou: mensagem educada, nada quebra', async () => {
  const pensar = cerebro.pensar;
  cerebro.pensar = async () => null;
  await processar(WA, [{ id: '8', tipo: 'texto', texto: 'x', encaminhada: true, ts: 0 }], dep);
  cerebro.pensar = pensar;
  assert.equal(enviadas.length, 1);
  assert.match(enviadas[0].t, /não consigo/);
});

await teste('"apagar tudo" apaga os dados', async () => {
  await processar(WA, [{ id: '9', tipo: 'texto', texto: 'APAGAR TUDO', encaminhada: false, ts: 0 }], dep);
  assert.ok(!banco.has(WA));
});

await teste('webhook: encaminhada, foto, botão e tipos ignorados', async () => {
  assert.equal(itemDoWebhook({ id: 'a', timestamp: '1', type: 'text', text: { body: 'oi' }, context: { forwarded: true } }).encaminhada, true);
  assert.equal(itemDoWebhook({ id: 'b', timestamp: '1', type: 'image', image: { id: 'x' } }).tipo, 'imagem');
  assert.equal(itemDoWebhook({ id: 'c', timestamp: '1', type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: 'mandei_2' } } }).botao, 'mandei_2');
  assert.equal(itemDoWebhook({ id: 'd', timestamp: '1', type: 'sticker', sticker: {} }).tipo, 'outro');
  assert.equal(chave('Ána Júlia'), 'ana julia');
});

await teste('assinatura da Meta e verificação do webhook', async () => {
  process.env.WHATSAPP_APP_SECRET = 'segredo-de-teste';
  process.env.WHATSAPP_VERIFY_TOKEN = 'verifica';
  const corpo = '{"entry":[]}';
  const sig = 'sha256=' + crypto.createHmac('sha256', 'segredo-de-teste').update(corpo).digest('hex');
  assert.equal(assinaturaValida(corpo, sig), true);
  assert.equal(assinaturaValida(corpo + ' ', sig), false);
  assert.equal(assinaturaValida(corpo, undefined), false);
  const r = GET(new Request('https://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=verifica&hub.challenge=123'));
  assert.equal(r.status, 200);
  assert.equal(await r.text(), '123');
  assert.equal(GET(new Request('https://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=1')).status, 403);
});

console.log(`\n${ok} testes passaram`);
