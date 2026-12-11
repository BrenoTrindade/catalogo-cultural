import { availabilityLabels, contactForPiece, imageElement, loadCatalog, priceLabel, publicLink, searchable, validImage } from "./dados.js";

const id = (name) => document.getElementById(name);
const qrDialog = id("qr-dialog");
const pieceDialog = id("piece-dialog");
const search = id("search");
const storeFilter = id("store-filter");
const categories = id("categories");
const listing = id("grid");
const cardTemplate = id("card-template");

let catalogue;
let selectedCategory = "";
let stores = new Map();

function safeLink(element, address) {
  element.href = address;
  element.target = "_blank";
  element.rel = "noopener noreferrer";
}

function setImage(container, piece, eager = false) {
  container.replaceChildren(imageElement(piece.photo, piece.name, eager));
}

function viewPiece(piece) {
  const image = id("piece-image");
  image.hidden = !validImage(piece.photo);
  if (!image.hidden) setImage(image, piece, true);
  const store = stores.get(piece.storeId);
  const origin = id("piece-store");
  origin.textContent = store?.name || "";
  origin.hidden = !store;
  id("piece-category").textContent = piece.category;
  id("piece-name").textContent = piece.name;
  id("piece-description").textContent = piece.description || "";
  id("piece-description").hidden = !piece.description;
  const availability = id("piece-availability");
  availability.textContent = availabilityLabels[piece.availability] || "";
  availability.hidden = !availability.textContent;
  availability.dataset.status = piece.availability;
  id("piece-price").textContent = priceLabel(piece.price);
  id("piece-price").hidden = piece.price === null && Boolean(piece.source);

  const source = id("piece-source");
  source.hidden = !piece.source;
  if (piece.source) {
    source.textContent = piece.sourceLabel || "Ver na loja";
    safeLink(source, publicLink(piece.source));
  }

  const contact = id("piece-contact");
  const note = id("piece-note");
  const contactAddress = store?.contact || catalogue.group.contact;
  contact.hidden = !contactAddress || piece.availability === "indisponivel" || Boolean(piece.source);
  note.hidden = !contact.hidden || Boolean(piece.source);
  if (!contact.hidden) safeLink(contact, contactForPiece(contactAddress, piece.name));
  if (!note.hidden) {
    note.textContent = piece.availability === "indisponivel"
      ? "Esta peça está indisponível no momento."
      : "Canal de contato ainda não configurado.";
  }

  pieceDialog.showModal();
}

function pieceCard(piece) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);
  const image = card.querySelector(".card-image");
  image.hidden = !validImage(piece.photo);
  if (!image.hidden) setImage(image, piece);
  card.querySelector(".category").textContent = piece.category;
  card.querySelector("h3").textContent = piece.name;
  const origin = card.querySelector(".card-store");
  origin.textContent = stores.get(piece.storeId)?.name || "";
  origin.hidden = !origin.textContent;
  const price = card.querySelector(".price");
  price.textContent = priceLabel(piece.price);
  price.hidden = piece.price === null && Boolean(piece.source);
  const availability = card.querySelector(".card-status");
  availability.textContent = availabilityLabels[piece.availability] || "";
  availability.hidden = !availability.textContent;
  availability.dataset.status = piece.availability;

  const button = card.querySelector("button");
  button.setAttribute("aria-label", "Ver " + piece.name);
  button.addEventListener("click", () => viewPiece(piece));
  return card;
}

function renderGrid() {
  const query = searchable(search.value.trim());
  const visible = catalogue.pieces.filter((piece) => {
    const searchableText = searchable([piece.name, piece.category, piece.description, stores.get(piece.storeId)?.name].join(" "));
    return (!storeFilter.value || storeFilter.value === piece.storeId)
      && (!selectedCategory || piece.category === selectedCategory)
      && searchableText.includes(query);
  });

  const empty = id("empty");
  empty.hidden = visible.length !== 0;
  empty.textContent = catalogue.pieces.length ? "Nenhuma peça encontrada." : "O grupo ainda não publicou peças.";
  id("count").textContent = visible.length === 1 ? "1 peça" : visible.length + " peças";
  listing.replaceChildren(...visible.map(pieceCard));
}

function renderFilters() {
  const pieces = catalogue.pieces.filter((piece) => !storeFilter.value || piece.storeId === storeFilter.value);
  const available = [...new Set(pieces.map((piece) => piece.category))].sort((first, second) => first.localeCompare(second, "pt-BR"));
  if (!available.includes(selectedCategory)) selectedCategory = "";
  categories.hidden = available.length === 0;
  categories.replaceChildren();
  for (const category of ["", ...available]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter";
    button.textContent = category || "Todas";
    button.setAttribute("aria-pressed", String(category === selectedCategory));
    button.addEventListener("click", () => {
      selectedCategory = category;
      categories.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      renderGrid();
    });
    categories.append(button);
  }
}

function selectStore() {
  renderFilters();
  renderGrid();
}

function renderStores() {
  if (!stores.size) return;

  storeFilter.add(new Option("Todos", ""));
  for (const store of stores.values()) {
    storeFilter.add(new Option(store.name, store.id));
    const card = document.createElement("article");
    card.className = "store-card";
    const title = document.createElement("h3");
    title.textContent = store.name;
    const description = document.createElement("p");
    description.textContent = [store.location, store.description].filter(Boolean).join(" · ");
    const actions = document.createElement("div");
    actions.className = "store-actions";
    const pieces = document.createElement("button");
    pieces.type = "button";
    pieces.textContent = "Ver peças";
    pieces.disabled = !catalogue.pieces.some((piece) => piece.storeId === store.id);
    pieces.setAttribute("aria-label", "Ver peças de " + store.name);
    pieces.addEventListener("click", () => {
      storeFilter.value = store.id;
      search.value = "";
      selectedCategory = "";
      selectStore();
      storeFilter.focus();
      id("pecas").scrollIntoView();
    });
    const website = document.createElement("a");
    website.textContent = store.websiteLabel || "Site";
    website.setAttribute("aria-label", website.textContent + " — " + store.name);
    safeLink(website, publicLink(store.website));
    actions.append(pieces, website);
    card.append(title, description, actions);
    id("stores").append(card);
  }
  id("lojas").hidden = false;
  id("store-field").hidden = false;
}

function renderEvents(events = []) {
  for (const event of events) {
    const card = document.createElement("article");
    card.className = "store-card";
    const title = document.createElement("h3");
    title.textContent = event.name;
    const schedule = document.createElement("p");
    schedule.className = "event-schedule";
    schedule.textContent = event.schedule;
    const location = document.createElement("p");
    location.textContent = event.location;
    const description = document.createElement("p");
    description.textContent = event.description;
    const official = document.createElement("a");
    official.className = "event-link";
    official.textContent = "Ver programação oficial";
    safeLink(official, publicLink(event.source));
    card.append(title, schedule, location, description, official);
    id("events").append(card);
  }
  id("eventos").hidden = events.length === 0;
  id("events-link").hidden = events.length === 0;
}

function renderCredits() {
  const photos = [catalogue.cover, ...catalogue.pieces].filter((entry) => entry?.credit?.source);
  if (photos.length === 0) return;

  for (const { name, credit } of photos) {
    const caption = document.createElement("li");
    const source = document.createElement("a");
    const license = document.createElement("a");
    source.textContent = name + " · " + credit.author;
    const version = credit.license === "3.0" ? "3.0" : "4.0";
    license.textContent = "CC BY-SA " + version;
    safeLink(source, publicLink(credit.source));
    safeLink(license, "https://creativecommons.org/licenses/by-sa/" + version + "/");
    caption.append(source, " (", license, ", imagem redimensionada e exibida com recorte)");
    id("sources").append(caption);
  }
  id("credits").hidden = false;
}

function renderPlaque() {
  const address = new URL("./", location.href).href;
  const code = window.qrcode(0, "M");
  code.addData(address, "Byte");
  code.make();

  const canvas = id("qr");
  const context = canvas.getContext("2d");
  const size = code.getModuleCount();
  const border = 4;
  const pixel = 12;
  canvas.width = canvas.height = (size + border * 2) * pixel;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (code.isDark(row, column)) context.fillRect((column + border) * pixel, (row + border) * pixel, pixel, pixel);
    }
  }

  id("plaque-name").textContent = catalogue.group.name;
  id("plaque-location").textContent = catalogue.group.location || "";
  id("plaque-location").hidden = !catalogue.group.location;
  id("plaque-url").textContent = address;
  id("plaque-url").href = address;
  qrDialog.showModal();
}

async function start() {
  try {
    catalogue = await loadCatalog();
    catalogue.group.contact = publicLink(catalogue.group.contact || "");
    const { group, pieces } = catalogue;
    stores = new Map((catalogue.stores || []).map((store) => [store.id, store]));
    document.title = group.name + " | Catálogo cultural";
    id("group-name").textContent = group.name;
    id("location").textContent = group.location || "";
    id("location").hidden = !group.location;
    id("about").textContent = group.description || "";
    id("about").hidden = !group.description;
    id("demo").hidden = !catalogue.demo;
    const cover = catalogue.cover || pieces.find((piece) => validImage(piece.photo));
    if (cover) {
      id("hero-image").src = cover.photo;
      id("hero-image").alt = cover.name;
      id("hero-caption").textContent = cover.caption || "";
      id("hero-caption").hidden = !cover.caption;
      id("hero-media").hidden = false;
    }
    if (group.contact) {
      safeLink(id("contact"), group.contact);
      id("contact").hidden = false;
    }

    renderStores();
    renderFilters();
    renderGrid();
    renderCredits();
    renderEvents(catalogue.events);
    for (const element of ["hero", "pecas", "footer"]) id(element).hidden = false;
    id("loading").hidden = true;
    id("show-qr").disabled = false;
  } catch {
    id("loading").textContent = "Não foi possível carregar o catálogo. Atualize a página para tentar novamente.";
  }
}

search.addEventListener("input", renderGrid);
storeFilter.addEventListener("change", selectStore);
id("show-qr").addEventListener("click", renderPlaque);
id("print").addEventListener("click", () => window.print());
start();
