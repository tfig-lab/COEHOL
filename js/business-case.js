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
    { nome: 'Soja', exp: 122411, agua: 16273, imp: 743.7, alvo: 0.14, preco: 2332.29 },
    { nome: 'Milho', exp: 25387, agua: 3415, imp: 111.7, alvo: 0.14, preco: 1045.71 },
    { nome: 'Sorgo', exp: 10766, agua: 1383, imp: 76.9, alvo: 0.13, preco: 993.42 },
    { nome: 'Trigo', exp: 11104, agua: 1437, imp: 42.1, alvo: 0.13, preco: 1359.42 },
  ];
  /* impureza: massa de impureza da expedição (expedição × % impureza, aba Export, jan–nov/2026); limite de 1% para todas as culturas (BC_UMIDADE.xlsx, aba Impureza) */
  const LIM_IMP = 0.01;
  /* captura do ganho por linha e por ano (2027 a 2036), editável. Padrão igual para as três linhas: 30% em 2027, 60% em 2028, 90% em 2029 e 2030 e 95% de 2031 em diante. */
  const CAP0 = [0.3, 0.6, 0.9, 0.9, 0.95];
  const cap10 = a => Array.from({ length: 10 }, (_, i) => a[Math.min(i, a.length - 1)]);
  const st = { cen: 'Média', hz: 10, opex: false, rampa: RAMPA0.slice(), lin: { umid: true, imp: true, cav: true, ene: true },
    cap: { umid: cap10(CAP0), imp: cap10(CAP0), cav: cap10(CAP0), ene: cap10(CAP0) } };
  /* linhas de retorno: cada uma entra ou sai do cálculo pela caixa de seleção; cavaco e energia com premissas editáveis, a validar com o time */
  const LIN = [
    { k: 'umid', nome: 'Acerto da umidade de expedição', area: 'Linha principal', sit: 'Quantificada', ok: true,
      como: 'Expedir cada grão exatamente na umidade-alvo (14% para soja e milho; 13% para sorgo e trigo). Hoje a carga sai mais seca que o alvo: a água que falta é peso que deixa de ser vendido.' },
    { k: 'imp', nome: 'Acerto da impureza de expedição', area: 'Linha principal', sit: 'Quantificada', ok: true,
      como: 'Expedir cada grão com a impureza no limite de 1%. Hoje a carga sai mais limpa que o necessário (0,57% em média): a diferença até o limite é peso que deixa de ser vendido.' },
    { k: 'cav', nome: 'Economia de cavaco', area: 'Secagem', sit: 'Premissa a validar',
      como: 'Menos cavaco queimado nas fornalhas: secar só até o alvo, sem secar além do necessário, e controlar depressão e temperatura da fornalha pelo COE.' },
    { k: 'ene', nome: 'Economia de energia elétrica', area: 'Energia', sit: 'Premissa a validar',
      como: 'Menor consumo por tonelada e menos uso em horário de ponta (aeração, secadores e transporte), com demanda e fator de potência acompanhados pelo COE.' },
  ];
  /* cavaco e energia: gasto real de Avaré (DRE, centro 41205 AV UBC) × pontos de economia vistos nas telas do videowall × nota de confiança.
     Base do cavaco: conta 3141031 (lenha), realizado jan–out/2026 (2024 e 2025 têm meses sem lançamento).
     Base da energia: conta 3144011, média de 2024, 2025 e 2026 (jan–nov anualizado). */
  const NOTA = { 'Alta': 0.7, 'Média': 0.5, 'Baixa': 0.3 };
  const PR = {
    cav: { base: 1650472, fonte: 'conta 3141031 (lenha), realizado de jan a out/2026', pontos: [
      { nome: 'Cavaco por m³ secado, secador a secador', tela: 'Cavaco', pct: 0.05, nota: 'Alta' },
      { nome: 'Grão saindo mais seco que a meta', tela: 'Temperatura e umidade', pct: 0.03, nota: 'Média' },
      { nome: 'Paradas e religamentos do secador', tela: 'Paradas e disponibilidade', pct: 0.02, nota: 'Média' },
      { nome: 'Fluxo de ar do secador', tela: 'Pressão dos secadores', pct: 0.02, nota: 'Baixa' },
      { nome: 'Estoque e umidade do cavaco no pátio', tela: 'Cavaco e Previsão do tempo', pct: 0.02, nota: 'Baixa' }] },
    ene: { base: 760000, fonte: 'conta 3144011 (energia elétrica), média de 2024, 2025 e 2026 anualizado', pontos: [
      { nome: 'Aeração só quando o grão precisa', tela: 'Silos e aeração', pct: 0.05, nota: 'Alta' },
      { nome: 'Aeração fora do horário de ponta', tela: 'Previsão do tempo', pct: 0.03, nota: 'Média' },
      { nome: 'Ventilador do secador com pouca carga', tela: 'Produtividade da secagem', pct: 0.01, nota: 'Média' },
      { nome: 'Moegas e elevadores rodando vazios', tela: 'Moegas', pct: 0.01, nota: 'Baixa' }] },
  };
  const ganhoPt = (k, p) => PR[k].base * p.pct * NOTA[p.nota];

  /* ---------- cálculos ---------- */
  const umid = c => {
    const v = c.exp * CORR, w = c.agua * CORR, u = w / v, ms = v - w, vt = ms / (1 - c.alvo), dt = vt - v;
    return Object.assign({}, c, { v, w, u, ms, vt, dt, ganho: dt * c.preco, conta: true });
  };
  const tabU = () => CULT.map(umid);
  /* mesmo racional da umidade: mantida a massa sem impureza, o volume no limite é essa massa ÷ (1 − 1%) */
  const impz = c => {
    const v = c.exp * CORR, w = c.imp * CORR, u = w / v, ms = v - w, vt = ms / (1 - LIM_IMP), dt = vt - v;
    return Object.assign({}, c, { v, w, u, ms, vt, dt, ganho: dt * c.preco, conta: true });
  };
  const tabI = () => CULT.map(impz);
  const ganhoImp = () => tabI().reduce((t, x) => t + x.ganho, 0);
  const ganhoUmid = () => tabU().filter(x => x.conta).reduce((t, x) => t + x.ganho, 0);
  const ganhoCav = () => PR.cav.pontos.reduce((t, p) => t + ganhoPt('cav', p), 0);
  const ganhoEne = () => PR.ene.pontos.reduce((t, p) => t + ganhoPt('ene', p), 0);
  const ganhoLin = k => (k === 'umid' ? ganhoUmid() : k === 'imp' ? ganhoImp() : k === 'cav' ? ganhoCav() : ganhoEne());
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
      const inv = i < cs.partes.length ? cs.inv * cs.partes[i] : 0, op = st.opex && i >= cs.partes.length ? cs.opex : 0, custo = inv + op;
      const bl = Object.fromEntries(ativas().map(l => [l.k, ganhoLin(l.k) * st.cap[l.k][Math.min(i, 9)]]));
      const b = Object.values(bl).reduce((t, v) => t + v, 0), r = ben ? b / ben : 0, liq = b - custo;
      const fd = 1 / Math.pow(1 + WACC, i + 1), d = liq * fd;
      ac += liq; acd += d;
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
  const rampaTxt = () => 'por linha e por ano, conforme a tabela de captura';
  const dir = v => '<span class="dir">' + v + '</span>';
  /* fluxo de caixa com os anos nas colunas e investimento, ganhos e resultados nas linhas */
  const fluxoTab = (nomes, lf) => {
    const cols = lf.map(r => r.cel || r);
    const forte = { 'Ganho total': 1, 'Fluxo líquido': 1, 'Acumulado descontado': 1 };
    return '<div class="tbl"><table class="ln-tab bc-tab bc-fluxo"><thead><tr><th>R$ mil</th>' + cols.map((c, i) => '<th class="' + (i === cols.length - 1 ? 'bc-ftot' : '') + '">' + c[0] + '</th>').join('') + '</tr></thead><tbody>' +
      nomes.map((n, j) => '<tr class="' + (forte[n] ? 'bc-forte' : '') + '"><td>' + n + '</td>' + cols.map((c, i) => '<td class="' + (i === cols.length - 1 ? 'bc-ftot' : '') + '">' + (c[j + 1] || '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  };
  const tabela = (cab, linhas, cls) => '<div class="tbl"><table class="ln-tab bc-tab ' + (cls || '') + '"><thead><tr>' + cab.map(c => '<th>' + c + '</th>').join('') +
    '</tr></thead><tbody>' + linhas.map(l => '<tr' + (l.cls ? ' class="' + l.cls + '"' : '') + '>' + (l.cel || l).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

  /* ---------- peças comuns ---------- */
  const controles = semCap => '<div class="bc-ctrl">' +
    '<div><small>Faixa de investimento</small><div class="seg-c" role="group" aria-label="Faixa de investimento">' + CENS.map(c =>
      '<button type="button" data-bc-cen="' + c + '" aria-pressed="' + (c === st.cen) + '">' + c + ' <small>' + mi(CUSTOS[c].inv, 1) + '</small></button>').join('') + '</div></div>' +
    '<div><small>Horizonte</small><div class="seg-c" role="group" aria-label="Horizonte">' + [5, 10].map(h =>
      '<button type="button" data-bc-hz="' + h + '" aria-pressed="' + (h === st.hz) + '">' + h + ' anos</button>').join('') + '</div></div>' +
    '<div><small>Taxa de desconto</small><span class="bc-fixo">WACC ' + pc(WACC) + ' a.a.</span></div>' +
    '</div>' + (semCap ? '' : capTab());
  const capTab = () => { const anos = Array.from({ length: st.hz }, (_, i) => ANO0 + i);
    return '<div class="bc-cap"><small>Captura do ganho por linha e por ano, em % do ganho potencial (editável)</small><div class="tbl"><table class="ln-tab bc-cap-t"><thead><tr><th>Linha</th>' +
      anos.map(a => '<th><span class="dir">' + a + '</span></th>').join('') + '</tr></thead><tbody>' +
      LIN.map(l => '<tr' + (st.lin[l.k] ? '' : ' class="bc-fora"') + '><td><b>' + l.nome + '</b></td>' + anos.map((a, i) =>
        '<td><input type="number" min="0" max="100" step="5" inputmode="decimal" data-bc-cap="' + l.k + '.' + i + '" value="' + Math.round(st.cap[l.k][i] * 100) + '" aria-label="Captura de ' + l.nome.toLowerCase() + ' em ' + a + ', em %"></td>').join('') + '</tr>').join('') +
      '</tbody></table></div></div>'; };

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

  const premCE = () => 'Cavaco: gasto de ' + mi(PR.cav.base) + '/ano (' + PR.cav.fonte + '); energia elétrica: ' + mi(PR.ene.base) + '/ano (' + PR.ene.fonte + '); economia por ponto de tela e nota de confiança, editáveis nos cálculos.';
  const campo = (id, val, rot, un, passo) => '<label class="bc-campo"><span>' + rot + '</span><input type="number" min="0" step="' + passo + '" inputmode="decimal" data-bc-pr="' + id + '" value="' + val + '" aria-label="' + rot + '"><em>' + un + '</em></label>';

  const secCE = (k, tit, txt) => { const P = PR[k], g = k === 'cav' ? ganhoCav() : ganhoEne(), sel = (i, n) => '<select data-bc-nota="' + k + '.' + i + '" aria-label="Nota">' + Object.keys(NOTA).map(o => '<option' + (o === n ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
    return '<section class="sec"><h3>' + tit + (st.lin[k] ? '' : ' <span class="bc-sit">fora do cálculo</span>') + '</h3>' +
      '<p class="vb-apoio">' + txt + ' Cada ponto de economia vem de uma tela do videowall e recebe uma nota de confiança: Alta (70%), a tela mostra o número que prova o ganho e o COE age na hora; Média (50%), a prova é estimada ou depende de outra área; Baixa (30%), depende de dado ou instrumento novo. Campos editáveis.</p>' +
      '<div class="bc-campos">' + campo(k + '.base', P.base, 'Gasto anual de Avaré', 'R$/ano', 10000) + '<span class="bc-fonte">Fonte: DRE de Avaré, ' + P.fonte + '.</span></div>' +
      tabela(['Ponto de economia · tela', dir('Economia possível'), 'Nota', dir('Fator'), dir('R$/ano')], P.pontos.map((p, i) => [
        '<b>' + p.nome + '</b><small class="ln-id">tela ' + p.tela + '</small>',
        dir('<input type="number" min="0" max="50" step="0.5" inputmode="decimal" class="bc-in" data-bc-pt="' + k + '.' + i + '" value="' + nf(p.pct * 100, 1).replace(',', '.') + '" aria-label="Economia possível, em %"> %'),
        sel(i, p.nota), dir(pc(NOTA[p.nota], 0)), dir(nf(ganhoPt(k, p)))]).concat([{ cls: 'bc-tot', cel: ['<b>Total por ano, quando maduro</b>', dir(pc(P.pontos.reduce((t, p) => t + p.pct * NOTA[p.nota], 0), 1) + ' do gasto'), '', '', dir('<b>' + nf(g) + '</b>')] }]), 'bc-pt') +
      '<div class="calc">Ganho (R$/ano) = gasto anual × Σ (economia possível × fator da nota)\n               = ' + nf(P.base) + ' × ' + pc(P.pontos.reduce((t, p) => t + p.pct * NOTA[p.nota], 0), 2) + '  =  ' + mi(g) + '</div></section>'; };

  /* ---------- página 1: visão geral ---------- */
  function geral() {
    const g = ganhoTot(), f = fluxo(st.cen, st.hz, g);
    const k = (rot, val, txt, cls) => '<div class="' + (cls || '') + '"><small>' + rot + '</small><b>' + val + '</b><span>' + txt + '</span></div>';
    const linhasRet = LIN.map((l, i) => ({ cls: st.lin[l.k] ? '' : 'bc-fora', cel: [
      '<label class="bc-chk"><input type="checkbox" data-bc-lin="' + l.k + '"' + (st.lin[l.k] ? ' checked' : '') + ' aria-label="Incluir ' + l.nome.toLowerCase() + ' no cálculo"><span><b>' + (i + 1) + '. ' + l.nome + '</b><small class="ln-id">' + l.area + '</small></span></label>',
      l.como, dir('<b>' + mi(ganhoLin(l.k)) + '</b>')] }));
    linhasRet.push({ cls: 'bc-tot', cel: ['<b>Total das linhas ativas</b>', ativas().length ? ativas().map(l => l.nome).join(', ') : 'Nenhuma linha ativa', dir('<b>' + mi(g) + '</b>')] });
    ART[0].firstChild.innerHTML =
      '<h2>Business Case: quanto o COE devolve e em quanto tempo</h2>' +
      '<p class="intro">Retorno do investimento do COE de Avaré pelas linhas de retorno: acerto da umidade e da impureza de expedição, economia de cavaco e economia de energia elétrica. Marque ou desmarque cada linha para ver o retorno com ou sem ela. Com as linhas ativas, o COE ' +
      (f.pbs != null ? 'paga o investimento de Avaré (' + faixa() + ', ' + mi(f.impl) + ') em ' + anos(f.pbs) + ', com VPL de ' + mi(f.vpl) + ' em ' + st.hz + ' anos.' : 'não paga o investimento de Avaré (' + faixa() + ', ' + mi(f.impl) + ') em ' + st.hz + ' anos.') + '</p>' +
      controles(true) +
      '<div class="bc-kpis">' +
      k('VPL a ' + pc(WACC) + ' a.a.', mi(f.vpl), st.hz + ' anos, ' + ANO0 + ' a ' + (ANO0 + st.hz - 1), f.vpl >= 0 ? 'pos' : 'neg') +
      k('TIR', pc(f.tir), f.tir == null ? 'sem troca de sinal no fluxo' : (f.tir >= WACC ? 'acima' : 'abaixo') + ' do WACC de ' + pc(WACC), f.tir != null && f.tir >= WACC ? 'pos' : 'neg') +
      k('Payback simples', anos(f.pbs), quando(f.pbs), f.pbs == null ? 'neg' : '') +
      k('Payback descontado', anos(f.pbd), quando(f.pbd), f.pbd == null ? 'neg' : '') +
      k('Ganho potencial das linhas ativas', mi(g), 'por ano com 100% de captura; em ' + (ANO0 + st.hz - 1) + ', com a captura da tabela, ' + mi(f.anos[f.anos.length - 1].b) + '/ano') +
      k('Investimento em Avaré', mi(f.impl), 'página Investimento Avaré, em ' + ANOS_INV() + ' ('  + f.partes.map(x => nf(x * 100)).join('/') + '%)') +
      '</div>' +
      '<section class="sec"><h3>Ganho e investimento por ano, ' + faixa() + ' de investimento</h3><p class="vb-apoio">O ganho das linhas ativas, empilhado por linha, contra o investimento de Avaré' + (st.opex ? ' e o OPEX recorrente' : '') + ', ano a ano; a linha é o saldo acumulado, que cruza o zero no payback. O detalhe de cada número está em <a href="' + HASH + 'business-case-calculos">Business Case · cálculos</a>.</p>' +
      grafico(f) + '</section>' +
      '<section class="sec"><h3>Linhas de retorno</h3><p class="vb-apoio">Cada linha é uma fonte de ganho que o COE torna possível. A caixa ao lado do nome coloca ou tira a linha do cálculo; o valor de cada uma aparece mesmo quando está fora. As premissas de cavaco e energia ficam em <a href="' + HASH + 'business-case-calculos">Business Case · cálculos</a>, editáveis.</p>' +
      tabela(['Linha', 'Como gera valor', dir('R$/ano potencial')], linhasRet, 'bc-lin') +
      capTab() +
      outrasLinhas() + '</section>' +
      '<div class="vb-alerta bc-prem"><b>Premissas</b><ul>' +
        '<li><b>Volumes:</b> expedição, água e impureza de jan a nov/2026, corrigidos em +3% para fechar o ano; constantes no horizonte.</li>' +
        '<li><b>Umidade:</b> alvo de 14% para soja e milho e de 13% para sorgo e trigo.</li>' +
        '<li><b>Impureza:</b> limite de 1% para todas as culturas, com o mesmo racional da umidade.</li>' +
        '<li><b>Preços:</b> R$ 2.332,29/t (soja), R$ 1.045,71/t (milho), R$ 993,42/t (sorgo) e R$ 1.359,42/t (trigo), do orçamento 2027 do setor de Commodities; constantes no horizonte.</li>' +
        '<li><b>Cavaco:</b> gasto de ' + mi(PR.cav.base) + '/ano (' + PR.cav.fonte + ').</li>' +
        '<li><b>Energia elétrica:</b> ' + mi(PR.ene.base) + '/ano (' + PR.ene.fonte + ').</li>' +
        '<li><b>Cavaco e energia:</b> economia por ponto de tela e nota de confiança, editáveis nos cálculos.</li>' +
        '<li><b>Captura:</b> por linha e por ano, conforme a tabela em Linhas de retorno (editável).</li>' +
        '<li><b>Investimento:</b> só o de Avaré, o mesmo da página Investimento Avaré: faixa média de ' + mi(BASE) + '; mínima de ' + mi(CUSTOS['Mínima'].inv) + ' e máxima de ' + mi(CUSTOS['Máxima'].inv) + ' (' + pc(FX['Mínima'] - 1, 0) + ' e +' + pc(FX['Máxima'] - 1, 0) + '), distribuído por ano como lá.</li>' +
        '<li><b>Taxa de desconto:</b> WACC de 12,5% a.a., informado pelo time em 07/12/2026.</li>' +
        '<li><b>Valores:</b> sem impostos e sem inflação.</li></ul></div>';
  }

  /* outras linhas de ganho com o COE: ainda sem baseline para entrar no cálculo */
  const OUTRAS = [
    ['Manutenção', 'Menos paradas e corretivas: falhas vistas antes, manutenção pela condição do equipamento e histórico por ativo.', 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z'],
    ['Retrabalho', 'Menos grão ressecado, repassado ou movimentado duas vezes: o desvio aparece na hora, não no fechamento.', 'M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5'],
    ['Qualidade do serviço', 'Fila de caminhões menor, tempo de descarga e de carregamento acompanhados e cooperado informado.', 'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.7a1 1 0 0 0-.2-.6l-3.5-4.3a1 1 0 0 0-.8-.4H14M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
    ['Estratégia de recepção', 'Definir o limite de umidade correto para receber, pelo custo real de secagem e pela capacidade dos secadores no dia.', 'M12 2.7l5.7 5.6a8 8 0 1 1-11.4 0z'],
    ['Quebra técnica no armazenamento', 'Menos perda de peso e de qualidade no silo: aeração e termometria acompanhadas por silo.', 'M4 20V9l8-5 8 5v11M9 20v-6h6v6'],
    ['Produtividade da equipe', 'Menos apontamento manual e deslocamento até o painel: a equipe atua sobre o desvio, não na coleta.', 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M17 11l2 2 4-4']];
  const outrasLinhas = () => '<div class="bc-outras"><div class="bc-outras-cab"><b>Outras linhas de ganho com o COE</b><span>Ganhos esperados que ainda não têm base de dados para entrar no cálculo; entram no Business Case à medida que o COE gerar o histórico.</span></div><ol>' +
    OUTRAS.map((o, i) => '<li><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + o[2] + '"/></svg></i><small>' + String(i + 1).padStart(2, '0') + '</small><b>' + o[0] + '</b><p>' + o[1] + '</p></li>').join('') + '</ol></div>';

  /* ---------- página 2: cálculos ---------- */
  function calculos() {
    const U = tabU(), g = ganhoTot(), f = fluxo(st.cen, st.hz, g), A = ativas();
    const soma = k => U.filter(x => x.conta).reduce((t, x) => t + x[k], 0);
    const lu = U.map(x => ({ cls: x.conta ? '' : 'bc-fora', cel: [
      '<b>' + x.nome + '</b>',
      dir(nf(x.exp)), dir(nf(x.v)), dir(nf(x.w)), dir(pc(x.u, 2)), dir(pc(x.alvo, 0)), dir(nf(x.ms)), dir(nf(x.vt)), dir('<b>' + nf(x.dt, 1) + '</b>'), dir(nf(x.preco, 2)), dir('<b>' + nf(x.ganho) + '</b>')] }));
    const tv = soma('v'), tw = soma('w');
    lu.push({ cls: 'bc-tot', cel: ['<b>Total</b>', dir(nf(soma('exp'))), dir(nf(tv)), dir(nf(tw)), dir(pc(tw / tv, 2)), '', dir(nf(soma('ms'))), dir(nf(soma('vt'))), dir(nf(soma('dt'), 1)), '', dir(nf(ganhoUmid()))] });
    const I = tabI(), somaI = k => I.reduce((t, x) => t + x[k], 0);
    const li = I.map(x => [
      '<b>' + x.nome + '</b>',
      dir(nf(x.exp)), dir(nf(x.v)), dir(nf(x.w, 1)), dir(pc(x.u, 2)), dir(pc(LIM_IMP, 0)), dir(nf(x.ms)), dir(nf(x.vt)), dir('<b>' + nf(x.dt, 1) + '</b>'), dir(nf(x.preco, 2)), dir('<b>' + nf(x.ganho) + '</b>')]);
    li.push({ cls: 'bc-tot', cel: ['<b>Total</b>', dir(nf(somaI('exp'))), dir(nf(somaI('v'))), dir(nf(somaI('w'), 1)), dir(pc(somaI('w') / somaI('v'), 2)), '', dir(nf(somaI('ms'))), dir(nf(somaI('vt'))), dir(nf(somaI('dt'), 1)), '', dir(nf(ganhoImp()))] });
    const lf = f.anos.map(a => [
      '<b>' + a.ano + '</b><small class="ln-id">' + (a.impl ? 'investimento' : 'operação') + '</small>',
      dir(a.inv ? mil(-a.inv) : '–')].concat(A.map(l => dir(mil(a.bl[l.k] || 0))), [dir(mil(a.b)), dir('<b>' + mil(a.liq) + '</b>'), dir(mil(a.ac)), dir(nf(a.fd, 4)), dir(mil(a.d)), dir(mil(a.acd))]));
    lf.push({ cls: 'bc-tot', cel: ['<b>Total</b>', dir(mil(-f.anos.reduce((t, a) => t + a.inv, 0)))].concat(A.map(l => dir(mil(f.anos.reduce((t, a) => t + (a.bl[l.k] || 0), 0)))),
      [dir(mil(f.anos.reduce((t, a) => t + a.b, 0))), dir('<b>' + mil(f.anos[f.anos.length - 1].ac) + '</b>'), '', '', dir('<b>' + mil(f.vpl) + '</b>'), '']) });
    const NOMEC = { umid: 'Umidade', imp: 'Impureza', cav: 'Cavaco', ene: 'Energia' };
    const fora = k => (st.lin[k] ? '' : ' <span class="bc-sit">fora do cálculo</span>');
    ART[1].firstChild.innerHTML =
      '<h2>Business Case: memória de cálculo</h2>' +
      '<p class="intro">Como cada número da visão geral foi obtido: o ganho com a umidade e com a impureza por cultura, o fluxo de caixa ano a ano e os indicadores. As escolhas abaixo valem para as duas páginas.</p>' +
      controles() +
      '<section class="sec"><h3>1. Acerto da umidade para o alvo</h3>' +
      '<p class="vb-apoio">A umidade atual é a água da expedição dividida pelo volume expedido. Mantida a matéria seca, o volume que seria expedido no alvo é a matéria seca dividida por (1 − alvo); a diferença para o volume atual é o peso a mais vendido, valorizado ao preço de cada cultura. Os preços unitários vêm do orçamento 2027 do setor de Commodities (arquivo COMMODITIES_ORÇAMENTO 2027 - v3 23.11.2026.xlsx).</p>' +
      '<div class="calc">Volume do ano     = expedição jan–nov × 1,03\nÁgua do ano       = água jan–nov × 1,03\nUmidade atual     = água ÷ volume\nMatéria seca      = volume − água\nVolume no alvo    = matéria seca ÷ (1 − alvo)      alvo: 14% soja e milho; 13% sorgo e trigo\nGanho (t)         = volume no alvo − volume\nGanho (R$/ano)    = ganho (t) × preço (R$/t)</div>' +
      tabela(['Cultura', dir('Expedição jan–nov (t)'), dir('Volume do ano (t)'), dir('Água (t)'), dir('Umidade atual'), dir('Alvo'), dir('Matéria seca (t)'), dir('Volume no alvo (t)'), dir('Ganho (t)'), dir('Preço (R$/t)'), dir('Ganho (R$/ano)')], lu) +
      '</section>' +
      '<section class="sec"><h3>2. Acerto da impureza para o limite de 1%</h3>' +
      '<p class="vb-apoio">Mesmo racional da umidade. A impureza atual é a massa de impureza da expedição (volume expedido × % de impureza de cada carga) dividida pelo volume expedido. Mantida a massa sem impureza, o volume que seria expedido no limite de 1% é essa massa dividida por (1 − 1%); a diferença para o volume atual é o peso a mais vendido, aos mesmos preços por cultura.</p>' +
      '<div class="calc">Volume do ano       = expedição jan–nov × 1,03\nImpureza do ano     = impureza jan–nov × 1,03\nImpureza atual      = impureza ÷ volume\nMassa sem impureza  = volume − impureza\nVolume no limite    = massa sem impureza ÷ (1 − 1%)\nGanho (t)           = volume no limite − volume\nGanho (R$/ano)      = ganho (t) × preço (R$/t)</div>' +
      tabela(['Cultura', dir('Expedição jan–nov (t)'), dir('Volume do ano (t)'), dir('Impureza (t)'), dir('Impureza atual'), dir('Limite'), dir('Massa sem impureza (t)'), dir('Volume no limite (t)'), dir('Ganho (t)'), dir('Preço (R$/t)'), dir('Ganho (R$/ano)')], li) +
      '</section>' +
      secCE('cav', '3. Economia de cavaco', 'Com a umidade de saída controlada e a fornalha acompanhada pelo COE, o secador deixa de secar além do alvo e queima menos cavaco.') +
      secCE('ene', '4. Economia de energia elétrica', 'Com aeração, secadores e transporte acompanhados pelo COE, cai o consumo e o uso em horário de ponta.') +
      '<section class="sec"><h3>5. Fluxo de caixa anual, ' + faixa() + ' de investimento, em R$ mil</h3>' +
      '<p class="vb-apoio">Investimento de Avaré na ' + faixa() + ' (' + mi(f.impl) + '; a média é o total da página Investimento Avaré) distribuído em ' + ANOS_INV() + ' como naquela página (' + f.partes.map(x => nf(x * 100)).join('/') + '%). Ganho de cada linha ativa = ganho anual da linha × captura da linha no ano. Fluxos no fim de cada ano.</p>' +
      fluxoTab(['Investimento'].concat(A.map(l => 'Ganho ' + NOMEC[l.k].toLowerCase()), ['Ganho total', 'Fluxo líquido', 'Acumulado', 'Fator 1/(1+WACC)ⁿ', 'Fluxo descontado', 'Acumulado descontado']), lf) + '</section>' +
      '<section class="sec"><h3>6. Indicadores</h3>' +
      '<div class="calc">VPL                = Σ fluxo líquidoₙ ÷ (1 + ' + nf(WACC, 3) + ')ⁿ, n = 1 a ' + st.hz + '  =  ' + mi(f.vpl) +
      '\nTIR                = taxa que zera o VPL  =  ' + pc(f.tir) +
      '\nPayback simples    = ano em que o acumulado vira positivo, com interpolação no ano  =  ' + anos(f.pbs) + (f.pbs == null ? '' : ' (' + mesAno(f.pbs) + ')') +
      '\nPayback descontado = idem com o acumulado descontado  =  ' + anos(f.pbd) + (f.pbd == null ? '' : ' (' + mesAno(f.pbd) + ')') + '</div></section>';
  }

  function desenhar() { geral(); calculos(); }

  const css = document.createElement('style');
  css.dataset.source = 'business-case';
  css.textContent = '.bc-ctrl{display:flex;flex-wrap:wrap;gap:10px 28px;align-items:flex-end}' +
    '.bc-ctrl > div{display:grid;gap:6px}.bc-ctrl .seg-c{margin:0}.bc-ctrl small{color:var(--dim);font-size:12.5px;font-weight:600}' +
    '.bc-campo input[data-bc-pr]{width:7.5em}.bc-cap{display:grid;gap:6px;margin-top:14px}.bc-cap > small{color:var(--dim);font-size:12.5px;font-weight:600}.bc-cap-t td,.bc-cap-t th{padding:6px 6px;text-align:right}.bc-cap-t td:first-child,.bc-cap-t th:first-child{text-align:left;white-space:nowrap}' +
    '.bc-cap-t input,.bc-in{width:3.8em;padding:3px 4px;border:1px solid var(--line);border-radius:8px!important;background:var(--surface);color:var(--fg);font:inherit;font-weight:700;text-align:right}.bc-cap-t tr.bc-fora td{opacity:.45}' +
    '.bc-pt select{padding:3px 6px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);font:inherit}.bc-fonte{align-self:center;font-size:12.5px;color:var(--dim)}' +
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
    '.bc-outras{margin-top:18px;padding:18px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,color-mix(in srgb,var(--ok) 6%,var(--surface)),var(--surface))}' +
    '.bc-outras-cab{display:flex;flex-direction:column;gap:4px;margin-bottom:14px}.bc-outras-cab b{font-size:15px}.bc-outras-cab span{font-size:13px;color:var(--dim)}' +
    '.bc-outras ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.bc-outras li{position:relative;padding:14px 14px 12px;border:1px dashed color-mix(in srgb,var(--ok) 45%,var(--line));border-radius:12px;background:var(--surface)}' +
    '.bc-outras li i{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok);margin-bottom:8px}' +
    '.bc-outras li svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.bc-outras li small{position:absolute;top:14px;right:14px;font-size:11px;font-weight:700;color:var(--dim);letter-spacing:.06em}' +
    '.bc-outras li b{display:block;font-size:14px;margin-bottom:4px}.bc-outras li p{margin:0;font-size:12.5px;line-height:1.45;color:var(--dim)}' +
    '@media (max-width:900px){.bc-outras ol{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:560px){.bc-outras ol{grid-template-columns:1fr}}' +
    '.bc-prem ul{margin:6px 0 0;padding-left:18px;display:grid;gap:3px}.bc-prem li b{font-weight:700}' +
    '.bc-fluxo td:nth-child(2){min-width:0;white-space:nowrap}.bc-fluxo td:first-child{font-weight:500}.bc-fluxo tr.bc-forte td:first-child{font-weight:700}.bc-fluxo th:first-child{min-width:170px}' +
    '.bc-fluxo th,.bc-fluxo td{white-space:nowrap;text-align:right}.bc-fluxo th:first-child,.bc-fluxo td:first-child{text-align:left;position:sticky;left:0;background:var(--surface);z-index:1}' +
    '.bc-fluxo th small{display:block;font-weight:500;text-transform:none;letter-spacing:0;color:var(--dim)}.bc-fluxo .bc-ftot{background:var(--soft)}.bc-fluxo tr.bc-forte td{font-weight:700;border-top:1px solid var(--line)}' +
    '.bc-graf svg{display:block;width:100%;height:auto}.bc-bar-g,.bc-bar-umid{fill:var(--ok)}.bc-bar-imp{fill:#2a8c82}.bc-bar-cav{fill:#C08A2B}.bc-bar-ene{fill:#4f7fbf}' +
    '.o-ponto.bc-umid{background:var(--ok)}.o-ponto.bc-imp{background:#2a8c82}.o-ponto.bc-cav{background:#C08A2B}.o-ponto.bc-ene{background:#4f7fbf}' +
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
    const num = el => parseFloat(String(el.value).replace(',', '.'));
    const refoca = (attr, id, pag) => { const n = document.querySelector((pag ? '#' + pag.id + ' ' : '') + '[' + attr + '="' + id + '"]'); if (n) n.focus(); };
    if (e.target.matches('[data-bc-pr]')) {
      const [k] = e.target.dataset.bcPr.split('.'), v = num(e.target);
      if (isFinite(v) && v >= 0) PR[k].base = v;
      const id = e.target.dataset.bcPr; desenhar(); refoca('data-bc-pr', id); return;
    }
    if (e.target.matches('[data-bc-pt]')) {
      const [k, i] = e.target.dataset.bcPt.split('.'), v = num(e.target);
      if (isFinite(v) && v >= 0) PR[k].pontos[+i].pct = Math.min(50, v) / 100;
      const id = e.target.dataset.bcPt; desenhar(); refoca('data-bc-pt', id); return;
    }
    if (e.target.matches('[data-bc-nota]')) {
      const [k, i] = e.target.dataset.bcNota.split('.'); PR[k].pontos[+i].nota = e.target.value;
      const id = e.target.dataset.bcNota; desenhar(); refoca('data-bc-nota', id); return;
    }
    if (e.target.matches('[data-bc-cap]')) {
      const [k, i] = e.target.dataset.bcCap.split('.'), v = num(e.target), pag = e.target.closest('article');
      if (isFinite(v)) st.cap[k][+i] = Math.min(100, Math.max(0, v)) / 100;
      const id = e.target.dataset.bcCap; desenhar(); refoca('data-bc-cap', id, pag); return;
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
