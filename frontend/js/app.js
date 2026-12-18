import { getEvents } from "./api.js";
import { createCalendar } from "./ics.js";

const MOSCOW_TIME_ZONE = "Europe/Moscow";
const selectedEvents = new Map();

let currentPage = 1;
let totalPages = 1;
let currentEvents = [];

const elements = {
  searchForm: document.querySelector("#search-form"),
  search: document.querySelector("#search"),
  resetSearch: document.querySelector("#reset-search"),
  events: document.querySelector("#events"),
  message: document.querySelector("#message"),
  retry: document.querySelector("#retry"),
  pagination: document.querySelector("#pagination"),
  previous: document.querySelector("#previous"),
  next: document.querySelector("#next"),
  pageNumber: document.querySelector("#page-number"),
  selectedCount: document.querySelector("#selected-count"),
  clearSelection: document.querySelector("#clear-selection"),
  exportIcs: document.querySelector("#export-ics"),
};

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Дата не указана";

  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: MOSCOW_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function createEventElement(event) {
  const article = document.createElement("article");
  article.className = "event";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = selectedEvents.has(event.id);
  checkbox.setAttribute("aria-label", `Выбрать событие ${event.title}`);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
      selectedEvents.set(event.id, event);
    } else {
      selectedEvents.delete(event.id);
    }
    updateSelection();
  });

  const content = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = event.title || "Без названия";

  const time = document.createElement("p");
  time.className = "event-meta";
  time.textContent = `${formatDate(event.starts_at)} — ${formatDate(event.ends_at)}`;

  const venue = event.venue || {};
  const venueName = document.createElement("p");
  venueName.textContent = venue.name || "Площадка не указана";

  const address = document.createElement("p");
  address.className = "event-address";
  address.textContent = venue.formatted_address || "Адрес не указан";

  content.append(title, time, venueName, address);
  article.append(checkbox, content);
  return article;
}

function updateSelection() {
  const count = selectedEvents.size;
  elements.selectedCount.textContent = String(count);
  elements.clearSelection.disabled = count === 0;
  elements.exportIcs.disabled = count === 0;
}

async function loadEvents() {
  elements.message.textContent = "Загружаем мероприятия…";
  elements.retry.hidden = true;
  elements.events.replaceChildren();
  elements.pagination.hidden = true;

  try {
    const result = await getEvents(currentPage, elements.search.value);
    currentEvents = result.data || [];
    const total = Number(result.meta?.total || 0);
    totalPages = Math.max(1, Math.ceil(total / 25));

    if (currentPage > totalPages) {
      currentPage = totalPages;
      return loadEvents();
    }

    elements.pageNumber.textContent = String(currentPage);
    elements.pagination.hidden = totalPages <= 1;
    elements.previous.disabled = currentPage <= 1;
    elements.next.disabled = currentPage >= totalPages;

    if (currentEvents.length === 0) {
      elements.message.textContent = "Мероприятия не найдены.";
      return;
    }

    elements.message.textContent = `Найдено мероприятий: ${total}. Показана страница ${currentPage} из ${totalPages}.`;
    for (const event of currentEvents) {
      elements.events.append(createEventElement(event));
    }
  } catch (error) {
    elements.message.textContent = error.message || "Не удалось загрузить мероприятия.";
    elements.retry.hidden = false;
  }
}

function downloadCalendar() {
  try {
    const calendar = createCalendar([...selectedEvents.values()]);
    const file = new Blob([calendar], { type: "text/calendar;charset=utf-8" });
    const fileUrl = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = "moscow-events.ics";
    link.click();
    URL.revokeObjectURL(fileUrl);
  } catch (error) {
    elements.message.textContent = error.message;
  }
}

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  currentPage = 1;
  loadEvents();
});

elements.resetSearch.addEventListener("click", () => {
  elements.search.value = "";
  currentPage = 1;
  loadEvents();
});

elements.previous.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadEvents();
  }
});

elements.next.addEventListener("click", () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    loadEvents();
  }
});

elements.retry.addEventListener("click", loadEvents);

elements.clearSelection.addEventListener("click", () => {
  selectedEvents.clear();
  updateSelection();
  loadEvents();
});

elements.exportIcs.addEventListener("click", downloadCalendar);

loadEvents();
updateSelection();
