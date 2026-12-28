// Regras da loja: preço, promoção e validação de estoque. Sem tela, para poder testar.
{
let CAT = Object.fromEntries(window.CATALOGO.map(p => [p.id, p])); let PR = {}, GR = {};
const cent = v => Math.round(v * 100) / 100;
const real = n => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const R = window.REGRAS = {
  get CAT() { return CAT; },
  LISTA: window.CATALOGO,
  // junta o catálogo original com os itens cadastrados ou editados na retaguarda (est[id].prod)
  montar(est) {
    const novos = Object.keys(est).filter(id => est[id].prod && !window.CATALOGO.some(p => p.id === id)).map(id => est[id].prod).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
    R.LISTA = [...novos, ...window.CATALOGO.map(p => est[p.id]?.prod || p)];
    CAT = Object.fromEntries(R.LISTA.map(p => [p.id, p]));
    // promoções: as da retaguarda (est.config.promos) ou as originais. Cada item participa de uma só.
    PR = est.config?.promos || Object.fromEntries(Object.entries(window.PROMOS).map(([k, x]) => [k, { ...x, itens: R.LISTA.filter(p => p.grupo === k).map(p => p.id) }]));
    GR = {}; for (const k in PR) if (R.vigente(PR[k])) for (const id of PR[k].itens || []) GR[id] ||= k;
  },
  get PROMOS() { return PR; },
  hoje: () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); },
  vigente: x => x.ativo !== false && (!x.ate || x.ate >= R.hoje()),
  promoDe: id => PR[GR[id]],
  grupoDe: id => Object.keys(PR).find(k => (PR[k].itens || []).includes(id)) || "",
  regraTxt: x => x.pct ? (x.min > 1 ? `A partir de ${x.min}: ${x.pct}% de desconto` : `${x.pct}% de desconto`) : x.pacote ? `Leve ${x.pacote} por ${real(x.preco)}` : `A partir de ${x.min}: ${real(x.preco)} cada`,
  textoPromo: id => { const x = PR[GR[id]]; return x ? R.regraTxt(x) : ""; },
  // preço de um item do pedido, com o acréscimo do acabamento escolhido
  unit(est, i) { const u = R.preco(est, i.id, i.op); return u == null ? null : cent(u + (i.acab && CAT[i.id].acab?.find(a => a.nome === i.acab)?.mais || 0)); },
  // o que sai do estoque: o próprio item, ou as peças do combo
  partes: i => i.partes || (CAT[i.id]?.combo ? CAT[i.id].combo.map(c => ({ id: c.id, chave: c.chave, q: c.qtd })) : [{ id: i.id, chave: R.chave(i), q: 1 }]),
  // sempre produzido: personalizado, acabamento diferente do padrão, ou combo com peça personalizada
  encomenda(i) { const p = CAT[i.id]; return !p || !!p.sob || !!(i.acab && p.acab && i.acab !== p.acab[0].nome) || !!p.combo?.some(c => !CAT[c.id] || CAT[c.id].sob); },
  disponivel: (est, i) => R.encomenda(i) ? 0 : Math.min(...R.partes(i).map(a => Math.floor((R.livre(est, a.id, a.chave) || 0) / a.q))),
  removido: (est, id) => !!est[id]?.removido,
  // chaves de estoque de um produto: "" ou "opção" ou "opção.cor"
  chaves(p) {
    if (!p.ops) return [{ chave: "unico", nome: "" }];
    return p.ops.flatMap(o => o.cores ? o.cores.map((c, i) => ({ chave: o.id + "_" + i, nome: o.nome + ", " + c, op: o })) : [{ chave: o.id, nome: o.nome, op: o }]);
  },
  chave: i => i.op ? (i.cor != null ? i.op + "_" + i.cor : i.op) : "unico",
  preco(est, id, op) {
    const p = CAT[id]; if (!p) return null;
    const aj = est[id]?.precos?.[op || "unico"];
    if (aj != null) return aj;
    return (op ? p.ops.find(o => o.id === op)?.preco : p.preco) ?? null;
  },
  ativo: (est, id) => !!CAT[id] && est[id]?.ativo !== false && !est[id]?.removido,
  // quantidade livre: número, ou undefined se nunca foi contada
  livre: (est, id, chave) => est[id]?.q?.[chave],
  situacao(est, p) {
    if (R.encomenda({ id: p.id })) return { tipo: "sob" };
    const v = p.combo ? [R.disponivel(est, { id: p.id })].filter(n => n > 0) : R.chaves(p).map(c => R.livre(est, p.id, c.chave)).filter(n => n > 0);
    return v.length ? { tipo: "pronta", qtd: v.reduce((a, b) => a + b, 0) } : { tipo: "sob" };
  },
  // soma do pedido. Item com precoManual (orçamento) fica fora das promoções.
  conta(est, itens) {
    let sub = 0, consulta = 0; const g = {}, descontos = [];
    const linhas = itens.map(i => {
      const unit = i.precoManual ?? R.unit(est, i);
      if (unit == null) { consulta++; return { unit: null, total: null }; }
      sub += unit * i.qtd;
      const gr = GR[i.id];
      if (gr && i.precoManual == null) (g[gr] ||= []).push({ unit, qtd: i.qtd });
      return { unit, total: cent(unit * i.qtd) };
    });
    for (const k in g) {
      const pr = PR[k], n = g[k].reduce((a, x) => a + x.qtd, 0); let d = 0;
      if (pr.pct) { if (n >= (pr.min || 1)) d = g[k].reduce((a, x) => a + cent(x.unit * pr.pct / 100) * x.qtd, 0); }
      else if (pr.min && n >= pr.min) d = g[k].reduce((a, x) => a + Math.max(0, x.unit - pr.preco) * x.qtd, 0);
      if (pr.pacote) d = Math.floor(n / pr.pacote) * Math.max(0, g[k][0].unit * pr.pacote - pr.preco);
      if (d > 0) descontos.push({ nome: pr.nome, valor: cent(d) });
    }
    const desc = descontos.reduce((a, d) => a + d.valor, 0);
    return { linhas, sub: cent(sub), descontos, total: cent(sub - desc), consulta };
  },
  // Compara cada item com o estoque, sem gravar nada. Itens repetidos dividem o mesmo saldo.
  conferir(est, itens) {
    const usado = {};
    return itens.map(i => {
      if (R.encomenda(i)) return { tipo: "sob", res: 0, falta: i.qtd };
      const ps = R.partes(i); let nc = false, livre = Infinity;
      ps.forEach(a => { const c = a.id + "/" + a.chave, q = R.livre(est, a.id, a.chave); if (q == null) nc = true; livre = Math.min(livre, Math.floor(Math.max(0, (q || 0) - (usado[c] || 0)) / a.q)); });
      const res = Math.min(livre, i.qtd);
      ps.forEach(a => { const c = a.id + "/" + a.chave; usado[c] = (usado[c] || 0) + res * a.q; });
      return { tipo: nc ? "naocontado" : res === i.qtd ? "ok" : res ? "parcial" : "falta", livre, res, falta: i.qtd - res };
    });
  },
  mexe(est, itens, sinal) { // devolve só os documentos de estoque alterados
    const n = {};
    itens.forEach(i => {
      if (!i.res || R.encomenda(i)) return;
      R.partes(i).forEach(a => { const d = n[a.id] ||= structuredClone(est[a.id] || {}); d.q ||= {}; d.q[a.chave] = Math.max(0, (d.q[a.chave] || 0) + sinal * i.res * a.q); });
    });
    return Object.entries(n).map(([id, doc]) => ({ tipo: "estoque", id, doc }));
  },
  // pagamentos de um pedido. Pedidos antigos só tinham "pago": valem como um pagamento único do total.
  pags(est, p) {
    if (p.pagamentos) return p.pagamentos;
    return p.pago ? [{ em: [...(p.historico || [])].reverse().find(h => h.txt === "Pagamento recebido")?.em || p.criado, valor: (p.valores || R.conta(est, p.itens)).total, forma: p.pagamento }] : [];
  },
  fin(est, p) {
    const c = p.valores || R.conta(est, p.itens), rec = cent(R.pags(est, p).reduce((a, x) => a + x.valor, 0)), can = p.status === "cancelado", falta = can ? 0 : cent(Math.max(0, c.total - rec));
    return { total: c.total, recebido: rec, falta, consulta: c.consulta || 0, sit: can ? (rec > 0 ? "devolver" : "cancelado") : !falta && !c.consulta ? "pago" : rec > 0 ? "parcial" : "receber" };
  },
  quita(est, n) { if (n.pagamentos) n.pago = R.fin(est, n).sit === "pago"; },
  marca(ped, txt) { ped.historico = [...(ped.historico || []), { em: new Date().toISOString(), txt }].slice(-40); },
  validar(est, ped) {
    const n = structuredClone(ped), c = R.conferir(est, n.itens);
    n.itens.forEach((i, x) => { i.partes = R.partes(i); i.res = c[x].res; i.falta = c[x].falta; });
    const v = R.conta(est, n.itens);
    if (v.consulta) throw new Error("Informe o preço dos itens sob consulta antes de validar.");
    n.valores = { linhas: v.linhas, descontos: v.descontos, sub: v.sub, total: v.total };
    const faltam = n.itens.reduce((a, i) => a + i.falta, 0);
    n.status = faltam ? "producao" : "pronto";
    R.marca(n, faltam ? `Estoque validado: ${faltam} ${faltam > 1 ? "peças" : "peça"} para produzir` : "Estoque validado: tudo reservado");
    R.quita(est, n);
    return [{ tipo: "pedido", id: n.id, doc: n }, ...R.mexe(est, n.itens, -1)];
  },
  produzido(ped, x) {
    const n = structuredClone(ped), i = n.itens[x];
    R.marca(n, `Produzido: ${i.falta}× ${i.nome}`);
    i.res += i.falta; i.falta = 0;
    if (n.itens.every(y => !y.falta)) { n.status = "pronto"; R.marca(n, "Pedido completo, pronto para entregar"); }
    return [{ tipo: "pedido", id: n.id, doc: n }];
  },
  cancelar(est, ped) {
    const n = structuredClone(ped), volta = R.mexe(est, n.itens, 1);
    n.itens.forEach(i => { i.res = 0; i.falta = 0; });
    n.status = "cancelado"; R.marca(n, volta.length ? "Cancelado, peças devolvidas ao estoque" : "Cancelado");
    return [{ tipo: "pedido", id: n.id, doc: n }, ...volta];
  },
  reabrir(ped) {
    const n = structuredClone(ped); delete n.valores; n.status = "novo";
    n.itens.forEach(i => { delete i.res; delete i.falta; delete i.partes; }); R.marca(n, "Reaberto");
    return [{ tipo: "pedido", id: n.id, doc: n }];
  }
};
R.montar({});
}
