const CHAVE = "kanbanEstadoOperacional";

// Ordem das colunas
const sequenciaVisualTarefas = [
  { id: "a-fazer", titulo: "A fazer", cor: "#e03131" },
  { id: "em-andamento", titulo: "Em andamento", cor: "#f76707" },
  { id: "concluida", titulo: "Concluídas", cor: "#2f9e44" }
];
const NOMES_PRIORIDADE = { baixa: "Baixa", media: "Média", alta: "Alta" };

let tarefas = [];
let idEmEdicao = null;
let grafico = null;

const $ = (id) => document.getElementById(id);

// ---------- Manter ----------
function carregarDados() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    tarefas = Array.isArray(salvo) ? salvo : [];
  } catch (erro) {
    tarefas = [];
  }
}

function salvarDados() {
  localStorage.setItem(CHAVE, JSON.stringify(tarefas));
}

// ---------- Utilitarios ----------
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatarData(iso) {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// ---------- Indicador ----------
function calcularQuantitativo() {
  const quantitativoSituacoes = {};
  sequenciaVisualTarefas.forEach((s) => (quantitativoSituacoes[s.id] = 0));
  tarefas.forEach((t) => quantitativoSituacoes[t.situacao]++);
  return quantitativoSituacoes;
}

// ---------- Grafico pizza ----------
function atualizarDistribuicaoKanban(quantitativoSituacoes) {
  const valores = sequenciaVisualTarefas.map((s) => quantitativoSituacoes[s.id]);
  const semTarefas = valores.every((v) => v === 0);

  const rotulos = semTarefas ? ["Sem tarefas"] : sequenciaVisualTarefas.map((s) => s.titulo);
  const dados = semTarefas ? [1] : valores;
  const cores = semTarefas ? ["#adb5bd"] : sequenciaVisualTarefas.map((s) => s.cor);

  if (!grafico) {
    grafico = new Chart($("grafico"), {
      type: "pie",
      data: { labels: rotulos, datasets: [{ data: dados, backgroundColor: cores }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } }
      }
    });
  } else {
    grafico.data.labels = rotulos;
    grafico.data.datasets[0].data = dados;
    grafico.data.datasets[0].backgroundColor = cores;
    grafico.update();
  }
}

// ---------- Cartao ----------
function criarBotao(texto, classe, acao) {
  const b = document.createElement("button");
  b.textContent = texto;
  b.className = classe;
  b.addEventListener("click", acao);
  return b;
}

function criarCartao(tarefa) {
  const cartao = document.createElement("article");
  cartao.className = "cartao " + tarefa.situacao;

  const titulo = document.createElement("h4");
  titulo.textContent = tarefa.titulo;

  const descricao = document.createElement("p");
  descricao.textContent = tarefa.descricao;

  const prioridade = document.createElement("p");
  const selo = document.createElement("span");
  selo.className = "selo-prioridade " + tarefa.prioridade;
  selo.textContent = "Prioridade " + NOMES_PRIORIDADE[tarefa.prioridade];
  prioridade.appendChild(selo);

  const prazo = document.createElement("p");
  prazo.textContent = "Prazo: " + formatarData(tarefa.prazo);

  const acoes = document.createElement("div");
  acoes.className = "acoes";
  sequenciaVisualTarefas
    .filter((s) => s.id !== tarefa.situacao)
    .forEach((s) => {
      acoes.appendChild(criarBotao("→ " + s.titulo, "mover", () => moverTarefa(tarefa.id, s.id)));
    });
  acoes.appendChild(criarBotao("Editar", "editar", () => iniciarEdicao(tarefa.id)));
  acoes.appendChild(criarBotao("Excluir", "excluir", () => excluirTarefa(tarefa.id)));

  cartao.append(titulo, descricao, prioridade, prazo, acoes);
  return cartao;
}

// ---------- Att Apresentacao ----------
function sincronizarEstadoQuadro() {
  const quantitativoSituacoes = calcularQuantitativo();
  const quadro = $("quadro");
  quadro.innerHTML = "";

  sequenciaVisualTarefas.forEach((situacao) => {
    const coluna = document.createElement("div");
    coluna.className = "coluna " + situacao.id;

    const cabecalho = document.createElement("h3");
    const nome = document.createElement("span");
    nome.textContent = situacao.titulo;
    const contador = document.createElement("span");
    contador.className = "contador";
    contador.textContent = quantitativoSituacoes[situacao.id];
    cabecalho.append(nome, contador);
    coluna.appendChild(cabecalho);

    tarefas
      .filter((t) => t.situacao === situacao.id)
      .forEach((t) => coluna.appendChild(criarCartao(t)));

    quadro.appendChild(coluna);
  });

  atualizarDistribuicaoKanban(quantitativoSituacoes);
}

// ---------- Cadastro/Alterar ----------
function limparFormulario() {
  $("formTarefa").reset();
  idEmEdicao = null;
  $("tituloForm").textContent = "Nova tarefa";
  $("btSalvar").textContent = "Cadastrar";
  $("erro").textContent = "";
}

function iniciarEdicao(id) {
  const tarefa = tarefas.find((t) => t.id === id);
  if (!tarefa) return;
  idEmEdicao = id;
  $("titulo").value = tarefa.titulo;
  $("descricao").value = tarefa.descricao;
  $("prioridade").value = tarefa.prioridade;
  $("prazo").value = tarefa.prazo;
  $("tituloForm").textContent = "Editar tarefa";
  $("btSalvar").textContent = "Salvar alterações";
  $("titulo").focus();
}

$("formTarefa").addEventListener("submit", (evento) => {
  evento.preventDefault();

  const titulo = $("titulo").value.trim();
  const descricao = $("descricao").value.trim();
  const prioridade = $("prioridade").value;
  const prazo = $("prazo").value;

  if (!titulo || !descricao || !prioridade || !prazo) {
    $("erro").textContent = "Preencha todos os campos.";
    return;
  }

  if (idEmEdicao) {
    const tarefa = tarefas.find((t) => t.id === idEmEdicao);
    Object.assign(tarefa, { titulo, descricao, prioridade, prazo });
  } else {
    const registroTarefaKanban = {
      id: gerarId(),
      titulo,
      descricao,
      prioridade,
      prazo,
      situacao: "a-fazer"
    };
    tarefas.push(registroTarefaKanban);
  }

  salvarDados();
  limparFormulario();
  sincronizarEstadoQuadro();
});

// ---------- Movimentacao ----------
function moverTarefa(id, novaSituacao) {
  const tarefa = tarefas.find((t) => t.id === id);
  if (!tarefa) return;
  tarefa.situacao = novaSituacao;
  // Consultar estado atual
  salvarDados();
  sincronizarEstadoQuadro();
}

// ---------- Exclusao ----------
function excluirTarefa(id) {
  if (!confirm("Deseja excluir esta tarefa definitivamente?")) return;
  tarefas = tarefas.filter((t) => t.id !== id);
  if (idEmEdicao === id) limparFormulario();
  salvarDados();
  sincronizarEstadoQuadro();
}

// ---------- Inicializacao ----------
carregarDados();
sincronizarEstadoQuadro();
