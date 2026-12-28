// Retaguarda: pedidos, produção, estoque e cadastro. Só é carregada na área da equipe.
{
const { $, esc, rs, img, zap, pl, semAcento, descreve, linha, pagina, toast } = U, R = REGRAS;
const quando = iso => { const d = new Date(iso), m = (Date.now() - d) / 6e4; return m < 1 ? "agora" : m < 60 ? `há ${Math.floor(m)} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); };
const NOMES = { novo: "Validar estoque", producao: "Em produção", pronto: "Prontos", entregue: "Entregues", cancelado: "Cancelados" };
const totais = c => c.descontos.map(d => `<div class="tot pm"><span>Promoção ${esc(d.nome)}</span><span>−${rs(d.valor)}</span></div>`).join("") + `<div class="tot g num"><span>Total</span><span>${rs(c.total)}</span></div>` + (c.consulta ? `<p class="mut">${pl(c.consulta, "item tem", "itens têm")} preço sob consulta. Confirmamos o valor antes de produzir.</p>` : "");
const LINK = /^https?:/.test(LOJA.catalogo || "") ? esc(LOJA.catalogo) : "";
let est = {}, pedidos = [], vista = "pedidos", aba = "novo", sel = null, ocupado = false, confirma = "", filtroE = "", soFalta = false, buscaP = "", filtroI = "", filtroS = "todos", pags = { ped: 1, prod: 1, est: 1, cad: 1 };
$("ret").innerHTML = `<div class="rt"><div class="w"><span class="marca"><img src="img/logo.png" alt="" width="44" height="44">Retaguarda</span><div class="ab" id="ab"></div></div></div><div class="w" id="rv"></div><dialog id="dlItem" aria-label="Cadastro de item"></dialog><dialog id="dlNovo" aria-label="Lançar pedido"></dialog>`;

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
  l[3] = R.validar({}, l[3])[0].doc;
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
  $("ab").innerHTML = (aberto ? [["pedidos", "Pedidos"], ["producao", "Produção"], ["estoque", "Estoque"], ["itens", "Cadastro de itens"]].map(([k, n]) => `<button data-a="vista" data-v="${k}" aria-pressed="${k === vista}">${n}</button>`).join("") : "") + (LINK ? `<a href="${LINK}" target="_blank" rel="noopener">Ver catálogo</a>` : "") + (aberto && BD.modo === "firebase" ? `<button data-a="sair">Sair</button>` : "");
  if (!aberto) {
    if ($("fLog")) return;
    $("rv").innerHTML = BD.modo === "carregando" ? `<p class="vazio">Abrindo a retaguarda</p>` : BD.modo === "firebase" ? `<form class="login" id="fLog"><h2>Entrar na retaguarda</h2><label class="f">E-mail<input id="lEmail" type="email" autocomplete="username" required></label><label class="f">Senha<input id="lSenha" type="password" autocomplete="current-password" required></label><p class="erro" id="erLog" role="alert"></p><button class="b p">Entrar</button></form>` : `<div class="vazio"><p>Esta área é só para a equipe da loja.</p></div>`;
    return;
  }
  const el = document.activeElement, pos = el?.selectionStart, dt = document.querySelector(".dt")?.scrollTop, dig = foco && el.closest("#rv") && el.tagName === "INPUT" && el.type !== "checkbox" ? el.value : null;
  $("rv").innerHTML = vista === "pedidos" ? vPedidos() : vista === "producao" ? vProducao() : vista === "estoque" ? vEstoque() : vItens();
  if (dt) document.querySelector(".dt")?.scrollTo(0, dt);
  if (foco && $(foco) && $("rv").contains($(foco))) { const n = $(foco); if (dig != null) n.value = dig; n.focus({ preventScroll: true }); if (n.dataset.a) n.select(); else try { n.setSelectionRange(pos, pos); } catch {} }
}
function vPedidos() {
  const q = semAcento(buscaP), l = pedidos.filter(p => q ? semAcento(p.id + p.cliente.nome + p.cliente.fone + p.itens.map(i => i.nome)).includes(q) : p.status === aba);
  if (aba === "novo" && !q) l.reverse();
  const ativos = pedidos.filter(p => p.status !== "cancelado" && !p.pago), rec = ativos.reduce((a, p) => a + contaPed(p).total, 0);
  const pg = pagina(l, 8, pags.ped, "ped"); pags.ped = pg.atual;
  if (!pg.itens.some(p => p.id === sel)) sel = pg.itens[0]?.id;
  const p = pedidos.find(x => x.id === sel);
  const vaz = { novo: "Nenhum pedido esperando validação.", producao: "Nada em produção.", pronto: "Nenhum pedido pronto para entregar.", entregue: "Nenhum pedido entregue ainda.", cancelado: "Nenhum pedido cancelado." };
  return `<div class="st" role="group" aria-label="Situação">${Object.entries(NOMES).map(([k, n]) => `<button data-a="aba" data-k="${k}" aria-pressed="${k === aba && !q}"><b class="num">${pedidos.filter(x => x.status === k).length}</b><span>${n}</span></button>`).join("")}</div>
  <div class="bar"><p>A receber: <b class="num">${rs(rec)}</b> em ${pl(ativos.length, "pedido", "pedidos")}</p><input type="search" id="bPed" placeholder="Código, cliente ou peça" aria-label="Buscar pedido" value="${esc(buscaP)}"><button class="b" data-a="novoPed">Lançar pedido</button>${pedidos.some(x => x.exemplo) ? `<button class="b" data-a="exFora">Apagar exemplos</button>` : ""}</div>
  ${!pedidos.length ? `<div class="vazio"><h2 style="font-size:24px">Nenhum pedido ainda</h2><p>Os pedidos da loja aparecem aqui para você validar o estoque.<br>Quer ver como funciona? Carregue exemplos, que podem ser apagados depois.</p><button class="b p" data-a="exPor">Carregar 4 pedidos de exemplo</button></div>` : `<div class="du"><div><div class="lista">${pg.itens.map(x => { const c = contaPed(x); return `<button class="pe" data-a="sel" data-id="${esc(x.id)}" aria-pressed="${x.id === sel}"><b>${esc(x.cliente.nome)}</b><b class="r num">${rs(c.total)}${c.consulta ? " +" : ""}</b><small>${esc(x.id)}, ${quando(x.criado)}, ${pl(x.itens.reduce((a, i) => a + i.qtd, 0), "peça", "peças")}</small><span class="r">${q ? `<span class="tag">${NOMES[x.status]}</span>` : c.consulta ? `<span class="tag al">Falta preço</span>` : x.pago ? `<span class="tag ok">Pago</span>` : `<span class="tag al">A receber</span>`}</span></button>`; }).join("") || `<p class="vazio">${q ? "Nenhum pedido encontrado." : vaz[aba]}</p>`}</div><nav class="pgs" aria-label="Páginas de pedidos">${pg.botoes}</nav></div>${p && l.length ? detalhe(p) : ""}</div>`}`;
}
function detalhe(p) {
  const c = contaPed(p), f = p.status === "novo" ? R.conferir(est, p.itens) : null, faltam = f ? f.reduce((a, x) => a + x.falta, 0) : 0, nc = f?.some(x => x.tipo === "naocontado");
  const msgs = { novo: `recebemos seu pedido ${p.id} e estamos conferindo os itens.`, producao: `seu pedido ${p.id} está em produção.`, pronto: `seu pedido ${p.id} está pronto! Vamos combinar a ${p.entrega.toLowerCase()}?`, entregue: `obrigado pela compra! Esperamos que goste do pedido ${p.id}.`, cancelado: `seu pedido ${p.id} foi cancelado.` };
  const itens = p.itens.map((i, x) => {
    const l = c.linhas[x], z = f?.[x]; let s = "";
    if (z) s = { ok: `<span class="tag ok">Tem estoque: ${pl(z.livre, "livre", "livres")}</span>`, parcial: `<span class="tag al">Só ${z.livre} em estoque, faltam ${z.falta}</span>`, falta: `<span class="tag er">Sem estoque, produzir ${z.falta}</span>`, sob: `<span class="tag">Personalizado, produzir ${z.falta}</span>`, naocontado: `<span class="tag al">Estoque não contado</span>` }[z.tipo];
    else if (p.status === "producao") s = i.falta ? `${i.res ? `<span class="tag ok">${pl(i.res, "reservada", "reservadas")}</span>` : ""}<span class="tag al">Produzir ${i.falta}</span><button class="b" data-a="feito" data-id="${esc(p.id)}" data-x="${x}">Produzido</button>` : `<span class="tag ok">Separado</span>`;
    if (z && z.tipo !== "sob") s += `<label>Tenho em estoque<input id="qi-${x}" type="number" min="0" max="9999" inputmode="numeric" data-a="qtd" data-id="${esc(i.id)}" data-k="${esc(R.chave(i))}" value="${R.livre(est, i.id, R.chave(i)) ?? ""}" placeholder="0"></label>`;
    if (p.status === "novo" && (R.preco(est, i.id, i.op) == null)) s += `<label>Preço unitário R$<input id="pi-${x}" inputmode="decimal" data-a="orca" data-id="${esc(p.id)}" data-x="${x}" value="${i.precoManual != null ? String(i.precoManual).replace(".", ",") : ""}"></label>`;
    return `<div class="it"><img src="${img(R.CAT[i.id])}" alt=""><div><b>${i.qtd}× ${esc(i.nome)}</b><small>${esc(i.detalhe)}</small></div><b class="num">${l?.total == null ? "Definir preço" : rs(l.total)}</b>${s ? `<div class="x">${s}</div>` : ""}</div>`;
  }).join("");
  const id = esc(p.id), dif = p.status === "novo" && !c.consulta && !p.itens.some(i => i.precoManual != null) && Math.abs((p.totalVisto ?? c.total) - c.total) > .009;
  return `<section class="dt" aria-label="Pedido ${id}"><div class="cab"><div><h2>${esc(p.cliente.nome)}</h2><p class="mut">Pedido ${id}, ${quando(p.criado)}, ${esc(p.canal)}</p></div><div>${p.pago ? `<span class="tag ok">Pago</span>` : `<span class="tag al">A receber</span>`}</div></div>
  <p>${esc(p.cliente.fone)}. ${esc(p.entrega)}${p.cliente.endereco ? ": " + esc(p.cliente.endereco) : ""}. Paga com ${esc(p.pagamento)}.${p.obs ? `<br>Observação: ${esc(p.obs)}` : ""}</p>
  <div>${itens}</div><div>${totais(c)}${dif ? `<p class="mut">O cliente viu ${rs(+p.totalVisto)} na loja. O preço mudou depois.</p>` : ""}</div>
  ${nc ? `<p class="mut">Itens não contados entram como produção. Informe quanto você tem para reservar do estoque.</p>` : ""}
  <div class="ac">${p.status === "novo" ? `<button class="b p" data-a="validar" data-id="${id}" ${c.consulta ? "disabled" : ""}>${c.consulta ? "Defina o preço para validar" : faltam ? `Validar e produzir ${pl(faltam, "peça", "peças")}` : "Validar e reservar estoque"}</button>` : p.status === "pronto" ? `<button class="b p" data-a="entregar" data-id="${id}">Marcar como entregue</button>` : p.status === "cancelado" ? `<button class="b p" data-a="reabrir" data-id="${id}">Reabrir pedido</button>` : ""}
  <a class="b" target="_blank" rel="noopener" href="${esc(zap(p.cliente.fone, `Olá, ${p.cliente.nome.split(" ")[0]}! Aqui é da Mariê 3D Ateliê: ${msgs[p.status]}${p.status === "novo" || p.status === "cancelado" || c.consulta || p.pago ? "" : ` Total: ${rs(c.total)}.`}`))}">Avisar cliente</a>
  ${p.status !== "cancelado" ? `<button class="b" data-a="pago" data-id="${id}">${p.pago ? "Desmarcar pagamento" : "Marcar como pago"}</button>` : ""}
  ${/novo|producao|pronto/.test(p.status) ? `<button class="b er" data-a="cancelar" data-id="${id}">${confirma === p.id ? "Confirmar cancelamento" : "Cancelar pedido"}</button>` : ""}</div>
  ${p.historico?.length ? `<ul class="hi">${[...p.historico].reverse().map(h => `<li>${esc(h.txt)}, ${quando(h.em)}</li>`).join("")}</ul>` : ""}</section>`;
}
function vProducao() {
  const l = pedidos.filter(p => p.status === "producao").reverse().flatMap(p => p.itens.map((i, x) => ({ p, i, x })).filter(y => y.i.falta));
  const tot = {}; l.forEach(({ i }) => { const k = i.nome + (i.op ? ", " + (R.CAT[i.id]?.ops?.find(o => o.id === i.op)?.nome || "") : ""); tot[k] = (tot[k] || 0) + i.falta; });
  const pg = pagina(l, 8, pags.prod, "prod"); pags.prod = pg.atual;
  return `<h2>${l.length ? pl(l.reduce((a, y) => a + y.i.falta, 0), "peça para produzir", "peças para produzir") : "Fila de produção vazia"}</h2>${l.length ? `<p class="mut" style="margin:8px 0 12px">${Object.entries(tot).map(([n, q]) => `${q}× ${esc(n)}`).join("; ")}. Pedidos mais antigos primeiro.</p><div class="cx">` + pg.itens.map(({ p, i, x }) => `<div class="pf"><img src="${img(R.CAT[i.id])}" alt=""><div><b>${i.falta}× ${esc(i.nome)}</b><small>${esc(i.detalhe)}</small><small>${esc(p.cliente.nome)}, pedido ${esc(p.id)}, ${quando(p.criado)}</small></div><button class="b" data-a="feito" data-id="${esc(p.id)}" data-x="${x}">Produzido</button></div>`).join("") + `</div><nav class="pgs" aria-label="Páginas da produção">${pg.botoes}</nav>` : `<p class="mut" style="margin-top:8px">O que faltar no estoque ao validar um pedido entra aqui.</p>`}`;
}
function vEstoque() {
  const res = {}, falta = {};
  pedidos.forEach(p => { if (/producao|pronto/.test(p.status)) p.itens.forEach(i => { const k = i.id + "/" + R.chave(i); res[k] = (res[k] || 0) + (i.res || 0); }); if (p.status === "novo") p.itens.forEach(i => { const k = i.id + "/" + R.chave(i); falta[k] = (falta[k] || 0) + i.qtd; }); });
  const q = semAcento(filtroE); let nc = 0;
  const ls = R.LISTA.filter(p => !R.removido(est, p.id)).flatMap(p => (p.sob ? [{ chave: "unico", nome: "" }] : R.chaves(p)).map((c, n) => {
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
  <div class="cx">${pg.itens.map(p => { const s = sit(p), id = esc(p.id), vs = (p.ops ? p.ops.map(o => R.preco(est, p.id, o.id)) : [R.preco(est, p.id)]).filter(x => x != null), mi = vs.length ? Math.min(...vs) : null; return `<div class="ci"><img src="${img(p)}" alt="" class="${s === "ativos" ? "" : "off"}"><div><b>${esc(p.nome)}</b><small>${esc(p.cats.join(", "))}</small><small>${vs.length && Math.max(...vs) > mi ? "a partir de " : ""}${rs(mi)}${p.ops ? `, ${pl(p.ops.length, "opção", "opções")}` : ""}${p.campo ? ", personalizável" : ""}</small></div>${{ ativos: `<span class="tag ok">Ativo</span>`, inativos: `<span class="tag al">Inativo</span>`, removidos: `<span class="tag er">Removido</span>` }[s]}<div class="ac">${s === "removidos" ? `<button class="b" data-a="volta" data-id="${id}">Restaurar</button>` : `<button class="b" data-a="editItem" data-id="${id}">Editar</button><button class="b" data-a="alterna" data-id="${id}">${s === "ativos" ? "Inativar" : "Ativar"}</button><button class="b er" data-a="remove" data-id="${id}">${confirma === "i-" + p.id ? "Confirmar" : "Remover"}</button>`}</div></div>`; }).join("") || `<p class="vazio">Nenhum item com esse filtro.</p>`}</div><nav class="pgs" aria-label="Páginas de itens">${pg.botoes}</nav>`;
}
const dec = v => v == null ? "" : v.toFixed(2).replace(".", ",");
const linhaVar = (o = {}) => `<div class="vr" data-o="${esc(o.id || "")}"><input class="no" maxlength="40" aria-label="Nome da opção" placeholder="Ex.: 5 cm" value="${esc(o.nome || "")}"><input class="po" inputmode="decimal" aria-label="Preço da opção" placeholder="R$" value="${o.id ? dec(R.preco(est, edit, o.id)) : ""}"><input class="co" maxlength="400" aria-label="Cores da opção, separadas por ponto e vírgula" placeholder="Cores: bege; preto" value="${esc((o.cores || []).join("; "))}"><button type="button" data-a="menosVar" aria-label="Remover opção">×</button></div>`;
let edit = null, fotoNova = null, fotoUrl = "";
function abrirItem(id) {
  edit = id; fotoNova = null; const p = R.CAT[id] || { nome: "", desc: "", cats: [], novo: 1 };
  const cats = [...new Set(R.LISTA.flatMap(x => x.cats))], tipo = p.ops ? "ops" : "um";
  $("dlItem").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form id="fItem" novalidate><h2>${id ? "Editar item" : "Cadastrar item"}</h2>
  <div class="foto"><img id="iPrev" src="${img(p)}" alt="Foto do item"><label class="f">Foto<input id="iFoto" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
  <label class="f">Nome do item<input id="iNome" maxlength="70" value="${esc(p.nome)}"></label>
  <label class="f">Descrição<textarea id="iDesc" rows="2" maxlength="300">${esc(p.desc)}</textarea></label>
  <fieldset><legend>Categorias</legend>${cats.map(c => `<label class="o"><input type="checkbox" name="iCat" value="${esc(c)}" ${p.cats.includes(c) ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</fieldset>
  <label class="f">Nova categoria (opcional)<input id="iCatN" maxlength="30"></label>
  <div class="gp"><b>Preço</b><fieldset><label class="o"><input type="radio" name="iTipo" value="um" ${tipo === "um" ? "checked" : ""}><span>Preço único</span></label><label class="o"><input type="radio" name="iTipo" value="ops" ${tipo === "ops" ? "checked" : ""}><span>Com opções (tamanho, acabamento)</span></label></fieldset>
    <div id="gUm" class="dois" ${tipo === "um" ? "" : "hidden"}><label class="f">Preço R$<input id="iPreco" inputmode="decimal" placeholder="Vazio: sob consulta" value="${id && !p.ops ? dec(R.preco(est, id)) : ""}"></label><label class="f">Preço antigo R$ (opcional)<input id="iDe" inputmode="decimal" value="${dec(p.de)}"></label></div>
    <div id="gOps" ${tipo === "ops" ? "" : "hidden"}><label class="f">O que o cliente escolhe<input id="iRot" maxlength="30" value="${esc(p.rotuloOp || "Tamanho")}"></label><div id="iVars">${(p.ops || [{}, {}]).map(linhaVar).join("")}</div><button type="button" class="lk" data-a="maisVar">Adicionar opção</button><p class="mut" style="font-size:14px">Preço vazio fica sob consulta. Separe as cores com ponto e vírgula.</p></div></div>
  <div class="gp"><b>Personalização</b><label class="ck"><input type="checkbox" id="iTem" ${p.campo ? "checked" : ""}>Pedir uma informação ao cliente (nome, letra, logo)</label>
    <div id="gCampo" class="dois" ${p.campo ? "" : "hidden"}><label class="f">Pergunta<input id="iCampo" maxlength="50" placeholder="Ex.: Nome no enfeite" value="${esc(p.campo?.rotulo || "")}"></label><label class="ck" style="align-self:end"><input type="checkbox" id="iObr" ${p.campo && !p.campo.obrig ? "" : "checked"}>Resposta obrigatória</label></div>
    <label class="ck"><input type="checkbox" id="iSob" ${p.sob ? "checked" : ""}>Sempre feito por encomenda, sem controle de estoque</label></div>
  <label class="f">Promoção por quantidade<select id="iGr"><option value="">Nenhuma</option>${Object.keys(PROMOS).map(k => `<option value="${k}" ${p.grupo === k ? "selected" : ""}>${esc(PROMOS[k].nome)}: ${R.textoPromo({ grupo: k })}</option>`).join("")}</select></label>
  <p class="erro" id="erItem" role="alert"></p><div class="ac"><button class="b p" id="btItem">${id ? "Salvar alterações" : "Cadastrar"}</button><button type="button" class="b" data-a="fechar">Cancelar</button></div></form>`;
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
  } else {
    p.preco = valor(v("iPreco")); const de = valor(v("iDe"));
    if (Number.isNaN(p.preco) || Number.isNaN(de)) return er("Preço inválido. Use, por exemplo, 25,00.");
    if (de != null) { if (p.preco == null || de <= p.preco) return er("O preço antigo precisa ser maior que o preço atual."); p.de = de; }
  }
  if ($("iTem").checked) { if (!v("iCampo")) return er("Escreva a pergunta da personalização."); p.campo = { rotulo: v("iCampo"), obrig: $("iObr").checked }; }
  if ($("iSob").checked) p.sob = 1;
  if (v("iGr")) p.grupo = v("iGr");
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
      return [{ tipo: "estoque", id, doc: n }];
    }, id0 ? `${p.nome} atualizado` : `${p.nome} cadastrado e já está no catálogo`);
    if (ok) $("dlItem").close(); else er("Não salvou. Confira a conexão e tente de novo.");
  } catch (e) { console.error(e); er("Não foi possível enviar a foto. Tente outra imagem ou salve sem trocar a foto."); }
  finally { b.disabled = false; b.textContent = id0 ? "Salvar alterações" : "Cadastrar"; }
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
  $("nOps").innerHTML = (p.ops ? `<label class="f">${esc(p.rotuloOp || "Opção")}<select id="nOp">${p.ops.map(x => `<option value="${esc(x.id)}" ${x === o ? "selected" : ""}>${esc(x.nome)}, ${rs(R.preco(est, p.id, x.id))}</option>`).join("")}</select></label>` : "") + (o?.cores ? `<label class="f">Cor<select id="nCor">${o.cores.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join("")}</select></label>` : "") + (p.campo ? `<label class="f">${esc(p.campo.rotulo)}<input id="nTxt" maxlength="80"></label>` : "");
}
function novoLista() {
  const c = R.conta(est, novos);
  $("nLista").innerHTML = novos.length ? novos.map((i, x) => `<div class="nl"><div><b>${i.qtd}× ${esc(R.CAT[i.id].nome)}</b><small>${esc(descreve(i))}</small></div><div class="ac"><b class="num">${rs(c.linhas[x].total)}</b><button type="button" class="x44" data-a="nTira" data-x="${x}" aria-label="Remover ${esc(R.CAT[i.id].nome)}">×</button></div></div>`).join("") + totais(c) : `<p class="mut">Nenhum item incluído.</p>`;
}
function novoInclui() {
  const p = R.CAT[$("nItem").value], q = Math.floor(+$("nQtd").value), t = $("nTxt")?.value.trim(); $("erNovo").textContent = "";
  if (!(q >= 1 && q <= 99)) return $("erNovo").textContent = "A quantidade vai de 1 a 99.";
  if (p.campo?.obrig && !t) return $("erNovo").textContent = `Preencha: ${p.campo.rotulo}`;
  const i = { id: p.id, qtd: q }; if ($("nOp")) i.op = $("nOp").value; if ($("nCor")) i.cor = +$("nCor").value; if (t) i.texto = t;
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
    const cod = await BD.criar({ cliente: { nome: v("nNome"), fone: v("nFone"), endereco: v("nEnt") === "Entrega" ? v("nEnd") : "" }, entrega: v("nEnt"), pagamento: v("nPag"), obs: v("nObs"), canal: v("nCanal"), totalVisto: R.conta(est, novos).total, itens: novos.map(linha) });
    $("dlNovo").close(); vista = "pedidos"; aba = "novo"; buscaP = ""; sel = cod; ret(); toast(`Pedido ${cod} lançado`);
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
  if (d.a !== "cancelar" && d.a !== "remove") confirma = "";
  ({
    fechar: () => b.closest("dialog").close(),
    vista: () => { vista = d.v; ret(); scrollTo(0, 0); }, aba: () => { aba = d.k; buscaP = ""; sel = null; pags.ped = 1; ret(); },
    pg: () => { pags[d.l] = +d.n; ret(); $("rv").scrollIntoView({ block: "start" }); },
    sel: () => { sel = d.id; ret(); if (innerWidth <= 900) document.querySelector(".dt")?.scrollIntoView({ block: "start" }); },
    exPor: () => gravar(exemplos, "Exemplos carregados", true), exFora: () => gravar(apagarExemplos, "Exemplos apagados", true),
    validar: () => muda(["novo"], p => R.validar(est, p), prontoTxt("Tudo reservado, pedido pronto", "Validado, foi para produção")),
    feito: () => muda(["producao"], p => p.itens[d.x].falta ? R.produzido(p, +d.x) : null, prontoTxt("Pedido completo, foi para Prontos", "Peça produzida")),
    entregar: () => muda(["pronto"], doc(n => { n.status = "entregue"; R.marca(n, "Entregue"); }), "Pedido entregue"),
    pago: () => { const v = !pedidos.find(x => x.id === d.id).pago; muda(["novo", "producao", "pronto", "entregue"], doc(n => { n.pago = v; R.marca(n, v ? "Pagamento recebido" : "Pagamento desmarcado"); }), v ? "Pagamento registrado" : "Pagamento desmarcado"); },
    cancelar: () => { if (confirma !== d.id) { confirma = d.id; ret(); } else { confirma = ""; muda(["novo", "producao", "pronto"], p => R.cancelar(est, p), "Pedido cancelado"); } },
    reabrir: () => muda(["cancelado"], R.reabrir, "Pedido reaberto, valide de novo"),
    novoItem: () => abrirItem(null), editItem: () => abrirItem(d.id),
    maisVar: () => { $("iVars").insertAdjacentHTML("beforeend", linhaVar()); $("iVars").lastElementChild.querySelector("input").focus(); }, menosVar: () => b.parentElement.remove(),
    alterna: () => { const v = !R.ativo(est, d.id); ficha(n => n.ativo = v, v ? `${nome} ativo no catálogo` : `${nome} inativo, saiu do catálogo`); },
    remove: () => { if (confirma !== "i-" + d.id) { confirma = "i-" + d.id; ret(); } else { confirma = ""; ficha(n => n.removido = true, `${nome} removido`); } },
    volta: () => ficha(n => { delete n.removido; }, `${nome} restaurado`),
    novoPed: abrirNovo, nMais: novoInclui, nTira: () => { novos.splice(d.x, 1); novoLista(); },
    sair: () => BD.sair().then(ret)
  })[d.a]?.();
});
addEventListener("change", e => {
  const t = e.target, d = t.dataset; if ($("ret").hidden) return;
  if (t.id === "soF") { soFalta = t.checked; pags.est = 1; ret(); }
  if (t.id === "sItem") { filtroS = t.value; pags.cad = 1; ret(); }
  if (t.id === "nItem" || t.id === "nOp") novoOps();
  if (t.id === "nEnt") $("nBoxEnd").hidden = t.value !== "Entrega";
  if (t.name === "iTipo") { $("gUm").hidden = t.value !== "um"; $("gOps").hidden = t.value !== "ops"; }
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
  if (i === "bItem") { filtroI = v; pags.cad = 1; ret(); }
});
addEventListener("submit", async e => {
  const id = e.target.id; if ($("ret").hidden) return; e.preventDefault();
  if (id === "fItem") salvarItem();
  if (id === "fNovo") novoSalva();
  if (id === "fLog") { const x = await BD.entrar($("lEmail").value, $("lSenha").value).catch(() => "Sem conexão. Tente de novo."); if (x) $("erLog").textContent = x; else { $("rv").innerHTML = ""; ret(); } }
});
addEventListener("keydown", e => { if (e.key === "Enter" && /^(nQtd|nTxt)$/.test(e.target.id)) { e.preventDefault(); novoInclui(); } });
BD.ouvir(d => { if (d.estoque !== est) { est = d.estoque; R.montar(est); } pedidos = d.pedidos; $("aviso").hidden = BD.modo !== "local"; if (BD.erro && !BD.avisou) { BD.avisou = 1; toast(BD.erro); } if (!ocupado) ret(); });
BD.ligar().catch(e => { console.error(e); toast("Sem conexão com os dados. Recarregue a página."); });
}
