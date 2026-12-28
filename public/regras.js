// Regras da loja: preço, promoção e validação de estoque. Sem tela, para poder testar.
{
let CAT = Object.fromEntries(window.CATALOGO.map(p => [p.id, p])); const P = window.PROMOS;
const cent = v => Math.round(v * 100) / 100;
const R = window.REGRAS = {
  get CAT() { return CAT; },
  LISTA: window.CATALOGO,
  // junta o catálogo original com os itens cadastrados ou editados na retaguarda (est[id].prod)
  montar(est) {
    const novos = Object.keys(est).filter(id => est[id].prod && !window.CATALOGO.some(p => p.id === id)).map(id => est[id].prod).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
    R.LISTA = [...novos, ...window.CATALOGO.map(p => est[p.id]?.prod || p)];
    CAT = Object.fromEntries(R.LISTA.map(p => [p.id, p]));
  },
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
    if (p.sob) return { tipo: "sob" };
    const v = R.chaves(p).map(c => R.livre(est, p.id, c.chave)).filter(n => n > 0);
    return v.length ? { tipo: "pronta", qtd: v.reduce((a, b) => a + b, 0) } : { tipo: "sob" };
  },
  // soma do pedido. Item com precoManual (orçamento) fica fora das promoções.
  conta(est, itens) {
    let sub = 0, consulta = 0; const g = {}, descontos = [];
    const linhas = itens.map(i => {
      const unit = i.precoManual ?? R.preco(est, i.id, i.op);
      if (unit == null) { consulta++; return { unit: null, total: null }; }
      sub += unit * i.qtd;
      const gr = CAT[i.id]?.grupo;
      if (P[gr] && i.precoManual == null) (g[gr] ||= []).push({ unit, qtd: i.qtd });
      return { unit, total: cent(unit * i.qtd) };
    });
    for (const k in g) {
      const pr = P[k], n = g[k].reduce((a, x) => a + x.qtd, 0); let d = 0;
      if (pr.min && n >= pr.min) d = g[k].reduce((a, x) => a + Math.max(0, x.unit - pr.preco) * x.qtd, 0);
      if (pr.pacote) d = Math.floor(n / pr.pacote) * Math.max(0, g[k][0].unit * pr.pacote - pr.preco);
      if (d > 0) descontos.push({ nome: pr.nome, valor: cent(d) });
    }
    const desc = descontos.reduce((a, d) => a + d.valor, 0);
    return { linhas, sub: cent(sub), descontos, total: cent(sub - desc), consulta };
  },
  textoPromo(p) {
    const g = P[p.grupo]; if (!g) return "";
    const v = n => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    return g.pacote ? `Leve ${g.pacote} por ${v(g.preco)}` : `A partir de ${g.min}: ${v(g.preco)} cada`;
  },
  // Compara cada item com o estoque, sem gravar nada. Itens repetidos dividem o mesmo saldo.
  conferir(est, itens) {
    const usado = {};
    return itens.map(i => {
      const p = CAT[i.id], k = R.chave(i), c = i.id + "/" + k;
      if (!p || p.sob) return { tipo: "sob", res: 0, falta: i.qtd };
      const q = R.livre(est, i.id, k), livre = Math.max(0, (q || 0) - (usado[c] || 0)), res = Math.min(livre, i.qtd);
      usado[c] = (usado[c] || 0) + res;
      return { tipo: q == null ? "naocontado" : res === i.qtd ? "ok" : res ? "parcial" : "falta", livre, res, falta: i.qtd - res };
    });
  },
  mexe(est, itens, sinal) { // devolve só os documentos de estoque alterados
    const n = {};
    itens.forEach(i => {
      if (!i.res || CAT[i.id]?.sob) return;
      const d = n[i.id] ||= structuredClone(est[i.id] || {}), k = R.chave(i);
      d.q ||= {}; d.q[k] = Math.max(0, (d.q[k] || 0) + sinal * i.res);
    });
    return Object.entries(n).map(([id, doc]) => ({ tipo: "estoque", id, doc }));
  },
  marca(ped, txt) { ped.historico = [...(ped.historico || []), { em: new Date().toISOString(), txt }].slice(-40); },
  validar(est, ped) {
    const n = structuredClone(ped), c = R.conferir(est, n.itens);
    n.itens.forEach((i, x) => { i.res = c[x].res; i.falta = c[x].falta; });
    const v = R.conta(est, n.itens);
    if (v.consulta) throw new Error("Informe o preço dos itens sob consulta antes de validar.");
    n.valores = { linhas: v.linhas, descontos: v.descontos, sub: v.sub, total: v.total };
    const faltam = n.itens.reduce((a, i) => a + i.falta, 0);
    n.status = faltam ? "producao" : "pronto";
    R.marca(n, faltam ? `Estoque validado: ${faltam} ${faltam > 1 ? "peças" : "peça"} para produzir` : "Estoque validado: tudo reservado");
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
    n.itens.forEach(i => { delete i.res; delete i.falta; }); R.marca(n, "Reaberto");
    return [{ tipo: "pedido", id: n.id, doc: n }];
  }
};
}
