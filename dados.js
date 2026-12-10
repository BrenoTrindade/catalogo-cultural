export const availabilityLabels = {
  disponivel: "Disponível",
  encomenda: "Sob encomenda",
  indisponivel: "Indisponível",
  consulte: "Consulte a loja",
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function priceLabel(price) {
  return price === null ? "Consultar valor" : currency.format(price);
}

export function searchable(value) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export function publicLink(value) {
  const text = value.trim();
  if (!text) return "";
  const link = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : "https://" + text);
  if (!["http:", "https:"].includes(link.protocol) || link.username || link.password) {
    throw new Error("Informe um link público que comece com http ou https.");
  }
  return link.href;
}

export function contactForPiece(address, name) {
  const link = new URL(address);
  if (/^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)$/.test(link.hostname)) {
    link.searchParams.set("text", "Olá! Gostaria de saber mais sobre a peça “" + name + "” do catálogo.");
  }
  return link.href;
}

export function validImage(source) {
  return /^\.\/assets\/[a-z0-9-]+\.webp$/i.test(source)
    || /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(source);
}

export function imageElement(source, description, eager = false) {
  if (!validImage(source)) {
    const placeholder = document.createElement("div");
    placeholder.className = "no-image";
    placeholder.textContent = "Sem foto";
    return placeholder;
  }

  const photo = document.createElement("img");
  photo.src = source;
  photo.alt = description;
  photo.loading = eager ? "eager" : "lazy";
  photo.decoding = "async";
  return photo;
}

export async function loadCatalog() {
  const response = await fetch("./catalogo.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("Catálogo indisponível.");
  const data = await response.json();
  if (!data.group?.name || !Array.isArray(data.pieces)) throw new Error("Dados do catálogo inválidos.");
  return data;
}

export function downloadFile(file, filename) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
