// forceLazyLoadImages.js
(function () {
  window.__MML_QUEUE = window.__MML_QUEUE || [];

  window.__MML_QUEUE.push({
    name: "forceLazyLoadImages",
    mod: {
      title: "🖼 Forzar carga de imágenes",
      desc: "Carga las imágenes sin esperar al scroll (modo seguro)",
      category: "General",

      enable() {
        if (this.active) return;
        this.active = true;

        // Modo seguro: no se cambian clases, no se reemplaza
        // IntersectionObserver y no se pisa una imagen que ya es real.
        const LAZY_ATTRS = [
          "data-src", "data-lazy-src", "data-original",
          "data-src-retina", "data-lazy", "data-echo", "data-actualsrc"
        ];
        const LAZY_SRCSET_ATTRS = ["data-srcset", "data-lazy-srcset"];

        // ¿El src actual está vacío o es un relleno provisional?
        const isPlaceholder = (src) =>
          !src ||
          src === "about:blank" ||
          src.startsWith("data:image/") ||
          /(placeholder|blank|spacer|loading|spinner|lazy)[^/]*\.(gif|png|svg)(\?|$)/i.test(src);

        // Solo valores que parecen una dirección (no "true", "1", JSON, etc.)
        const looksLikeUrl = (val) =>
          /^(https?:)?\/\//i.test(val) ||
          /\.(jpe?g|png|gif|webp|avif|svg|bmp)(\?|#|$)/i.test(val);

        const revealImg = (img) => {
          // Lazy-loading nativo del navegador
          if (img.getAttribute("loading") === "lazy") img.loading = "eager";

          if (!isPlaceholder(img.getAttribute("src"))) return;

          for (const attr of LAZY_SRCSET_ATTRS) {
            const val = img.getAttribute(attr);
            if (val && !img.getAttribute("srcset")) {
              img.srcset = val;
              break;
            }
          }
          for (const attr of LAZY_ATTRS) {
            const val = img.getAttribute(attr);
            if (val && looksLikeUrl(val) && img.getAttribute("src") !== val) {
              img.src = val;
              break;
            }
          }
        };

        const BG_SELECTOR = "[data-bg], [data-background-image]";

        const revealBg = (el) => {
          const val = el.getAttribute("data-bg") || el.getAttribute("data-background-image");
          if (val && looksLikeUrl(val) && !val.startsWith("url(") && !el.style.backgroundImage) {
            el.style.backgroundImage = `url("${val}")`;
          }
        };

        const scan = (root) => {
          if (root.matches?.("img")) revealImg(root);
          if (root.matches?.(BG_SELECTOR)) revealBg(root);
          root.querySelectorAll?.("img").forEach(revealImg);
          root.querySelectorAll?.(BG_SELECTOR).forEach(revealBg);
        };

        let observer;
        let timer;

        // Se espera a que la página termine de cargar y arrancar sus scripts
        const start = () => {
          timer = setTimeout(() => {
            scan(document);

            // Imágenes agregadas después (scroll infinito, carruseles)
            observer = new MutationObserver((mutations) => {
              for (const m of mutations) {
                if (m.type === "attributes") scan(m.target);
                else m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n));
              }
            });
            observer.observe(document.documentElement, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: [...LAZY_ATTRS, ...LAZY_SRCSET_ATTRS, "data-bg", "data-background-image"]
            });
          }, 1000);
        };

        if (document.readyState === "complete") start();
        else window.addEventListener("load", start, { once: true });

        this._cleanup = () => {
          window.removeEventListener("load", start);
          clearTimeout(timer);
          observer?.disconnect();
          this.active = false;
        };
      },

      disable() {
        this._cleanup?.();
      }
    }
  });
})();
