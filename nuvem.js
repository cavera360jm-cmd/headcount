/* ============================================================
   nuvem.js — liga o simulador ao Supabase
   Carregar DEPOIS do app.js e do melhorias.js.
   Faz: login, carrega equipes do banco, compartilha faltas do dia,
   prioridades/modos entre todos (tempo real) e grava no banco:
   adicionar, editar e excluir colaboradores e salvar setores.
   ============================================================ */
"use strict";
const SUPABASE_URL = "https://igxhrsiqrgveqxxcytuf.supabase.co";
const SUPABASE_KEY = "sb_publishable_jz5XQpPvFUI42P-lxVWEyQ_zjLuS8g_";        // chave PUBLISHABLE (pode ficar no site)

(() => {
  window.CLOUD = true; // avisa o melhorias.js para não usar as faltas locais
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD no fuso local
  let remoto = new Set();
  const cfg = {};

  /* ---------- Login ---------- */
  const ICON_MAIL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></svg>`;
  const ICON_LOCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
  const ICON_EYE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;

  function mensagemErro(error) {
    const msg = String(error?.message || "").toLowerCase();
    if (msg.includes("invalid login")) return "E-mail ou senha incorretos. Confira os dados e tente de novo.";
    if (msg.includes("email not confirmed")) return "Seu e-mail ainda não foi confirmado. Fale com o administrador.";
    if (msg.includes("rate") || error?.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";
    if (msg.includes("fetch") || msg.includes("network")) return "Sem conexão com o servidor. Verifique sua internet.";
    return "Não foi possível entrar. Tente novamente.";
  }

  async function garantirLogin() {
    const session = (await sb.auth.getSession()).data.session;
    if (session) {
      const email = (session.user?.email || "").toLowerCase();
      if (email.endsWith("@ajover.com")) return;
      await sb.auth.signOut();
      alert("Acesso restrito a e-mails @ajover.com");
      location.reload();
      return;
    }
    await new Promise(ok => {
      const d = document.createElement("div");
      d.className = "login-overlay";
      d.innerHTML = `
        <div class="login-glow" aria-hidden="true"></div>
        <form class="login-card" novalidate>
          <div class="login-brand">
            <img src="assets/logo-darnel.png" alt="Darnel" onerror="this.remove()">
          </div>
          <h2>Gestão de mão de obra</h2>
          <p class="login-sub">Entre para acompanhar equipes, faltas e máquinas do turno.</p>

          <label class="login-field">
            <span>E-mail corporativo</span>
            <div class="login-input">${ICON_MAIL}
              <input name="e" type="email" placeholder="nome@empresa.com.br" autocomplete="username" required autofocus>
            </div>
          </label>

          <label class="login-field">
            <span>Senha</span>
            <div class="login-input">${ICON_LOCK}
              <input name="s" type="password" placeholder="Sua senha" autocomplete="current-password" required>
              <button type="button" class="login-eye" aria-label="Mostrar senha" title="Mostrar ou ocultar senha">${ICON_EYE}</button>
            </div>
          </label>

          <div class="login-err" role="alert" aria-live="polite"></div>

          <button class="login-btn" type="submit">
            <span class="login-btn-text">Entrar</span>
            <span class="login-spinner" aria-hidden="true"></span>
          </button>
          <small class="login-foot">Acesso restrito a colaboradores autorizados.</small>
        </form>`;
      document.body.append(d);

      const form = d.querySelector("form");
      const err = d.querySelector(".login-err");
      const btn = d.querySelector(".login-btn");
      const eye = d.querySelector(".login-eye");
      const senha = form.querySelector('input[name="s"]');


      eye.onclick = () => {
        const mostrar = senha.type === "password";
        senha.type = mostrar ? "text" : "password";
        eye.classList.toggle("on", mostrar);
        eye.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
      };

      const falhar = texto => {
        err.textContent = texto;
        form.classList.remove("shake");
        void form.offsetWidth; // reinicia a animação
        form.classList.add("shake");
      };

      form.onsubmit = async ev => {
    ev.preventDefault();

    const emailInput = form.querySelector('input[name="e"]');
    const senhaInput = form.querySelector('input[name="s"]');

    err.textContent = "";

    const email = emailInput.value.trim();
    const pass = senhaInput.value;

    if (!email.toLowerCase().endsWith("@ajover.com")) {
        return falhar("Use um e-mail @ajover.com.");
    }

    if (!email || !pass) {
        return falhar("Preencha o e-mail e a senha.");
    }

        btn.disabled = true;
        btn.classList.add("loading");
        try {
          const r = await sb.auth.signInWithPassword({ email, password: pass });
          if (r.error) { falhar(mensagemErro(r.error)); return; }
          d.classList.add("saindo");
          setTimeout(() => d.remove(), 300);
          ok();
        } catch (e) {
          console.warn(e);
          falhar(mensagemErro(e));
        } finally {
          btn.disabled = false;
          btn.classList.remove("loading");
        }
      };
    });
  }

  /* ---------- Leitura ---------- */
  async function carregarFaltas() {
    const r = await sb.from("faltas").select("nome").eq("data", hoje());
    if (r.error) return console.warn(r.error);
    remoto = new Set(r.data.map(x => x.nome));
    SIM.faltas.clear();
    remoto.forEach(n => SIM.faltas.add(n));
  }
  async function carregarConfig() {
    const r = await sb.from("config_sim").select("*");
    if (r.error) return console.warn(r.error);
    r.data.forEach(x => cfg[`${x.equipe}|${x.setor}`] = x);
  }

  // Lê setores e colaboradores do banco e monta o mesmo formato do dados.json
  async function buscarDados() {
    const [s, c] = await Promise.all([
      sb.from("setores").select("*"),
      sb.from("colaboradores").select("*").order("id")
    ]);
    if (s.error || c.error) throw (s.error || c.error);
    const eq = {};
    s.data.forEach(r => (eq[r.equipe] ??= { equipe: r.equipe, setores: [] }).setores.push(
      { setor: r.setor, gestor: r.gestor, meta: r.meta, total_turno: r.total_turno, colaboradores: [] }));
    c.data.forEach(r => eq[r.equipe]?.setores.find(x => x.setor === r.setor)?.colaboradores.push(
      { id: r.id, numero: r.numero, cargo: r.cargo, nome: r.nome, status: r.status, admissao: r.admissao || "", dt_saida: r.dt_saida || "", observacoes: r.observacoes || "" }));
    return { data_conferencia: new Date().toLocaleDateString("pt-BR"), equipes: Object.values(eq).sort((a, b) => a.equipe.localeCompare(b.equipe)) };
  }

  // Substitui o fetch do dados.json
  window.loadData = async function () {
    await garantirLogin();
    const dados = await buscarDados();
    await Promise.all([carregarFaltas(), carregarConfig()]);
    return dados;
  };

  // Recarrega o cadastro do banco e redesenha a tela
  async function recarregar() {
    if (!appData) return;
    try {
      appData = await buscarDados();
      renderAll();
    } catch (e) { console.warn("Não foi possível atualizar o cadastro.", e); }
  }

  // Depois do carregamento local, aplica a configuração compartilhada da equipe
  const baseLoad = window.loadMachineSettings;
  window.loadMachineSettings = function () {
    baseLoad();
    const t = cfg[`${selectedTeam}|T`], e = cfg[`${selectedTeam}|E`];
    if (t) {
      priorities = { ...priorities, ...t.prioridades };
      machineModes = { ...machineModes, ...t.modos };
      machinePackers = { ...machinePackers, ...t.embaladores };
    }
    if (e) SIM.setExt(e.prioridades, e.modos);
    SIM.norm(); // mantém TF 6 e TF 7 juntas mesmo com dados antigos da nuvem
  };

  /* ---------- Escrita das faltas e prioridades (chamada pelo melhorias.js) ---------- */
  window.onSimSave = async () => {
    const atual = new Set(SIM.faltas);
    const add = [...atual].filter(n => !remoto.has(n)), del = [...remoto].filter(n => !atual.has(n));
    remoto = atual;
    if (add.length) await sb.from("faltas").upsert(add.map(nome => ({ data: hoje(), equipe: selectedTeam, nome })));
    if (del.length) await sb.from("faltas").delete().eq("data", hoje()).in("nome", del);
    const x = SIM.ext();
    await sb.from("config_sim").upsert([
      { equipe: selectedTeam, setor: "T", prioridades: priorities, modos: machineModes, embaladores: machinePackers },
      { equipe: selectedTeam, setor: "E", prioridades: x.prio, modos: x.mode }
    ]);
  };

  /* ============================================================
     GESTÃO DE EQUIPES -> BANCO
     ============================================================ */
  let editId = null; // id do colaborador que está sendo editado (null = novo)

  function acharPorId(id) {
    for (const s of getTeam()?.setores || []) {
      const emp = s.colaboradores.find(c => c.id === id);
      if (emp) return { emp, setor: s };
    }
    return null;
  }

  // Envolve o openAddModal: guarda o id e corrige o botão "+ Adicionar"
  const baseOpen = window.openAddModal;
  window.openAddModal = function (emp = null, si = null, ei = null) {
    if (emp instanceof Event) emp = null;
    baseOpen(emp, si, ei);
    editId = emp?.id ?? null;
  };

  // Substitui o salvar do formulário: grava no banco e recarrega
  window.addEmployeeFromForm = async function (ev) {
    ev.preventDefault();
    const botao = ev.currentTarget.querySelector('[type="submit"]');
    const team = getTeam();
    const setor = getSetor(selectedTeam, $("#new-setor")?.value);
    if (!team || !setor) { alert("Selecione um setor válido."); return; }

    const cargo = $("#new-cargo")?.value?.trim() || "";
    const nome = $("#new-nome")?.value?.trim() || "";
    if (!cargo || !nome) { alert("Preencha o cargo e o nome do colaborador."); return; }

    const antigo = editId ? acharPorId(editId) : null;
    if (editId && !antigo) { alert("Este registro foi alterado por outra pessoa. Feche e abra de novo."); return; }

    // Se a data antiga estava em outro formato e o campo de data ficou vazio, mantém a antiga
    const manter = (novo, velho) =>
      novo || (velho && !/^\d{4}-\d{2}-\d{2}$/.test(velho) ? velho : "");

    const linha = {
      equipe: team.equipe, setor: setor.setor, cargo, nome,
      status: $("#new-status")?.value || "Ativo",
      admissao: manter($("#new-admissao")?.value || "", antigo?.emp.admissao),
      dt_saida: manter($("#new-dt-saida")?.value || "", antigo?.emp.dt_saida),
      observacoes: $("#new-obs")?.value?.trim() || ""
    };
    if (!antigo || antigo.setor.setor !== setor.setor) {
      linha.numero = Math.max(0, ...setor.colaboradores.map(c => Number(c.numero) || 0)) + 1;
    }

    botao.disabled = true;
    try {
      const r = antigo
        ? await sb.from("colaboradores").update(linha).eq("id", editId).select()
        : await sb.from("colaboradores").insert(linha).select();
      if (r.error || !r.data?.length) {
        alert("Não foi possível salvar: " + (r.error?.message || "sem permissão."));
        return;
      }
      editId = null;
      closeAddModal();
      $("#form-add-colab")?.reset();
      await recarregar();
    } catch (e) {
      alert("Erro de conexão ao salvar. Tente novamente.");
      console.warn(e);
    } finally {
      botao.disabled = false;
    }
  };

  // Excluir colaborador e Salvar setor: interceptamos o clique antes do app.js
  document.addEventListener("click", async ev => {
    const del = ev.target.closest(".delete-employee");
    const sec = ev.target.closest(".save-sector-config");
    if (!del && !sec) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();

    const team = getTeam();
    if (!team) return;

    try {
      if (del) {
        const emp = team.setores[Number(del.dataset.sector)]?.colaboradores[Number(del.dataset.employee)];
        if (!emp) return;
        if (!confirm(`Excluir ${emp.nome || "este registro"} da equipe ${selectedTeam}? Esta ação não pode ser desfeita.`)) return;
        const r = await sb.from("colaboradores").delete().eq("id", emp.id).select();
        if (r.error || !r.data?.length) {
          alert("Não foi possível excluir: " + (r.error?.message || "registro não encontrado."));
          return;
        }
        await recarregar();
      } else {
        const i = Number(sec.dataset.sectorSave);
        const setor = team.setores[i];
        if (!setor) return;
        const dados = {
          gestor: $(`[data-sector-manager="${i}"]`)?.value.trim() || "",
          meta: Number($(`[data-sector-meta="${i}"]`)?.value || 0),
          total_turno: Number($(`[data-sector-shift="${i}"]`)?.value || 0)
        };
        const r = await sb.from("setores").update(dados).eq("equipe", team.equipe).eq("setor", setor.setor).select();
        if (r.error || !r.data?.length) {
          alert("Não foi possível salvar o setor: " + (r.error?.message || "registro não encontrado."));
          return;
        }
        await recarregar();
        alert("Setor salvo.");
      }
    } catch (e) {
      alert("Erro de conexão. Tente novamente.");
      console.warn(e);
    }
  }, true); // true = captura o clique antes dos botões do app.js

  /* ---------- Tempo real: o que um marca, os outros veem ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    sb.channel("sim")
      .on("postgres_changes", { event: "*", schema: "public", table: "faltas" },
        async () => { await carregarFaltas(); renderAll(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "config_sim" },
        async () => { await carregarConfig(); loadMachineSettings(); renderAll(); })
      .subscribe();

    // Cadastro: quando alguém adiciona, edita ou exclui, todos veem
    let timer;
    const agendar = () => { clearTimeout(timer); timer = setTimeout(recarregar, 400); };
    sb.channel("cadastro")
      .on("postgres_changes", { event: "*", schema: "public", table: "colaboradores" }, agendar)
      .on("postgres_changes", { event: "*", schema: "public", table: "setores" }, agendar)
      .subscribe();
  });

  /* ---------- Botão Sair ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    const btnLogout = document.getElementById("logout-btn");
    if (btnLogout) {
      btnLogout.addEventListener("click", async () => {
        if (!confirm("Deseja realmente sair?")) return;
        await sb.auth.signOut();
        location.reload();
      });
    }
  });
})();
