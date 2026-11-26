// Motion mantiene el mismo lenguaje de animación que el runtime Framer original.
// La importación dinámica permite que navegación y controles sigan funcionando sin conexión.
const motion = await import("https://cdn.jsdelivr.net/npm/motion@12/+esm").catch(() => null);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
const mobileMenu = document.querySelector("[data-mobile-menu]");
const menuBackdrop = document.querySelector("[data-menu-backdrop]");
const navLinks = [...document.querySelectorAll(".nav-link")];
const mobileLinks = [...mobileMenu.querySelectorAll("a")];

// Menú móvil: actualiza estado visual, accesibilidad y cierre por Escape.
function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}

menuButton.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});

menuBackdrop.addEventListener("click", () => setMenu(false));
mobileLinks.forEach((link) => link.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        setMenu(false);
    }
});

// Compacta la cabecera y resalta la sección visible, como en el sitio de referencia.
const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
};

window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

const trackedSections = [...document.querySelectorAll(".section-anchor")];
const sectionObserver = new IntersectionObserver(
    (entries) => {
        const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;

        navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${visible.target.id}`);
        });
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.2, 0.5] }
);

// El estado activo representa la página actual; las vistas previas del home no cambian la ruta.
const currentPage = location.pathname.split("/").pop() || "index.html";
navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === currentPage);
});

// Entrada escalonada mediante Motion; cada bloque conserva un estado visible al terminar.
const revealElements = [...document.querySelectorAll(".reveal")];

if (motion && !reduceMotion.matches) {
    document.documentElement.classList.add("motion-ready");

    motion.animate(
        revealElements,
        { opacity: [0, 1], y: [20, 0] },
        {
            delay: motion.stagger(0.08),
            duration: 0.85,
            ease: [0.22, 1, 0.36, 1],
            autoplay: false
        }
    );

    revealElements.forEach((element, index) => {
        motion.inView(
            element,
            () => {
                element.style.opacity = "1";
                motion.animate(
                    element,
                    { opacity: [0, 1], y: [20, 0] },
                    {
                        delay: Math.min(index % 3, 2) * 0.08,
                        duration: 0.85,
                        ease: [0.22, 1, 0.36, 1]
                    }
                );
            },
            { margin: "0px 0px -8% 0px", amount: 0.12 }
        );
    });
}

// Carrusel accesible: scroll nativo, snap y controles por flecha.
document.querySelectorAll("[data-carousel-next]").forEach((button) => {
    button.addEventListener("click", () => {
        const carousel = document.getElementById(button.dataset.carouselNext);
        const card = carousel?.querySelector(".event-card");
        if (!carousel || !card) return;
        carousel.scrollBy({ left: card.getBoundingClientRect().width + 22, behavior: "smooth" });
    });
});

document.querySelectorAll("[data-carousel-prev]").forEach((button) => {
    button.addEventListener("click", () => {
        const carousel = document.getElementById(button.dataset.carouselPrev);
        const card = carousel?.querySelector(".event-card");
        if (!carousel || !card) return;
        carousel.scrollBy({ left: -(card.getBoundingClientRect().width + 22), behavior: "smooth" });
    });
});

const eventCarousel = document.querySelector("#event-carousel");
eventCarousel?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const card = eventCarousel.querySelector(".event-card");
    eventCarousel.scrollBy({ left: direction * (card.offsetWidth + 22), behavior: "smooth" });
});

eventCarousel?.setAttribute("tabindex", "0");
eventCarousel?.setAttribute("aria-label", "Carrusel de eventos");

// Filtros y búsqueda: normaliza acentos para que "politicas" encuentre también "políticas".
const normalizeSearch = (value) => value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ñ/g, "n")
    .toLocaleLowerCase("es");

const filterButtons = [...document.querySelectorAll("[data-filter]")];
let activeCategory = "all";

function updateLibraryResults(groupName) {
    const group = document.querySelector(`[data-search-group="${groupName}"]`);
    const input = document.querySelector(`[data-library-search="${groupName}"]`);
    const status = document.querySelector(`[data-search-status="${groupName}"]`);
    if (!group || !input) return;

    const searchableItems = [...group.querySelectorAll("[data-searchable]")];
    const searchTokens = normalizeSearch(input.value).split(/\s+/).filter(Boolean);
    let visibleCount = 0;

    searchableItems.forEach((item) => {
        const normalizedText = normalizeSearch(item.textContent);
        const matchesText = searchTokens.every((token) => normalizedText.includes(token));
        const matchesCategory = activeCategory === "all" || item.dataset.category === activeCategory;
        const visible = matchesText && matchesCategory;
        item.hidden = !visible;
        if (visible) visibleCount += 1;
    });

    status.textContent = `${visibleCount} resultado${visibleCount === 1 ? "" : "s"} encontrado${visibleCount === 1 ? "" : "s"}`;
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        activeCategory = button.dataset.filter;
        filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
        updateLibraryResults("articles");
    });
});

document.querySelectorAll("[data-library-search]").forEach((input) => {
    input.addEventListener("input", () => updateLibraryResults(input.dataset.librarySearch));
});

// Acordeón institucional: una sola respuesta abierta y estados ARIA sincronizados.
const principles = [...document.querySelectorAll(".principle")];
principles.forEach((button) => {
    button.addEventListener("click", () => {
        const wasOpen = button.classList.contains("is-open");

        principles.forEach((principle) => {
            principle.classList.remove("is-open");
            principle.setAttribute("aria-expanded", "false");
            principle.querySelector(".principle__icon").textContent = "+";
        });

        if (!wasOpen) {
            button.classList.add("is-open");
            button.setAttribute("aria-expanded", "true");
            button.querySelector(".principle__icon").textContent = "−";
        }
    });
});

// Formulario demostrativo: valida nativamente y confirma el envío sin simular una petición real.
const form = document.querySelector("[data-contact-form]");
const formStatus = document.querySelector("[data-form-status]");
form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const submitButton = form.querySelector(".form-submit");
    const firstName = form.elements.name.value.trim().split(" ")[0];
    submitButton.disabled = true;
    submitButton.textContent = "Mensaje preparado ✓";
    formStatus.textContent = `Gracias, ${firstName}. El formulario está validado y listo para conectarse al servicio de correo.`;
});

// Pequeño efecto de profundidad del hero; se omite en dispositivos táctiles o con reduced motion.
const heroVisual = document.querySelector(".hero__visual");
if (heroVisual && motion && !reduceMotion.matches && matchMedia("(pointer: fine)").matches) {
    const image = heroVisual.querySelector("img");
    window.addEventListener(
        "scroll",
        () => {
            const rect = heroVisual.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > window.innerHeight) return;
            const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
            image.style.transform = `scale(1.04) translateY(${(progress - 0.5) * 22}px)`;
        },
        { passive: true }
    );
}

const year = document.querySelector("[data-year]");
if (year) {
    year.textContent = new Date().getFullYear();
}
