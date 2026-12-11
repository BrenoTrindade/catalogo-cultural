import { availabilityLabels, downloadFile, imageElement, loadCatalog, priceLabel, publicLink, searchable, validImage } from "./dados.js";

const id = (name) => document.getElementById(name);
const groupForm = id("group-form");
const pieceForm = id("piece-form");
const dialog = id("piece-dialog");
const storeDialog = id("store-dialog");
const storeForm = id("store-form");
const photoInput = id("piece-photo");
const statuses = id("status");
const error = id("error");
let data;
let database;
let editing = null;
let editingStore = null;
let saving = false;

function openDraft() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("catalogo-cultural-" + new URL("./", location.href).pathname, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("editor");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function draftTransaction(mode, readOrWrite) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("editor", mode);
    const request = readOrWrite(transaction.objectStore("editor"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function persist(newData) {
  if (database) {
    await draftTransaction("readwrite", (store) => store.put(newData, "draft"));
  }
  data = newData;
}

function setNotice(message) {
  error.textContent = "";
  statuses.textContent = database ? message : message + " Baixe o arquivo antes de fechar a página.";
}

function setGroupFields() {
  for (const field of ["name", "location", "description", "contact"]) {
    groupForm.elements[field].value = data.group[field] || "";
  }
}

function validatedLink(value, message) {
  try {
    return publicLink(value);
  } catch {
    throw new Error(message);
  }
}

function readGroupFields() {
  const values = Object.fromEntries(new FormData(groupForm));
  const name = values.name.trim();
  if (!name) throw new Error("Informe o nome do grupo.");

  const contact = validatedLink(values.contact, "Informe um endereço válido para o contato, como https://wa.me/…");

  return { name, location: values.location.trim(), description: values.description.trim(), contact };
}

function reopenPiece(piece) {
  editing = piece;
  pieceForm.reset();
  id("piece-heading").textContent = piece ? "Editar peça" : "Cadastrar peça";
  id("piece-error").textContent = "";
  id("remove-piece").hidden = !piece;

  if (piece) {
    for (const key of ["name", "category", "description", "availability", "storeId", "source"]) {
      pieceForm.elements[key].value = piece[key] || "";
    }
    pieceForm.elements.price.value = piece.price === null ? "" : String(piece.price).replace(".", ",");
  }

  const preview = id("photo-preview");
  preview.replaceChildren();
  if (piece && validImage(piece.photo)) preview.append(imageElement(piece.photo, piece.name, true));
  dialog.showModal();
}

function renderPieces() {
  const list = id("pieces");
  list.replaceChildren();
  for (const piece of data.pieces) {
    const row = document.createElement("li");
    const details = document.createElement("div");
    const title = document.createElement("strong");
    const meta = document.createElement("p");
    const button = document.createElement("button");

    title.textContent = piece.name;
    meta.className = "hint";
    const storeName = data.stores?.find((store) => store.id === piece.storeId)?.name;
    const price = piece.price === null && piece.source ? "" : priceLabel(piece.price);
    meta.textContent = [piece.category, storeName, availabilityLabels[piece.availability], price].filter(Boolean).join(" · ");
    button.className = "button secondary";
    button.type = "button";
    button.textContent = "Editar";
    button.setAttribute("aria-label", "Editar " + piece.name);
    button.addEventListener("click", () => reopenPiece(piece));
    details.append(title, meta);
    row.append(imageElement(piece.photo, ""), details, button);
    list.append(row);
  }

  const categories = [...new Set(data.pieces.map((piece) => piece.category))];
  id("categories").replaceChildren(...categories.map((category) => new Option(category, category)));
  id("empty").hidden = data.pieces.length > 0;
  id("remove-demo").hidden = !data.demo;
}

function openStore(store) {
  editingStore = store;
  storeForm.reset();
  id("store-error").textContent = "";
  id("store-heading").textContent = store ? "Editar loja" : "Cadastrar loja";
  id("remove-store").hidden = !store;
  for (const field of ["name", "website", "location", "description", "contact"]) {
    storeForm.elements[field].value = store?.[field] || "";
  }
  storeDialog.showModal();
}

function renderStores() {
  const stores = data.stores || [];
  const list = id("stores");
  list.replaceChildren();
  for (const store of stores) {
    const row = document.createElement("li");
    const information = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = store.name;
    const description = document.createElement("p");
    description.className = "hint";
    description.textContent = [store.location, store.description].filter(Boolean).join(" · ");
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "button secondary";
    edit.textContent = "Editar";
    edit.setAttribute("aria-label", "Editar " + store.name);
    edit.addEventListener("click", () => openStore(store));
    information.append(name, description);
    row.append(information, edit);
    list.append(row);
  }
  const options = stores.map((store) => new Option(store.name, store.id));
  id("piece-store").replaceChildren(new Option("Sem loja vinculada", ""), ...options);
  id("stores-empty").hidden = stores.length > 0;
}

async function saveStoreChange(nextStores, message) {
  if (saving) return;
  saving = true;
  id("save-store").disabled = true;
  id("remove-store").disabled = true;
  id("store-cancel").disabled = true;
  try {
    await persist({ ...data, stores: nextStores });
    storeDialog.close();
    renderStores();
    renderPieces();
    setNotice(message);
    id("new-store").focus();
  } catch {
    id("store-error").textContent = "Não foi possível salvar o rascunho.";
  } finally {
    id("save-store").disabled = false;
    id("remove-store").disabled = false;
    id("store-cancel").disabled = false;
    saving = false;
  }
}

async function thumbnail(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1000 * 1000) {
    throw new Error("Selecione uma foto JPG, PNG ou WebP de até 10 MB.");
  }

  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error("Não foi possível abrir a foto. Escolha outro arquivo.");
  }
  const scale = Math.min(1, 960 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/webp", .82);
}

function priceFromText(value) {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(text)) throw new Error("Informe um valor como 49 ou 49,90.");
  return Number(text.replace(",", "."));
}

async function savePieceChange(change, message) {
  if (saving) return;
  saving = true;

  const controls = [id("save-piece"), id("cancel"), id("remove-piece")];
  controls.forEach((button) => { button.disabled = true; });
  id("piece-error").textContent = "";

  try {
    const pieces = await change();
    await persist({ ...data, pieces });
    dialog.close();
    renderPieces();
    setNotice(message);
    id("new").focus();
  } catch (failure) {
    id("piece-error").textContent = failure.message || "Não foi possível salvar o rascunho.";
  } finally {
    controls.forEach((button) => { button.disabled = false; });
    saving = false;
  }
}

pieceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  savePieceChange(async () => {
    const values = Object.fromEntries(new FormData(pieceForm));
    const name = values.name.trim();
    const inputCategory = values.category.trim();
    if (!name || !inputCategory) throw new Error("Preencha o nome e a categoria da peça.");
    const category = data.pieces.find((piece) => searchable(piece.category) === searchable(inputCategory))?.category ?? inputCategory;
    const price = priceFromText(values.price);
    const source = validatedLink(values.source, "Informe um link válido para a página da peça.");
    const file = photoInput.files[0];
    const piece = {
      ...editing,
      id: editing?.id ?? crypto.randomUUID(),
      name,
      category,
      description: values.description.trim(),
      storeId: values.storeId,
      source,
      availability: values.availability,
      price,
      photo: file ? await thumbnail(file) : editing?.photo || "",
    };
    if (file) delete piece.credit;
    return editing
      ? data.pieces.map((current) => current.id === editing.id ? piece : current)
      : [...data.pieces, piece];
  }, "Peça salva no rascunho.");
});

storeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(storeForm));
  try {
    const name = values.name.trim();
    const website = validatedLink(values.website, "Informe um endereço válido para o site da loja.");
    const contact = validatedLink(values.contact, "Informe um endereço válido para o contato da loja.");
    if (!name || !website) throw new Error("Preencha o nome e o site da loja.");
    const store = {
      ...editingStore,
      id: editingStore?.id ?? crypto.randomUUID(),
      name,
      website,
      contact,
      location: values.location.trim(),
      description: values.description.trim(),
    };
    const stores = data.stores || [];
    const next = editingStore
      ? stores.map((current) => current.id === editingStore.id ? store : current)
      : [...stores, store];
    saveStoreChange(next, "Loja salva no rascunho.");
  } catch (failure) {
    id("store-error").textContent = failure.message;
  }
});

groupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    await persist({ ...data, group: readGroupFields() });
    setNotice("Dados do grupo salvos.");
  } catch (failure) {
    error.textContent = failure.message || "Não foi possível salvar o rascunho.";
  }
});

id("remove-demo").addEventListener("click", async () => {
  try {
    const pieces = data.pieces.filter((piece) => !piece.credit);
    await persist({ ...data, demo: false, pieces });
    renderPieces();
    setNotice("Peças de demonstração removidas. Preencha os dados do grupo parceiro.");
    id("name").focus();
  } catch {
    error.textContent = "Não foi possível remover as peças de demonstração.";
  }
});

id("export").addEventListener("click", async () => {
  try {
    const published = { ...data, group: readGroupFields() };
    await persist(published);
    const file = new Blob([JSON.stringify(published, null, 2), "\n"], { type: "application/json" });
    downloadFile(file, "catalogo.json");
    setNotice("Arquivo baixado. Envie o catalogo.json pelo GitHub para publicar.");
  } catch (failure) {
    error.textContent = failure.message || "Não foi possível baixar os dados.";
  }
});

id("new").addEventListener("click", () => reopenPiece(null));
id("new-store").addEventListener("click", () => openStore(null));
id("store-cancel").addEventListener("click", () => storeDialog.close());
storeDialog.addEventListener("cancel", (event) => {
  if (saving) event.preventDefault();
});
id("remove-store").addEventListener("click", () => {
  if (!editingStore || saving) return;
  if (data.pieces.some((piece) => piece.storeId === editingStore.id)) {
    id("store-error").textContent = "Mova ou desvincule as peças desta loja antes de excluir.";
    return;
  }
  if (confirm("Excluir “" + editingStore.name + "” do rascunho?")) {
    saveStoreChange(data.stores.filter((store) => store.id !== editingStore.id), "Loja excluída do rascunho.");
  }
});

id("reload").addEventListener("click", async () => {
  if (!confirm("Substituir o rascunho pela versão publicada?")) return;
  try {
    await persist(await loadCatalog());
    setGroupFields();
    renderStores();
    renderPieces();
    setNotice("Catálogo publicado carregado no editor.");
  } catch {
    error.textContent = "Não foi possível carregar o catálogo publicado.";
  }
});
id("cancel").addEventListener("click", () => dialog.close());
dialog.addEventListener("cancel", (event) => {
  if (saving) event.preventDefault();
});
id("remove-piece").addEventListener("click", () => {
  if (!saving && confirm("Excluir “" + editing.name + "” do rascunho?")) {
    savePieceChange(() => data.pieces.filter((piece) => piece.id !== editing.id), "Peça excluída do rascunho.");
  }
});

async function start() {
  try {
    const published = await loadCatalog();
    try {
      database = await openDraft();
      data = await draftTransaction("readonly", (store) => store.get("draft")) || published;
    } catch {
      database = undefined;
      data = published;
      setNotice("O armazenamento local está indisponível.");
    }

    setGroupFields();
    renderStores();
    renderPieces();
    for (const name of ["new", "new-store", "save-group", "export", "reload"]) id(name).disabled = false;
  } catch {
    error.textContent = "Não foi possível carregar os dados publicados. Atualize a página para tentar novamente.";
  }
}

start();
