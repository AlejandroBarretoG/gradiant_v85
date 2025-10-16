(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class PatternManager {
        constructor() {
            this.dom = {
                patternsContainer: document.querySelector('.patterns-container'),
            };
            this._initEventListeners();
        }

        _initEventListeners() {
            // Este manager actualmente no tiene preajustes visuales en el HTML,
            // pero la lógica está lista para si se añaden swatches de patrón en el futuro.
            if (!this.dom.patternsContainer) return;

            this.dom.patternsContainer.addEventListener('click', (e) => {
                const patternElement = e.target.closest('.pattern-swatch');
                if (patternElement) {
                    try {
                        // Decodifica el CSS directamente del estilo en línea para usarlo
                        const cssBackground = patternElement.style.background;
                        this._dispatchEvent('patternSelected', { css: cssBackground });
                    } catch (error) {
                        console.error("Error al procesar el patrón:", error);
                    }
                }
            });
        }

        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.dom.patternsContainer.dispatchEvent(event);
        }
    }

    window.GradiantTools.PatternManager = PatternManager;
})();
