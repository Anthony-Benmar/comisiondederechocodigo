const storageKey = "spd-admin-demo-content";
const today = new Date().toISOString().slice(0, 10);
const initialItems = [
    { id: "1", title: "Exclusión de la prueba ilícita en el ámbito de la Corte Penal Internacional", excerpt: "Análisis del estándar probatorio internacional y sus garantías.", body: "", type: "article", status: "published", author: "Roxana Diestra Huerta", date: "2024-09-28", category: "Derecho penal internacional", image: "img/articulos_referencia.png" },
    { id: "2", title: "Convocatoria de ponencias — III Congreso Internacional", excerpt: "Recepción de resúmenes académicos para la próxima edición.", body: "", type: "call", status: "published", author: "Comisión SPD", date: "2026-11-20", category: "Actividad académica", image: "img/ii-congreso-ponentes-principal.png" },
    { id: "3", title: "Políticas públicas ante incendios forestales en Perú", excerpt: "Desafíos institucionales y nuevas perspectivas ambientales.", body: "", type: "article", status: "draft", author: "Pablo Olmedo Pizarro", date: "2024-10-17", category: "Tecnología y ambiente", image: "img/eventos_referencia.png" },
    { id: "4", title: "Jornada internacional: la CPI y los derechos humanos", excerpt: "Encuentro académico con especialistas nacionales e internacionales.", body: "", type: "event", status: "scheduled", author: "Ana Valentina Rendón", date: "2026-12-10", category: "Derechos humanos", image: "img/i-congreso-penal-ponentes.png" },
    { id: "5", title: "Inteligencia Artificial: riesgos éticos y avances en regulación", excerpt: "Aproximación a los desafíos regulatorios de la inteligencia artificial.", body: "", type: "article", status: "published", author: "Alondra Gaviota Durán", date: "2025-01-22", category: "Tecnología y ambiente", image: "" },
    { id: "6", title: "Convocatoria para nuevos integrantes de investigación", excerpt: "Postulación abierta a estudiantes y profesionales del derecho.", body: "", type: "call", status: "draft", author: "Roxana Diestra Huerta", date: "2026-11-30", category: "Actividad académica", image: "img/conoce-nuestra-historia.png" }
];

let items = loadItems();
let typeFilter = "all";
let statusFilter = "all";
let searchTerm = "";
let pendingDeleteId = null;

const modalBackdrop = document.querySelector("[data-modal-backdrop]");
const form = document.querySelector("[data-content-form]");
const confirmModal = document.querySelector("[data-confirm-modal]");

function loadItems() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        return Array.isArray(saved) ? saved : structuredClone(initialItems);
    } catch {
        localStorage.removeItem(storageKey);
        return structuredClone(initialItems);
    }
}

function saveItems() {
    localStorage.setItem(storageKey, JSON.stringify(items));
}

function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[character]);
}

function formatDate(value) {
    return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" })
        .format(new Date(`${value}T12:00:00`));
}

function typeLabel(type) {
    return { article: "Artículo", call: "Convocatoria", event: "Evento" }[type] || type;
}

function statusLabel(status) {
    return { published: "Publicado", draft: "Borrador", scheduled: "Programado" }[status] || status;
}

function renderRows(list) {
    if (!list.length) return '<div class="empty-table">No se encontró contenido con los filtros seleccionados.</div>';

    return `
        <table class="content-table">
            <thead><tr><th style="width:43%">Contenido</th><th style="width:13%">Tipo</th><th style="width:13%">Estado</th><th style="width:13%">Fecha</th><th style="width:10%">Autor</th><th style="width:8%;text-align:right">Acciones</th></tr></thead>
            <tbody>
                ${list.map((item) => `
                    <tr>
                        <td><div class="content-title">
                            <span class="content-thumb">${item.image ? `<img src="${escapeHtml(item.image)}" alt="">` : "▤"}</span>
                            <span><strong title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</strong><small>${escapeHtml(item.category)}</small></span>
                        </div></td>
                        <td><span class="type-badge">${typeLabel(item.type)}</span></td>
                        <td><span class="status-badge status-${item.status}">${statusLabel(item.status)}</span></td>
                        <td>${formatDate(item.date)}</td>
                        <td>${escapeHtml(item.author.split(" ").slice(0, 2).join(" "))}</td>
                        <td><div class="row-actions">
                            <button type="button" data-edit="${item.id}" aria-label="Editar ${escapeHtml(item.title)}" title="Editar">✎</button>
                            <button type="button" data-toggle-status="${item.id}" aria-label="Cambiar estado" title="Cambiar estado">${item.status === "published" ? "◉" : "◌"}</button>
                            <button type="button" class="delete-row" data-delete="${item.id}" aria-label="Eliminar ${escapeHtml(item.title)}" title="Eliminar">⌫</button>
                        </div></td>
                    </tr>`).join("")}
            </tbody>
        </table>`;
}

function filteredItems() {
    return items.filter((item) => {
        const matchesType = typeFilter === "all"
            || item.type === typeFilter
            || (typeFilter === "event-call" && ["event", "call"].includes(item.type));
        const matchesStatus = statusFilter === "all" || item.status === statusFilter;
        const query = searchTerm.toLocaleLowerCase("es");
        const matchesSearch = !query || `${item.title} ${item.author} ${item.category}`.toLocaleLowerCase("es").includes(query);
        return matchesType && matchesStatus && matchesSearch;
    });
}

function updateMetrics() {
    const published = items.filter((item) => item.status === "published").length;
    const drafts = items.filter((item) => item.status === "draft").length;
    document.querySelector("[data-metric-total]").textContent = items.length;
    document.querySelector("[data-metric-published]").textContent = published;
    document.querySelector("[data-metric-drafts]").textContent = drafts;
    document.querySelector("[data-total-badge]").textContent = items.length;
}

function render() {
    const filtered = filteredItems();
    document.querySelector("[data-content-table]").innerHTML = renderRows(filtered);
    document.querySelector("[data-recent-table]").innerHTML = renderRows(items.slice(0, 4));
    document.querySelector("[data-results-count]").textContent = `${filtered.length} de ${items.length} publicaciones`;
    updateMetrics();
}

function showPanel(name) {
    const isContent = name === "content" || name === "events";
    document.querySelectorAll("[data-panel]").forEach((panel) => {
        panel.hidden = !(panel.dataset.panel === name || (panel.dataset.panel === "placeholder" && !["dashboard", "content", "events"].includes(name)));
    });

    if (isContent) {
        if (name === "events") typeFilter = "event-call";
        document.querySelector('[data-panel="content"]').hidden = false;
        document.querySelector('[data-panel="dashboard"]').hidden = true;
        document.querySelector('[data-panel="placeholder"]').hidden = true;
    }

    document.querySelectorAll("[data-section]").forEach((button) => button.classList.toggle("is-active", button.dataset.section === name));
    const titles = { events: "Eventos y convocatorias", authors: "Autores", media: "Biblioteca multimedia", settings: "Configuración" };
    document.querySelector("[data-placeholder-title]").textContent = titles[name] || "Sección en desarrollo";
    document.body.classList.remove("sidebar-open");

    render();
    document.querySelector("[data-current-date]").textContent = new Intl.DateTimeFormat("es-PE", {
        weekday: "long",
        day: "numeric",
        month: "long"
    }).format(new Date());
}

function openModal(item = null, defaultType = "article") {
    form.reset();
    form.elements.date.value = today;
    form.elements.type.value = defaultType;
    form.elements.status.value = "draft";
    document.querySelector("#editor-title").textContent = item ? "Editar publicación" : "Nueva publicación";

    if (item) {
        Object.entries(item).forEach(([key, value]) => {
            if (form.elements[key]) form.elements[key].value = value ?? "";
        });
    }

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => form.elements.title.focus(), 50);
}

function closeModal() {
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
}

let toastTimer;
function showToast(message) {
    clearTimeout(toastTimer);
    const toast = document.querySelector("[data-toast]");
    document.querySelector("[data-toast-message]").textContent = message;
    toast.classList.add("is-visible");
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

document.addEventListener("click", (event) => {
    const createButton = event.target.closest("[data-create]");
    const quickCreate = event.target.closest("[data-quick-create]");
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");
    const toggleButton = event.target.closest("[data-toggle-status]");

    if (createButton) openModal();
    if (quickCreate) openModal(null, quickCreate.dataset.quickCreate);
    if (editButton) openModal(items.find((item) => item.id === editButton.dataset.edit));
    if (toggleButton) {
        const item = items.find((entry) => entry.id === toggleButton.dataset.toggleStatus);
        item.status = item.status === "published" ? "draft" : "published";
        saveItems();
        render();
        showToast(item.status === "published" ? "Contenido publicado." : "Contenido movido a borradores.");
    }
    if (deleteButton) {
        pendingDeleteId = deleteButton.dataset.delete;
        const item = items.find((entry) => entry.id === pendingDeleteId);
        document.querySelector("[data-confirm-copy]").textContent = `“${item.title}” se retirará de esta demostración. Esta acción no se puede deshacer.`;
        confirmModal.hidden = false;
    }
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = Object.fromEntries(new FormData(form));
    const existing = items.find((item) => item.id === data.id);
    if (existing) {
        Object.assign(existing, data);
    } else {
        items.unshift({ ...data, id: crypto.randomUUID() });
    }

    saveItems();
    closeModal();
    render();
    showToast(existing ? "Publicación actualizada." : "Publicación creada.");
});

document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModal));
modalBackdrop.addEventListener("click", (event) => { if (event.target === modalBackdrop) closeModal(); });

document.querySelector("[data-cancel-delete]").addEventListener("click", () => {
    pendingDeleteId = null;
    confirmModal.hidden = true;
});

document.querySelector("[data-confirm-delete]").addEventListener("click", () => {
    items = items.filter((item) => item.id !== pendingDeleteId);
    pendingDeleteId = null;
    confirmModal.hidden = true;
    saveItems();
    render();
    showToast("Publicación eliminada.");
});

document.querySelectorAll("[data-section]").forEach((button) => {
    button.addEventListener("click", () => showPanel(button.dataset.section));
});

document.querySelectorAll("[data-open-content]").forEach((button) => button.addEventListener("click", () => showPanel("content")));
document.querySelector("[data-preview-site]").addEventListener("click", () => window.open("index.html", "_blank"));

document.querySelector("[data-sidebar-toggle]").addEventListener("click", () => document.body.classList.add("sidebar-open"));
document.querySelector("[data-sidebar-backdrop]").addEventListener("click", () => document.body.classList.remove("sidebar-open"));

document.querySelectorAll("[data-type-filter]").forEach((button) => {
    button.addEventListener("click", () => {
        typeFilter = button.dataset.typeFilter;
        document.querySelectorAll("[data-type-filter]").forEach((item) => item.classList.toggle("is-active", item === button));
        render();
    });
});

document.querySelector("[data-status-filter]").addEventListener("change", (event) => {
    statusFilter = event.target.value;
    render();
});

document.querySelector("[data-global-search]").addEventListener("input", (event) => {
    searchTerm = event.target.value;
    showPanel("content");
});

document.querySelector("[data-reset]").addEventListener("click", () => {
    items = structuredClone(initialItems);
    saveItems();
    typeFilter = "all";
    statusFilter = "all";
    searchTerm = "";
    document.querySelector("[data-global-search]").value = "";
    document.querySelector("[data-status-filter]").value = "all";
    document.querySelectorAll("[data-type-filter]").forEach((item) => item.classList.toggle("is-active", item.dataset.typeFilter === "all"));
    render();
    showToast("La demostración fue restablecida.");
});

document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector("[data-global-search]").focus();
    }
    if (event.key === "Escape") {
        closeModal();
        confirmModal.hidden = true;
        document.body.classList.remove("sidebar-open");
    }
});

render();
