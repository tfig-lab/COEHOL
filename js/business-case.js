/* Business Case do COE: capítulo próprio, logo depois do Estudo de viabilidade, com duas páginas (visão geral e cálculos).
   Linhas de retorno: a principal é o acerto da umidade de expedição para o alvo (14% soja e milho; 13% sorgo e trigo).
   Base de volumes: expedição e água de jan a nov/2026, corrigidas em +3% para fechar o ano (dados do time, 07/12/2026).
   Investimento: só o de Avaré (investimento + contingência do cenário, sem a equipe do COE), R$ 5,9 mi na faixa média (mínima e máxima pela variação baixa/alta do estudo),
   distribuído em 2027–2029 pelo cronograma de desembolso do estudo; sem OPEX recorrente.
   Taxa de desconto: WACC de 12,5% informado pelo time em 07/12/2026.
   Roda antes do script do painel: acrescenta o capítulo à #estrutura e cria as duas páginas. */
(function () {
  'use strict';
  const est = document.getElementById('estrutura');
  if (!est) return;
  let E;
  try { E = JSON.parse(est.textContent); } catch (e) { return; }
  if (E.some(e => e.id === 'business-case')) return;

  /* entra no capítulo de investimento: o que tem a visão geral das linhas de investimento (data-ln="geral"); sem ele, Viabilidade */
  const refLn = document.querySelector('[data-ln="geral"]');
  const artRef = refLn && refLn.closest('[id^="p-"]');
  let iv = artRef ? E.findIndex(e => e.paginas.some(p => artRef.id === 'p-' + e.id + '-' + p.id)) : -1;
  if (iv < 0) iv = E.findIndex(e => e.id === 'viabilidade');
  if (iv < 0) return;
  const CAP = E[iv];
  /* a página de investimento das 7 unidades sai do material: o Business Case trata só de Avaré */
  CAP.paginas = CAP.paginas.filter(p => {
    const sete = p.id === 'o-que-o-coe-precisa' || /7 unidades/i.test(p.titulo || '');
    if (sete) { const el = document.getElementById('p-' + CAP.id + '-' + p.id); if (el) el.remove(); }
    return !sete;
  });
  if (CAP.paginas.some(p => p.id === 'business-case')) return;
  const comGrupo = CAP.paginas.some(p => p.grupo);
  const PAG = [
    { id: 'business-case', titulo: 'Business Case · visão geral' },
    { id: 'business-case-calculos', titulo: 'Business Case · cálculos' },
  ].map(p => (comGrupo ? Object.assign(p, { grupo: 'Business Case' }) : p));
  const ult = document.getElementById('p-' + CAP.id + '-' + CAP.paginas[CAP.paginas.length - 1].id);
  CAP.paginas.push(...PAG);
  est.textContent = JSON.stringify(E);
  const HASH = '#' + CAP.id + '/';

  /* páginas: entram no fim do capítulo de investimento */
  let ancora = ult;
  const ART = PAG.map(p => {
    const a = document.createElement('article');
    a.className = 'page bc-pag';
    a.id = 'p-' + CAP.id + '-' + p.id;
    a.hidden = true;
    a.innerHTML = '<div class="wrap wide"></div>';
    if (ancora) ancora.after(a);
    else (document.getElementById('conteudo') || document.querySelector('main') || document.body).append(a);
    ancora = a;
    return a;
  });

  /* ---------- premissas ---------- */
  const V = window.VIAB || {};
  const FL = V.fluxo || {};
  const CN = V.cenarios || {
    nomes: ['Mínimo', 'Recomendado', 'Completo'], invest: [2374829.1, 4937977.8, 6213688.2],
    conting: [474965.82, 987595.56, 1553422.05], opex: [1455692.4, 1979492.4, 2001092.4],
    direto: [6922806.3, 9950355.0, 11226065.4], baixa: [4623257.7, 6304359.6, 7082229.6], alta: [10564981.218, 16025940.018, 18237488.418],
  };
  const SER = (V.desembolso && V.desembolso.serie) || {};
  /* investimento de Avaré: faixa média = investimento + contingência do estudo (R$ 5,9 mi); mínima e máxima pela
     mesma variação da faixa baixa/alta do estudo sobre o custo direto. Desembolso em 2027–2029 proporcional ao cronograma trimestral do estudo. */
  const kR = Math.max(0, CN.nomes.indexOf('Recomendado'));
  const qR = SER[CN.nomes[kR]];
  const anosQ = qR && qR.length >= 12 ? [0, 1, 2].map(a => qR.slice(a * 4, a * 4 + 4).reduce((t, x) => t + x, 0)) : [0.435, 0.378, 0.187];
  /* investimento de Avaré: vem da página Investimento Avaré (blocos Integradora, Câmeras, Novas medições e Gestão), com a faixa e os anos dela */
  const AV = window.COE_AVARE;
  const PARTES = AV ? AV.anos.map(x => x / AV.total) : anosQ.map(x => x / anosQ.reduce((t, y) => t + y, 0));
  const BASE = AV ? AV.total : CN.invest[kR] + CN.conting[kR];
  const temFaixa = CN.baixa && CN.alta && CN.direto && CN.direto[kR];
  const FX = AV ? { 'Mínima': AV.baixo / AV.total, 'Média': 1, 'Máxima': AV.alto / AV.total } : { 'Mínima': temFaixa ? CN.baixa[kR] / CN.direto[kR] : 0.634, 'Média': 1, 'Máxima': temFaixa ? CN.alta[kR] / CN.direto[kR] : 1.611 };
  const ANOS_INV = () => ANO0 + '–' + (ANO0 + PARTES.length - 1);
  const CUSTOS = Object.fromEntries(Object.entries(FX).map(([n, f]) => [n, { inv: BASE * f, fator: f, partes: PARTES, opex: CN.opex[kR] }]));
  const faixa = c => 'faixa ' + (c || st.cen).toLowerCase();
  /* captura do ganho por ano (último valor vale para os anos seguintes); editável nas páginas */
  const RAMPA0 = [0.2, 0.6, 0.9, 0.95];
  const CENS = Object.keys(CUSTOS);
  const WACC = 0.125;
  const CORR = 1.03;
  const ANO0 = 2027;
  const CULT = [
    { nome: 'Soja', exp: 122411, agua: 16273, alvo: 0.14, preco: 2332.29 },
    { nome: 'Milho', exp: 25387, agua: 3415, alvo: 0.14, preco: 1045.71 },
    { nome: 'Sorgo', exp: 10766, agua: 1383, alvo: 0.13, preco: 993.42 },
    { nome: 'Trigo', exp: 11104, agua: 1437, alvo: 0.13, preco: 1359.42 },
  ];
  /* "Outros" (1.129 t; água informada de 2 t, umidade de 0,18%) fica fora do cálculo por premissa */
  const PREM_OUTROS = 'A linha "Outros" (1.129 t expedidas) ficou fora do cálculo: a água informada (2 t) daria umidade de 0,18%, incompatível com grão expedido.';
  const st = { cen: 'Média', hz: 10, opex: false, rampa: RAMPA0.slice(), lin: { umid: true, cav: true, ene: true } };
  /* linhas de retorno: cada uma entra ou sai do cálculo pela caixa de seleção; cavaco e energia com premissas editáveis, a validar com o time */
  const LIN = [
    { k: 'umid', nome: 'Acerto da umidade de expedição', area: 'Linha principal', sit: 'Quantificada', ok: true,
      como: 'Expedir cada grão exatamente na umidade-alvo (14% para soja e milho; 13% para sorgo e trigo). Hoje a carga sai mais seca que o alvo: a água que falta é peso que deixa de ser vendido.' },
    { k: 'cav', nome: 'Economia de cavaco', area: 'Secagem', sit: 'Premissa a validar',
      como: 'Menos cavaco queimado nas fornalhas: secar só até o alvo, sem secar além do necessário, e controlar depressão e temperatura da fornalha pelo COE.' },
    { k: 'ene', nome: 'Economia de energia elétrica', area: 'Energia', sit: 'Premissa a validar',
      como: 'Menor consumo por tonelada e menos uso em horário de ponta (aeração, secadores e transporte), com demanda e fator de potência acompanhados pelo COE.' },
  ];
  const PR = { cav: { cons: 4300, preco: 200, red: 0.08 }, ene: { cons: 2500, tarifa: 0.6, red: 0.05 } };

  /* ---------- cálculos ---------- */
  const umid = c => {
    const v = c.exp * CORR, w = c.agua * CORR, u = w / v, ms = v - w, vt = ms / (1 - c.alvo), dt = vt - v;
    return Object.assign({}, c, { v, w, u, ms, vt, dt, ganho: dt * c.preco, conta: true });
  };
  const tabU = () => CULT.map(umid);
  const ganhoUmid = () => tabU().filter(x => x.conta).reduce((t, x) => t + x.ganho, 0);
  const ganhoCav = () => PR.cav.cons * PR.cav.preco * PR.cav.red;
  const ganhoEne = () => PR.ene.cons * 1000 * PR.ene.tarifa * PR.ene.red;
  const ganhoLin = k => (k === 'umid' ? ganhoUmid() : k === 'cav' ? ganhoCav() : ganhoEne());
  const ativas = () => LIN.filter(l => st.lin[l.k]);
  const ganhoTot = () => ativas().reduce((t, l) => t + ganhoLin(l.k), 0);

  function tir(f) {
    const vpl = r => f.reduce((t, x, i) => t + x / Math.pow(1 + r, i + 1), 0);
    let lo = -0.99, hi = 10;
    if (vpl(lo) * vpl(hi) > 0) return null;
    for (let k = 0; k < 200; k++) {
      const m = (lo + hi) / 2;
      if (vpl(lo) * vpl(m) <= 0) hi = m; else lo = m;
    }
    return (lo + hi) / 2;
  }
  function fluxo(cen, hz, ben) {
    const cs = CUSTOS[cen], anos = [];
    let ac = 0, acd = 0;
    for (let i = 0; i < hz; i++) {
      const inv = i < cs.partes.length ? cs.inv * cs.partes[i] : 0, op = st.opex && i >= cs.partes.length ? cs.opex : 0, custo = inv + op, r = st.rampa[Math.min(i, st.rampa.length - 1)], b = ben * r, liq = b - custo;
      const fd = 1 / Math.pow(1 + WACC, i + 1), d = liq * fd;
      ac += liq; acd += d;
      const bl = Object.fromEntries(ativas().map(l => [l.k, ganhoLin(l.k) * r]));
      anos.push({ i, ano: ANO0 + i, custo, inv, op, impl: i < cs.partes.length, r, b, bl, liq, fd, d, ac, acd });
    }
    const pb = (k, x) => {
      let ant = 0;
      for (const a of anos) { if (ant < 0 && a[k] >= 0) return a.i + (-ant) / a[x]; ant = a[k]; }
      return null;
    };
    return {
      anos, vpl: acd, tir: tir(anos.map(a => a.liq)), pbs: pb('ac', 'liq'), pbd: pb('acd', 'd'),
      impl: cs.inv, partes: cs.partes, opex: cs.opex,
    };
  }

  /* ---------- formatos ---------- */
  const nf = (v, d) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const sinal = v => (v < 0 ? '−' : '');
  const mi = (v, d) => sinal(v) + 'R$ ' + nf(Math.abs(v) / 1e6, d == null ? 2 : d) + ' mi';
  const mil = v => sinal(v) + nf(Math.abs(v) / 1e3);
  const pc = (v, d) => (v == null ? '–' : sinal(v) + nf(Math.abs(v) * 100, d == null ? 1 : d) + '%');
  const anos = v => (v == null ? 'não se paga' : nf(v, 1) + ' anos');
  const quando = v => (v == null ? 'fora do horizonte de ' + st.hz + ' anos' : 'em ' + mesAno(v));
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mesAno = v => { const m = Math.min(11, Math.floor((v % 1) * 12)); return MESES[m] + '/' + (ANO0 + Math.floor(v)); };
  const rampaTxt = () => st.rampa.map((r, i) => pc(r, 0) + (i === st.rampa.length - 1 ? ' a partir de ' : ' em ') + (ANO0 + i)).join(', ');
  const dir = v => '<span class="dir">' + v + '</span>';
  const tabela = (cab, linhas, cls) => '<div class="tbl"><table class="ln-tab bc-tab ' + (cls || '') + '"><thead><tr>' + cab.map(c => '<th>' + c + '</th>').join('') +
    '</tr></thead><tbody>' + linhas.map(l => '<tr' + (l.cls ? ' class="' + l.cls + '"' : '') + '>' + (l.cel || l).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

  /* ---------- peças comuns ---------- */
  const controles = () => '<div class="bc-ctrl">' +
    '<div><small>Faixa de investimento</small><div class="seg-c" role="group" aria-label="Faixa de investimento">' + CENS.map(c =>
      '<button type="button" data-bc-cen="' + c + '" aria-pressed="' + (c === st.cen) + '">' + c + ' <small>' + mi(CUSTOS[c].inv, 1) + '</small></button>').join('') + '</div></div>' +
    '<div><small>Horizonte</small><div class="seg-c" role="group" aria-label="Horizonte">' + [5, 10].map(h =>
      '<button type="button" data-bc-hz="' + h + '" aria-pressed="' + (h === st.hz) + '">' + h + ' anos</button>').join('') + '</div></div>' +
    '<div><small>Taxa de desconto</small><span class="bc-fixo">WACC ' + pc(WACC) + ' a.a.</span></div>' +
    '<div><small>Captura do ganho (editável)</small><div class="bc-rampa">' + st.rampa.map((r, i) => {
      const ano = (ANO0 + i) + (i === st.rampa.length - 1 ? '+' : '');
      return '<label><span>' + ano + '</span><input type="number" min="0" max="100" step="5" inputmode="decimal" data-bc-rampa="' + i + '" value="' + Math.round(r * 100) + '" aria-label="Captura do ganho em ' + ano + ', em %"><em>%</em></label>';
    }).join('') + '</div></div></div>';

  function grafico(f) {
    const L = 960, A = 340, ml = 64, mr = 16, mt = 18, mb = 34, n = f.anos.length;
    const vals = f.anos.flatMap(a => [a.b, a.custo, a.ac]).concat([0]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
    const y = v => mt + (hi - v) / (hi - lo) * (A - mt - mb);
    const bw = (L - ml - mr) / n, x = i => ml + bw * i + bw / 2;
    const passo = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4)));
    const tick = [1, 2, 2.5, 5, 10].map(k => k * passo).find(s => (hi - lo) / s <= 6) || passo * 10;
    let grade = '';
    for (let t = Math.ceil(lo / tick) * tick; t <= hi; t += tick) {
      grade += '<line class="grade" x1="' + ml + '" x2="' + (L - mr) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' +
        '<text class="eixo-t" x="' + (ml - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + nf(t / 1e6, 1) + '</text>';
    }
    const w = Math.min(bw * 0.34, 34);
    const barra = (cls, x0, v, tit) => !v ? '' :
      '<rect class="' + cls + '" x="' + x0 + '" y="' + y(v) + '" width="' + w + '" height="' + Math.max(y(0) - y(v), 1) + '" rx="3"><title>' + tit + '</title></rect>' +
      '<text class="eixo-t bc-rot" x="' + (x0 + w / 2) + '" y="' + (y(v) - 5) + '" text-anchor="middle">' + nf(v / 1e6, 1) + '</text>';
    const pilha = (x0, a) => { if (!a.b) return ''; let acc = 0;
      return ativas().map(l => { const v = a.bl[l.k] || 0; if (!v) return ''; const y1 = y(acc + v), y0 = y(acc); acc += v;
        return '<rect class="bc-bar-' + l.k + '" x="' + x0 + '" y="' + y1 + '" width="' + w + '" height="' + Math.max(y0 - y1, 1) + '"><title>' + a.ano + ': ' + l.nome.toLowerCase() + ' ' + mi(v) + '</title></rect>'; }).join('') +
        '<text class="eixo-t bc-rot" x="' + (x0 + w / 2) + '" y="' + (y(a.b) - 5) + '" text-anchor="middle">' + nf(a.b / 1e6, 1) + '</text>'; };
    const barras = f.anos.map(a =>
      pilha(x(a.i) - w - 2, a) +
      barra(a.impl ? 'bc-bar-i' : 'bc-bar-o', x(a.i) + 2, a.custo, a.ano + ': ' + (a.impl ? 'investimento (implantação)' : 'OPEX') + ' ' + mi(a.custo)) +
      '<text class="eixo-t" x="' + x(a.i) + '" y="' + (A - 12) + '" text-anchor="middle">' + a.ano + '</text>').join('');
    const linha = '<polyline class="linha" points="' + f.anos.map(a => x(a.i) + ',' + y(a.ac)).join(' ') + '"/>' +
      f.anos.map(a => '<circle class="ponto" cx="' + x(a.i) + '" cy="' + y(a.ac) + '" r="4"><title>' + a.ano + ': saldo acumulado ' + mi(a.ac) + '</title></circle>').join('');
    return '<div class="vb-leg">' + ativas().map(l => '<span><i class="o-ponto bc-' + l.k + '"></i>' + l.nome + '</span>').join('') + '<span><i class="o-ponto bc-i"></i>Investimento (implantação, ' + ANOS_INV() + ')</span>' + (st.opex ? '<span><i class="o-ponto bc-o"></i>OPEX (a partir de ' + (ANO0 + 3) + ')</span>' : '') + '<span><i class="o-ponto bc-l"></i>Saldo acumulado (ganho − investimento' + (st.opex ? ' − OPEX' : '') + ')</span><span>R$ milhões</span></div>' +
      '<div class="bc-graf"><svg viewBox="0 0 ' + L + ' ' + A + '" role="img" aria-label="Ganho e investimento por ano, com saldo acumulado, ' + faixa() + ' de investimento">' +
      grade + '<line class="zero" x1="' + ml + '" x2="' + (L - mr) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>' + barras + linha + '</svg></div>';
  }

  const premCE = () => 'Cavaco: ' + nf(PR.cav.cons) + ' t/ano a R$ ' + nf(PR.cav.preco, 2) + '/t, com redução de ' + pc(PR.cav.red, 0) + '; energia elétrica: ' + nf(PR.ene.cons) + ' MWh/ano a R$ ' + nf(PR.ene.tarifa, 2) + '/kWh, com redução de ' + pc(PR.ene.red, 0) + ' (premissas a validar com o time, editáveis nos cálculos).';
  const campo = (id, val, rot, un, passo) => '<label class="bc-campo"><span>' + rot + '</span><input type="number" min="0" step="' + passo + '" inputmode="decimal" data-bc-pr="' + id + '" value="' + val + '" aria-label="' + rot + '"><em>' + un + '</em></label>';

  /* ---------- página 1: visão geral ---------- */
  function geral() {
    const g = ganhoTot(), f = fluxo(st.cen, st.hz, g);
    const k = (rot, val, txt, cls) => '<div class="' + (cls || '') + '"><small>' + rot + '</small><b>' + val + '</b><span>' + txt + '</span></div>';
    const linhasRet = LIN.map((l, i) => ({ cls: st.lin[l.k] ? '' : 'bc-fora', cel: [
      '<label class="bc-chk"><input type="checkbox" data-bc-lin="' + l.k + '"' + (st.lin[l.k] ? ' checked' : '') + ' aria-label="Incluir ' + l.nome.toLowerCase() + ' no cálculo"><span><b>' + (i + 1) + '. ' + l.nome + '</b><small class="ln-id">' + l.area + '</small></span></label>',
      l.como, '<span class="bc-sit' + (l.ok ? ' ok' : ' pre') + '">' + l.sit + '</span>', dir('<b>' + mi(ganhoLin(l.k)) + '</b>')] }));
    linhasRet.push({ cls: 'bc-tot', cel: ['<b>Total das linhas ativas</b>', ativas().length ? ativas().map(l => l.nome).join(', ') : 'Nenhuma linha ativa', '', dir('<b>' + mi(g) + '</b>')] });
    ART[0].firstChild.innerHTML =
      '<h2>Business Case: quanto o COE devolve e em quanto tempo</h2>' +
      '<p class="intro">Retorno do investimento do COE de Avaré pelas linhas de retorno: acerto da umidade de expedição, economia de cavaco e economia de energia elétrica. Marque ou desmarque cada linha para ver o retorno com ou sem ela. Com as linhas ativas, o COE ' +
      (f.vpl >= 0 ? 'paga o investimento de Avaré (' + faixa() + ', ' + mi(f.impl) + ') em ' + st.hz + ' anos.' : 'não paga o investimento de Avaré (' + faixa() + ', ' + mi(f.impl) + ') em ' + st.hz + ' anos.') + '</p>' +
      controles() +
      '<div class="bc-kpis">' +
      k('VPL a ' + pc(WACC) + ' a.a.', mi(f.vpl), st.hz + ' anos, ' + ANO0 + ' a ' + (ANO0 + st.hz - 1), f.vpl >= 0 ? 'pos' : 'neg') +
      k('TIR', pc(f.tir), f.tir == null ? 'sem troca de sinal no fluxo' : (f.tir >= WACC ? 'acima' : 'abaixo') + ' do WACC de ' + pc(WACC), f.tir != null && f.tir >= WACC ? 'pos' : 'neg') +
      k('Payback simples', anos(f.pbs), quando(f.pbs), f.pbs == null ? 'neg' : '') +
      k('Payback descontado', anos(f.pbd), quando(f.pbd), f.pbd == null ? 'neg' : '') +
      k('Ganho potencial das linhas ativas', mi(g), 'por ano com 100% de captura; com ' + pc(st.rampa[st.rampa.length - 1], 0) + ' a partir de ' + (ANO0 + st.rampa.length - 1) + ', ' + mi(g * st.rampa[st.rampa.length - 1]) + '/ano') +
      k('Investimento em Avaré', mi(f.impl), 'página Investimento Avaré, em ' + ANOS_INV() + ' ('  + f.partes.map(x => nf(x * 100)).join('/') + '%)') +
      '</div>' +
      '<section class="sec"><h3>Linhas de retorno</h3><p class="vb-apoio">Cada linha é uma fonte de ganho que o COE torna possível. A caixa ao lado do nome coloca ou tira a linha do cálculo; o valor de cada uma aparece mesmo quando está fora. As premissas de cavaco e energia ficam em <a href="' + HASH + 'business-case-calculos">Business Case · cálculos</a>, editáveis.</p>' +
      tabela(['Linha', 'Como gera valor', 'Situação', dir('R$/ano potencial')], linhasRet, 'bc-lin') +
      '<p class="vb-alerta"><b>Ainda fora do cálculo.</b> Manutenção (menos paradas e corretivas) também deve trazer ganho, mas ainda não tem baseline para entrar.</p></section>' +
      '<section class="sec"><h3>Ganho e investimento por ano, ' + faixa() + ' de investimento</h3><p class="vb-apoio">O ganho das linhas ativas, empilhado por linha, contra o investimento de Avaré' + (st.opex ? ' e o OPEX recorrente' : '') + ', ano a ano; a linha é o saldo acumulado, que cruza o zero no payback. O detalhe de cada número está em <a href="' + HASH + 'business-case-calculos">Business Case · cálculos</a>.</p>' +
      grafico(f) + '</section>' +
      '<p class="vb-alerta"><b>Premissas.</b> Volumes de expedição e de água de jan a nov/2026 corrigidos em +3% para fechar o ano. ' + PREM_OUTROS + ' Preços de R$ 2.332,29/t (soja), R$ 1.045,71/t (milho), R$ 993,42/t (sorgo) e R$ 1.359,42/t (trigo), valores unitários do orçamento 2027 do setor de Commodities (arquivo COMMODITIES_ORÇAMENTO 2027 - v3 23.11.2026.xlsx); ' + premCE() + ' Volume e preço constantes no horizonte; captura do ganho de ' + rampaTxt() + ' (editável no topo da página)' +
      '; investimento só de Avaré, o mesmo da página Investimento Avaré: faixa média de ' + mi(BASE) + ' (integradora, câmeras, novas medições e gestão); faixas mínima (' + mi(CUSTOS['Mínima'].inv) + ') e máxima (' + mi(CUSTOS['Máxima'].inv) + ') pela faixa da mesma página (' + pc(FX['Mínima'] - 1, 0) + ' e +' + pc(FX['Máxima'] - 1, 0) + '), distribuído por ano como lá; WACC de 12,5% a.a., informado pelo time em 07/12/2026 (responde à pendência P19). Valores sem impostos e sem inflação.</p>';
  }

  /* ---------- página 2: cálculos ---------- */
  function calculos() {
    const U = tabU(), g = ganhoTot(), f = fluxo(st.cen, st.hz, g), A = ativas();
    const soma = k => U.filter(x => x.conta).reduce((t, x) => t + x[k], 0);
    const lu = U.map(x => ({ cls: x.conta ? '' : 'bc-fora', cel: [
      '<b>' + x.nome + '</b>',
      dir(nf(x.exp)), dir(nf(x.v)), dir(nf(x.w)), dir(pc(x.u, 2)), dir(pc(x.alvo, 0)), dir(nf(x.ms)), dir(nf(x.vt)), dir('<b>' + nf(x.dt, 1) + '</b>'), dir(nf(x.preco, 2)), dir('<b>' + nf(x.ganho) + '</b>')] }));
    const tv = soma('v'), tw = soma('w');
    lu.push({ cls: 'bc-tot', cel: ['<b>Total</b>', dir(nf(soma('exp'))), dir(nf(tv)), dir(nf(tw)), dir(pc(tw / tv, 2)), '', dir(nf(soma('ms'))), dir(nf(soma('vt'))), dir(nf(soma('dt'), 1)), '', dir(nf(g))] });
    const lf = f.anos.map(a => [
      '<b>' + a.ano + '</b><small class="ln-id">' + (a.impl ? 'investimento' : 'operação') + '</small>',
      dir(a.inv ? mil(-a.inv) : '–'), dir(nf(a.r * 100) + '%')].concat(A.map(l => dir(mil(a.bl[l.k] || 0))), [dir(mil(a.b)), dir('<b>' + mil(a.liq) + '</b>'), dir(mil(a.ac)), dir(nf(a.fd, 4)), dir(mil(a.d)), dir(mil(a.acd))]));
    lf.push({ cls: 'bc-tot', cel: ['<b>Total</b>', dir(mil(-f.anos.reduce((t, a) => t + a.inv, 0))), ''].concat(A.map(l => dir(mil(f.anos.reduce((t, a) => t + (a.bl[l.k] || 0), 0)))),
      [dir(mil(f.anos.reduce((t, a) => t + a.b, 0))), dir('<b>' + mil(f.anos[f.anos.length - 1].ac) + '</b>'), '', '', dir('<b>' + mil(f.vpl) + '</b>'), '']) });
    const NOMEC = { umid: 'Umidade', cav: 'Cavaco', ene: 'Energia' };
    const fora = k => (st.lin[k] ? '' : ' <span class="bc-sit">fora do cálculo</span>');
    const sens = [];
    CENS.forEach(c => [5, 10].forEach(h => {
      const s = fluxo(c, h, g);
      sens.push({ cls: c === st.cen && h === st.hz ? 'bc-atual' : '', cel: ['<b>' + c + '</b> <small class="ln-id">' + mi(CUSTOS[c].inv) + '</small>', h + ' anos', dir(mi(s.vpl)), dir(pc(s.tir)), dir(anos(s.pbs)), dir(anos(s.pbd))] });
    }));
    ART[1].firstChild.innerHTML =
      '<h2>Business Case: memória de cálculo</h2>' +
      '<p class="intro">Como cada número da visão geral foi obtido: o ganho com a umidade por cultura, o fluxo de caixa ano a ano e os indicadores. As escolhas abaixo valem para as duas páginas.</p>' +
      controles() +
      '<section class="sec"><h3>1. Acerto da umidade para o alvo</h3>' +
      '<p class="vb-apoio">A umidade atual é a água da expedição dividida pelo volume expedido. Mantida a matéria seca, o volume que seria expedido no alvo é a matéria seca dividida por (1 − alvo); a diferença para o volume atual é o peso a mais vendido, valorizado ao preço de cada cultura. Os preços unitários vêm do orçamento 2027 do setor de Commodities (arquivo COMMODITIES_ORÇAMENTO 2027 - v3 23.11.2026.xlsx).</p>' +
      '<div class="calc">Volume do ano     = expedição jan–nov × 1,03\nÁgua do ano       = água jan–nov × 1,03\nUmidade atual     = água ÷ volume\nMatéria seca      = volume − água\nVolume no alvo    = matéria seca ÷ (1 − alvo)      alvo: 14% soja e milho; 13% sorgo e trigo\nGanho (t)         = volume no alvo − volume\nGanho (R$/ano)    = ganho (t) × preço (R$/t)</div>' +
      tabela(['Cultura', dir('Expedição jan–nov (t)'), dir('Volume do ano (t)'), dir('Água (t)'), dir('Umidade atual'), dir('Alvo'), dir('Matéria seca (t)'), dir('Volume no alvo (t)'), dir('Ganho (t)'), dir('Preço (R$/t)'), dir('Ganho (R$/ano)')], lu) +
      '<p class="vb-alerta"><b>Premissa.</b> ' + PREM_OUTROS + ' Se a água dessa linha for confirmada, ela entra com o mesmo método das demais culturas.</p>' +
      '</section>' +
      '<section class="sec"><h3>2. Economia de cavaco' + fora('cav') + '</h3>' +
      '<p class="vb-apoio">Com a umidade de saída controlada e a fornalha acompanhada pelo COE, o secador deixa de secar além do alvo e queima menos cavaco. Premissas a validar com o time; os campos abaixo são editáveis.</p>' +
      '<div class="bc-campos">' + campo('cav.cons', PR.cav.cons, 'Consumo de cavaco', 't/ano', 100) + campo('cav.preco', PR.cav.preco, 'Preço do cavaco', 'R$/t', 5) + campo('cav.red', Math.round(PR.cav.red * 100), 'Redução esperada', '%', 1) + '</div>' +
      '<div class="calc">Ganho (R$/ano) = consumo (t/ano) × preço (R$/t) × redução\n               = ' + nf(PR.cav.cons) + ' × ' + nf(PR.cav.preco, 2) + ' × ' + pc(PR.cav.red, 0) + '  =  ' + mi(ganhoCav()) + '</div></section>' +
      '<section class="sec"><h3>3. Economia de energia elétrica' + fora('ene') + '</h3>' +
      '<p class="vb-apoio">Com aeração, secadores e transporte acompanhados pelo COE, cai o consumo por tonelada e o uso em horário de ponta. Premissas a validar com o time; os campos abaixo são editáveis.</p>' +
      '<div class="bc-campos">' + campo('ene.cons', PR.ene.cons, 'Consumo de energia', 'MWh/ano', 100) + campo('ene.tarifa', PR.ene.tarifa, 'Tarifa média', 'R$/kWh', 0.01) + campo('ene.red', Math.round(PR.ene.red * 100), 'Redução esperada', '%', 1) + '</div>' +
      '<div class="calc">Ganho (R$/ano) = consumo (MWh/ano) × 1.000 × tarifa (R$/kWh) × redução\n               = ' + nf(PR.ene.cons) + ' × 1.000 × ' + nf(PR.ene.tarifa, 2) + ' × ' + pc(PR.ene.red, 0) + '  =  ' + mi(ganhoEne()) + '</div></section>' +
      '<section class="sec"><h3>4. Fluxo de caixa anual, ' + faixa() + ' de investimento, em R$ mil</h3>' +
      '<p class="vb-apoio">Investimento de Avaré na ' + faixa() + ' (' + mi(f.impl) + '; a média é o total da página Investimento Avaré) distribuído em ' + ANOS_INV() + ' como naquela página (' + f.partes.map(x => nf(x * 100)).join('/') + '%). Ganho de cada linha ativa = ganho anual da linha × captura do ano. Fluxos no fim de cada ano.</p>' +
      tabela(['Ano', dir('Investimento'), dir('Captura')].concat(A.map(l => dir('Ganho ' + NOMEC[l.k].toLowerCase())), [dir('Ganho total'), dir('Fluxo líquido'), dir('Acumulado'), dir('Fator 1/(1+WACC)ⁿ'), dir('Fluxo descontado'), dir('Acumulado descontado')]), lf, 'ln-num') + '</section>' +
      '<section class="sec"><h3>5. Indicadores</h3>' +
      '<div class="calc">VPL                = Σ fluxo líquidoₙ ÷ (1 + ' + nf(WACC, 3) + ')ⁿ, n = 1 a ' + st.hz + '  =  ' + mi(f.vpl) +
      '\nTIR                = taxa que zera o VPL  =  ' + pc(f.tir) +
      '\nPayback simples    = ano em que o acumulado vira positivo, com interpolação no ano  =  ' + anos(f.pbs) + (f.pbs == null ? '' : ' (' + mesAno(f.pbs) + ')') +
      '\nPayback descontado = idem com o acumulado descontado  =  ' + anos(f.pbd) + (f.pbd == null ? '' : ' (' + mesAno(f.pbd) + ')') + '</div></section>' +
      '<section class="sec"><h3>6. Sensibilidade por faixa de investimento e horizonte</h3><p class="vb-apoio">Mesmo ganho das linhas ativas (' + mi(g) + '/ano) e WACC de ' + pc(WACC) + '. A linha marcada é a escolha atual.</p>' +
      tabela(['Faixa de investimento', 'Horizonte', dir('VPL'), dir('TIR'), dir('Payback simples'), dir('Payback descontado')], sens) + '</section>';
  }

  function desenhar() { geral(); calculos(); }

  const css = document.createElement('style');
  css.dataset.source = 'business-case';
  css.textContent = '.bc-ctrl{display:flex;flex-wrap:wrap;gap:10px 28px;align-items:flex-end}' +
    '.bc-ctrl > div{display:grid;gap:6px}.bc-ctrl .seg-c{margin:0}.bc-ctrl small{color:var(--dim);font-size:12.5px;font-weight:600}' +
    '.bc-rampa{display:flex;flex-wrap:wrap;gap:6px}.bc-rampa label{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);font-size:13px}' +
    '.bc-rampa span{color:var(--dim);font-weight:600}.bc-rampa em{font-style:normal;color:var(--dim)}' +
    '.bc-rampa input{width:3.6em;padding:3px 4px;border:1px solid var(--line);border-radius:8px!important;background:var(--surface);color:var(--fg);font:inherit;font-weight:700;text-align:right}' +
    '.bc-fixo{display:inline-block;padding:6px 13px;border:1px solid var(--line);border-radius:999px;background:var(--soft);font-size:13.5px;font-weight:600}' +
    '.bc-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}' +
    '.bc-kpis > div{display:grid;gap:2px;align-content:start;padding:16px 18px;border:1px solid var(--line);border-top:3px solid var(--accent);border-radius:12px;background:var(--surface)}' +
    '.bc-kpis small{color:var(--dim);font-size:13px;font-weight:600}' +
    '.bc-kpis b{font-size:clamp(24px,2.4vw,32px);font-weight:700;letter-spacing:-.02em;line-height:1.15;font-variant-numeric:tabular-nums}' +
    '.bc-kpis span{color:var(--dim);font-size:13px;line-height:1.35}' +
    '.bc-kpis .pos{border-top-color:var(--ok)}.bc-kpis .pos b{color:var(--ok)}.bc-kpis .neg{border-top-color:var(--crit)}.bc-kpis .neg b{color:var(--crit)}' +
    '.bc-sit{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--soft);color:var(--texto-2);font-size:12.5px;font-weight:600;white-space:nowrap}' +
    '.bc-sit.ok{background:var(--ok-soft);color:var(--ok)}' +
    '.bc-tab td:nth-child(2){white-space:normal}.bc-tab td,.bc-tab th{vertical-align:middle}' +
    '.bc-tab tr.bc-tot td{border-top:2px solid var(--line);background:var(--soft)}' +
    '.bc-tab tr.bc-fora td{opacity:.45}.bc-tab tr.bc-atual td{background:var(--accent-soft)}' +
    '.bc-graf svg{display:block;width:100%;height:auto}.bc-bar-g,.bc-bar-umid{fill:var(--ok)}.bc-bar-cav{fill:#C08A2B}.bc-bar-ene{fill:#4f7fbf}' +
    '.o-ponto.bc-umid{background:var(--ok)}.o-ponto.bc-cav{background:#C08A2B}.o-ponto.bc-ene{background:#4f7fbf}' +
    '.bc-sit.pre{background:#f6ead2;color:#8a5a0f}.bc-lin .bc-chk{align-items:flex-start}.bc-lin .bc-chk span{display:grid}.bc-lin .bc-chk input{margin-top:2px;flex:none}' +
    '.bc-campos{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px}.bc-campo{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);font-size:13px}' +
    '.bc-campo span{color:var(--dim);font-weight:600}.bc-campo em{font-style:normal;color:var(--dim)}' +
    '.bc-campo input{width:5.2em;padding:3px 4px;border:1px solid var(--line);border-radius:8px!important;background:var(--surface);color:var(--fg);font:inherit;font-weight:700;text-align:right}' +
    '.bc-graf svg{display:block;width:100%;height:auto}.bc-bar-g{fill:var(--ok)}.bc-bar-i{fill:var(--o2)}.bc-bar-o{fill:color-mix(in srgb,var(--o2) 45%,var(--surface))}' +
    '.bc-graf .bc-rot{font-size:11.5px;font-weight:600;fill:var(--texto-2)}' +
    '.o-ponto.bc-g{background:var(--ok)}.o-ponto.bc-i{background:var(--o2)}.o-ponto.bc-o{background:color-mix(in srgb,var(--o2) 45%,var(--surface))}.o-ponto.bc-l{background:var(--fg)}' +
    '.bc-graf .linha{stroke:var(--fg);stroke-width:2.5}.bc-graf .ponto{fill:var(--fg)}' +
    '.bc-chk{display:inline-flex;gap:8px;align-items:center;font-size:14.5px;font-weight:600;cursor:pointer}.bc-chk input{width:18px;height:18px;accent-color:var(--accent)}' +
    '.bc-pag .calc{overflow-x:auto}.bc-pag .vb-alerta b{color:var(--fg)}' +
    '@media(max-width:860px){.bc-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.bc-kpis{grid-template-columns:1fr}}';
  document.head.append(css);

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-bc-cen]'), h = e.target.closest('[data-bc-hz]');
    if (!c && !h) return;
    if (c) st.cen = c.dataset.bcCen;
    if (h) st.hz = +h.dataset.bcHz;
    desenhar();
    window.dispatchEvent(new Event('coe:conteudo-editado'));
  });
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-bc-lin]')) { st.lin[e.target.dataset.bcLin] = e.target.checked; desenhar(); window.dispatchEvent(new Event('coe:conteudo-editado')); return; }
    if (e.target.matches('[data-bc-pr]')) {
      const [g, c] = e.target.dataset.bcPr.split('.'), v = parseFloat(String(e.target.value).replace(',', '.'));
      if (isFinite(v) && v >= 0) PR[g][c] = c === 'red' ? Math.min(100, v) / 100 : v;
      const id = e.target.dataset.bcPr; desenhar();
      const n = document.querySelector('[data-bc-pr="' + id + '"]'); if (n) n.focus();
      return;
    }
    if (e.target.matches('[data-bc-rampa]')) {
      const i = +e.target.dataset.bcRampa, v = parseFloat(String(e.target.value).replace(',', '.'));
      if (isFinite(v)) st.rampa[i] = Math.min(100, Math.max(0, v)) / 100;
      const pag = e.target.closest('article');
      desenhar();
      const n = pag && document.querySelector('#' + pag.id + ' [data-bc-rampa="' + i + '"]'); if (n) n.focus();
      return;
    }
  });
  desenhar();
  window.COE_BC = { st, fluxo, ganhoUmid, ganhoTot, ganhoLin, PR, tabU };
})();
