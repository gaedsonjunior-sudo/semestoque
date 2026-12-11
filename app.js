
/* Toast (sucesso/info, some sozinho) e Snackbar (erro com acao) */
let toastTimer = null;
function showToast(message, type = 'success') {
  let el = document.getElementById('appToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'appToast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  clearTimeout(toastTimer);
  el.className = 'app-toast show';
  el.dataset.type = type;
  el.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = message;
  el.appendChild(span);
  el.onclick = () => el.classList.remove('show');
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}
function showSnackbar(message, actionLabel, onAction) {
  let el = document.getElementById('appToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'appToast';
    el.setAttribute('role', 'alert');
    document.body.appendChild(el);
  }
  clearTimeout(toastTimer);
  el.className = 'app-toast show';
  el.dataset.type = 'error';
  el.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = message;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'app-toast-action';
  btn.textContent = actionLabel;
  btn.onclick = () => { el.classList.remove('show'); if (onAction) onAction(); };
  el.append(span, btn);
  el.onclick = null;
  toastTimer = setTimeout(() => el.classList.remove('show'), 8000);
}

/* ===== Loading em botoes + modal de avisos (padrao visual do sistema) ===== */
function setBtnLoading(btn, label, iconOnly) {
  if (!btn) return () => {};
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.classList.add('btn-loading');
  if (iconOnly) btn.classList.add('btn-loading-icon');
  if (label) btn.textContent = label;
  return () => {
    btn.disabled = false;
    btn.classList.remove('btn-loading', 'btn-loading-icon');
    btn.innerHTML = original;
  };
}
async function withBtnLoading(btn, label, fn, iconOnly) {
  if (btn && btn.disabled) return;
  const done = setBtnLoading(btn, label, iconOnly);
  try { return await fn(); } finally { done(); }
}
function showAlertModal(message, title = 'Aviso', type = 'info') {
  return new Promise(resolve => {
    let overlay = document.getElementById('appAlertModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'appAlertModal';
      overlay.className = 'app-alert-overlay';
      overlay.innerHTML = `<div class="app-alert-card" role="alertdialog" aria-modal="true">
        <h3 class="app-alert-title"></h3>
        <p class="app-alert-message"></p>
        <div class="app-alert-actions"><button type="button" class="btn btn-primary app-alert-ok">OK</button></div>
      </div>`;
      document.body.appendChild(overlay);
    }
    overlay.querySelector('.app-alert-card').dataset.type = type;
    overlay.querySelector('.app-alert-title').textContent = title;
    overlay.querySelector('.app-alert-message').textContent = message;
    overlay.classList.add('show');
    const ok = overlay.querySelector('.app-alert-ok');
    const close = () => { overlay.classList.remove('show'); resolve(true); };
    ok.onclick = close;
    overlay.onclick = e => { if (e.target === overlay) close(); };
    ok.focus();
  });
}

// ================== VARIÁVEIS GLOBAIS ==================
let acaoPendente = null;
let acaoBtnPendente = null;
let itemIdPendente = null;
let todosOsDados = [];
window.cacheProdutos = {}; // cache global

// ================== TABS ==================
window.showTab = function(tabId) {
  document.querySelectorAll(".tab-btn").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));

  document.querySelector(`.tab-btn[data-tab="${tabId}"]`).classList.add("active");
  document.getElementById(tabId).classList.add("active");

  if (tabId === 'visualizar' && !window.__listaCarregada) {
    window.__listaCarregada = true;
    carregarDados();
  }
}

// ================== MODAL MENSAGEM ==================
let msgTimer = null;
window.showMessage = function(text, type) {
  if (type === 'success') { showToast(text, 'success'); return; }
  if (type === 'loading') { showToast(text, 'info'); return; }
  const modal = document.getElementById("messageModal");
  const spinner = document.getElementById("modalSpinner");
  const icon = document.getElementById("modalStatusIcon");
  clearTimeout(msgTimer);

  spinner.style.display = type === "loading" ? "block" : "none";
  const comIcone = type === "success" || type === "error";
  icon.style.display = comIcone ? "block" : "none";
  icon.className = "msg-icon " + (type === "success" ? "ok" : "err");
  icon.innerHTML = type === "success" ? '<i class="ic ic-check-circle" aria-hidden="true"></i>' : type === "error" ? '<i class="ic ic-x-circle" aria-hidden="true"></i>' : "";

  document.getElementById("modalMessageText").textContent = text;
  modal.style.display = "flex";
  if (type === "success") msgTimer = setTimeout(closeMessageModal, 2200);
}

window.closeMessageModal = function() {
  document.getElementById("messageModal").style.display = "none";
}

// ================== MODAL DE SENHA ==================
window.closePasswordModal = function() {
  const modal = document.getElementById("passwordModal");
  modal.classList.remove("show");
  document.getElementById("passwordInput").value = "";
  acaoPendente = null;
  itemIdPendente = null;
}

window.validatePassword = function(btn) {
  if (btn && btn.disabled) return;
  const senha = document.getElementById("passwordInput").value;
  const senhaCorreta = CONFIG.SENHA_ADMIN;

  if (senha === senhaCorreta) {
    const acaoParaExecutar = acaoPendente;
    const idParaExecutar = itemIdPendente;

    const btnAcao = acaoBtnPendente;
    closePasswordModal();

    if (acaoParaExecutar === 'editar') {
      window.abrirModalEdicao(idParaExecutar, btnAcao);
    } else if (acaoParaExecutar === 'excluir') {
      window.excluirItem(idParaExecutar, btnAcao);
    } else if (acaoParaExecutar === 'baixar') {
      window.marcarComoBaixado(idParaExecutar, btnAcao);
    }
  } else {
    showMessage("Senha incorreta!", "error");
  }
}

window.solicitarSenhaParaAcao = function(acao, id, btn) {
  acaoPendente = acao;
  itemIdPendente = id;
  acaoBtnPendente = btn || null;

  const modal = document.getElementById("passwordModal");
  modal.classList.add("show");

  setTimeout(() => {
    document.getElementById("passwordInput").focus();
  }, 100);
}

// ================== MODAL DE EDIÇÃO ==================
window.closeEditModal = function() {
  const modal = document.getElementById("editModal");
  modal.classList.remove("show");
  document.getElementById("editForm").reset();
  // Ocultar campo Outros na edição
  document.getElementById("editOutrosDescricaoGroup").style.display = "none";
  itemIdPendente = null;
}

window.abrirModalEdicao = async function(id, btn) {
  const done = setBtnLoading(btn, 'Abrindo...');
  try {
    const { data, error } = await supabase
      .from("transferencias")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    document.getElementById("editFiscal").value = data.fiscal;
    document.getElementById("editCodigoBarras").value = data.codigo_barras;
    document.getElementById("editQuantidade").value = data.quantidade.toString().replace(".", ",");

    // Tratar setor com suporte a "Outros"
    const setorSelect = document.getElementById("editSetor");
    const setorOpts = Array.from(setorSelect.options).map(o => o.value);
    if (setorOpts.includes(data.setor)) {
      setorSelect.value = data.setor;
      document.getElementById("editOutrosDescricaoGroup").style.display = "none";
    } else {
      // Setor personalizado (valor de "Outros")
      setorSelect.value = "Outros";
      document.getElementById("editOutrosDescricaoGroup").style.display = "flex";
      document.getElementById("editOutrosDescricao").value = data.setor;
    }

    itemIdPendente = id;

    const modal = document.getElementById("editModal");
    modal.classList.add("show");
  } catch (err) {
    console.error("Erro ao carregar dados:", err);
    showMessage("Erro ao carregar dados para edição", "error");
  } finally { done(); }
}

// ================== FOTOS NO STORAGE ==================
// O bucket é "transferencias" e a foto_url guardada é a URL pública:
// https://<projeto>.supabase.co/storage/v1/object/public/transferencias/<arquivo>
// Para apagar, o Storage precisa só do caminho dentro do bucket (<arquivo>).
const BUCKET_FOTOS = "transferencias";
function caminhoFotoDoStorage(fotoUrl) {
  if (!fotoUrl) return null;
  const url = String(fotoUrl);
  const marcador = `/object/public/${BUCKET_FOTOS}/`;
  const i = url.indexOf(marcador);
  if (i >= 0) return decodeURIComponent(url.slice(i + marcador.length).split("?")[0]) || null;
  // Se já vier só o nome do arquivo, ele mesmo é o caminho.
  const u = url.trim();
  if (u && !u.startsWith("http")) return u.split("?")[0];
  return null;
}
async function excluirFotoDoStorage(fotoUrl) {
  const caminho = caminhoFotoDoStorage(fotoUrl);
  if (!caminho) return { apagada: false, motivo: "sem-foto" };
  const { error } = await supabase.storage.from(BUCKET_FOTOS).remove([caminho]);
  if (error) {
    // Arquivo já não existe: não é erro, a foto já está fora do Storage.
    if (/not found|não encontrado|does not exist/i.test(error.message || "")) return { apagada: true, motivo: "ja-apagada" };
    return { apagada: false, motivo: error.message || "erro-storage" };
  }
  return { apagada: true, motivo: "ok" };
}

// ================== AÇÕES DOS BOTÕES ==================
window.excluirItem = async function(id, btn) {
  const done = setBtnLoading(btn, 'Excluindo...');

  try {
    let fotoUrl = null;
    try {
      const { data } = await supabase.from("transferencias").select("foto_url").eq("id", id).single();
      fotoUrl = data ? data.foto_url : null;
    } catch (e) { console.warn("Foto do item:", e.message); }

    const { error } = await supabase
      .from("transferencias")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Apaga a foto do Storage para não deixar arquivo órfão ocupando espaço.
    // Se falhar aqui, o item já foi excluído; só registra o aviso.
    if (fotoUrl) {
      const r = await excluirFotoDoStorage(fotoUrl);
      if (!r.apagada) console.warn("Foto não apagada do Storage:", r.motivo);
    }

    showMessage("Item excluído com sucesso!", "success");
    carregarDados();
  } catch (err) {
    console.error("Erro ao excluir:", err);
    showMessage("Erro ao excluir item", "error");
  } finally { done(); }
}

window.marcarComoBaixado = async function(id, btn) {
  const done = setBtnLoading(btn, 'Baixando...');

  try {
    const { data, error: erroBusca } = await supabase
      .from("transferencias")
      .select("foto_url")
      .eq("id", id)
      .single();
    if (erroBusca) throw erroBusca;

    // Apaga a foto do Storage antes de marcar: depois da baixa ela não é
    // mais necessária, e assim não vira arquivo órfão sem referência.
    // Se não conseguir apagar, não marca como baixado, para a foto não
    // sumir do cadastro sem sair do Storage (rode storage-fotos.sql).
    if (data && data.foto_url) {
      const r = await excluirFotoDoStorage(data.foto_url);
      if (!r.apagada) throw new Error("Não foi possível apagar a foto do Storage. Rode o SQL storage-fotos.sql no Supabase e tente de novo.");
    }

    const { error } = await supabase
      .from("transferencias")
      .update({ baixa_ok: true, foto_url: null })
      .eq("id", id);

    if (error) throw error;

    showMessage("Item baixado e foto apagada!", "success");
    carregarDados();
  } catch (err) {
    console.error("Erro ao marcar:", err);
    showMessage(err.message || "Erro ao marcar item", "error");
  } finally { done(); }
}

// ================== LISTAGEM PAGINADA NO SERVIDOR ==================
// Antes: baixava o catálogo inteiro de produtos + TODOS os lançamentos a cada abertura/ação.
// Agora: só 25 linhas por vez; filtros no banco; descrição buscada apenas dos códigos da página.
const PAGE_SIZE = 25;
let paginaAtual = 1, totalRegistros = 0, reqSeq = 0;

function escHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
const esc_like = v => v.replace(/[%_\\]/g, '\\$&');

function montarQuery(select, opts) {
  const fiscal = document.getElementById("filtroFiscal").value.trim();
  const setor = document.getElementById("filtroSetor").value;
  const codigo = document.getElementById("filtroCodigo").value.trim();
  const ok = document.getElementById("filtroBaixaOk").checked;
  const pend = document.getElementById("filtroPendente").checked;

  let q = supabase.from("transferencias").select(select, opts);
  if (fiscal) q = q.ilike("fiscal", `%${esc_like(fiscal)}%`);
  if (setor) q = q.eq("setor", setor);
  if (codigo) q = q.ilike("codigo_barras", `%${esc_like(codigo)}%`);
  if (ok && !pend) q = q.eq("baixa_ok", true);
  if (pend && !ok) q = q.eq("baixa_ok", false);
  return q;
}

async function carregarDescricoes(codigos) {
  const faltam = [...new Set(codigos.map(c => String(c ?? '').trim()).filter(c => c && !(c in window.cacheProdutos)))];
  if (!faltam.length) return;
  const { data, error } = await supabase.from("produtos").select("codigo_barras, descricao").in("codigo_barras", faltam);
  if (error) { console.warn("Produtos:", error.message); return; }
  faltam.forEach(c => { window.cacheProdutos[c] = null; });
  (data || []).forEach(p => { window.cacheProdutos[String(p.codigo_barras).trim()] = p.descricao; });
}

function getDescricaoProduto(codigo) {
  return codigo ? (window.cacheProdutos[String(codigo).trim()] || null) : null;
}

window.aplicarFiltros = function() { paginaAtual = 1; carregarDados(); }

window.irPagina = function(delta, btn) { paginaAtual = Math.max(1, paginaAtual + delta); carregarDados(btn, 'Carregando...'); }

window.carregarDados = async function(btn, label) {
  if (btn && btn.disabled) return;
  const done = setBtnLoading(btn, label || 'Atualizando...');
  try { await carregarDadosInterno(); } finally { done(); }
}
async function carregarDadosInterno() {
  const seq = ++reqSeq; // ignora respostas antigas se o usuário filtrar rápido
  document.getElementById("visualizar").classList.add("is-loading");
  try {
    const from = (paginaAtual - 1) * PAGE_SIZE;
    const { data, error, count } = await montarQuery("*", { count: "exact" })
      .order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1);
    if (seq !== reqSeq) return;
    if (error) throw error;

    const ultima = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));
    if (!data.length && paginaAtual > ultima) { paginaAtual = ultima; return carregarDadosInterno(); }

    totalRegistros = count || 0;
    await carregarDescricoes(data.map(d => d.codigo_barras));
    if (seq !== reqSeq) return;
    renderizarTabela(data);
    atualizarPager();
    atualizarSummary(seq);
  } catch (err) {
    if (seq !== reqSeq) return;
    console.error(err);
    showSnackbar("Erro ao carregar dados.", "Tentar novamente", () => carregarDados());
  } finally {
    if (seq === reqSeq) document.getElementById("visualizar").classList.remove("is-loading");
  }
}

function atualizarPager() {
  const pager = document.getElementById("pager");
  const ultima = Math.max(1, Math.ceil(totalRegistros / PAGE_SIZE));
  pager.hidden = totalRegistros === 0;
  const ini = (paginaAtual - 1) * PAGE_SIZE + 1;
  document.getElementById("pagerInfo").textContent = `Exibindo ${ini}–${Math.min(paginaAtual * PAGE_SIZE, totalRegistros)} de ${totalRegistros}`;
  document.getElementById("pagerPage").textContent = `Página ${paginaAtual} de ${ultima}`;
  document.getElementById("pgPrev").disabled = paginaAtual <= 1;
  document.getElementById("pgNext").disabled = paginaAtual >= ultima;
}

const fmtQtd = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
function pillsHTML(total, baixados, qtd) {
  const pend = baixados === null ? '…' : total - baixados;
  return `
    <div class="summary-pill">Total <span>${total}</span></div>
    <div class="summary-pill"><i class="ic ic-check-circle" aria-hidden="true"></i> Baixados <span>${baixados ?? '…'}</span></div>
    <div class="summary-pill"><i class="ic ic-clock" aria-hidden="true"></i> Pendentes <span>${pend}</span></div>
    <div class="summary-pill"><i class="ic ic-sigma" aria-hidden="true"></i> Qtd. total <span>${qtd === null ? '…' : qtd === undefined ? '—' : fmtQtd(qtd)}</span></div>`;
}

// Totais do filtro inteiro (não só da página) calculados no banco, em paralelo
async function atualizarSummary(seq) {
  const bar = document.getElementById("summaryBar");
  document.getElementById("countLabel").textContent = `${totalRegistros} registro${totalRegistros !== 1 ? 's' : ''}`;
  bar.innerHTML = pillsHTML(totalRegistros, null, null);
  try {
    const paginas = Math.ceil(totalRegistros / 1000);
    const [baixados, ...somas] = await Promise.all([
      montarQuery("id", { count: "exact", head: true }).eq("baixa_ok", true).then(r => r.count || 0),
      ...(paginas <= 20 ? Array.from({ length: paginas }, (_, i) =>
        montarQuery("quantidade").order("id").range(i * 1000, i * 1000 + 999).then(r => (r.data || []))) : [])
    ]);
    if (seq !== reqSeq) return;
    const qtd = paginas <= 20 ? somas.flat().reduce((a, i) => a + (parseFloat(i.quantidade) || 0), 0) : undefined;
    bar.innerHTML = pillsHTML(totalRegistros, baixados, qtd);
  } catch (e) { console.warn("Resumo:", e.message); }
}

window.renderizarTabela = function(data) {
  const tbody = document.getElementById("dataTableBody");
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-state-icon"><i class="ic ic-search" aria-hidden="true"></i></div><div class="empty-state-text">Nenhum registro encontrado com esses filtros</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(item => {
    const descricao = getDescricaoProduto(item.codigo_barras);
    const setorExibir = item.setor_outros_descricao ? item.setor_outros_descricao : item.setor;
    const id = escHtml(item.id);
    return `
      <tr>
        <td>${escHtml(item.fiscal)}</td>
        <td>${escHtml(setorExibir)}</td>
        <td class="td-mono">${escHtml(item.codigo_barras)}</td>
        <td class="td-desc ${descricao ? '' : 'nao-cadastrado'}" title="${escHtml(descricao || 'Produto não cadastrado')}">${descricao ? escHtml(descricao) : 'Produto não cadastrado'}</td>
        <td>${escHtml(item.quantidade)}</td>
        <td>${item.foto_url ? `<a class="photo-link" href="${escHtml(item.foto_url)}" target="_blank" rel="noopener" title="Ver foto" aria-label="Ver foto"><i class="ic ic-camera" aria-hidden="true"></i></a>` : '<span class="foto-apagada" title="Foto apagada após a baixa">—</span>'}</td>
        <td><span class="badge ${item.baixa_ok ? 'badge-ok' : 'badge-pendente'}">${item.baixa_ok ? 'Baixado' : 'Pendente'}</span></td>
        <td class="td-mono" style="font-size:12px;">${new Date(item.created_at).toLocaleString('pt-BR')}</td>
        <td><div class="actions">
          <button class="btn-action" onclick="solicitarSenhaParaAcao('editar', '${id}', this)"><i class="ic ic-pencil" aria-hidden="true"></i> Editar</button>
          <button class="btn-action btn-action-del" onclick="solicitarSenhaParaAcao('excluir', '${id}', this)" aria-label="Excluir"><i class="ic ic-trash" aria-hidden="true"></i></button>
          ${!item.baixa_ok ? `<button class="btn-action btn-action-baixar" onclick="solicitarSenhaParaAcao('baixar', '${id}', this)"><i class="ic ic-check" aria-hidden="true"></i> Baixar</button>` : ''}
        </div></td>
      </tr>`;
  }).join('');
}

// Fotos de celular têm 3–8 MB; reduz para no máx. 1200px e qualidade 0.72
// (antes: 1600px / 0.8). O código de barras continua legível e o arquivo
// cai para algo em torno de 120–250 KB, em vez de 400–800 KB.
async function comprimirImagem(file, max = 1200, qualidade = 0.72) {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const esc = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * esc); c.height = Math.round(bmp.height * esc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', qualidade));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { return file; }
}

// ================== ENVIO DE E-MAIL ==================
async function enviarEmailCadastro(registro) {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/enviar-email-transferencias`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ registro })
    });
    const json = await res.json();
    console.log(json.enviado ? "✅ E-mail enviado" : "⚠️ E-mail não enviado:", json);
  } catch (err) {
    console.warn("⚠️ Erro e-mail (ignorado):", err.message);
  }
}

// ================== INICIALIZAÇÃO ==================
document.addEventListener('DOMContentLoaded', () => {
  console.log("=== APP CARREGADO ===");

  // Máscara quantidade
  function mascaraQuantidade(e) {
    let v = e.target.value.replace(/\D/g, "");
    if (v.length > 3) {
      v = v.slice(0, -3) + "," + v.slice(-3);
    }
    e.target.value = v;
  }

  document.getElementById("quantidade").addEventListener("input", mascaraQuantidade);
  document.getElementById("editQuantidade").addEventListener("input", mascaraQuantidade);

  // Foto: câmera e galeria com input unificado
  function handleFotoSelecionada(file) {
    if (!file) return;
    // Guarda o arquivo no dataTransfer do input oculto
    const dt = new DataTransfer();
    dt.items.add(file);
    document.getElementById("foto").files = dt.files;

    const preview = document.getElementById("imagePreview");
    preview.src = URL.createObjectURL(file);
    preview.style.display = "block";

    const status = document.getElementById("fotoStatus");
    if (status) status.textContent = "Foto selecionada: " + file.name;
  }

  document.getElementById("fotoCamera").addEventListener("change", (e) => {
    handleFotoSelecionada(e.target.files[0]);
  });

  document.getElementById("fotoGaleria").addEventListener("change", (e) => {
    handleFotoSelecionada(e.target.files[0]);
  });

  // Enter no campo senha
  document.getElementById("passwordInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      validatePassword();
    }
  });

  // Filtros
  document.getElementById("filtroFiscal").addEventListener("input", debounce(aplicarFiltros));
  document.getElementById("filtroSetor").addEventListener("change", aplicarFiltros);
  document.getElementById("filtroCodigo").addEventListener("input", debounce(aplicarFiltros));
  document.getElementById("filtroBaixaOk").addEventListener("change", aplicarFiltros);
  document.getElementById("filtroPendente").addEventListener("change", aplicarFiltros);

  // ===== FORMULÁRIO CADASTRO =====
  document.getElementById("transferForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("submitBtn");
    if (submitBtn.disabled) return;
    const doneSubmit = setBtnLoading(submitBtn, 'Enviando...');

    try {
      const fiscal = document.getElementById("fiscal").value.trim();
      const setorBase = document.getElementById("setor").value;
      const outrosDescricao = document.getElementById("outrosDescricao").value.trim();
      const codigoBarras = document.getElementById("codigoBarras").value.trim();
      const quantidade = parseFloat(document.getElementById("quantidade").value.replace(",", "."));
      // Aceita foto do input unificado, câmera ou galeria
      let foto = document.getElementById("foto").files[0];
      if (!foto) foto = document.getElementById("fotoCamera").files[0];
      if (!foto) foto = document.getElementById("fotoGaleria").files[0];

      if (!fiscal || !setorBase || !codigoBarras || !quantidade || !foto) {
        throw new Error("Preencha todos os campos obrigatórios");
      }

      if (setorBase === "Outros" && !outrosDescricao) {
        throw new Error("Descreva o setor para a opção 'Outros'");
      }

      // O setor salvo: se "Outros", usa descrição; senão usa o valor do select
      const setorFinal = setorBase === "Outros" ? outrosDescricao : setorBase;

      // Upload foto
      const fotoLeve = await comprimirImagem(foto);
      const nomeSeguro = fotoLeve.name.replace(/[^\w.-]/g, '_');
      const fileName = `${Date.now()}_${nomeSeguro}`;
      const { error: uploadError } = await supabase.storage.from("transferencias").upload(fileName, fotoLeve, { contentType: fotoLeve.type });
      if (uploadError) throw uploadError;

      const { data: imageData } = supabase.storage.from("transferencias").getPublicUrl(fileName);

      const { error } = await supabase.from("transferencias").insert([{
        fiscal,
        setor: setorFinal,
        codigo_barras: codigoBarras,
        quantidade,
        foto_url: imageData.publicUrl,
        baixa_ok: false
      }]);

      if (error) throw error;

      showMessage("Lançamento enviado com sucesso!", "success");
      e.target.reset();
      document.getElementById("fotoCamera").value = "";
      document.getElementById("fotoGaleria").value = "";
      document.getElementById("imagePreview").style.display = "none";
      document.getElementById("outrosDescricaoGroup").style.display = "none";
      const st = document.getElementById("fotoStatus");
      if (st) st.textContent = "Nenhuma foto selecionada";

      // Envia e-mail em background (não bloqueia o cadastro)
      enviarEmailCadastro({ fiscal, setor: setorFinal, codigo_barras: codigoBarras, quantidade });

    } catch (err) {
      console.error(err);
      showMessage(err.message, "error");
    } finally { doneSubmit(); }
  });

  // ===== FORMULÁRIO EDIÇÃO =====
  document.getElementById("editForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const editBtn = e.target.querySelector('button[type="submit"]');
    if (editBtn.disabled) return;
    const doneEdit = setBtnLoading(editBtn, 'Salvando...');

    try {
      const fiscal = document.getElementById("editFiscal").value.trim();
      const setorBase = document.getElementById("editSetor").value;
      const outrosDescricao = document.getElementById("editOutrosDescricao").value.trim();
      const codigoBarras = document.getElementById("editCodigoBarras").value.trim();
      const quantidade = parseFloat(document.getElementById("editQuantidade").value.replace(",", "."));

      if (!fiscal || !setorBase || !codigoBarras || !quantidade) {
        throw new Error("Preencha todos os campos");
      }

      if (setorBase === "Outros" && !outrosDescricao) {
        throw new Error("Descreva o setor para a opção 'Outros'");
      }

      const setorFinal = setorBase === "Outros" ? outrosDescricao : setorBase;

      const { error } = await supabase
        .from("transferencias")
        .update({ fiscal, setor: setorFinal, codigo_barras: codigoBarras, quantidade })
        .eq("id", itemIdPendente);

      if (error) throw error;

      showMessage("Item atualizado com sucesso!", "success");
      closeEditModal();
      carregarDados();
    } catch (err) {
      console.error(err);
      showMessage(err.message, "error");
    } finally { doneEdit(); }
  });
});
