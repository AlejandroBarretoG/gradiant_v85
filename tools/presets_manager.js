(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class PresetsManager {
        constructor() {
            this.dom = {
                presetsContainer: document.querySelector('.presets-container'),
                // Selecciona todos los elementos con la clase preset-swatch dentro del contenedor
                presets: document.querySelectorAll('.presets-container .preset-swatch'),
            };
            this._initEventListeners();
        }

        _initEventListeners() {
            // Verifica que los elementos hayan sido encontrados antes de adjuntar listeners
            if (!this.dom.presetsContainer || this.dom.presets.length === 0) return;

            this.dom.presets.forEach(presetElement => {
                presetElement.addEventListener('click', () => {
                    try {
                        // El data-stops contiene un array de stops en formato JSON que necesita ser parseado
                        const stopsData = JSON.parse(presetElement.dataset.stops);
                        this._dispatchEvent('presetSelected', { stops: stopsData });
                    } catch (error) {
                        console.error("Error al cargar el preajuste:", error);
                    }
                });
            });
        }

        // Dispara un evento personalizado para notificar a app.js que se ha seleccionado un preajuste
        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.dom.presetsContainer.dispatchEvent(event);
        }
    }

    window.GradiantTools.PresetsManager = PresetsManager;
})();