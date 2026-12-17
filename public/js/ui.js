export const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

export function toast(message, type = "success") {
  const region = document.querySelector("#toast-region");
  const item = document.createElement("div");
  item.className = `toast toast-${type}`;
  item.textContent = message;
  region.append(item);
  window.setTimeout(() => item.remove(), 3600);
}

export const dateLabel = (value) => new Date(value.replace(" ", "T") + "Z").toLocaleString([], {
  dateStyle: "medium", timeStyle: "short"
});

export function statusClass(status) {
  return status.toLowerCase().replaceAll(" ", "-");
}
