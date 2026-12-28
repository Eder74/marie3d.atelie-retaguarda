// Retaguarda: pedidos, produção, estoque e cadastro. Só é carregada na área da equipe.
{
const { $, esc, rs, img, zap, pl, semAcento, descreve, linha, pagina, toast, cod } = U, R = REGRAS;
const quando = iso => { const d = new Date(iso), m = (Date.now() - d) / 6e4; return m < 1 ? "agora" : m < 60 ? `há ${Math.floor(m)} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); };
const NOMES = { novo: "Validar estoque", producao: "Em produção", pronto: "Prontos", entregue: "Entregues", cancelado: "Cancelados" };
const totais = c => c.descontos.map(d => `<div class="tot pm"><span>Promoção ${esc(d.nome)}</span><span>−${rs(d.valor)}</span></div>`).join("") + `<div class="tot g num"><span>Total</span><span>${rs(c.total)}</span></div>` + (c.consulta ? `<p class="mut">${pl(c.consulta, "item tem", "itens têm")} preço sob consulta. Confirmamos o valor antes de produzir.</p>` : "");
const LINK = /^https?:/.test(LOJA.catalogo || "") ? esc(LOJA.catalogo) : "";
let est = {}, pedidos = [], vista = "pedidos", aba = "novo", sel = null, ocupado = false, confirma = "", filtroE = "", soFalta = false, buscaP = "", filtroI = "", filtroS = "todos", pags = { ped: 1, prod: 1, est: 1, cad: 1, promo: 1, cat: 1, fin: 1 };
$("ret").innerHTML = `<div class="rt"><div class="w"><span class="marca"><img src="img/logo.png" alt="" width="44" height="44">Retaguarda</span><div class="ab" id="ab"></div></div></div><div class="w" id="rv"></div><dialog id="dlItem" aria-label="Cadastro de item"></dialog><dialog id="dlNovo" aria-label="Lançar pedido"></dialog><dialog id="dlPag" aria-label="Registrar pagamento"></dialog><dialog id="dlPromo" aria-label="Cadastro de promoção"></dialog>`;

const contaPed = p => p.valores ? { ...p.valores, consulta: 0 } : R.conta(est, p.itens);
// Uma gravação por vez. As ops são calculadas só na vez delas, com os dados já atualizados.
let fila = Promise.resolve();
const gravar = (calc, txt, semDesfazer) => fila = fila.then(async () => {
  ocupado = true; await new Promise(r => setTimeout(r)); // deixa o foco ir para o próximo campo antes de redesenhar
  let ok = false;
  try {
    const ops = typeof calc === "function" ? calc() : calc; if (!ops) return;
    const antes = ops.map(o => ({ tipo: o.tipo, id: o.id, doc: structuredClone((o.tipo === "pedido" ? pedidos.find(p => p.id === o.id) : est[o.id]) || null) }));
    await BD.gravar(ops);
    ok = true; toast(typeof txt === "function" ? txt(ops) : txt, semDesfazer ? null : () => gravar(antes, "Desfeito", true));
  } catch (e) { console.error(e); toast(e.aviso ? e.message : /versao/.test(e?.message) ? "Outra pessoa alterou isso agora. Confira e tente de novo." : "Não salvou. Confira a conexão e tente de novo."); }
  finally { ocupado = false; ret(); }
  return ok;
});
function exemplos() {
  const h = n => new Date(Date.now() - n * 36e5).toISOString(), I = (id, qtd, x = {}) => ({ id, nome: R.CAT[id].nome, qtd, detalhe: descreve({ id, ...x }), ...x });
  const N = (id, nome, fim, t, o) => ({ id, exemplo: true, status: "novo", pago: false, criado: h(t), historico: [], cliente: { nome, fone: "(62) 95550-" + fim, endereco: "" }, entrega: "Retirada", pagamento: "Pix", obs: "", canal: "Loja online", totalVisto: 0, ...o });
  const l = [N("EXEM1", "Ana (exemplo)", "0101", 1, { itens: [I("jesus", 2, { op: "o1" }), I("maria", 1, { op: "o0" })] }), N("EXEM2", "Carla (exemplo)", "0102", 5, { canal: "Instagram", itens: [I("enfeite-pet", 1, { texto: "Luna" }), I("enfeite-vermelho", 2, { texto: "Mariana" })] }), N("EXEM3", "Paulo (exemplo)", "0103", 26, { canal: "WhatsApp", entrega: "Entrega", cliente: { nome: "Paulo (exemplo)", fone: "(62) 95550-0103", endereco: "Rua de exemplo, 100" }, itens: [I("boneco-personalizado", 1, { texto: "Meu avô" }), I("banguela", 1)] }), N("EXEM4", "Júlia (exemplo)", "0104", 50, { itens: [I("ore-confie", 1, { op: "kit", cor: 1 })] })];
  l.forEach(p => p.totalVisto = R.conta(est, p.itens).total);
  l[3] = R.validar({}, l[3])[0].doc; l[3].pagamentos = [{ em: h(48), valor: 25, forma: "Pix" }];
  return l.map(doc => ({ tipo: "pedido", id: doc.id, doc }));
}
function apagarExemplos() {
  let e = structuredClone(est); const muda = {};
  const ex = pedidos.filter(p => p.exemplo);
  ex.filter(p => p.status === "producao" || p.status === "pronto").forEach(p => R.mexe(e, p.itens, 1).forEach(o => { e[o.id] = o.doc; muda[o.id] = o; }));
  return [...ex.map(p => ({ tipo: "pedido", id: p.id, doc: null })), ...Object.values(muda)];
}
let apertado = false, pendente = false;
addEventListener("pointerdown", () => apertado = true, true);
for (const x of ["pointerup", "pointercancel"]) addEventListener(x, () => setTimeout(() => { apertado = false; if (pendente) { pendente = false; ret(); } }), true);
addEventListener("focusout", () => setTimeout(() => { if (pendente && !apertado) { pendente = false; ret(); } }));
function ret() {
  if ($("ret").hidden || !$("rv")) return;
  const at = document.activeElement, digitando = at?.dataset?.a && at.tagName === "INPUT" && at.type !== "checkbox" && at.value !== at.defaultValue;
  if (apertado || digitando) { pendente = true; return; }
  const aberto = BD.equipe, foco = document.activeElement?.id;
  $("ab").innerHTML = (aberto ? [["pedidos", "Pedidos"], ["producao", "Produção"], ["fin", "Financeiro"], ["estoque", "Estoque"], ["itens", "Itens"], ["promos", "Promoções"], ["cats", "Categorias"], ["insta", "Instagram"]].map(([k, n]) => `<button data-a="vista" data-v="${k}" aria-pressed="${k === vista}">${n}</button>`).join("") : "") + (LINK ? `<a href="${LINK}" target="_blank" rel="noopener">Ver catálogo</a>` : "") + (aberto && BD.modo === "firebase" ? `<button data-a="sair">Sair</button>` : "");
  if (!aberto) {
    if ($("fLog")) return;
    $("rv").innerHTML = BD.modo === "carregando" ? `<p class="vazio">Abrindo a retaguarda</p>` : BD.modo === "firebase" ? `<form class="login" id="fLog"><h2>Entrar na retaguarda</h2><label class="f">E-mail<input id="lEmail" type="email" autocomplete="username" required></label><label class="f">Senha<input id="lSenha" type="password" autocomplete="current-password" required></label><p class="erro" id="erLog" role="alert"></p><button class="b p">Entrar</button></form>` : `<div class="vazio"><p>Esta área é só para a equipe da loja.</p></div>`;
    return;
  }
  const el = document.activeElement, pos = el?.selectionStart, dt = document.querySelector(".dt")?.scrollTop, dig = foco && el.closest("#rv") && el.tagName === "INPUT" && el.type !== "checkbox" ? el.value : null;
  $("rv").innerHTML = vista === "pedidos" ? vPedidos() : vista === "producao" ? vProducao() : ({ fin: vFin, estoque: vEstoque, itens: vItens, promos: vPromos, cats: vCats, insta: vInsta })[vista]();
  if (dt) document.querySelector(".dt")?.scrollTo(0, dt);
  if (foco && $(foco) && $("rv").contains($(foco))) { const n = $(foco); if (dig != null) n.value = dig; n.focus({ preventScroll: true }); if (n.dataset.a) n.select(); else try { n.setSelectionRange(pos, pos); } catch {} }
}
function vPedidos() {
  const q = semAcento(buscaP), l = pedidos.filter(p => q ? semAcento(cod(p.id) + p.cliente.nome + p.cliente.fone + p.itens.map(i => i.nome)).includes(q) : p.status === aba);
  if (aba === "novo" && !q) l.reverse();
  const ativos = pedidos.filter(p => /receber|parcial/.test(R.fin(est, p).sit)), rec = ativos.reduce((a, p) => a + R.fin(est, p).falta, 0);
  const pg = pagina(l, 8, pags.ped, "ped"); pags.ped = pg.atual;
  if (!pg.itens.some(p => p.id === sel)) sel = pg.itens[0]?.id;
  const p = pedidos.find(x => x.id === sel);
  const vaz = { novo: "Nenhum pedido esperando validação.", producao: "Nada em produção.", pronto: "Nenhum pedido pronto para entregar.", entregue: "Nenhum pedido entregue ainda.", cancelado: "Nenhum pedido cancelado." };
  return `<div class="st" role="group" aria-label="Situação">${Object.entries(NOMES).map(([k, n]) => `<button data-a="aba" data-k="${k}" aria-pressed="${k === aba && !q}"><b class="num">${pedidos.filter(x => x.status === k).length}</b><span>${n}</span></button>`).join("")}</div>
  <div class="bar"><p>A receber: <b class="num">${rs(rec)}</b> em ${pl(ativos.length, "pedido", "pedidos")}</p><input type="search" id="bPed" placeholder="Código, cliente ou peça" aria-label="Buscar pedido" value="${esc(buscaP)}"><button class="b" data-a="novoPed">Lançar pedido</button>${pedidos.some(x => x.exemplo) ? `<button class="b" data-a="exFora">Apagar exemplos</button>` : ""}</div>
  ${!pedidos.length ? `<div class="vazio"><h2 style="font-size:24px">Nenhum pedido ainda</h2><p>Os pedidos da loja aparecem aqui para você validar o estoque.<br>Quer ver como funciona? Carregue exemplos, que podem ser apagados depois.</p><button class="b p" data-a="exPor">Carregar 4 pedidos de exemplo</button></div>` : `<div class="du"><div><div class="lista">${pg.itens.map(x => { const c = contaPed(x); return `<button class="pe" data-a="sel" data-id="${esc(x.id)}" aria-pressed="${x.id === sel}"><b>${esc(x.cliente.nome)}</b><b class="r num">${rs(c.total)}${c.consulta ? " +" : ""}</b><small>${esc(cod(x.id))}, ${quando(x.criado)}, ${pl(x.itens.reduce((a, i) => a + i.qtd, 0), "peça", "peças")}</small><span class="r">${q ? `<span class="tag">${NOMES[x.status]}</span>` : c.consulta ? `<span class="tag al">Falta preço</span>` : tagPag(x)}</span></button>`; }).join("") || `<p class="vazio">${q ? "Nenhum pedido encontrado." : vaz[aba]}</p>`}</div><nav class="pgs" aria-label="Páginas de pedidos">${pg.botoes}</nav></div>${p && l.length ? detalhe(p) : ""}</div>`}`;
}
function detalhe(p) {
  const fi = R.fin(est, p), c = contaPed(p), f = p.status === "novo" ? R.conferir(est, p.itens) : null, faltam = f ? f.reduce((a, x) => a + x.falta, 0) : 0, nc = f?.some(x => x.tipo === "naocontado");
  const msgs = { novo: `recebemos seu pedido ${cod(p.id)} e estamos conferindo os itens.`, producao: `seu pedido ${cod(p.id)} está em produção.`, pronto: `seu pedido ${cod(p.id)} está pronto! Vamos combinar a ${p.entrega.toLowerCase()}?`, entregue: `obrigado pela compra! Esperamos que goste do pedido ${cod(p.id)}.`, cancelado: `seu pedido ${cod(p.id)} foi cancelado.` };
  const itens = p.itens.map((i, x) => {
    const l = c.linhas[x], z = f?.[x]; let s = "";
    if (z) s = { ok: `<span class="tag ok">Tem estoque: ${pl(z.livre, "livre", "livres")}</span>`, parcial: `<span class="tag al">Só ${z.livre} em estoque, faltam ${z.falta}</span>`, falta: `<span class="tag er">Sem estoque, produzir ${z.falta}</span>`, sob: `<span class="tag">Por encomenda, produzir ${z.falta}</span>`, naocontado: `<span class="tag al">Estoque não contado</span>` }[z.tipo];
    else if (p.status === "producao") s = i.falta ? `${i.res ? `<span class="tag ok">${pl(i.res, "reservada", "reservadas")}</span>` : ""}<span class="tag al">Produzir ${i.falta}</span><button class="b" data-a="feito" data-id="${esc(p.id)}" data-x="${x}">Produzido</button>` : `<span class="tag ok">Separado</span>`;
    if (z && z.tipo !== "sob" && R.CAT[i.id]?.combo) s += `<small>Peças do combo saem do estoque de cada item</small>`;
    else if (z && z.tipo !== "sob") s += `<label>Tenho em estoque<input id="qi-${x}" type="number" min="0" max="9999" inputmode="numeric" data-a="qtd" data-id="${esc(i.id)}" data-k="${esc(R.chave(i))}" value="${R.livre(est, i.id, R.chave(i)) ?? ""}" placeholder="0"></label>`;
    if (p.status === "novo" && (R.unit(est, i) == null)) s += `<label>Preço unitário R$<input id="pi-${x}" inputmode="decimal" data-a="orca" data-id="${esc(p.id)}" data-x="${x}" value="${i.precoManual != null ? String(i.precoManual).replace(".", ",") : ""}"></label>`;
    return `<div class="it"><img src="${img(R.CAT[i.id])}" alt=""><div><b>${i.qtd}× ${esc(i.nome)}</b><small>${esc(i.detalhe)}</small></div><b class="num">${l?.total == null ? "Definir preço" : rs(l.total)}</b>${s ? `<div class="x">${s}</div>` : ""}</div>`;
  }).join("");
  const id = esc(p.id), dif = p.status === "novo" && !c.consulta && !p.itens.some(i => i.precoManual != null) && Math.abs((p.totalVisto ?? c.total) - c.total) > .009;
  return `<section class="dt" aria-label="Pedido ${id}"><div class="cab"><div><h2>${esc(p.cliente.nome)}</h2><p class="mut">Pedido ${cod(id)}, ${quando(p.criado)}, ${esc(p.canal)}</p></div><div>${tagPag(p)}</div></div>
  <p>${esc(p.cliente.fone)}. ${esc(p.entrega)}${p.cliente.endereco ? ": " + esc(p.cliente.endereco) : ""}. Paga com ${esc(p.pagamento)}.${p.obs ? `<br>Observação: ${esc(p.obs)}` : ""}</p>
  <div>${itens}</div><div>${totais(c)}${dif ? `<p class="mut">O cliente viu ${rs(+p.totalVisto)} na loja. O preço mudou depois.</p>` : ""}</div>
  ${fi.recebido ? `<div class="gp"><div class="fz num" style="padding:0"><div><span>Recebido</span><b>${rs(fi.recebido)}</b></div><div><span>${fi.sit === "devolver" ? "A devolver" : "Falta"}</span><b>${rs(fi.sit === "devolver" ? fi.recebido : fi.falta)}</b></div></div>${R.pags(est, p).map((x, n) => `<div class="nl"><div>${rs(x.valor)}<small>${esc(x.forma)}, ${dataBr(x.em)}</small></div><button class="lk" data-a="estorna" data-id="${id}" data-n="${n}">${p.status === "cancelado" ? "Marcar como devolvido" : "Estornar"}</button></div>`).join("")}</div>` : ""}
  ${nc ? `<p class="mut">Itens não contados entram como produção. Informe quanto você tem para reservar do estoque.</p>` : ""}
  <div class="ac">${p.status === "novo" ? `<button class="b p" data-a="validar" data-id="${id}" ${c.consulta ? "disabled" : ""}>${c.consulta ? "Defina o preço para validar" : faltam ? `Validar e produzir ${pl(faltam, "peça", "peças")}` : "Validar e reservar estoque"}</button>` : p.status === "pronto" ? `<button class="b p" data-a="entregar" data-id="${id}">Marcar como entregue</button>` : p.status === "cancelado" ? `<button class="b p" data-a="reabrir" data-id="${id}">Reabrir pedido</button>` : ""}
  <a class="b" target="_blank" rel="noopener" href="${esc(zap(p.cliente.fone, `Olá, ${p.cliente.nome.split(" ")[0]}! Aqui é da Mariê 3D Ateliê: ${msgs[p.status]}${p.status === "novo" || p.status === "cancelado" || c.consulta || p.pago ? "" : ` Total: ${rs(c.total)}.${fi.recebido ? ` Já recebemos ${rs(fi.recebido)}, falta ${rs(fi.falta)}.` : ""}`}`))}">Avisar cliente</a>
  ${p.status !== "cancelado" && (fi.falta || fi.consulta) ? `<button class="b" data-a="pagar" data-id="${id}">Registrar pagamento</button>` : ""}
  ${/novo|producao|pronto/.test(p.status) ? `<button class="b er" data-a="cancelar" data-id="${id}">${confirma === p.id ? "Confirmar cancelamento" : "Cancelar pedido"}</button>` : ""}</div>
  ${p.historico?.length ? `<ul class="hi">${[...p.historico].reverse().map(h => `<li>${esc(h.txt)}, ${quando(h.em)}</li>`).join("")}</ul>` : ""}</section>`;
}
const dataBr = iso => new Date(iso).toLocaleDateString("pt-BR");
const PAG = { pago: ["ok", "Pago"], parcial: ["al", "Pago em parte"], receber: ["al", "A receber"], devolver: ["er", "Devolver"], cancelado: ["", "Cancelado"] };
const tagPag = p => { const [c, t] = PAG[R.fin(est, p).sit]; return `<span class="tag ${c}">${t}</span>`; };

/* ---------- financeiro ---------- */
let finP = "mes", finS = "abertos", pagId = null;
const PER = { mes: "Este mês", passado: "Mês passado", d30: "Últimos 30 dias", ano: "Este ano", tudo: "Todo o período" };
function periodo() {
  const h = new Date(), a = h.getFullYear(), m = h.getMonth();
  return { mes: [new Date(a, m, 1), new Date(a, m + 1, 1)], passado: [new Date(a, m - 1, 1), new Date(a, m, 1)], d30: [new Date(a, m, h.getDate() - 29), new Date(a, m, h.getDate() + 1)], ano: [new Date(a, 0, 1), new Date(a + 1, 0, 1)], tudo: [new Date(0), new Date(9e12)] }[finP];
}
function dadosFin() {
  const [i, f] = periodo(), no = iso => { const d = new Date(iso); return d >= i && d < f; }, base = pedidos.map(p => ({ p, f: R.fin(est, p) }));
  const pags = base.flatMap(({ p }) => R.pags(est, p).map(x => ({ ...x, p }))), doPer = base.filter(({ p }) => no(p.criado));
  return { base, pags, doPer, pagPer: pags.filter(x => no(x.em)), vendas: doPer.filter(({ p }) => p.status !== "cancelado") };
}
const listaFin = d => ({ abertos: d.base.filter(x => /receber|parcial/.test(x.f.sit)).reverse(), devolver: d.base.filter(x => x.f.sit === "devolver"), todos: d.doPer, pagos: d.doPer.filter(x => x.f.sit === "pago") })[finS];
// barras: uma linha por item, valor escrito ao lado
const barras = l => { const m = Math.max(...l.map(x => x.v), 0); return l.length ? `<div class="bs">${l.map(x => `<div title="${esc(x.n)}: ${rs(x.v)}"><span>${esc(x.n)}</span><i><u style="width:${m ? x.v / m * 100 : 0}%"></u></i><b class="num">${rs(x.v)}</b></div>`).join("")}</div>` : `<p class="mut">Nada no período.</p>`; };
const agrupa = (l, k, v) => { const o = {}; l.forEach(x => o[k(x)] = (o[k(x)] || 0) + v(x)); return Object.entries(o).map(([n, v]) => ({ n, v })).sort((a, b) => b.v - a.v); };
function vFin() {
  const d = dadosFin(), S = (l, f) => l.reduce((a, x) => a + f(x), 0), rec = S(d.pagPer, x => x.valor), ven = S(d.vendas, x => x.f.total), ab = d.base.filter(x => /receber|parcial/.test(x.f.sit)), dev = d.base.filter(x => x.f.sit === "devolver"), sc = d.vendas.filter(x => x.f.consulta).length;
  const h = new Date(), meses = Array.from({ length: 6 }, (_, i) => { const a = new Date(h.getFullYear(), h.getMonth() - 5 + i, 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 1); return { n: a.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(" de ", " ").replace(".", ""), v: S(d.pags.filter(x => new Date(x.em) >= a && new Date(x.em) < b), x => x.valor) }; });
  const itens = agrupa(d.vendas.flatMap(({ p }) => { const c = contaPed(p); return p.itens.map((i, x) => ({ n: i.nome, v: c.linhas?.[x]?.total || 0 })); }), x => x.n, x => x.v).filter(x => x.v).slice(0, 6);
  const l = listaFin(d), pg = pagina(l, 8, pags.fin, "fin"); pags.fin = pg.atual;
  return `<div class="bar" style="margin-top:0"><h2 style="margin-right:auto">Financeiro</h2><select id="fPer" aria-label="Período" style="width:auto">${Object.entries(PER).map(([k, n]) => `<option value="${k}" ${k === finP ? "selected" : ""}>${n}</option>`).join("")}</select></div>
  <div class="rz num"><div class="g"><span>Recebido</span><b>${rs(rec)}</b><small>${pl(d.pagPer.length, "pagamento", "pagamentos")}</small></div><div><span>Vendido</span><b>${rs(ven)}</b><small>${pl(d.vendas.length, "pedido", "pedidos")}${sc ? `, ${sc} sem preço` : ""}</small></div><div><span>Valor médio por pedido</span><b>${rs(d.vendas.length ? ven / d.vendas.length : 0)}</b><small>no período</small></div><div><span>A receber hoje</span><b>${rs(S(ab, x => x.f.falta))}</b><small>${pl(ab.length, "pedido", "pedidos")}, de qualquer data</small></div>${dev.length ? `<div><span>A devolver</span><b class="erro">${rs(S(dev, x => x.f.recebido))}</b><small>${pl(dev.length, "pedido cancelado", "pedidos cancelados")}</small></div>` : ""}</div>
  <div class="tri"><section class="cx"><h3>Recebido por mês</h3>${barras(meses)}</section><section class="cx"><h3>Recebido por forma de pagamento</h3>${barras(agrupa(d.pagPer, x => x.forma || "Outro", x => x.valor))}</section><section class="cx"><h3>Itens que mais venderam</h3>${barras(itens)}</section></div>
  <div class="bar"><select id="fSit" aria-label="Pedidos mostrados" style="width:auto;margin-right:auto">${[["abertos", `A receber, de qualquer data (${ab.length})`], ["todos", `Pedidos do período (${d.doPer.length})`], ["pagos", "Pagos do período"], ["devolver", `A devolver (${dev.length})`]].map(([k, n]) => `<option value="${k}" ${k === finS ? "selected" : ""}>${n}</option>`).join("")}</select><button class="b" data-a="copiaFin">Copiar para planilha</button>${window.claude ? "" : `<button class="b" data-a="csvFin">Baixar CSV</button>`}</div>
  <div class="cx"><div class="fr h"><span>Pedido</span><span>Total</span><span>Recebido</span><span>Falta</span><span>Situação</span><span></span></div>${pg.itens.map(({ p, f }) => `<div class="fr num"><div class="n"><b>${esc(p.cliente.nome)}</b><small>${esc(cod(p.id))}, ${dataBr(p.criado)}, ${NOMES[p.status].toLowerCase()}</small></div><div><span>Total</span>${rs(f.total)}${f.consulta ? " +" : ""}</div><div><span>Recebido</span>${rs(f.recebido)}</div><div><span>Falta</span><b>${rs(f.falta)}</b></div><div>${tagPag(p)}</div><div class="ac">${/receber|parcial/.test(f.sit) ? `<button class="b" data-a="pagar" data-id="${esc(p.id)}">Receber</button>` : ""}<button class="lk" data-a="verPed" data-id="${esc(p.id)}">Abrir</button></div></div>`).join("") || `<p class="vazio">${finS === "abertos" ? "Nada a receber." : "Nenhum pedido aqui."}</p>`}</div><nav class="pgs" aria-label="Páginas do financeiro">${pg.botoes}</nav>${pedidos.some(p => p.exemplo) ? `<p class="mut">Os valores incluem os pedidos de exemplo.</p>` : ""}`;
}
function planilha(sep) {
  const n = v => v.toFixed(2).replace(".", ","), t = v => { v = String(v).replace(/[\t\r\n]+/g, " "); if (/^[=+\-@]/.test(v)) v = "'" + v; return sep === ";" ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return [["Pedido", "Data", "Cliente", "WhatsApp", "Origem", "Andamento", "Situação", "Total", "Recebido", "Falta", "Formas"], ...listaFin(dadosFin()).map(({ p, f }) => [cod(p.id), dataBr(p.criado), p.cliente.nome, p.cliente.fone, p.canal, NOMES[p.status], PAG[f.sit][1], n(f.total), n(f.recebido), n(f.falta), [...new Set(R.pags(est, p).map(x => x.forma))].join(", ")])].map(l => l.map(t).join(sep)).join("\r\n");
}
function abrirPag(id) {
  const p = pedidos.find(x => x.id === id), f = R.fin(est, p); pagId = id;
  $("dlPag").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form id="fPag" novalidate><h2>Registrar pagamento</h2><p>${esc(p.cliente.nome)}, pedido ${esc(cod(id))}. Total ${rs(f.total)}${f.recebido ? `, já recebido ${rs(f.recebido)}` : ""}.${f.consulta ? " Ainda há item sem preço." : ""}</p>
  <label class="f">Valor recebido R$<input id="gVal" inputmode="decimal" value="${f.falta ? dec(f.falta) : ""}"></label><div class="ac">${f.falta && !f.recebido ? `<button type="button" class="b" data-a="metade" data-v="${dec(Math.round(f.total * 50) / 100)}">Entrada de 50%</button>` : ""}</div>
  <div class="dois"><label class="f">Forma<select id="gFor">${["Pix", "Dinheiro", "Cartão"].map(x => `<option ${x === p.pagamento ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="f">Data<input id="gDia" type="date" value="${R.hoje()}" max="${R.hoje()}"></label></div>
  <p class="erro" id="erPag" role="alert"></p><button class="b p">Registrar</button></form>`;
  $("dlPag").showModal(); $("gVal").select();
}
async function salvarPag() {
  const er = m => $("erPag").textContent = m, v = valor($("gVal").value), dt = $("gDia").value, forma = $("gFor").value, id = pagId; er("");
  if (!v || Number.isNaN(v)) return er("Informe o valor recebido.");
  if (!dt || dt > R.hoje()) return er("Informe uma data de hoje ou anterior.");
  const [a, m, d] = dt.split("-"), em = (dt === R.hoje() ? new Date() : new Date(a, m - 1, d, 12)).toISOString(); let passou = 0;
  const ok = await gravar(() => {
    const n = structuredClone(pedidos.find(x => x.id === id)), f = n && R.fin(est, n); if (!n || n.status === "cancelado") return null;
    if (!f.consulta && v > f.falta + .009) { passou = f.falta; return null; }
    n.pagamentos = [...R.pags(est, n), { em, valor: v, forma }]; R.quita(est, n); R.marca(n, `Recebido ${rs(v)} (${forma})`);
    return [{ tipo: "pedido", id, doc: n }];
  }, `Recebimento de ${rs(v)} registrado`);
  if (ok) $("dlPag").close(); else er(passou ? `O valor passa do que falta, que é ${rs(passou)}.` : "Não salvou. Confira e tente de novo.");
}
function vProducao() {
  const l = pedidos.filter(p => p.status === "producao").reverse().flatMap(p => p.itens.map((i, x) => ({ p, i, x })).filter(y => y.i.falta));
  const tot = {}; l.forEach(({ i }) => { const k = i.nome + (i.op ? ", " + (R.CAT[i.id]?.ops?.find(o => o.id === i.op)?.nome || "") : ""); tot[k] = (tot[k] || 0) + i.falta; });
  const pg = pagina(l, 8, pags.prod, "prod"); pags.prod = pg.atual;
  return `<h2>${l.length ? pl(l.reduce((a, y) => a + y.i.falta, 0), "peça para produzir", "peças para produzir") : "Fila de produção vazia"}</h2>${l.length ? `<p class="mut" style="margin:8px 0 12px">${Object.entries(tot).map(([n, q]) => `${q}× ${esc(n)}`).join("; ")}. Pedidos mais antigos primeiro.</p><div class="cx">` + pg.itens.map(({ p, i, x }) => `<div class="pf"><img src="${img(R.CAT[i.id])}" alt=""><div><b>${i.falta}× ${esc(i.nome)}</b><small>${esc(i.detalhe)}</small><small>${esc(p.cliente.nome)}, pedido ${esc(cod(p.id))}, ${quando(p.criado)}</small></div><button class="b" data-a="feito" data-id="${esc(p.id)}" data-x="${x}">Produzido</button></div>`).join("") + `</div><nav class="pgs" aria-label="Páginas da produção">${pg.botoes}</nav>` : `<p class="mut" style="margin-top:8px">O que faltar no estoque ao validar um pedido entra aqui.</p>`}`;
}
function vEstoque() {
  const res = {}, falta = {};
  const soma = (o, i, n) => { if (!R.encomenda(i)) R.partes(i).forEach(a => { const k = a.id + "/" + a.chave; o[k] = (o[k] || 0) + n * a.q; }); };
  pedidos.forEach(p => { if (/producao|pronto/.test(p.status)) p.itens.forEach(i => soma(res, i, i.res || 0)); if (p.status === "novo") p.itens.forEach(i => soma(falta, i, i.qtd)); });
  const q = semAcento(filtroE); let nc = 0;
  const ls = R.LISTA.filter(p => !R.removido(est, p.id) && !p.combo).flatMap(p => (p.sob ? [{ chave: "unico", nome: "" }] : R.chaves(p)).map((c, n) => {
    const k = p.id + "/" + c.chave, v = R.livre(est, p.id, c.chave), pk = c.op?.id || "unico", pr = R.preco(est, p.id, c.op?.id), pede = falta[k] || 0;
    if (!p.sob && v == null) nc++;
    if (q && !semAcento(p.nome + " " + c.nome).includes(q)) return "";
    if (soFalta && (p.sob || !(v == null ? pede : v <= 2 || pede > v))) return "";
    const s = p.sob ? `<span class="tag">Por encomenda</span>` : v == null ? `<span class="tag al">Não contado</span>` : pede > v ? `<span class="tag er">Faltam ${pede - v}</span>` : !v ? `<span class="tag er">Zerado</span>` : v <= 2 ? `<span class="tag al">Baixo</span>` : `<span class="tag ok">Em dia</span>`, i = p.id + "-" + c.chave;
    return `<div class="te"><img src="${img(p)}" alt="" loading="lazy" class="${R.ativo(est, p.id) ? "" : "off"}"><div class="n"><b>${esc(p.nome)}</b><small>${esc(c.nome)}${pede ? `${c.nome ? ", " : ""}${pede} em pedidos novos` : ""}</small></div><label><span>Livre</span>${p.sob ? `<span style="display:block">Não se aplica</span>` : `<input type="number" min="0" max="9999" inputmode="numeric" id="q-${esc(i)}" aria-label="Estoque livre de ${esc(p.nome + " " + c.nome)}" data-a="qtd" data-id="${esc(p.id)}" data-k="${esc(c.chave)}" value="${v ?? ""}" placeholder="Contar">`}</label><div class="rs num">${res[k] ? pl(res[k], "reservada", "reservadas") : `<span class="mut">Sem reserva</span>`}</div><label><span>Preço R$</span><input inputmode="decimal" id="p-${esc(i)}" aria-label="Preço de ${esc(p.nome + " " + c.nome)}" data-a="preco" data-id="${esc(p.id)}" data-k="${esc(pk)}" value="${pr == null ? "" : pr.toFixed(2).replace(".", ",")}" placeholder="Consulta"></label><div>${s}${R.ativo(est, p.id) ? "" : ` <span class="tag">Inativo</span>`}</div></div>`;
  })).filter(Boolean), pg = pagina(ls, 8, pags.est, "est"); pags.est = pg.atual;
  return `<h2>Estoque</h2><p class="mut" style="margin-top:8px">${nc ? `${pl(nc, "item ainda não foi contado", "itens ainda não foram contados")}. ` : ""}O estoque livre já desconta o que está reservado em pedidos. As mudanças valem no catálogo assim que você sai do campo.</p>
  <div class="bar"><input type="search" id="bEst" placeholder="Buscar produto" aria-label="Buscar produto" value="${esc(filtroE)}"><label class="ck"><input type="checkbox" id="soF" ${soFalta ? "checked" : ""}>Só o que precisa repor</label></div>
  <div class="cx"><div class="te h"><span></span><span>Produto</span><span>Livre</span><span>Reservado</span><span>Preço R$</span><span>Situação</span></div>${pg.itens.join("") || `<p class="vazio">Nenhum item com esse filtro.</p>`}</div><nav class="pgs" aria-label="Páginas do estoque">${pg.botoes}</nav>`;
}
const valor = s => { s = s.trim().replace(/\s|R\$/g, ""); if (!s) return null; const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s); return n >= 0 && n < 1e5 ? Math.round(n * 100) / 100 : NaN; };


/* ---------- cadastro de itens ---------- */
function vItens() {
  const cont = { ativos: 0, inativos: 0, removidos: 0 }, sit = p => R.removido(est, p.id) ? "removidos" : R.ativo(est, p.id) ? "ativos" : "inativos";
  R.LISTA.forEach(p => cont[sit(p)]++);
  const q = semAcento(filtroI), l = R.LISTA.filter(p => (filtroS === "todos" ? sit(p) !== "removidos" : sit(p) === filtroS) && (!q || semAcento(p.nome + p.cats).includes(q)));
  const pg = pagina(l, 8, pags.cad, "cad"); pags.cad = pg.atual;
  return `<div class="bar" style="margin-top:0"><h2 style="margin-right:auto">Cadastro de itens</h2><button class="b p" data-a="novoItem">Cadastrar item</button></div>
  <div class="bar"><input type="search" id="bItem" placeholder="Buscar item ou categoria" aria-label="Buscar item" value="${esc(filtroI)}"><select id="sItem" aria-label="Situação" style="width:auto">${[["todos", `Todos (${cont.ativos + cont.inativos})`], ["ativos", `Ativos (${cont.ativos})`], ["inativos", `Inativos (${cont.inativos})`], ["removidos", `Removidos (${cont.removidos})`]].map(([k, n]) => `<option value="${k}" ${k === filtroS ? "selected" : ""}>${n}</option>`).join("")}</select></div>
  <div class="cx">${pg.itens.map(p => { const s = sit(p), id = esc(p.id), vs = (p.ops ? p.ops.map(o => R.preco(est, p.id, o.id)) : [R.preco(est, p.id)]).filter(x => x != null), mi = vs.length ? Math.min(...vs) : null; return `<div class="ci"><img src="${img(p)}" alt="" class="${s === "ativos" ? "" : "off"}"><div><b>${esc(p.nome)}</b><small>${esc(p.cats.join(", "))}</small><small>${vs.length && Math.max(...vs) > mi ? "a partir de " : ""}${rs(mi)}${p.ops ? `, ${pl(p.ops.length, "opção", "opções")}` : ""}${p.combo ? `, combo com ${pl(p.combo.length, "item", "itens")}` : ""}${p.campo ? ", personalizável" : ""}${p.acab ? `, ${pl(p.acab.length, "acabamento", "acabamentos")}` : ""}</small></div>${{ ativos: `<span class="tag ok">Ativo</span>`, inativos: `<span class="tag al">Inativo</span>`, removidos: `<span class="tag er">Removido</span>` }[s]}<div class="ac">${s === "removidos" ? `<button class="b" data-a="volta" data-id="${id}">Restaurar</button>` : `<button class="b" data-a="editItem" data-id="${id}">Editar</button><button class="b" data-a="alterna" data-id="${id}">${s === "ativos" ? "Inativar" : "Ativar"}</button><button class="b er" data-a="remove" data-id="${id}">${confirma === "i-" + p.id ? "Confirmar" : "Remover"}</button>`}</div></div>`; }).join("") || `<p class="vazio">Nenhum item com esse filtro.</p>`}</div><nav class="pgs" aria-label="Páginas de itens">${pg.botoes}</nav>`;
}
const dec = v => v == null ? "" : v.toFixed(2).replace(".", ",");
const linhaVar = (o = {}) => `<div class="vr" data-o="${esc(o.id || "")}"><input class="no" maxlength="40" aria-label="Nome da opção" placeholder="Ex.: 5 cm" value="${esc(o.nome || "")}"><input class="po" inputmode="decimal" aria-label="Preço da opção" placeholder="R$" value="${o.id ? dec(R.preco(est, edit, o.id)) : ""}"><input class="co" maxlength="400" aria-label="Cores da opção, separadas por ponto e vírgula" placeholder="Cores: bege; preto" value="${esc((o.cores || []).join("; "))}"><button type="button" data-a="menosVar" aria-label="Remover opção">×</button></div>`;
const categorias = () => [...new Set([...R.LISTA.filter(p => !R.removido(est, p.id)).flatMap(p => p.cats), ...(est.config?.cats || [])])];
const linhaAc = (n, a) => `<div class="al"><label class="ck"><input type="checkbox" class="an" value="${esc(n)}" ${a ? "checked" : ""}>${esc(n)}</label><label class="mx">+ R$<input class="av" inputmode="decimal" placeholder="0,00" aria-label="Acréscimo de ${esc(n)}" value="${a?.mais ? dec(a.mais) : ""}"></label></div>`;
function linhaComb(c = {}) {
  const l = R.LISTA.filter(p => !p.combo && !R.removido(est, p.id) && p.id !== edit).sort((a, b) => a.nome.localeCompare(b.nome, "pt")).flatMap(p => R.chaves(p).map(k => ({ v: p.id + "|" + k.chave, n: p.nome + (k.nome ? ", " + k.nome : "") })));
  const v = c.id ? c.id + "|" + c.chave : ""; if (v && !l.some(x => x.v === v)) l.unshift({ v, n: c.nome });
  return `<div class="cb"><select class="ci1" aria-label="Item do combo"><option value="">Escolha o item</option>${l.map(x => `<option value="${esc(x.v)}" ${x.v === v ? "selected" : ""}>${esc(x.n)}</option>`).join("")}</select><input class="cq" type="number" min="1" max="99" inputmode="numeric" aria-label="Quantidade" value="${c.qtd || 1}"><input class="cv" inputmode="decimal" aria-label="Valor de cada" placeholder="R$ cada" value="${dec(c.valor)}"><button type="button" data-a="menosComb" aria-label="Remover do combo">×</button></div>`;
}
// lado: "desc" recalcula o final, "final" recalcula o desconto
function somaCombo(lado, abrindo) {
  const s = Math.round([...document.querySelectorAll(".cb")].reduce((a, d) => a + (d.querySelector(".ci1").value ? (valor(d.querySelector(".cv").value) || 0) * (Math.floor(+d.querySelector(".cq").value) || 0) : 0), 0) * 100) / 100;
  $("iSoma").value = rs(s);
  if (lado === "final") { const f = valor($("iFinal").value), d = s && f != null && f < s ? Math.round((1 - f / s) * 1000) / 10 : 0; if (!abrindo || f != null) $("iDesc2").value = d ? String(d).replace(".", ",") : ""; }
  else { const d = Number($("iDesc2").value.replace(",", ".")) || 0; $("iFinal").value = s ? dec(Math.round(s * (1 - Math.min(100, Math.max(0, d)) / 100) * 100) / 100) : ""; }
}
let edit = null, fotoNova = null, fotoUrl = "";
function abrirItem(id) {
  edit = id; fotoNova = null; const p = R.CAT[id] || { nome: "", desc: "", cats: [], novo: 1 };
  const cats = categorias(), tipo = p.combo ? "combo" : p.ops ? "ops" : "um", ac = [...new Set([...(p.acab || []).map(a => a.nome), ...ACABAMENTOS, ...R.LISTA.flatMap(x => (x.acab || []).map(a => a.nome))])], usa = !id || !!p.acab, marc = id ? p.acab || [] : [{ nome: ACABAMENTOS[0] }, { nome: "Pintado à mão" }], gAtual = id ? R.grupoDe(id) : "";
  $("dlItem").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form id="fItem" novalidate><h2>${id ? "Editar item" : "Cadastrar item"}</h2>
  <div class="foto"><img id="iPrev" src="${img(p)}" alt="Foto do item"><label class="f">Foto<input id="iFoto" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
  <label class="f">Nome do item<input id="iNome" maxlength="70" value="${esc(p.nome)}"></label>
  <label class="f">Descrição<textarea id="iDesc" rows="2" maxlength="300">${esc(p.desc)}</textarea></label>
  <fieldset><legend>Categorias</legend>${cats.map(c => `<label class="o"><input type="checkbox" name="iCat" value="${esc(c)}" ${p.cats.includes(c) ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</fieldset>
  <label class="f">Nova categoria (opcional)<input id="iCatN" maxlength="30"></label>
  <div class="gp"><b>Preço</b><fieldset><label class="o"><input type="radio" name="iTipo" value="um" ${tipo === "um" ? "checked" : ""}><span>Preço único</span></label><label class="o"><input type="radio" name="iTipo" value="ops" ${tipo === "ops" ? "checked" : ""}><span>Com opções (tamanho, modelo)</span></label><label class="o"><input type="radio" name="iTipo" value="combo" ${tipo === "combo" ? "checked" : ""}><span>Combo de itens</span></label></fieldset>
    <div id="gUm" class="dois" ${tipo === "um" ? "" : "hidden"}><label class="f">Preço R$<input id="iPreco" inputmode="decimal" placeholder="Vazio: sob consulta" value="${id && tipo === "um" ? dec(R.preco(est, id)) : ""}"></label><label class="f">Preço antigo R$ (opcional)<input id="iDe" inputmode="decimal" value="${p.combo ? "" : dec(p.de)}"></label></div>
    <div id="gOps" ${tipo === "ops" ? "" : "hidden"}><label class="f">O que o cliente escolhe<input id="iRot" maxlength="30" value="${esc(p.rotuloOp || "Tamanho")}"></label><div id="iVars">${(p.ops || [{}, {}]).map(linhaVar).join("")}</div><button type="button" class="lk" data-a="maisVar">Adicionar opção</button><p class="mut" style="font-size:14px">Preço vazio fica sob consulta. Separe as cores com ponto e vírgula.</p></div>
    <div id="gCombo" ${tipo === "combo" ? "" : "hidden"}><div id="iComb">${(p.combo || [{}, {}]).map(linhaComb).join("")}</div><button type="button" class="lk" data-a="maisComb">Adicionar item ao combo</button>
      <div class="tres"><label class="f">Soma dos itens<input id="iSoma" readonly tabindex="-1"></label><label class="f">Desconto %<input id="iDesc2" inputmode="decimal" placeholder="0" value="${p.desc2 ? String(p.desc2).replace(".", ",") : ""}"></label><label class="f">Valor final R$<input id="iFinal" inputmode="decimal" value="${p.combo ? dec(R.preco(est, id)) : ""}"></label></div><p class="mut" style="font-size:14px">Mude o desconto ou o valor final e o outro se ajusta. O estoque do combo vem das peças que fazem parte dele.</p></div></div>
  <div class="gp"><b>Acabamento</b><label class="ck"><input type="checkbox" id="iAc" ${usa ? "checked" : ""}>Cliente escolhe o acabamento</label>
    <div id="gAc" ${usa ? "" : "hidden"}><div id="iAcs">${ac.map(n => linhaAc(n, marc.find(a => a.nome === n))).join("")}</div><div class="ac" style="margin-top:8px"><input id="iAcN" maxlength="40" placeholder="Outro acabamento" aria-label="Outro acabamento" style="flex:1 1 180px;width:auto"><button type="button" class="b" data-a="maisAc">Incluir</button></div><p class="mut" style="font-size:14px;margin-top:8px">O primeiro marcado é o padrão e usa o estoque. Os outros são feitos por encomenda. O valor ao lado é o acréscimo no preço.</p></div></div>
  <div class="gp"><b>Personalização</b><label class="ck"><input type="checkbox" id="iTem" ${p.campo ? "checked" : ""}>Pedir uma informação ao cliente (nome, letra, logo)</label>
    <div id="gCampo" class="dois" ${p.campo ? "" : "hidden"}><label class="f">Pergunta<input id="iCampo" maxlength="50" placeholder="Ex.: Nome no enfeite" value="${esc(p.campo?.rotulo || "")}"></label><label class="ck" style="align-self:end"><input type="checkbox" id="iObr" ${p.campo && !p.campo.obrig ? "" : "checked"}>Resposta obrigatória</label></div>
    <label class="ck"><input type="checkbox" id="iSob" ${p.sob ? "checked" : ""}>Sempre feito por encomenda, sem controle de estoque</label></div>
  <label class="f">Promoção<select id="iGr"><option value="">Nenhuma</option>${Object.entries(R.PROMOS).map(([k, x]) => `<option value="${esc(k)}" ${gAtual === k ? "selected" : ""}>${esc(x.nome)}: ${R.regraTxt(x)}</option>`).join("")}</select></label>
  <p class="erro" id="erItem" role="alert"></p><div class="ac"><button class="b p" id="btItem">${id ? "Salvar alterações" : "Cadastrar"}</button><button type="button" class="b" data-a="fechar">Cancelar</button></div></form>`;
  if (tipo === "combo") somaCombo("final", true);
  $("dlItem").showModal();
}
async function encolhe(f) { // foto quadrada não é exigida; só limita o tamanho
  const b = await createImageBitmap(f), k = Math.min(1, 640 / Math.max(b.width, b.height)), c = Object.assign(document.createElement("canvas"), { width: Math.round(b.width * k), height: Math.round(b.height * k) }), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", .82));
}
async function salvarItem() {
  const v = i => $(i).value.trim(), er = m => { $("erItem").textContent = m; $("erItem").scrollIntoView({ block: "nearest" }); }, id0 = edit, velho = R.CAT[id0]; er("");
  const cats = [...document.querySelectorAll("[name=iCat]:checked")].map(x => x.value); if (v("iCatN") && !cats.includes(v("iCatN"))) cats.push(v("iCatN"));
  if (!v("iNome")) return er("Informe o nome do item.");
  if (!cats.length) return er("Escolha ou crie uma categoria.");
  const id = id0 || (semAcento(v("iNome")).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "item") + "-" + Math.random().toString(36).slice(2, 6);
  const p = { id, nome: v("iNome"), desc: v("iDesc"), cats, preco: null };
  if (velho?.semFoto) p.semFoto = 1; if (!velho || velho.novo) p.novo = 1; if (velho?.foto) p.foto = velho.foto; p.criado = velho?.criado || new Date().toISOString();
  if (document.querySelector("[name=iTipo]:checked").value === "ops") {
    p.rotuloOp = v("iRot") || "Opção"; p.ops = [];
    for (const d of document.querySelectorAll(".vr")) {
      const g = c => d.querySelector(c).value.trim(), pr = valor(g(".po")), cores = [...new Set(g(".co").split(";").map(x => x.trim()).filter(Boolean))];
      if (!g(".no")) { if (g(".po") || cores.length) return er("Dê um nome para cada opção."); continue; }
      if (Number.isNaN(pr)) return er(`Preço inválido em ${g(".no")}. Use, por exemplo, 25,00.`);
      if (cores.length > 10) return er("Use no máximo 10 cores por opção.");
      if (p.ops.some(o => semAcento(o.nome) === semAcento(g(".no")))) return er(`A opção ${g(".no")} está repetida.`);
      p.ops.push({ id: d.dataset.o || "v" + Math.random().toString(36).slice(2, 8), nome: g(".no"), preco: pr, ...(cores.length ? { cores } : {}) });
    }
    if (!p.ops.length) return er("Cadastre ao menos uma opção.");
  } else if (document.querySelector("[name=iTipo]:checked").value === "combo") {
    p.combo = [];
    for (const d of document.querySelectorAll(".cb")) {
      const [pid, chave] = d.querySelector(".ci1").value.split("|"), qtd = Math.floor(+d.querySelector(".cq").value), val = valor(d.querySelector(".cv").value), sel = d.querySelector(".ci1").selectedOptions[0]; if (!pid) continue;
      if (!(qtd >= 1 && qtd <= 99)) return er("A quantidade de cada item do combo vai de 1 a 99.");
      if (val == null || Number.isNaN(val)) return er(`Coloque o valor de ${sel.textContent}.`);
      const m = p.combo.find(c => c.id === pid && c.chave === chave); if (m) m.qtd += qtd; else p.combo.push({ id: pid, chave, nome: sel.textContent, valor: val, qtd });
    }
    if (p.combo.reduce((a, c) => a + c.qtd, 0) < 2) return er("O combo precisa de pelo menos 2 itens.");
    const soma = Math.round(p.combo.reduce((a, c) => a + c.valor * c.qtd, 0) * 100) / 100; p.preco = valor(v("iFinal"));
    if (!p.preco || Number.isNaN(p.preco)) return er("Confira o valor final do combo.");
    if (p.preco > soma) return er("O valor final não pode ser maior que a soma dos itens.");
    if (p.preco < soma) { p.de = soma; p.desc2 = Math.round((1 - p.preco / soma) * 1000) / 10; }
  } else {
    p.preco = valor(v("iPreco")); const de = valor(v("iDe"));
    if (Number.isNaN(p.preco) || Number.isNaN(de)) return er("Preço inválido. Use, por exemplo, 25,00.");
    if (de != null) { if (p.preco == null || de <= p.preco) return er("O preço antigo precisa ser maior que o preço atual."); p.de = de; }
  }
  if ($("iTem").checked) { if (!v("iCampo")) return er("Escreva a pergunta da personalização."); p.campo = { rotulo: v("iCampo"), obrig: $("iObr").checked }; }
  if ($("iSob").checked) p.sob = 1;
  if ($("iAc").checked) {
    p.acab = [];
    for (const d of document.querySelectorAll(".al")) if (d.querySelector(".an").checked) { const m = valor(d.querySelector(".av").value); if (Number.isNaN(m)) return er(`Acréscimo inválido em ${d.querySelector(".an").value}.`); p.acab.push({ nome: d.querySelector(".an").value, mais: m || 0 }); }
    if (!p.acab.length) return er("Marque ao menos um acabamento ou desligue essa opção.");
  }
  const grupo = v("iGr"), mudaPromo = grupo !== R.grupoDe(id);
  // opções e cores usadas em pedidos abertos não podem mudar de lugar nem sumir
  const nomeDe = (prod, k) => R.chaves(prod).find(c => c.chave === k)?.nome;
  if (velho && pedidos.some(x => /novo|producao|pronto/.test(x.status) && x.itens.some(i => i.id === id && (nomeDe(p, R.chave(i)) == null || (i.cor != null && nomeDe(p, R.chave(i)).split(", ").slice(1).join() !== nomeDe(velho, R.chave(i))?.split(", ").slice(1).join())))))
    return er("Há pedidos abertos com uma opção que você tirou ou mudou de ordem. Conclua esses pedidos antes ou mantenha a opção.");
  const b = $("btItem"); b.disabled = true; b.textContent = "Salvando";
  try {
    if (fotoNova) { p.foto = await BD.foto(fotoNova); delete p.semFoto; }
    const ok = await gravar(() => {
      const n = structuredClone(est[id] || {}), q = n.q || {}, antes = velho ? R.chaves(velho) : [];
      n.prod = p; delete n.precos;
      // o estoque contado acompanha a opção pelo identificador e a cor pelo nome
      if (velho) { n.q = {}; R.chaves(p).forEach(c => { const a = antes.find(z => c.op ? z.op?.id === c.op.id && (z.nome.split(", ").slice(1).join() === c.nome.split(", ").slice(1).join()) : z.chave === c.chave); if (a && q[a.chave] != null) n.q[c.chave] = q[a.chave]; }); }
      const ops = [{ tipo: "estoque", id, doc: n }];
      if (mudaPromo) ops.push(cfg(c => { c.promos = structuredClone(R.PROMOS); for (const k in c.promos) c.promos[k].itens = (c.promos[k].itens || []).filter(x => x !== id); if (grupo) c.promos[grupo]?.itens.push(id); }));
      return ops;
    }, id0 ? `${p.nome} atualizado` : `${p.nome} cadastrado e já está no catálogo`);
    if (ok) $("dlItem").close(); else er("Não salvou. Confira a conexão e tente de novo.");
  } catch (e) { console.error(e); er("Não foi possível enviar a foto. Tente outra imagem ou salve sem trocar a foto."); }
  finally { b.disabled = false; b.textContent = id0 ? "Salvar alterações" : "Cadastrar"; }
}

/* ---------- promoções, categorias e Instagram ---------- */
// altera o documento de configuração da loja
const cfg = f => { const c = structuredClone(est.config || {}); f(c); return { tipo: "estoque", id: "config", doc: c }; };
const mudaPromo = (f, txt) => gravar(() => [cfg(c => { c.promos = structuredClone(R.PROMOS); f(c.promos); })], txt);
const dia = s => s.split("-").reverse().join("/");
function vPromos() {
  const l = Object.entries(R.PROMOS), pg = pagina(l, 8, pags.promo, "promo"); pags.promo = pg.atual;
  return `<div class="bar" style="margin-top:0"><h2 style="margin-right:auto">Promoções</h2><button class="b p" data-a="novaPromo">Cadastrar promoção</button></div><p class="mut" style="margin-bottom:12px">O desconto entra sozinho no carrinho. Itens da mesma promoção podem ser misturados.</p>
  <div class="cx">${pg.itens.map(([k, x]) => { const n = (x.itens || []).filter(id => R.CAT[id] && !R.removido(est, id)), id = esc(k); return `<div class="ci sf"><div><b>${esc(x.nome)}</b><small>${R.regraTxt(x)}${x.ate ? `, até ${dia(esc(x.ate))}` : ""}</small><small>${n.length ? esc(n.slice(0, 4).map(i => R.CAT[i].nome).join(", ")) + (n.length > 4 ? ` e mais ${n.length - 4}` : "") : "Nenhum item participa ainda"}</small></div>${x.ativo === false ? `<span class="tag al">Inativa</span>` : R.vigente(x) ? `<span class="tag ok">Ativa</span>` : `<span class="tag er">Encerrada</span>`}<div class="ac"><button class="b" data-a="editPromo" data-id="${id}">Editar</button><button class="b" data-a="altPromo" data-id="${id}">${x.ativo === false ? "Ativar" : "Inativar"}</button><button class="b er" data-a="delPromo" data-id="${id}">${confirma === "p-" + k ? "Confirmar" : "Remover"}</button></div></div>`; }).join("") || `<p class="vazio">Nenhuma promoção cadastrada.</p>`}</div><nav class="pgs" aria-label="Páginas de promoções">${pg.botoes}</nav>`;
}
let editP = null;
function abrirPromo(k) {
  editP = k; const x = R.PROMOS[k] || { nome: "", pct: 10, min: 1, itens: [] }, t = x.pct ? "pct" : x.pacote ? "pacote" : "min", op = (v, n) => `<label class="o"><input type="radio" name="pTipo" value="${v}" ${t === v ? "checked" : ""}><span>${n}</span></label>`;
  $("dlPromo").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form id="fPromo" novalidate><h2>${k ? "Editar promoção" : "Cadastrar promoção"}</h2>
  <label class="f">Nome da promoção<input id="pNome" maxlength="50" placeholder="Ex.: Semana dos amigurumis" value="${esc(x.nome)}"></label>
  <fieldset><legend>Tipo de desconto</legend>${op("pct", "Desconto em %")}${op("min", "Preço menor por quantidade")}${op("pacote", "Leve vários por um valor")}</fieldset>
  <div class="tres"><label class="f"><span id="pL1"></span><input id="pQtd" type="number" min="1" max="99" inputmode="numeric" value="${x.pacote || x.min || 1}"></label><label class="f"><span id="pL2"></span><input id="pVal" inputmode="decimal" value="${x.pct ? String(x.pct).replace(".", ",") : dec(x.preco)}"></label><label class="f">Válida até (opcional)<input id="pAte" type="date" value="${esc(x.ate || "")}"></label></div>
  <fieldset class="gp" style="display:block"><b>Itens que participam</b><input type="search" id="pBusca" placeholder="Filtrar itens" aria-label="Filtrar itens" style="margin:10px 0"><div class="es">${R.LISTA.filter(p => !R.removido(est, p.id)).sort((a, b) => a.nome.localeCompare(b.nome, "pt")).map(p => { const g = R.grupoDe(p.id); return `<label class="ck" data-n="${esc(semAcento(p.nome + p.cats))}"><input type="checkbox" name="pIt" value="${esc(p.id)}" ${(x.itens || []).includes(p.id) ? "checked" : ""}><span>${esc(p.nome)}${g && g !== k ? `<small class="mut"> (sai de ${esc(R.PROMOS[g].nome)})</small>` : ""}</span></label>`; }).join("")}</div></fieldset>
  <p class="erro" id="erPromo" role="alert"></p><div class="ac"><button class="b p">${k ? "Salvar alterações" : "Cadastrar"}</button><button type="button" class="b" data-a="fechar">Cancelar</button></div></form>`;
  rotPromo(); $("dlPromo").showModal();
}
function rotPromo() { const t = document.querySelector("[name=pTipo]:checked").value; $("pL1").textContent = t === "pacote" ? "Quantas peças" : "A partir de quantas"; $("pL2").textContent = { pct: "Desconto %", min: "Preço de cada R$", pacote: "Valor do conjunto R$" }[t]; }
async function salvarPromo() {
  const v = i => $(i).value.trim(), er = m => $("erPromo").textContent = m, t = document.querySelector("[name=pTipo]:checked").value, q = Math.floor(+v("pQtd")), val = valor(v("pVal")), itens = [...document.querySelectorAll("[name=pIt]:checked")].map(x => x.value); er("");
  if (!v("pNome")) return er("Dê um nome para a promoção.");
  if (!(q >= 1 && q <= 99)) return er("A quantidade vai de 1 a 99.");
  if (!val || Number.isNaN(val)) return er(t === "pct" ? "Informe o desconto em %." : "Informe o valor.");
  if (t === "pct" && val > 90) return er("O desconto vai de 1% a 90%.");
  if (t !== "pct" && q < 2) return er("Esse tipo de promoção começa em 2 peças.");
  if (!itens.length) return er("Marque ao menos um item.");
  const x = { nome: v("pNome"), itens, ativo: R.PROMOS[editP]?.ativo !== false, ...(v("pAte") ? { ate: v("pAte") } : {}), ...(t === "pct" ? { pct: val, min: q } : t === "min" ? { min: q, preco: val } : { pacote: q, preco: val }) }, k = editP || "p" + Math.random().toString(36).slice(2, 8);
  if (await mudaPromo(l => { for (const o in l) if (o !== k) l[o].itens = (l[o].itens || []).filter(i => !itens.includes(i)); l[k] = x; }, `Promoção ${x.nome} salva`)) $("dlPromo").close(); else er("Não salvou. Confira a conexão e tente de novo.");
}
function vCats() {
  const l = categorias(), pg = pagina(l, 8, pags.cat, "cat"); pags.cat = pg.atual;
  return `<h2>Categorias</h2><form id="fCat" class="bar" novalidate><input id="nCat" maxlength="30" placeholder="Nome da nova categoria" aria-label="Nome da nova categoria" style="flex:1 1 220px;width:auto"><button class="b p">Cadastrar categoria</button></form><p class="erro" id="erCat" role="alert"></p>
  <div class="cx">${pg.itens.map(c => { const n = R.LISTA.filter(p => !R.removido(est, p.id) && p.cats.includes(c)).length; return `<div class="ci sf"><div><b>${esc(c)}</b><small>${n ? pl(n, "item", "itens") : "Sem itens, ainda não aparece no catálogo"}</small></div><span></span><div class="ac">${n ? `<button class="b" data-a="verCat" data-c="${esc(c)}">Ver itens</button>` : `<button class="b er" data-a="delCat" data-c="${esc(c)}">Remover</button>`}</div></div>`; }).join("")}</div><nav class="pgs" aria-label="Páginas de categorias">${pg.botoes}</nav>`;
}
let fotoIg = null;
function vInsta() {
  const l = U.insta(est);
  return `<h2>Instagram no catálogo</h2><p class="mut" style="margin-top:8px">Estas fotos passam na faixa do Instagram. Salve a imagem da postagem no celular ou computador e inclua aqui, com o link dela se quiser.</p>
  <form id="fIg" class="bar" novalidate><label class="f" style="flex:1 1 220px">Foto da postagem<input id="igFoto" type="file" accept="image/jpeg,image/png,image/webp"></label><label class="f" style="flex:1 1 260px">Link da postagem (opcional)<input id="igLink" type="url" placeholder="https://www.instagram.com/p/..."></label><button class="b p" style="align-self:end">Incluir</button></form><p class="erro" id="erIg" role="alert"></p>
  <div class="ig">${l.map(x => `<figure><img src="${x.img}" alt="${esc(x.alt)}"><button class="b er" data-a="delIg" data-id="${esc(x.id || "")}" data-g="${esc(x.id ? "" : x.img)}">Retirar</button></figure>`).join("") || `<p class="vazio">Nenhuma foto. A faixa não aparece no catálogo.</p>`}</div>`;
}

/* ---------- pedido lançado pela equipe ---------- */
let novos = [], esc1 = {};
function abrirNovo() {
  novos = []; const l = R.LISTA.filter(p => R.ativo(est, p.id)).sort((a, b) => a.nome.localeCompare(b.nome, "pt")); esc1 = { id: l[0]?.id };
  $("dlNovo").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form id="fNovo" novalidate><h2>Lançar pedido</h2>
  <div class="gp"><b>Itens</b><label class="f">Item<select id="nItem">${l.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join("")}</select></label><div id="nOps" class="dois"></div><div class="ac"><label class="f" style="width:100px">Quantidade<input id="nQtd" type="number" min="1" max="99" value="1" inputmode="numeric"></label><button type="button" class="b" data-a="nMais" style="align-self:end">Incluir item</button></div><div id="nLista"></div></div>
  <div class="dois"><label class="f">Cliente<input id="nNome" maxlength="80"></label><label class="f">WhatsApp com DDD<input id="nFone" type="tel" maxlength="20"></label></div>
  <div class="tres"><label class="f">Origem<select id="nCanal"><option>WhatsApp</option><option>Instagram</option><option>Balcão</option><option>Outro</option></select></label><label class="f">Como receber<select id="nEnt"><option>Retirada</option><option>Entrega</option></select></label><label class="f">Pagamento<select id="nPag"><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select></label></div>
  <label class="f" id="nBoxEnd" hidden>Endereço de entrega<textarea id="nEnd" rows="2" maxlength="250"></textarea></label><label class="f">Observações (opcional)<textarea id="nObs" rows="2" maxlength="400"></textarea></label>
  <p class="erro" id="erNovo" role="alert"></p><button class="b p" id="btNovo">Lançar pedido</button></form>`;
  novoOps(); novoLista(); $("dlNovo").showModal();
}
function novoOps() {
  const p = R.CAT[$("nItem").value]; if (!p) return; const o = p.ops?.find(x => x.id === $("nOp")?.value) || p.ops?.[0];
  $("nOps").innerHTML = (p.ops ? `<label class="f">${esc(p.rotuloOp || "Opção")}<select id="nOp">${p.ops.map(x => `<option value="${esc(x.id)}" ${x === o ? "selected" : ""}>${esc(x.nome)}, ${rs(R.preco(est, p.id, x.id))}</option>`).join("")}</select></label>` : "") + (o?.cores ? `<label class="f">Cor<select id="nCor">${o.cores.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join("")}</select></label>` : "") + (p.acab ? `<label class="f">Acabamento<select id="nAc">${p.acab.map(a => `<option value="${esc(a.nome)}">${esc(a.nome)}${a.mais ? ", + " + rs(a.mais) : ""}</option>`).join("")}</select></label>` : "") + (p.campo ? `<label class="f">${esc(p.campo.rotulo)}<input id="nTxt" maxlength="80"></label>` : "");
}
function novoLista() {
  const c = R.conta(est, novos);
  $("nLista").innerHTML = novos.length ? novos.map((i, x) => `<div class="nl"><div><b>${i.qtd}× ${esc(R.CAT[i.id].nome)}</b><small>${esc(descreve(i))}</small></div><div class="ac"><b class="num">${rs(c.linhas[x].total)}</b><button type="button" class="x44" data-a="nTira" data-x="${x}" aria-label="Remover ${esc(R.CAT[i.id].nome)}">×</button></div></div>`).join("") + totais(c) : `<p class="mut">Nenhum item incluído.</p>`;
}
function novoInclui() {
  const p = R.CAT[$("nItem").value], q = Math.floor(+$("nQtd").value), t = $("nTxt")?.value.trim(); $("erNovo").textContent = "";
  if (!(q >= 1 && q <= 99)) return $("erNovo").textContent = "A quantidade vai de 1 a 99.";
  if (p.campo?.obrig && !t) return $("erNovo").textContent = `Preencha: ${p.campo.rotulo}`;
  const i = { id: p.id, qtd: q }; if ($("nOp")) i.op = $("nOp").value; if ($("nCor")) i.cor = +$("nCor").value; if ($("nAc")) i.acab = $("nAc").value; if (t) i.texto = t;
  novos.push(i); $("nQtd").value = 1; if ($("nTxt")) $("nTxt").value = ""; novoLista();
}
async function novoSalva() {
  const v = i => $(i).value.trim(), er = m => $("erNovo").textContent = m; er("");
  if (!novos.length) return er("Inclua ao menos um item.");
  if (!v("nNome")) return er("Informe o nome do cliente.");
  if (v("nFone").replace(/\D/g, "").length < 10) return er("Informe o WhatsApp com DDD.");
  if (v("nEnt") === "Entrega" && !v("nEnd")) return er("Informe o endereço de entrega.");
  const b = $("btNovo"); b.disabled = true;
  try {
    const novoId = await BD.criar({ cliente: { nome: v("nNome"), fone: v("nFone"), endereco: v("nEnt") === "Entrega" ? v("nEnd") : "" }, entrega: v("nEnt"), pagamento: v("nPag"), obs: v("nObs"), canal: v("nCanal"), totalVisto: R.conta(est, novos).total, itens: novos.map(linha) });
    $("dlNovo").close(); vista = "pedidos"; aba = "novo"; buscaP = ""; sel = novoId; ret(); toast(`Pedido ${cod(novoId)} lançado`);
  } catch (e) { console.error(e); er("Não salvou. Confira a conexão e tente de novo."); }
  finally { b.disabled = false; }
}

/* ---------- eventos ---------- */
addEventListener("click", e => {
  apertado = false;
  const b = e.target.closest("[data-a]");
  if ($("ret").hidden || !b || b.tagName === "INPUT") return;
  const d = b.dataset, prontoTxt = (a, z) => o => o[0].doc.status === "pronto" ? a : z;
  // muda o pedido só se ele ainda estiver na situação esperada (protege contra clique duplo)
  const muda = (st, f, txt) => gravar(() => { const p = pedidos.find(x => x.id === d.id); return p && st.includes(p.status) ? f(p) : null; }, txt);
  const doc = f => p => { const n = structuredClone(p); f(n); return [{ tipo: "pedido", id: n.id, doc: n }]; };
  // altera a ficha de um item
  const ficha = (f, txt) => gravar(() => { const n = structuredClone(est[d.id] || {}); f(n); return [{ tipo: "estoque", id: d.id, doc: n }]; }, txt), nome = R.CAT[d.id]?.nome;
  if (!/^(cancelar|remove|delPromo)$/.test(d.a)) confirma = "";
  ({
    fechar: () => b.closest("dialog").close(),
    vista: () => { vista = d.v; ret(); scrollTo(0, 0); }, aba: () => { aba = d.k; buscaP = ""; sel = null; pags.ped = 1; ret(); },
    pg: () => { pags[d.l] = +d.n; ret(); $("rv").scrollIntoView({ block: "start" }); },
    sel: () => { sel = d.id; ret(); if (innerWidth <= 900) document.querySelector(".dt")?.scrollIntoView({ block: "start" }); },
    exPor: () => gravar(exemplos, "Exemplos carregados", true), exFora: () => gravar(apagarExemplos, "Exemplos apagados", true),
    validar: () => muda(["novo"], p => R.validar(est, p), prontoTxt("Tudo reservado, pedido pronto", "Validado, foi para produção")),
    feito: () => muda(["producao"], p => p.itens[d.x].falta ? R.produzido(p, +d.x) : null, prontoTxt("Pedido completo, foi para Prontos", "Peça produzida")),
    entregar: () => muda(["pronto"], doc(n => { n.status = "entregue"; R.marca(n, "Entregue"); }), "Pedido entregue"),
    pagar: () => abrirPag(d.id), metade: () => { $("gVal").value = d.v; },
    estorna: () => muda(["novo", "producao", "pronto", "entregue", "cancelado"], doc(n => { const l = [...R.pags(est, n)], [x] = l.splice(+d.n, 1); n.pagamentos = l; n.pago = false; R.quita(est, n); if (x) R.marca(n, `${n.status === "cancelado" ? "Devolvido" : "Estornado"} ${rs(x.valor)} (${x.forma})`); }), "Pagamento retirado"),
    verPed: () => { vista = "pedidos"; buscaP = cod(d.id); sel = d.id; pags.ped = 1; ret(); scrollTo(0, 0); },
    copiaFin: async () => navigator.clipboard.writeText(planilha("\t")).then(() => toast("Copiado. Cole no Excel ou no Google Planilhas.")).catch(() => toast("O navegador não deixou copiar.")),
    csvFin: () => { const u = URL.createObjectURL(new Blob(["\ufeff" + planilha(";")], { type: "text/csv" })); Object.assign(document.createElement("a"), { href: u, download: `financeiro-marie3d-${R.hoje()}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); },
    cancelar: () => { if (confirma !== d.id) { confirma = d.id; ret(); } else { confirma = ""; muda(["novo", "producao", "pronto"], p => R.cancelar(est, p), "Pedido cancelado"); } },
    reabrir: () => muda(["cancelado"], R.reabrir, "Pedido reaberto, valide de novo"),
    novoItem: () => abrirItem(null), editItem: () => abrirItem(d.id),
    maisVar: () => { $("iVars").insertAdjacentHTML("beforeend", linhaVar()); $("iVars").lastElementChild.querySelector("input").focus(); }, menosVar: () => b.parentElement.remove(),
    alterna: () => { const v = !R.ativo(est, d.id); ficha(n => n.ativo = v, v ? `${nome} ativo no catálogo` : `${nome} inativo, saiu do catálogo`); },
    remove: () => { if (confirma !== "i-" + d.id) { confirma = "i-" + d.id; ret(); } else { confirma = ""; ficha(n => n.removido = true, `${nome} removido`); } },
    volta: () => ficha(n => { delete n.removido; }, `${nome} restaurado`),
    maisComb: () => $("iComb").insertAdjacentHTML("beforeend", linhaComb()), menosComb: () => { b.parentElement.remove(); somaCombo("desc"); },
    maisAc: () => { const n = $("iAcN").value.trim(); if (!n) return $("iAcN").focus(); const j = [...document.querySelectorAll(".an")].find(x => semAcento(x.value) === semAcento(n)); if (j) j.checked = true; else $("iAcs").insertAdjacentHTML("beforeend", linhaAc(n, {})); $("iAcN").value = ""; },
    novaPromo: () => abrirPromo(null), editPromo: () => abrirPromo(d.id),
    altPromo: () => mudaPromo(l => l[d.id].ativo = l[d.id].ativo === false, "Promoção atualizada"),
    delPromo: () => { if (confirma !== "p-" + d.id) { confirma = "p-" + d.id; ret(); } else { confirma = ""; mudaPromo(l => delete l[d.id], "Promoção removida"); } },
    verCat: () => { vista = "itens"; filtroI = d.c; filtroS = "todos"; pags.cad = 1; ret(); },
    delCat: () => gravar(() => [cfg(c => c.cats = (c.cats || []).filter(x => x !== d.c))], `Categoria ${d.c} removida`),
    delIg: () => gravar(() => d.id ? [{ tipo: "estoque", id: d.id, doc: null }] : [cfg(c => c.instaFora = [...(c.instaFora || []), d.g])], "Foto retirada da faixa"),
    novoPed: abrirNovo, nMais: novoInclui, nTira: () => { novos.splice(d.x, 1); novoLista(); },
    sair: () => BD.sair().then(ret)
  })[d.a]?.();
});
addEventListener("change", e => {
  const t = e.target, d = t.dataset; if ($("ret").hidden) return;
  if (t.id === "soF") { soFalta = t.checked; pags.est = 1; ret(); }
  if (t.id === "fPer") { finP = t.value; pags.fin = 1; ret(); }
  if (t.id === "fSit") { finS = t.value; pags.fin = 1; ret(); }
  if (t.id === "sItem") { filtroS = t.value; pags.cad = 1; ret(); }
  if (t.id === "nItem" || t.id === "nOp") novoOps();
  if (t.id === "nEnt") $("nBoxEnd").hidden = t.value !== "Entrega";
  if (t.name === "iTipo") { $("gUm").hidden = t.value !== "um"; $("gOps").hidden = t.value !== "ops"; $("gCombo").hidden = t.value !== "combo";
    if (t.value === "combo") { $("iAc").checked = false; $("gAc").hidden = true; const k = document.querySelector('[name=iCat][value="Kits"]'); if (k && !document.querySelector("[name=iCat]:checked")) k.checked = true; } }
  if (t.className === "ci1") { const [pid, ch] = t.value.split("|"), c = pid && R.chaves(R.CAT[pid]).find(x => x.chave === ch); t.parentElement.querySelector(".cv").value = c ? dec(R.preco(est, pid, c.op?.id)) : ""; somaCombo("desc"); }
  if (t.id === "iFinal") somaCombo("final");
  if (t.id === "iAc") $("gAc").hidden = !t.checked;
  if (t.className === "an") return;
  if (t.name === "pTipo") rotPromo();
  if (t.id === "igFoto") fotoIg = t.files[0] || null;
  if (t.id === "iTem") { $("gCampo").hidden = !t.checked; if (t.checked) $("iSob").checked = true; }
  if (t.id === "iFoto" && t.files[0]) encolhe(t.files[0]).then(b => { if (!b) throw 0; fotoNova = b; URL.revokeObjectURL(fotoUrl); $("iPrev").src = fotoUrl = URL.createObjectURL(b); $("erItem").textContent = ""; }).catch(() => { fotoNova = null; t.value = ""; $("erItem").textContent = "Não consegui abrir essa foto. Use JPG, PNG ou WebP."; });
  if (!d.a) return;
  const nome = R.CAT[d.id]?.nome, um = (f, txt) => { t.defaultValue = t.value; gravar(() => { const n = structuredClone(est[d.id] || {}); f(n); return [{ tipo: "estoque", id: d.id, doc: n }]; }, txt); };
  const v = d.a === "qtd" ? (t.value === "" ? null : Math.floor(+t.value)) : valor(t.value);
  if (d.a === "qtd" && v != null && !(v >= 0 && v <= 9999)) return toast("Use um número de 0 a 9999.");
  if (Number.isNaN(v)) return toast("Preço inválido. Use, por exemplo, 25,00.");
  const poe = (o, k) => { if (v == null) delete o[k]; else o[k] = v; };
  if (d.a === "qtd") um(n => poe(n.q ||= {}, d.k), `Estoque de ${nome} atualizado`);
  if (d.a === "preco") um(n => poe(n.precos ||= {}, d.k), v == null ? `${nome} voltou ao preço original` : `Preço de ${nome} atualizado`);
  if (d.a === "orca") { t.defaultValue = t.value; gravar(() => { const p = structuredClone(pedidos.find(x => x.id === d.id)); poe(p.itens[d.x], "precoManual"); return [{ tipo: "pedido", id: p.id, doc: p }]; }, "Preço definido"); }
});
addEventListener("input", e => {
  const i = e.target.id, v = e.target.value;
  if (i === "bPed") { buscaP = v; sel = null; pags.ped = 1; ret(); }
  if (i === "bEst") { filtroE = v; pags.est = 1; ret(); }
  if (/^(cv|cq)$/.test(e.target.className) || i === "iDesc2") somaCombo("desc");
  if (i === "pBusca") document.querySelectorAll(".es label").forEach(l => l.hidden = !l.dataset.n.includes(semAcento(v)));
  if (i === "bItem") { filtroI = v; pags.cad = 1; ret(); }
});
addEventListener("submit", async e => {
  const id = e.target.id; if ($("ret").hidden) return; e.preventDefault();
  if (id === "fItem") salvarItem();
  if (id === "fNovo") novoSalva();
  if (id === "fPromo") salvarPromo();
  if (id === "fPag") salvarPag();
  if (id === "fCat") {
    const n = $("nCat").value.trim().replace(/\s+/g, " "); if (!n) return $("nCat").focus();
    if (["todos", "promocoes", ...categorias().map(semAcento)].includes(semAcento(n))) return $("erCat").textContent = "Essa categoria já existe.";
    $("nCat").value = ""; gravar(() => [cfg(c => c.cats = [...(c.cats || []), n])], `Categoria ${n} cadastrada`);
  }
  if (id === "fIg") {
    const er = m => $("erIg").textContent = m, l = $("igLink").value.trim(); er("");
    if (!fotoIg) return er("Escolha a foto da postagem.");
    if (l && !/^https:\/\/(www\.)?instagram\.com\//.test(l)) return er("O link precisa começar com https://www.instagram.com/");
    try {
      const b = await encolhe(fotoIg); if (!b) throw 0; const foto = await BD.foto(b); fotoIg = null; $("igLink").value = "";
      gravar(() => [{ tipo: "estoque", id: "insta-" + Math.random().toString(36).slice(2, 8), doc: { insta: { foto, link: l, criado: new Date().toISOString() } } }], "Foto incluída na faixa do Instagram");
    } catch { er("Não consegui abrir essa foto. Use JPG, PNG ou WebP."); }
  }
  if (id === "fLog") { const x = await BD.entrar($("lEmail").value, $("lSenha").value).catch(() => "Sem conexão. Tente de novo."); if (x) $("erLog").textContent = x; else { $("rv").innerHTML = ""; ret(); } }
});
addEventListener("keydown", e => { if (e.key === "Enter" && /^(nQtd|nTxt)$/.test(e.target.id)) { e.preventDefault(); novoInclui(); } });
BD.ouvir(d => { if (d.estoque !== est) { est = d.estoque; R.montar(est); } pedidos = d.pedidos; $("aviso").hidden = BD.modo !== "local"; if (BD.erro && !BD.avisou) { BD.avisou = 1; toast(BD.erro); } if (!ocupado) ret(); });
BD.ligar().catch(e => { console.error(e); toast("Sem conexão com os dados. Recarregue a página."); });
}
