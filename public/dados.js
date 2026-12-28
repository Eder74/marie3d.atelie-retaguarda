// Camada de dados no Firebase (Firestore e login). Sem firebase-config.js preenchido, vira demonstração neste navegador.
{
const F = window.FIREBASE, EQUIPE = !!window.PAINEL, V = "https://www.gstatic.com/firebasejs/10.14.1/", CHAVE = "marie3d-demo", ouvintes = [];
let dados = { estoque: {}, pedidos: [] }, fs, db, au, auth, versoes = {}, solta = [];
const avisa = () => ouvintes.forEach(f => f(dados));
const ordena = l => l.sort((a, b) => b.criado.localeCompare(a.criado));
const codigo = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint8Array(5)); return [...r].map(x => a[x % a.length]).join(""); };
const fim = s => String(s || "").replace(/\D/g, "").slice(-4);
const publico = p => ({ id: p.id, status: p.status, pago: !!p.pago, criado: p.criado, itens: p.itens.map(i => ({ nome: i.nome, qtd: i.qtd })),
  ...(p.valores ? { total: p.valores.total, recebido: p.pagamentos ? p.pagamentos.reduce((a, x) => a + x.valor, 0) : p.pago ? p.valores.total : 0 } : {}) });
const limpo = o => JSON.parse(JSON.stringify(o)); // o Firestore não aceita undefined
const falha = e => { console.error(e); BD.erro = "Sem conexão com os dados. Recarregue a página."; avisa(); };
const caminho = o => fs.doc(db, o.tipo === "pedido" ? "pedidos" : "estoque", o.id);

// O pedido vem de fora: garante os tipos e, até a equipe mexer, ignora preço e reserva que alguém tente forjar.
function confere(id, d) {
  const t = (v, n) => String(v ?? "").slice(0, n), c = d.cliente || {};
  return { id, status: ["novo", "producao", "pronto", "entregue", "cancelado"].includes(d.status) ? d.status : "novo", pago: d.pago === true,
    criado: d.em?.toDate ? d.em.toDate().toISOString() : t(d.criado, 30) || new Date().toISOString(),
    cliente: { nome: t(c.nome, 80), fone: t(c.fone, 20), endereco: t(c.endereco, 250) }, entrega: t(d.entrega, 20), pagamento: t(d.pagamento, 20), obs: t(d.obs, 400), canal: t(d.canal, 20), totalVisto: Number(d.totalVisto) || 0,
    historico: d.equipe === true ? d.historico || [] : [], ...(d.equipe === true && d.valores ? { valores: d.valores } : {}), ...(d.exemplo ? { exemplo: true } : {}),
    ...(d.equipe === true && Array.isArray(d.pagamentos) ? { pagamentos: d.pagamentos.map(x => ({ em: t(x.em, 30), valor: Number(x.valor) || 0, forma: t(x.forma, 20) })) } : {}),
    itens: (Array.isArray(d.itens) ? d.itens : []).slice(0, 60).map(i => {
      const n = { id: t(i?.id, 40), nome: t(i?.nome, 80), detalhe: t(i?.detalhe, 250), qtd: Math.min(99, Math.max(1, Math.floor(Number(i?.qtd)) || 1)) };
      if (typeof i?.op === "string") n.op = i.op; if (Number.isInteger(i?.cor)) n.cor = i.cor; if (i?.acab) n.acab = t(i.acab, 40); if (i?.texto) n.texto = t(i.texto, 80);
      if (d.equipe === true) for (const k of ["precoManual", "res", "falta"]) if (typeof i[k] === "number") n[k] = i[k];
      if (d.equipe === true && Array.isArray(i.partes)) n.partes = i.partes;
      return n;
    }) };
}
function escuta(tipo, colecao, quando) {
  solta.push(fs.onSnapshot(colecao, s => {
    const velho = s.docs.some(x => (versoes[tipo + "/" + x.id] || 0) > (x.data().versao || 0)); // cópia atrasada de uma gravação nossa
    if (velho) return;
    for (const k in versoes) if (k.startsWith(tipo + "/")) delete versoes[k];
    s.docs.forEach(x => versoes[tipo + "/" + x.id] = x.data().versao || 0);
    quando(s.docs); if (tipo === "estoque" && !s.metadata.fromCache) BD.pronto = true; avisa();
  }, falha));
}
const poeEstoque = docs => dados = { ...dados, estoque: Object.fromEntries(docs.map(x => [x.id, x.data()])) };
const poePedidos = docs => dados = { ...dados, pedidos: ordena(docs.map(x => confere(x.id, x.data()))) };

const BD = window.BD = {
  ligar: () => BD._l ||= BD.iniciar(),
  modo: "carregando", equipe: false, erro: "", pronto: false,
  ouvir(f) { ouvintes.push(f); f(dados); },

  async iniciar() {
    if (F.projectId) {
      const [a, f] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-firestore.js")]);
      const app = a.initializeApp(F); fs = f; db = f.getFirestore(app);
      if (EQUIPE) {
        au = await import(V + "firebase-auth.js"); auth = au.getAuth(app);
        await new Promise(ok => { const s = au.onAuthStateChanged(auth, () => { s(); ok(); }); });
        BD.modo = "firebase"; await BD.conferirEquipe();
      } else { BD.modo = "firebase"; escuta("estoque", fs.collection(db, "estoque"), poeEstoque); }
    } else {
      BD.modo = "local"; BD.equipe = true; BD.pronto = true;
      const le = () => { try { dados = JSON.parse(localStorage.getItem(CHAVE)) || dados; } catch {} };
      le(); addEventListener("storage", e => { if (e.key === CHAVE) { le(); avisa(); } });
    }
    avisa();
  },

  async conferirEquipe() {
    solta.forEach(f => f()); solta = []; versoes = {}; dados = { estoque: {}, pedidos: [] };
    const u = auth.currentUser;
    BD.equipe = !!u && (await fs.getDoc(fs.doc(db, "equipe", u.uid))).exists();
    if (BD.equipe) {
      escuta("estoque", fs.collection(db, "estoque"), poeEstoque);
      escuta("pedido", fs.query(fs.collection(db, "pedidos"), fs.orderBy("em", "desc"), fs.limit(1000)), poePedidos);
    }
    avisa();
  },

  async criar(ped) {
    if (BD.modo === "local") {
      const id = codigo();
      await BD.gravar([{ tipo: "pedido", id, doc: { ...ped, id, status: "novo", pago: false, criado: new Date().toISOString(), historico: [] } }]);
      return id;
    }
    if (BD.modo !== "firebase") throw new Error("sem banco");
    for (let k = 0; ; k++) {
      const id = codigo(), criado = new Date().toISOString(), d = limpo({ ...ped, id, status: "novo", pago: false, criado, historico: [], versao: 1 }), b = fs.writeBatch(db);
      b.set(fs.doc(db, "pedidos", id), { ...d, em: fs.serverTimestamp() });
      b.set(fs.doc(db, "acompanha", id + "-" + fim(ped.cliente.fone)), publico(d));
      try { await b.commit(); return id; } catch (e) { if (k || e.code !== "permission-denied") throw e; } // código repetido: tenta outro uma vez
    }
  },

  // ops: [{tipo:"pedido"|"estoque", id, doc}]  doc null = apagar. Grava tudo ou nada, e recusa se outra pessoa mudou antes.
  async gravar(ops) {
    if (BD.modo === "firebase") {
      const novas = await fs.runTransaction(db, async t => {
        const atuais = await Promise.all(ops.map(o => t.get(caminho(o)))), nv = [];
        ops.forEach((o, x) => {
          const s = atuais[x], v = s.exists() ? s.data().versao || 0 : null, k = o.tipo + "/" + o.id;
          if (v !== (versoes[k] ?? null)) throw new Error("versao desatualizada");
          if (!o.doc) { t.delete(caminho(o)); nv.push([k, null]); }
          else {
            const n = limpo(o.doc); delete n.em; n.versao = (v || 0) + 1;
            if (o.tipo === "pedido") { n.equipe = true; n.em = s.exists() && s.data().em || fs.Timestamp.fromDate(new Date(n.criado)); }
            t.set(caminho(o), n); nv.push([k, n.versao]);
          }
          if (o.tipo === "pedido") {
            const p = o.doc || dados.pedidos.find(y => y.id === o.id), r = p && fs.doc(db, "acompanha", o.id + "-" + fim(p.cliente.fone));
            if (r) o.doc ? t.set(r, limpo(publico(p))) : t.delete(r);
          }
        });
        return nv;
      });
      novas.forEach(([k, v]) => { if (v == null) delete versoes[k]; else versoes[k] = v; });
    }
    const n = structuredClone(dados);
    for (const o of ops) {
      if (o.tipo === "estoque") { if (o.doc) n.estoque[o.id] = o.doc; else delete n.estoque[o.id]; }
      else { n.pedidos = n.pedidos.filter(x => x.id !== o.id); if (o.doc) n.pedidos.push(o.doc); }
    }
    ordena(n.pedidos); dados = n;
    if (BD.modo === "local") try { localStorage.setItem(CHAVE, JSON.stringify(n)); } catch {}
    avisa();
  },

  // A foto já chega reduzida e fica no próprio cadastro do item. Assim funciona no plano gratuito, sem o Storage.
  foto: blob => new Promise((ok, er) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = er; f.readAsDataURL(blob); }),

  async acompanhar(cod, final) {
    cod = cod.trim().toUpperCase().replace(/^#/, "");
    if (!/^[A-Z0-9]{5}$/.test(cod) || !/^\d{4}$/.test(final)) return null;
    if (BD.modo === "local") { const p = dados.pedidos.find(x => x.id === cod && fim(x.cliente.fone) === final); return p ? publico(p) : null; }
    if (BD.modo !== "firebase") throw new Error("sem banco");
    const s = await fs.getDoc(fs.doc(db, "acompanha", cod + "-" + final));
    return s.exists() ? s.data() : null;
  },

  async entrar(email, senha) {
    try { await au.signInWithEmailAndPassword(auth, email, senha); }
    catch (e) { return e.code === "auth/network-request-failed" ? "Sem conexão. Tente de novo." : e.code === "auth/too-many-requests" ? "Muitas tentativas. Espere alguns minutos." : "E-mail ou senha não conferem."; }
    await BD.conferirEquipe();
    return BD.equipe ? "" : `Este usuário ainda não está na equipe. Crie no Firestore o documento equipe/${auth.currentUser.uid}`;
  },
  async sair() { await au.signOut(auth); await BD.conferirEquipe(); }
};
}
