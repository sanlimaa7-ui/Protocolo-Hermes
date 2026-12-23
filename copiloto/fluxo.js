// Fluxo do Copiloto: recebe as mensagens que ele mandou numa rodada, chama a IA e responde no WhatsApp.
// As dependências entram por parâmetro (dep) para o teste rodar sem rede: scripts/copiloto-teste.mjs.
import * as estadoReal from './estado.js';
import * as zapReal from './whatsapp.js';
import * as cerebroReal from './cerebro.js';
import { BOAS_VINDAS } from './prompt.js';

const PADRAO = { estado: estadoReal, zap: zapReal, cerebro: cerebroReal };
const MAX_HIST = 40; // mensagens guardadas por mulher
const MAX_NOTAS = 30;
const MAX_IMAGENS = 4;
const SAUDACAO = /^(oi+|ol[aá]|opa|e a[ií]|eae|bom dia|boa tarde|boa noite|come[cç]ar|teste)[\s!.?]*$/i;
const BOTOES = [
  { id: 'mandei_0', titulo: 'Mandei a 1ª' },
  { id: 'mandei_1', titulo: 'Mandei a 2ª' },
  { id: 'mandei_2', titulo: 'Mandei a 3ª' },
];

export const chave = (nome) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Converte uma mensagem do webhook da Meta num item da fila. null = tipo que o bot ignora.
export function itemDoWebhook(m) {
  const base = { id: m.id, ts: Number(m.timestamp) * 1000, encaminhada: !!(m.context?.forwarded || m.context?.frequently_forwarded) };
  switch (m.type) {
    case 'text':
      return { ...base, tipo: 'texto', texto: m.text.body };
    case 'image':
      return { ...base, tipo: 'imagem', midia: m.image.id, texto: m.image.caption || '' };
    case 'audio':
      return { ...base, tipo: 'audio', midia: m.audio.id };
    case 'video':
      return { ...base, tipo: 'video', texto: m.video.caption || '' };
    case 'interactive':
      if (m.interactive?.type === 'button_reply') return { ...base, tipo: 'botao', botao: m.interactive.button_reply.id };
      return null;
    case 'button':
      return { ...base, tipo: 'texto', texto: m.button.text };
    default:
      return { ...base, tipo: 'outro' };
  }
}

export async function processar(wa, itens, dep = PADRAO) {
  const { estado, zap, cerebro } = dep;
  const salvo = await estado.lerUsuario(wa);
  const novo = !salvo;
  const u = salvo || estado.usuarioVazio();

  // Pedido de apagar os dados (LGPD).
  if (itens.some((i) => i.tipo === 'texto' && /^\s*apagar tudo\s*$/i.test(i.texto))) {
    await estado.apagarUsuario(wa);
    await zap.enviarTexto(wa, 'Pronto: apaguei tudo o que eu sabia sobre você e as suas conversas. Se quiser voltar, é só mandar uma mensagem.');
    return;
  }

  // Botões "Mandei a 1ª/2ª/3ª": anota sem gastar IA.
  for (const b of itens.filter((i) => i.tipo === 'botao')) {
    const m = u.mulheres[u.ativa];
    const op = m?.sugestao?.[Number(b.botao.split('_')[1])];
    if (m && op) {
      m.hist.push({ de: 'ele', texto: op, ts: b.ts });
      m.sugestao = null;
      await zap.enviarTexto(wa, `Anotado ✅ Quando a ${m.nome} responder, encaminha aqui.`);
    }
  }
  const resto = itens.filter((i) => i.tipo !== 'botao');

  if (novo) await zap.enviarTexto(wa, BOAS_VINDAS);
  // Primeiro contato só com "oi": as boas-vindas bastam, sem gastar IA.
  const soSaudacao = resto.every((i) => i.tipo === 'texto' && !i.encaminhada && SAUDACAO.test(i.texto.trim()));
  if (resto.length === 0 || (novo && soSaudacao)) {
    await estado.salvarUsuario(wa, u);
    return;
  }

  const limite = Number(process.env.COPILOTO_LIMITE_DIA || 60);
  if ((await estado.contarUso(wa)) > limite) {
    await zap.enviarTexto(wa, 'Por hoje chegamos no limite de respostas. Amanhã eu volto com tudo. 😉');
    await estado.salvarUsuario(wa, u);
    return;
  }

  const conteudo = await montarConteudo(u, resto, dep);
  let r;
  try {
    r = await cerebro.pensar(conteudo);
  } catch (e) {
    console.error('cérebro falhou', e);
    await zap.enviarTexto(wa, 'Deu um problema aqui do meu lado. Manda de novo daqui a pouquinho?');
    await estado.salvarUsuario(wa, u);
    return;
  }
  if (!r) {
    await zap.enviarTexto(wa, 'Nessa eu não consigo te ajudar. Se quiser, me manda outra mensagem dela.');
    await estado.salvarUsuario(wa, u);
    return;
  }

  atualizarMemoria(u, r);
  await estado.salvarUsuario(wa, u);
  await responder(wa, u, r, zap);
}

async function montarConteudo(u, itens, { zap, cerebro }) {
  const m = u.mulheres[u.ativa];
  const outras = Object.values(u.mulheres).filter((x) => x !== m);
  const linhas = [];
  linhas.push(`PERFIL DELE: ${u.nome ? `nome ${u.nome}` : 'ainda não disse o nome'}.`);
  if (m) {
    linhas.push(`MULHER ATUAL: ${m.nome}.`);
    linhas.push(`NOTAS SOBRE ${m.nome.toUpperCase()}: ${m.notas.length ? m.notas.join(' | ') : 'nenhuma ainda'}.`);
    linhas.push(`CONVERSA COM ${m.nome.toUpperCase()} ATÉ AGORA (mais antiga primeiro):`);
    linhas.push(m.hist.length ? m.hist.map((h) => `${h.de === 'ela' ? 'ELA' : 'ELE'}: ${h.texto}`).join('\n') : '(nada ainda)');
    if (m.sugestao) linhas.push(`ÚLTIMAS OPÇÕES QUE VOCÊ DEU (ele não disse qual mandou): ${m.sugestao.join(' / ')}`);
  } else {
    linhas.push('MULHER ATUAL: nenhuma ainda.');
  }
  if (outras.length) linhas.push(`OUTRAS MULHERES QUE ELE JÁ APRESENTOU: ${outras.map((x) => x.nome).join(', ')}.`);
  linhas.push(`AGORA: ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.`);
  linhas.push('', 'MENSAGENS NOVAS DELE PRA VOCÊ, em ordem:');

  const blocos = [];
  let imagens = 0;
  const textoAtual = () => linhas.join('\n');
  for (const [n, i] of itens.entries()) {
    const de = i.encaminhada ? 'ENCAMINHADA' : 'DIGITADA';
    if (i.tipo === 'texto') linhas.push(`${n + 1}. [${de}] ${i.texto}`);
    else if (i.tipo === 'imagem' && imagens < MAX_IMAGENS) {
      try {
        const { bytes, mime } = await zap.baixarMidia(i.midia);
        linhas.push(`${n + 1}. [IMAGEM ${de}]${i.texto ? ` legenda: ${i.texto}` : ''} (imagem a seguir)`);
        blocos.push({ type: 'text', text: textoAtual() });
        linhas.length = 0;
        blocos.push({ type: 'image', source: { type: 'base64', media_type: mime.split(';')[0], data: bytes.toString('base64') } });
        imagens++;
      } catch (e) {
        console.warn('imagem falhou', e.message);
        linhas.push(`${n + 1}. [IMAGEM ${de} que não consegui abrir]`);
      }
    } else if (i.tipo === 'imagem') linhas.push(`${n + 1}. [IMAGEM ${de} além do limite de ${MAX_IMAGENS} por vez: peça pra ele mandar de novo]`);
    else if (i.tipo === 'audio') {
      let t = null;
      try {
        t = await cerebro.transcrever(await zap.baixarMidia(i.midia));
      } catch (e) {
        console.warn('áudio falhou', e.message);
      }
      linhas.push(t ? `${n + 1}. [ÁUDIO ${de}, transcrição] ${t}` : `${n + 1}. [ÁUDIO ${de} sem transcrição]`);
    } else if (i.tipo === 'video') linhas.push(`${n + 1}. [VÍDEO ${de}]${i.texto ? ` legenda: ${i.texto}` : ''}`);
    else linhas.push(`${n + 1}. [${de}: figurinha, documento ou outro tipo que você não consegue ver]`);
  }
  if (linhas.length) blocos.push({ type: 'text', text: textoAtual() });
  return blocos;
}

export function atualizarMemoria(u, r) {
  if (r.nome_usuario) u.nome = r.nome_usuario.trim();
  const nome = r.mulher?.trim();
  if (nome) {
    const k = chave(nome);
    if (k) {
      u.mulheres[k] ??= { nome, notas: [], hist: [], sugestao: null };
      u.ativa = k;
    }
  }
  const m = u.mulheres[u.ativa];
  if (!m) return;
  for (const n of r.notas_novas || []) if (n.trim() && !m.notas.includes(n.trim())) m.notas.push(n.trim());
  m.notas = m.notas.slice(-MAX_NOTAS);
  const agora = Date.now();
  for (const l of r.lidas || []) if (l.texto?.trim()) m.hist.push({ de: l.de, texto: l.texto.trim(), ts: agora });
  m.hist = m.hist.slice(-MAX_HIST);
  if (r.tipo === 'sugestoes') m.sugestao = r.opcoes.map((o) => o.texto);
  else if (r.tipo === 'esperar' && r.opcoes.length) m.sugestao = [r.opcoes[0].texto];
}

async function responder(wa, u, r, zap) {
  if (r.tipo === 'mensagem') {
    await zap.enviarTexto(wa, r.texto || 'Me conta um pouco mais?');
    return;
  }
  const cabeca = [];
  if (r.termometro) cabeca.push(`🌡️ *${r.termometro}*${r.sinais ? ` (${r.sinais})` : ''}`);
  if (r.agora) cabeca.push(`🎯 *Agora:* ${r.agora}`);

  if (r.tipo === 'esperar') {
    cabeca.push('', `⏳ ${r.texto || 'Agora é esperar.'}`);
    if (r.quando) cabeca.push(`⏱️ *Quando:* ${r.quando}`);
    if (r.nao_mande) cabeca.push(`🚫 *Não mande:* ${r.nao_mande}`);
    if (r.opcoes.length) cabeca.push('', 'Quando chegar a hora, a mensagem é esta aqui embaixo. Copia e cola, não encaminha.');
    await zap.enviarTexto(wa, cabeca.join('\n'));
    if (r.opcoes.length) {
      await zap.enviarTexto(wa, r.opcoes[0].texto);
      await zap.enviarBotoes(wa, 'Me avisa quando mandar:', [{ id: 'mandei_0', titulo: 'Mandei' }]);
    }
    return;
  }

  // Sugestões: cabeçalho, uma mensagem por opção (só o texto, para copiar fácil) e os botões no fim.
  cabeca.push('', 'Segura em cima da que gostar → *Copiar* → cola na conversa com ela. Não encaminha.');
  await zap.enviarTexto(wa, cabeca.join('\n'));
  for (const o of r.opcoes) await zap.enviarTexto(wa, o.texto);
  const pe = [];
  if (r.quando) pe.push(`⏱️ *Quando mandar:* ${r.quando}`);
  if (r.nao_mande) pe.push(`🚫 *Não mande:* ${r.nao_mande}`);
  pe.push('', 'Qual você mandou?');
  await zap.enviarBotoes(wa, pe.join('\n'), BOTOES.slice(0, r.opcoes.length));
}
