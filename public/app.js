function getSpanishSystemDate() {
  return new Date().toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function createDefaultState() {
  return {
    headerTitle: "Seccion Sindical CCOO CRTVE",
    headerSubtitle: "Comunicacion interna",
    communicationDate: getSpanishSystemDate(),
    introText: "",
    heroImage: "",
    headerBgColor: "#e64530",
    columnBgColor: "#d1d5db",
    bodyBgColor: "#e5e7eb",
    website: "https://www.ccoortve.es/",
    tiktok: "https://www.tiktok.com/@ccoo_rtve",
    x: "https://twitter.com/ccoortve",
    email: "ccoo1_prado.ep@rtve.es",
    phone: "Prado: 91 581 69 71",
    footerNote: "CCOO RTVE · Informacion de servicio y contacto sindical",
    blocks: [
      {
        title: "",
        body: "",
        hasHighlight: false,
        highlight: "",
        highlightMode: "box",
        hasImage: false,
        imageUrl: "",
        imageAlt: "",
        imagePlacement: "inside"
      }
    ]
  };
}

const defaultState = createDefaultState();
const state = structuredClone(defaultState);

const inputIds = [
  "headerTitle",
  "headerSubtitle",
  "communicationDate",
  "introText",
  "heroImage",
  "headerBgColor",
  "columnBgColor",
  "bodyBgColor",
  "website",
  "tiktok",
  "x",
  "email",
  "phone",
  "footerNote"
];

const blocksContainer = document.getElementById("blocksContainer");
const blockTemplate = document.getElementById("blockTemplate");
const statusEl = document.getElementById("status");
const previewFrame = document.getElementById("previewFrame");
const draftNameEl = document.getElementById("draftName");
const draftListEl = document.getElementById("draftList");
const heroImageFileEl = document.getElementById("heroImageFile");
const heroImagePickBtn = document.getElementById("heroImagePickBtn");
const smtpHostEl = document.getElementById("smtpHost");
const smtpPortEl = document.getElementById("smtpPort");
const smtpSecureEl = document.getElementById("smtpSecure");
const smtpUserEl = document.getElementById("smtpUser");
const smtpPassEl = document.getElementById("smtpPass");
const smtpFromEl = document.getElementById("smtpFrom");
const smtpToEl = document.getElementById("smtpTo");
const smtpSubjectEl = document.getElementById("smtpSubject");
const mailConfigModalEl = document.getElementById("mailConfigModal");
const closeMailConfigBtn = document.getElementById("closeMailConfigBtn");
const helpModalEl = document.getElementById("helpModal");
const closeHelpBtn = document.getElementById("closeHelpBtn");
const smtpStatusEl = document.getElementById("smtpStatus");
const sendPanelStatusEl = document.getElementById("sendPanelStatus");

const smtpState = {
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  user: "",
  pass: "",
  from: "",
  to: "",
  subject: "Prueba boletin MJML"
};

let currentDraftName = "";
let lastSavedStateSignature = JSON.stringify(state);

for (const id of inputIds) {
  const el = document.getElementById(id);
  el.value = state[id] || "";
  el.addEventListener("input", () => {
    state[id] = el.value;
    requestPreview();
  });
}

document.getElementById("addBlockBtn").addEventListener("click", () => {
  state.blocks.push({
    title: "",
    body: "",
    hasHighlight: false,
    highlight: "",
    highlightMode: "box",
    hasImage: false,
    imageUrl: "",
    imageAlt: "",
    imagePlacement: "inside"
  });
  renderBlocks();
  requestPreview();
});

heroImageFileEl.addEventListener("change", async () => {
  const file = heroImageFileEl.files?.[0];
  if (!file) return;
  const result = await uploadImage(file);
  if (result?.url) {
    state.heroImage = result.url;
    document.getElementById("heroImage").value = result.url;
    statusEl.textContent = `Imagen subida: ${result.name}`;
    requestPreview(true);
  }
  heroImageFileEl.value = "";
});

heroImagePickBtn.addEventListener("click", () => {
  heroImageFileEl.click();
});

document.getElementById("previewBtn").addEventListener("click", () => {
  requestPreview(true);
});

document.getElementById("newNewsletterBtn").addEventListener("click", async () => {
  const confirmed = confirm("¿Crear un boletin nuevo? Se descartaran los cambios no guardados.");
  if (!confirmed) {
    statusEl.textContent = "Accion cancelada.";
    return;
  }
  applyDraft(createDefaultState());
  draftNameEl.value = "";
  draftListEl.value = "";
  markDraftAsSaved("");
  statusEl.textContent = "Formulario reiniciado. Ya puedes empezar un boletin nuevo.";
  requestPreview(true);
});

document.getElementById("exportBtn").addEventListener("click", async () => {
  statusEl.textContent = "Exportando HTML...";
  const response = await fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  });
  if (!response.ok) {
    statusEl.textContent = "No se pudo exportar el HTML.";
    return;
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `boletin-${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
  statusEl.textContent = "HTML exportado.";
});

document.getElementById("saveSmtpBtn").addEventListener("click", async () => {
  readSmtpFromForm();
  setInlineStatus("Guardando configuracion SMTP...", "info");
  statusEl.textContent = "Guardando configuracion SMTP...";
  const response = await fetch("/api/smtp-config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(smtpState)
  });
  if (!response.ok) {
    setInlineStatus("No se pudo guardar la configuracion SMTP.", "error");
    statusEl.textContent = "No se pudo guardar la configuracion SMTP.";
    return;
  }
  setInlineStatus("Configuracion SMTP guardada.", "ok");
  statusEl.textContent = "Configuracion SMTP guardada.";
  closeMailConfigModal();
});

document.getElementById("sendEmailBtn").addEventListener("click", async () => {
  readSmtpFromForm();
  setInlineStatus("Enviando correo de prueba...", "info");
  statusEl.textContent = "Enviando correo de prueba...";
  const response = await fetch("/api/send-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      newsletterData: state,
      smtpConfig: smtpState,
      subject: smtpState.subject || "Prueba boletin MJML"
    })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorText = `No se pudo enviar: ${payload.error || "Error desconocido."}`;
    setInlineStatus(errorText, "error");
    statusEl.textContent = errorText;
    return;
  }
  const okText = `Correo enviado. Message-Id: ${payload.messageId || "OK"}`;
  setInlineStatus(okText, "ok");
  statusEl.textContent = okText;
});

const sendEmailFromControlsBtn = document.getElementById("sendEmailFromControlsBtn");
if (sendEmailFromControlsBtn) {
  sendEmailFromControlsBtn.addEventListener("click", () => {
    document.getElementById("sendEmailBtn").click();
  });
}

document.getElementById("saveDraftBtn").addEventListener("click", async () => {
  const rawName = draftNameEl.value.trim();
  const draftName = sanitizeDraftName(rawName);
  if (!draftName) {
    statusEl.textContent = "Escribe un nombre valido para el borrador.";
    return;
  }
  statusEl.textContent = "Guardando borrador...";
  const response = await fetch(`/api/drafts/${encodeURIComponent(draftName)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  });
  if (!response.ok) {
    statusEl.textContent = "No se pudo guardar el borrador.";
    return;
  }
  draftNameEl.value = draftName;
  await loadDraftList(draftName);
  markDraftAsSaved(draftName);
  statusEl.textContent = "Borrador guardado.";
});

document.getElementById("refreshDraftsBtn").addEventListener("click", async () => {
  await loadDraftList();
  statusEl.textContent = "Lista de borradores actualizada.";
});

document.getElementById("loadDraftBtn").addEventListener("click", async () => {
  const selected = draftListEl.value;
  if (!selected) {
    statusEl.textContent = "Selecciona un borrador para cargar.";
    return;
  }
  await trySwitchDraft(selected);
});

document.getElementById("duplicateDraftBtn").addEventListener("click", async () => {
  const selected = draftListEl.value;
  if (!selected) {
    statusEl.textContent = "Selecciona un borrador para duplicar.";
    return;
  }
  const base = sanitizeDraftName(selected);
  const newName = sanitizeDraftName(prompt("Nombre del nuevo borrador:", `${base}-copia`) || "");
  if (!newName) {
    statusEl.textContent = "Duplicacion cancelada.";
    return;
  }
  statusEl.textContent = "Duplicando borrador...";
  const loadResponse = await fetch(`/api/drafts/${encodeURIComponent(selected)}`);
  if (!loadResponse.ok) {
    statusEl.textContent = "No se pudo leer el borrador original.";
    return;
  }
  const payload = await loadResponse.json();
  const saveResponse = await fetch(`/api/drafts/${encodeURIComponent(newName)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload.data || {})
  });
  if (!saveResponse.ok) {
    statusEl.textContent = "No se pudo guardar la copia.";
    return;
  }
  draftNameEl.value = newName;
  await loadDraftList(newName);
  markDraftAsSaved(newName);
  statusEl.textContent = `Borrador duplicado como \"${newName}\".`;
});

document.getElementById("deleteDraftBtn").addEventListener("click", async () => {
  const selected = draftListEl.value;
  if (!selected) {
    statusEl.textContent = "Selecciona un borrador para eliminar.";
    return;
  }
  const confirmed = confirm(`¿Seguro que quieres eliminar el borrador \"${selected}\"?`);
  if (!confirmed) {
    statusEl.textContent = "Eliminacion cancelada.";
    return;
  }
  statusEl.textContent = "Eliminando borrador...";
  const response = await fetch(`/api/drafts/${encodeURIComponent(selected)}`, {
    method: "DELETE"
  });
  if (!response.ok) {
    statusEl.textContent = "No se pudo eliminar el borrador.";
    return;
  }
  if (draftNameEl.value.trim() === selected) {
    draftNameEl.value = "";
    markDraftAsSaved("");
  }
  await loadDraftList();
  statusEl.textContent = `Borrador \"${selected}\" eliminado.`;
});

draftListEl.addEventListener("change", async () => {
  const selected = draftListEl.value;
  if (!selected) {
    draftListEl.value = currentDraftName || "";
    return;
  }
  await trySwitchDraft(selected);
});

function bindMenuAction(menuButtonId, targetButtonId) {
  const menuBtn = document.getElementById(menuButtonId);
  const targetBtn = document.getElementById(targetButtonId);
  if (!menuBtn || !targetBtn) return;
  menuBtn.addEventListener("click", () => {
    targetBtn.click();
    closeAllMenus();
  });
}

function closeAllMenus() {
  document.querySelectorAll(".menu[open]").forEach((menu) => menu.removeAttribute("open"));
}

bindMenuAction("menuNewBtn", "newNewsletterBtn");
bindMenuAction("menuSaveDraftBtn", "saveDraftBtn");
bindMenuAction("menuLoadDraftBtn", "loadDraftBtn");
bindMenuAction("menuDuplicateDraftBtn", "duplicateDraftBtn");
bindMenuAction("menuDeleteDraftBtn", "deleteDraftBtn");
bindMenuAction("menuExportBtn", "exportBtn");
bindMenuAction("menuSendBtn", "sendEmailBtn");
bindMenuAction("menuAddBlockBtn", "addBlockBtn");
bindMenuAction("menuRefreshPreviewBtn", "previewBtn");
bindMenuAction("menuRefreshDraftsBtn", "refreshDraftsBtn");

const menuMailConfigBtn = document.getElementById("menuMailConfigBtn");
if (menuMailConfigBtn) {
  menuMailConfigBtn.addEventListener("click", () => {
    openMailConfigModal();
    closeAllMenus();
  });
}

const menuHelpBtn = document.getElementById("menuHelpBtn");
if (menuHelpBtn) {
  menuHelpBtn.addEventListener("click", () => {
    openHelpModal();
    closeAllMenus();
  });
}

if (closeMailConfigBtn) {
  closeMailConfigBtn.addEventListener("click", () => {
    closeMailConfigModal();
  });
}

if (closeHelpBtn) {
  closeHelpBtn.addEventListener("click", () => {
    closeHelpModal();
  });
}

if (mailConfigModalEl) {
  mailConfigModalEl.addEventListener("click", (event) => {
    if (event.target === mailConfigModalEl) {
      closeMailConfigModal();
    }
  });
}

if (helpModalEl) {
  helpModalEl.addEventListener("click", (event) => {
    if (event.target === helpModalEl) {
      closeHelpModal();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mailConfigModalEl && !mailConfigModalEl.hidden) {
    closeMailConfigModal();
    return;
  }
  if (event.key === "Escape" && helpModalEl && !helpModalEl.hidden) {
    closeHelpModal();
  }
});

async function uploadImage(file) {
  statusEl.textContent = `Subiendo imagen: ${file.name}...`;
  const form = new FormData();
  form.append("image", file);
  const response = await fetch("/api/upload-image", {
    method: "POST",
    body: form
  });
  if (!response.ok) {
    statusEl.textContent = "No se pudo subir la imagen.";
    return null;
  }
  return response.json();
}

function sanitizeDraftName(raw) {
  return String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9-_]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 80);
}

function getStateSignature() {
  return JSON.stringify(state);
}

function hasUnsavedChanges() {
  return getStateSignature() !== lastSavedStateSignature;
}

function markDraftAsSaved(name = "") {
  currentDraftName = name || "";
  lastSavedStateSignature = getStateSignature();
}

async function trySwitchDraft(selectedName) {
  if (!selectedName) return;
  if (selectedName === currentDraftName) {
    draftNameEl.value = selectedName;
    return;
  }

  if (hasUnsavedChanges()) {
    const confirmed = confirm("Hay cambios sin guardar en el borrador actual. ¿Quieres descartarlos y cargar el borrador seleccionado?");
    if (!confirmed) {
      draftListEl.value = currentDraftName || "";
      statusEl.textContent = "Cambio de borrador cancelado.";
      return;
    }
  }

  statusEl.textContent = "Cargando borrador...";
  const response = await fetch(`/api/drafts/${encodeURIComponent(selectedName)}`);
  if (!response.ok) {
    draftListEl.value = currentDraftName || "";
    statusEl.textContent = "No se pudo cargar el borrador.";
    return;
  }

  const payload = await response.json();
  applyDraft(payload.data || {});
  draftNameEl.value = selectedName;
  draftListEl.value = selectedName;
  markDraftAsSaved(selectedName);
  statusEl.textContent = `Borrador \"${selectedName}\" cargado.`;
  requestPreview(true);
}

function applyDraft(draft) {
  const defaultBlock = defaultState.blocks[0];
  const normalizedBlocks = Array.isArray(draft.blocks) && draft.blocks.length
    ? draft.blocks.map((block) => ({ ...defaultBlock, ...block }))
    : structuredClone(defaultState.blocks);

  const merged = {
    ...defaultState,
    ...draft,
    blocks: normalizedBlocks
  };

  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, merged);
  syncFormFromState();
}

async function loadDraftList(selectName = "") {
  const response = await fetch("/api/drafts");
  if (!response.ok) return;
  const payload = await response.json();
  const drafts = Array.isArray(payload.drafts) ? payload.drafts : [];

  draftListEl.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = drafts.length ? "Selecciona un borrador..." : "No hay borradores guardados";
  draftListEl.appendChild(emptyOption);

  drafts.forEach((draft) => {
    const option = document.createElement("option");
    option.value = draft.name;
    option.textContent = `${draft.name} (${new Date(draft.updatedAt).toLocaleString()})`;
    draftListEl.appendChild(option);
  });

  if (selectName) draftListEl.value = selectName;
}

function readSmtpFromForm() {
  smtpState.host = smtpHostEl.value.trim();
  smtpState.port = Number(smtpPortEl.value || 587);
  smtpState.secure = smtpSecureEl.checked;
  smtpState.user = smtpUserEl.value.trim();
  smtpState.pass = smtpPassEl.value;
  smtpState.from = smtpFromEl.value.trim();
  smtpState.to = smtpToEl.value.trim();
  smtpState.subject = smtpSubjectEl.value.trim();
}

function syncSmtpForm() {
  smtpHostEl.value = smtpState.host || "";
  smtpPortEl.value = smtpState.port || 587;
  smtpSecureEl.checked = Boolean(smtpState.secure);
  smtpUserEl.value = smtpState.user || "";
  smtpPassEl.value = smtpState.pass || "";
  smtpFromEl.value = smtpState.from || "";
  smtpToEl.value = smtpState.to || "";
  smtpSubjectEl.value = smtpState.subject || "";
}

function setInlineStatus(message, type = "info") {
  const text = String(message || "");
  const targets = [smtpStatusEl, sendPanelStatusEl].filter(Boolean);
  targets.forEach((el) => {
    el.textContent = text;
    el.classList.remove("ok", "error");
    if (type === "ok") el.classList.add("ok");
    if (type === "error") el.classList.add("error");
  });
}

function openMailConfigModal() {
  if (!mailConfigModalEl) return;
  syncSmtpForm();
  setInlineStatus("", "info");
  mailConfigModalEl.hidden = false;
}

function closeMailConfigModal() {
  if (!mailConfigModalEl) return;
  mailConfigModalEl.hidden = true;
}

function openHelpModal() {
  if (!helpModalEl) return;
  helpModalEl.hidden = false;
}

function closeHelpModal() {
  if (!helpModalEl) return;
  helpModalEl.hidden = true;
}

async function loadSmtpConfig() {
  const response = await fetch("/api/smtp-config");
  if (!response.ok) return;
  const payload = await response.json();
  Object.assign(smtpState, payload.config || {});
  syncSmtpForm();
}

function syncFormFromState() {
  for (const id of inputIds) {
    const el = document.getElementById(id);
    el.value = state[id] || "";
  }
  renderBlocks();
}

function renderBlocks() {
  blocksContainer.innerHTML = "";

  state.blocks.forEach((block, index) => {
    const fragment = blockTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".block-card");
    const blockSummary = card.querySelector(".block-summary");
    card.open = index === 0;

    const title = card.querySelector(".block-title");
    const body = card.querySelector(".block-body");
    const hasHighlight = card.querySelector(".block-has-highlight");
    const highlight = card.querySelector(".block-highlight");
    const highlightMode = card.querySelector(".block-highlight-mode");
    const hasImage = card.querySelector(".block-has-image");
    const imageUrl = card.querySelector(".block-image-url");
    const imageFile = card.querySelector(".block-image-file");
    const imagePickBtn = card.querySelector(".block-image-pick");
    const imageAlt = card.querySelector(".block-image-alt");
    const imagePlacement = card.querySelector(".block-image-placement");
    const removeBtn = card.querySelector(".remove-block");

    title.value = block.title;
    body.value = block.body;
    hasHighlight.checked = block.hasHighlight;
    highlight.value = block.highlight;
    highlightMode.value = block.highlightMode;
    hasImage.checked = block.hasImage;
    imageUrl.value = block.imageUrl;
    imageAlt.value = block.imageAlt;
    imagePlacement.value = block.imagePlacement || "inside";

    const updateSummaryText = () => {
      const titleText = (title.value || "").trim();
      blockSummary.textContent = `Bloque ${index + 1}${titleText ? ` - ${titleText}` : ""}`;
    };
    updateSummaryText();

    title.addEventListener("input", () => {
      block.title = title.value;
      updateSummaryText();
      requestPreview();
    });
    body.addEventListener("input", () => {
      block.body = body.value;
      requestPreview();
    });
    hasHighlight.addEventListener("change", () => {
      block.hasHighlight = hasHighlight.checked;
      requestPreview();
    });
    highlight.addEventListener("input", () => {
      block.highlight = highlight.value;
      requestPreview();
    });
    highlightMode.addEventListener("change", () => {
      block.highlightMode = highlightMode.value;
      requestPreview();
    });
    hasImage.addEventListener("change", () => {
      block.hasImage = hasImage.checked;
      requestPreview();
    });
    imageUrl.addEventListener("input", () => {
      block.imageUrl = imageUrl.value;
      requestPreview();
    });

    imageFile.addEventListener("change", async () => {
      const file = imageFile.files?.[0];
      if (!file) return;
      const result = await uploadImage(file);
      if (result?.url) {
        block.hasImage = true;
        block.imageUrl = result.url;
        imageUrl.value = result.url;
        hasImage.checked = true;
        statusEl.textContent = `Imagen subida: ${result.name}`;
        requestPreview(true);
      }
      imageFile.value = "";
    });

    imagePickBtn.addEventListener("click", () => {
      imageFile.click();
    });

    imageAlt.addEventListener("input", () => {
      block.imageAlt = imageAlt.value;
      requestPreview();
    });

    imagePlacement.addEventListener("change", () => {
      block.imagePlacement = imagePlacement.value;
      requestPreview();
    });

    removeBtn.addEventListener("click", () => {
      state.blocks.splice(index, 1);
      renderBlocks();
      requestPreview();
    });

    blocksContainer.appendChild(card);
  });
}

let previewTimer = null;
function requestPreview(force = false) {
  if (force) {
    loadPreview();
    return;
  }
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => loadPreview(), 250);
}

async function loadPreview() {
  statusEl.textContent = "Generando vista previa...";
  const response = await fetch("/api/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  });
  if (!response.ok) {
    statusEl.textContent = "Error al generar vista previa.";
    return;
  }
  const data = await response.json();
  previewFrame.srcdoc = data.html || "";
  statusEl.textContent = data.errors?.length
    ? `Vista previa generada con ${data.errors.length} aviso(s).`
    : "Vista previa actualizada.";
}

async function init() {
  syncFormFromState();
  await loadDraftList();
  await loadSmtpConfig();
  markDraftAsSaved("");
  requestPreview(true);
}

init();
