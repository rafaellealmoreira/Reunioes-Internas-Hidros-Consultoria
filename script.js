"use strict";

// ==========================================
// CONFIGURAÇÕES E DADOS
// ==========================================

const areas = [
  { name: "Computação", icon: "💻" },
  { name: "Produção", icon: "⚙️" },
  { name: "Mecânica", icon: "🔧" },
  { name: "Infraestrutura", icon: "🏗️" },
  { name: "Comercial", icon: "📞" },
  { name: "Marketing", icon: "📣" },
  { name: "Gestão de Pessoas", icon: "👥" },
  { name: "Operações", icon: "📊" },
  { name: "Presidência", icon: "🏛️" }
];

const STORAGE_KEY = "hidrosMeetingV2";

let meetings = loadMeetings();
let selectedArea = "";
let currentMeeting = null;
let currentSlide = 0;
let presentationReturn = "areaScreen";

// ==========================================
// ARMAZENAMENTO
// ==========================================

function loadMeetings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Erro ao carregar reuniões:", error);
    return [];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meetings));
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return year + "-" + month + "-" + day;
}

function createId() {
  return String(Date.now()) + "-" +
    Math.random().toString(16).slice(2);
}

// ==========================================
// NAVEGAÇÃO
// ==========================================

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.add("hidden");
  });

  document.getElementById("presentationScreen").classList.add("hidden");
  document.getElementById(screenId).classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goHome() {
  selectedArea = "";
  currentMeeting = null;

  showScreen("homeScreen");
  renderAreas();
}

function backToArea() {
  currentMeeting = null;
  showScreen("areaScreen");
  renderMeetings();
}

// ==========================================
// ÁREAS
// ==========================================

function renderAreas() {
  const grid = document.getElementById("areaGrid");

  grid.innerHTML = areas.map((area, index) => `
    <button class="area-card" onclick="openArea(${index})">
      <span class="area-icon">${area.icon}</span>
      <h3>${escapeHTML(area.name)}</h3>
      <p>${escapeHTML(area.description)}</p>
    </button>
  `).join("");
}

function openArea(index) {
  const area = areas[index];

  if (!area) return;

  selectedArea = area.name;

  document.getElementById("areaTitle").textContent = area.name;

  showScreen("areaScreen");
  renderMeetings();
}

// ==========================================
// LISTAGEM DE REUNIÕES
// ==========================================

function renderMeetings() {
  const list = document.getElementById("meetingList");

  const areaMeetings = meetings.filter(function(meeting) {
    return meeting.area === selectedArea;
  });

  document.getElementById("meetingCount").textContent =
    areaMeetings.length + " reunião(ões)";

  if (areaMeetings.length === 0) {
    list.innerHTML =
      '<div class="empty-state">' +
        '<h3>Nenhuma reunião por aqui ainda.</h3>' +
        '<p>Crie a primeira reunião desta área para começar.</p>' +
      '</div>';
    return;
  }

  list.innerHTML = areaMeetings.map(function(meeting) {
    return (
      '<article class="meeting-card">' +
        '<span class="eyebrow">' +
          escapeHTML(meeting.area) +
        '</span>' +
        '<h3>' + escapeHTML(meeting.title) + '</h3>' +
        '<p>' + formatDate(meeting.date) +
          ' · ' + meeting.slides.length + ' slide(s)</p>' +
        '<div class="meeting-actions">' +
          '<button class="small-button" onclick="editMeeting(\'' +
            meeting.id + '\')">Editar</button>' +
          '<button class="small-button" onclick="previewMeeting(\'' +
            meeting.id + '\')">Apresentar</button>' +
          '<button class="small-button" onclick="deleteMeeting(\'' +
            meeting.id + '\')">Excluir</button>' +
        '</div>' +
      '</article>'
    );
  }).join("");
}

// ==========================================
// CRIAR E EDITAR REUNIÕES
// ==========================================

function createMeeting() {
  currentMeeting = {
    id: createId(),
    area: selectedArea,
    title: "",
    date: getToday(),
    slides: [
      {
        title: "Abertura da reunião",
        description: "Apresente os objetivos e os assuntos que serão discutidos.",
        responsible: "",
        image: "",
        imagePosition: "bottom"
      }
    ]
  };

  openEditor();
}

function editMeeting(id) {
  const meeting = meetings.find(item => item.id === id);

  if (!meeting) {
    alert("Reunião não encontrada.");
    return;
  }

  currentMeeting = JSON.parse(JSON.stringify(meeting));
  openEditor();
}

function openEditor() {
  showScreen("editorScreen");

  document.getElementById("editorHeading").textContent =
    currentMeeting.title || "Nova reunião";

 document.getElementById("editorArea").textContent =
  "Área: " + currentMeeting.area;

  document.getElementById("meetingName").value =
    currentMeeting.title;

  document.getElementById("meetingDate").value =
    currentMeeting.date;

  renderSlideEditor();
}

// ==========================================
// EDITOR DE SLIDES
// ==========================================

function renderSlideEditor() {
  const container = document.getElementById("slideEditorList");

  if (currentMeeting.slides.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Nenhum slide adicionado.</h3>
        <p>Use o botão "Adicionar slide" para montar sua apresentação.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = currentMeeting.slides.map((slide, index) => `
    <article class="slide-card">
      <div class="slide-card-top">
        <strong>SLIDE ${index + 1}</strong>

        <div class="slide-actions">
          <button onclick="moveSlide(${index}, -1)" title="Mover para cima">↑</button>
          <button onclick="moveSlide(${index}, 1)" title="Mover para baixo">↓</button>
          <button onclick="duplicateSlide(${index})" title="Duplicar">▣</button>
          <button onclick="removeSlide(${index})" title="Excluir">✕</button>
        </div>
      </div>

      <div class="slide-inputs">
        <label class="full">
          Título do slide
          <input
            value="${escapeAttribute(slide.title)}"
            oninput="updateSlide(${index}, 'title', this.value)"
            placeholder="Ex.: Resultados da semana">
        </label>

        <label class="full">
          Conteúdo
          <textarea
            oninput="updateSlide(${index}, 'description', this.value)"
            placeholder="Escreva o conteúdo deste assunto...">${escapeHTML(slide.description)}</textarea>
        </label>

        <label>
          Responsável
          <input
            value="${escapeAttribute(slide.responsible)}"
            oninput="updateSlide(${index}, 'responsible', this.value)"
            placeholder="Nome do responsável">
        </label>

       <label>
  Imagem
  <input
    type="file"
    accept="image/*"
    onchange="uploadImage(${index}, this)">
</label>

<label class="full">
  Posição da imagem
  <select onchange="updateSlide(${index}, 'imagePosition', this.value)">
    <option value="bottom" ${slide.imagePosition !== "side" ? "selected" : ""}>
      Abaixo do texto
    </option>

    <option value="side" ${slide.imagePosition === "side" ? "selected" : ""}>
      Ao lado do texto
    </option>
  </select>
</label>
      </div>

      ${slide.image ? `
        <img class="image-preview" src="${slide.image}" alt="Imagem do slide">
        <button class="small-button" onclick="removeImage(${index})">
          Remover imagem
        </button>
      ` : ""}
    </article>
  `).join("");
}

function updateSlide(index, field, value) {
  if (!currentMeeting || !currentMeeting.slides[index]) return;

  currentMeeting.slides[index][field] = value;
}

function addSlide() {
  if (!currentMeeting) return;

  currentMeeting.slides.push({
    title: "",
    description: "",
    responsible: "",
    image: "",
    imagePosition: "bottom"
  });

  renderSlideEditor();
}

function removeSlide(index) {
  if (!confirm("Deseja excluir este slide?")) return;

  currentMeeting.slides.splice(index, 1);
  renderSlideEditor();
}

function duplicateSlide(index) {
  const original = currentMeeting.slides[index];

  if (!original) return;

  const copy = JSON.parse(JSON.stringify(original));

  currentMeeting.slides.splice(index + 1, 0, copy);
  renderSlideEditor();
}

function moveSlide(index, direction) {
  const newIndex = index + direction;
  const slides = currentMeeting.slides;

  if (newIndex < 0 || newIndex >= slides.length) return;

  [slides[index], slides[newIndex]] =
    [slides[newIndex], slides[index]];

  renderSlideEditor();
}

// ==========================================
// INSERÇÃO DE IMAGENS
// ==========================================

function uploadImage(index, input) {
  const file = input.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Selecione um arquivo de imagem.");
    input.value = "";
    return;
  }

  // Limite do protótipo: 1 MB por imagem
  if (file.size > 1024 * 1024) {
    alert("A imagem deve ter até 1 MB nesta versão.");
    input.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function(event) {
    currentMeeting.slides[index].image = event.target.result;
    renderSlideEditor();
  };

  reader.onerror = function() {
    alert("Não foi possível carregar a imagem.");
  };

  reader.readAsDataURL(file);
}

function removeImage(index) {
  currentMeeting.slides[index].image = "";
  renderSlideEditor();
}

// ==========================================
// SALVAR REUNIÃO
// ==========================================

function saveMeeting() {
  const title = document.getElementById("meetingName").value.trim();
  const date = document.getElementById("meetingDate").value;

  if (!title) {
    alert("Digite o nome da reunião.");
    return;
  }

  if (!date) {
    alert("Selecione a data da reunião.");
    return;
  }

  currentMeeting.title = title;
  currentMeeting.date = date;

  const existingIndex = meetings.findIndex(
    meeting => meeting.id === currentMeeting.id
  );

  if (existingIndex >= 0) {
    meetings[existingIndex] = currentMeeting;
  } else {
    meetings.push(currentMeeting);
  }

  try {
    saveToStorage();
    alert("Reunião salva com sucesso!");
    backToArea();
  } catch (error) {
    console.error("Erro ao salvar:", error);
    alert("Não foi possível salvar. O armazenamento pode estar cheio. Tente reduzir o tamanho das imagens.");
  }
}

// ==========================================
// EXCLUIR REUNIÃO
// ==========================================

function deleteMeeting(id) {
  if (!confirm("Tem certeza de que deseja excluir esta reunião?")) {
    return;
  }

  meetings = meetings.filter(meeting => meeting.id !== id);

  try {
    saveToStorage();
    renderMeetings();
  } catch (error) {
    alert("Não foi possível atualizar as reuniões.");
  }
}

// ==========================================
// APRESENTAÇÃO
// ==========================================

function previewMeeting(id) {
  const meeting = meetings.find(item => item.id === id);

  if (!meeting || meeting.slides.length === 0) {
    alert("Esta reunião não possui slides.");
    return;
  }

  currentMeeting = meeting;
  currentSlide = 0;
  presentationReturn = "areaScreen";

  showPresentationSlide();
}

function openPresentation() {
  const title = document.getElementById("meetingName").value.trim();
  const date = document.getElementById("meetingDate").value;

  if (!title) {
    alert("Digite o nome da reunião antes de apresentar.");
    return;
  }

  if (!date) {
    alert("Selecione a data da reunião.");
    return;
  }

  if (currentMeeting.slides.length === 0) {
    alert("Adicione pelo menos um slide.");
    return;
  }

  currentMeeting.title = title;
  currentMeeting.date = date;

  presentationReturn = "editorScreen";
  currentSlide = 0;

  showPresentationSlide();
}

function showPresentationSlide() {
  const slide = currentMeeting.slides[currentSlide];

  const screen = document.getElementById("presentationScreen");
  screen.classList.remove("hidden");

  document.getElementById("presentationArea").textContent =
    currentMeeting.area + " · " + currentMeeting.title;
  document.getElementById("slideNumber").textContent =
    "SLIDE " + (currentSlide + 1);

  document.getElementById("presentationTitle").textContent =
    slide.title || "Sem título";

const description = slide.description || "";

document.getElementById("presentationDescription").innerHTML =
  escapeHTML(description).replace(/\r\n|\r|\n/g, "<br>");
  document.getElementById("presentationResponsible").textContent =
    slide.responsible ? "Responsável: " + slide.responsible : "";
  const image = document.getElementById("presentationImage");
const content = document.getElementById("presentationContent");

content.classList.remove("image-side", "image-bottom");

if (slide.image) {
  image.src = slide.image;
  image.classList.remove("hidden");

  if (slide.imagePosition === "side") {
    content.classList.add("image-side");
  } else {
    content.classList.add("image-bottom");
  }

} else {
  image.src = "";
  image.classList.add("hidden");
  content.classList.add("image-bottom");
}

 document.getElementById("presentationProgress").textContent =
  (currentSlide + 1) + " de " + currentMeeting.slides.length;
}

function changeSlide(direction) {
  const next = currentSlide + direction;

  if (next < 0 || next >= currentMeeting.slides.length) return;

  currentSlide = next;
  showPresentationSlide();
}

function closePresentation() {
  document.getElementById("presentationScreen").classList.add("hidden");

  if (presentationReturn === "editorScreen") {
    showScreen("editorScreen");
  } else {
    showScreen("areaScreen");
    renderMeetings();
  }
}

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function formatDate(date) {
  if (!date) return "Data não definida";

  const partes = date.split("-");
  const year = partes[0];
  const month = partes[1];
  const day = partes[2];

  return day + "/" + month + "/" + year;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function escapeAttribute(value = "") {
  return escapeHTML(value);
}

// ==========================================
// TECLADO NA APRESENTAÇÃO
// ==========================================

document.addEventListener("keydown", event => {
  const presentation = document.getElementById("presentationScreen");

  if (presentation.classList.contains("hidden")) return;

  if (event.key === "ArrowRight") {
    changeSlide(1);
  }

  if (event.key === "ArrowLeft") {
    changeSlide(-1);
  }

  if (event.key === "Escape") {
    closePresentation();
  }
});

// ==========================================
// INICIALIZAÇÃO
// ==========================================

renderAreas();
function toggleTheme() {
  document.body.classList.toggle("dark-mode");

  const isDark = document.body.classList.contains("dark-mode");

  localStorage.setItem("hidrosTheme", isDark ? "dark" : "light");

  const button = document.getElementById("themeToggle");

  button.textContent = isDark
    ? "☀️"
    : "🌙";
}

// Recuperar o tema salvo ao abrir o portal
function loadTheme() {
  const savedTheme = localStorage.getItem("hidrosTheme");
  const isDark = savedTheme === "dark";

  document.body.classList.toggle("dark-mode", isDark);

  const button = document.getElementById("themeToggle");

  if (button) {
    button.textContent = isDark
      ? "☀️"
      : "🌙";
  }
}

loadTheme();
