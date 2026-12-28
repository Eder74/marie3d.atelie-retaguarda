// Funções usadas pela loja e pela retaguarda.
{
let tt;
const $ = i => document.getElementById(i);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fone = s => { const d = String(s || "").replace(/\D/g, ""); return d.length <= 11 ? "55" + d : d; };
window.U = {
  $, esc, fone,
  rs: v => v == null ? "Sob consulta" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  // foto cadastrada (só endereços seguros) ou a foto original da pasta img
  img: p => !p ? "img/logo.png" : /^(https:\/\/|\/_blob\/|data:image\/)/.test(p.foto || "") ? esc(p.foto) : p.semFoto || p.novo ? "img/logo.png" : `img/${esc(p.id)}.jpg`,
  zap: (n, t) => `https://wa.me/${fone(n)}?text=${encodeURIComponent(t)}`,
  pl: (n, a, b) => `${n} ${n === 1 ? a : b}`,
  semAcento: s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
  descreve(i) { const p = REGRAS.CAT[i.id], o = p?.ops?.find(x => x.id === i.op); return [o?.nome, o?.cores?.[i.cor], i.texto && `${(p.campo?.rotulo || "Personalização").replace(/\?$/, "")}: ${i.texto}`].filter(Boolean).join(", "); },
  linha(i) { const n = { id: i.id, nome: REGRAS.CAT[i.id].nome, detalhe: U.descreve(i), qtd: i.qtd }; if (i.op) n.op = i.op; if (i.cor != null) n.cor = i.cor; if (i.texto) n.texto = i.texto; return n; },
  // recorte de uma página. Devolve os itens e os botões "Página 1 2 3"
  pagina(lista, por, atual, chave) {
    const n = Math.max(1, Math.ceil(lista.length / por)), a = Math.min(Math.max(1, atual), n);
    const botoes = n < 2 ? "" : `<span>Página</span>` + Array.from({ length: n }, (_, i) => `<button type="button" data-a="pg" data-l="${chave}" data-n="${i + 1}" aria-label="Página ${i + 1}" ${i + 1 === a ? 'aria-current="page"' : ""}>${i + 1}</button>`).join("");
    return { itens: lista.slice((a - 1) * por, a * por), atual: a, botoes };
  },
  toast(txt, desfazer) {
    clearTimeout(tt); const t = $("toast"), d = [...document.querySelectorAll("dialog[open]")].pop();
    (d || document.body).append(t); t.hidden = false;
    t.innerHTML = `<span>${esc(txt)}</span>${desfazer ? "<button type=button>Desfazer</button>" : ""}`;
    if (desfazer) t.querySelector("button").onclick = () => { t.hidden = true; desfazer(); };
    tt = setTimeout(() => t.hidden = true, desfazer ? 8000 : 3500);
  }
};
}
