import { availabilityLabels, contactForPiece, imageElement, loadCatalog, priceLabel, publicLink, searchable, validImage } from "./dados.js";

const id = (name) => document.getElementById(name);
const qrDialog = id("qr-dialog");
const pieceDialog = id("piece-dialog");
const search = id("search");
const categories = id("categories");
const listing = id("grid");
const cardTemplate = id("card-template");

let catalogue;
let selectedCategory = "";

function safeLink(element, address) {
  element.href = address;
  element.target = "_blank";
  element.rel = "noopener noreferrer";
}

function setImage(container, piece, eager = false) {
  container.replaceChildren(imageElement(piece.photo, piece.name, eager));
}

function viewPiece(piece) {
  setImage(id("piece-image"), piece, true);
  id("piece-category").textContent = piece.category;
  id("piece-name").textContent = piece.name;
  id("piece-description").textContent = piece.description || "";
  id("piece-description").hidden = !piece.description;
  id("piece-availability").textContent = availabilityLabels[piece.availability] || "";
  id("piece-availability").dataset.status = piece.availability;
  id("piece-price").textContent = priceLabel(piece.price);

  const contact = id("piece-contact");
  const note = id("piece-note");
  contact.hidden = !catalogue.group.contact || piece.availability === "indisponivel";
  note.hidden = !contact.hidden;
  if (!contact.hidden) safeLink(contact, contactForPiece(catalogue.group.contact, piece.name));
  if (!note.hidden) {
    note.textContent = piece.availability === "indisponivel"
      ? "Esta peça está indisponível no momento."
      : "Canal de contato ainda não configurado.";
  }

  pieceDialog.showModal();
}

function pieceCard(piece) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);
  setImage(card.querySelector(".card-image"), piece);
  card.querySelector(".category").textContent = piece.category;
  card.querySelector("h3").textContent = piece.name;
  card.querySelector(".price").textContent = priceLabel(piece.price);
  const availability = card.querySelector(".card-status");
  availability.textContent = availabilityLabels[piece.availability] || "";
  availability.dataset.status = piece.availability;

  const button = card.querySelector("button");
  button.setAttribute("aria-label", "Ver " + piece.name);
  button.addEventListener("click", () => viewPiece(piece));
  return card;
}

function renderGrid() {
  const query = searchable(search.value.trim());
  const visible = catalogue.pieces.filter((piece) => {
    const searchableText = searchable([piece.name, piece.category, piece.description].join(" "));
    return (!selectedCategory || piece.category === selectedCategory) && searchableText.includes(query);
  });

  const empty = id("empty");
  empty.hidden = visible.length !== 0;
  empty.textContent = catalogue.pieces.length ? "Nenhuma peça encontrada." : "O grupo ainda não publicou peças.";
  id("count").textContent = visible.length === 1 ? "1 peça" : visible.length + " peças";
  listing.replaceChildren(...visible.map(pieceCard));
}

function renderFilters() {
  const available = [...new Set(catalogue.pieces.map((piece) => piece.category))].sort((first, second) => first.localeCompare(second, "pt-BR"));
  categories.hidden = available.length === 0;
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

function renderCredits() {
  const photos = catalogue.pieces.filter((piece) => piece.credit?.source);
  if (photos.length === 0) return;

  for (const { name, credit } of photos) {
    const caption = document.createElement("li");
    const source = document.createElement("a");
    const license = document.createElement("a");
    source.textContent = name + " · " + credit.author;
    license.textContent = "CC BY-SA 4.0";
    safeLink(source, publicLink(credit.source));
    safeLink(license, "https://creativecommons.org/licenses/by-sa/4.0/");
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
  id("plaque-url").textContent = address;
  id("plaque-url").href = address;
  qrDialog.showModal();
}

async function start() {
  try {
    catalogue = await loadCatalog();
    catalogue.group.contact = publicLink(catalogue.group.contact || "");
    const { group, pieces } = catalogue;
    document.title = group.name + " | Catálogo cultural";
    id("group-name").textContent = group.name;
    id("about").textContent = group.description || "";
    id("about").hidden = !group.description;
    id("demo").hidden = !catalogue.demo;
    const cover = pieces.find((piece) => validImage(piece.photo));
    if (cover) {
      id("hero-image").src = cover.photo;
      id("hero-image").alt = cover.name;
      id("hero-media").hidden = false;
    }
    if (group.contact) {
      safeLink(id("contact"), group.contact);
      id("contact").hidden = false;
    }

    renderFilters();
    renderGrid();
    renderCredits();
    for (const element of ["hero", "pecas", "footer"]) id(element).hidden = false;
    id("loading").hidden = true;
    id("show-qr").disabled = false;
  } catch {
    id("loading").textContent = "Não foi possível carregar o catálogo. Atualize a página para tentar novamente.";
  }
}

search.addEventListener("input", renderGrid);
id("show-qr").addEventListener("click", renderPlaque);
id("print").addEventListener("click", () => window.print());
start();
