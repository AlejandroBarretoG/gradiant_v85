(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class GradientSlider {
        constructor(gradientBar, stopInputsContainer) {
            this.gradientBar = gradientBar;
            this.stopInputsContainer = stopInputsContainer;
            this.stops = [];
            this.activeStopIndex = 0;
            this.layer = null;

            this._initEventListeners();
        }

        update(layer) {
            this.layer = layer;
            // Si es un tipo restringido, usamos los stops que nos envía app.js (simplificados a 0 y 100)
            this.stops = layer.stops; 
            this.activeStopIndex = layer.activeStopIndex;
            this.render();
        }

        render() {
            if (!this.layer) return;

            this.gradientBar.innerHTML = '';
            this.stopInputsContainer.innerHTML = '';
            
            // CORRECCIÓN: Usamos la nueva bandera para determinar si la capa tiene stops no interactivos
            const isNoColorStops = this.layer.isRestrictedType;

            // Calls global helper function in app.js
            this.gradientBar.style.background = window.GradiantTools.generateSingleGradientCss(this.layer);
            
            // Solo aplicar la clase para tipos sin stops
            this.gradientBar.classList.toggle('is-no-stops', isNoColorStops);

            this.stops.forEach((stop, index) => {
                const stopEl = document.createElement('div');
                stopEl.className = 'color-stop';
                stopEl.style.left = `${stop.position}%`;
                stopEl.style.backgroundColor = `rgba(${stop.color.r}, ${stop.color.g}, ${stop.color.b}, ${stop.color.a})`;
                stopEl.dataset.index = index;
                if (index === this.activeStopIndex) {
                    stopEl.classList.add('active');
                }
                this.gradientBar.appendChild(stopEl);

                const inputEl = document.createElement('input');
                inputEl.type = 'number';
                inputEl.value = stop.position;
                inputEl.dataset.index = index;
                if (index === this.activeStopIndex) {
                    inputEl.classList.add('active');
                }
                this.stopInputsContainer.appendChild(inputEl);
            });
        }

        _initEventListeners() {
            this.gradientBar.addEventListener('mousedown', e => {
                
                if (e.target.classList.contains('color-stop')) {
                    this._handleStopMouseDown(e);
                } else {
                    this._handleBarMouseDown(e);
                }
            });

            // Corrección anterior para manejar el cambio en los inputs de posición.
            this.stopInputsContainer.addEventListener('change', e => {
                const target = e.target;
                if (target.type === 'number' && target.dataset.index) {
                    // Restricción: Si el tipo es simplificado (imagen, sólido o patrón), no permitimos cambio de posición
                    if (this.layer.isRestrictedType) return; // USO DE isRestrictedType
                    
                    const index = parseInt(target.dataset.index, 10);
                    let position = parseInt(target.value, 10);
                    
                    position = Math.round(Math.max(0, Math.min(100, position)));
                    
                    this._dispatchEvent('stopMove', { index, position });
                }
            });
        }

        _handleStopMouseDown(e) {
            const index = parseInt(e.target.dataset.index, 10);
            
            // Esto despacha el evento de selección, que es lo que queremos que suceda.
            this._dispatchEvent('stopSelect', { index });

            // Solo permitimos eliminar stops si no es un tipo simplificado (imagen/solid/pattern)
            if (e.detail === 2) { // Doble clic para eliminar
                if (this.stops.length > 2 && !this.layer.isRestrictedType) { // USO DE isRestrictedType
                    this._dispatchEvent('stopRemove', { index });
                }
                return;
            }
            
            // La restricción de arrastre sigue aquí, después de que se ha disparado el evento de selección.
            // No permitimos arrastrar stops para tipos simplificados (image, solid, pattern)
            if (this.layer.isRestrictedType) return; // USO DE isRestrictedType

            const onMouseMove = (moveEvent) => {
                const rect = this.gradientBar.getBoundingClientRect();
                let percent = (moveEvent.clientX - rect.left) / rect.width * 100;
                percent = Math.round(Math.max(0, Math.min(100, percent)));
                
                this._dispatchEvent('stopMove', { index, position: percent });
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp, { once: true });
        }

        _handleBarMouseDown(e) {
            // No permitimos añadir stops si es un tipo simplificado
            if (this.layer.isRestrictedType) return; // USO DE isRestrictedType

            const rect = this.gradientBar.getBoundingClientRect();
            const position = Math.round((e.clientX - rect.left) / rect.width * 100);
            this._dispatchEvent('stopAdd', { position });
        }
        
        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, {
                detail,
                bubbles: true,
                cancelable: true
            });
            this.gradientBar.dispatchEvent(event);
        }
    }

    window.GradiantTools.GradientSlider = GradientSlider;
})();
