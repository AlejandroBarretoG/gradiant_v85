(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class ColorPicker {
        constructor() {
            this.dom = {
                colorPicker: document.getElementById('color-picker'),
                pickerHandle: document.getElementById('picker-handle'),
                lightnessSlider: document.getElementById('lightness-slider'),
                lightnessHandle: document.getElementById('lightness-handle'),
                hueSlider: document.getElementById('hue-slider'),
                hueHandle: document.getElementById('hue-handle'),
                alphaSlider: document.getElementById('alpha-slider'),
                alphaHandle: document.getElementById('alpha-handle'),
                // AÑADIDO: DOM para Blur
                blurSlider: document.getElementById('blur-slider'),
                blurHandle: document.getElementById('blur-handle'),
                inputR: document.getElementById('input-r'),
                inputG: document.getElementById('input-g'),
                inputB: document.getElementById('input-b'),
                inputA: document.getElementById('input-a'),
                inputHex: document.getElementById('input-hex'),
                nativeColorInput: document.getElementById('native-color-input'),
                nativePickerBtn: document.getElementById('native-picker-btn'),
                
                // Referencias DOM para la paleta dinámica
                websafePaletteSwatches: document.getElementById('websafe-palette'),
                rowsInput: document.getElementById('rowsInput'),
                colsInput: document.getElementById('colsInput'),
                generatePaletteBtn: document.getElementById('generatePaletteBtn'),
                inputStartPercent: document.getElementById('input-start-percent'),
                inputEndPercent: document.getElementById('input-end-percent'),

                // Referencias DOM para la paleta personalizada
                customPaletteSwatches: document.getElementById('custom-palette'),
                addToPaletteBtn: document.getElementById('add-to-palette-btn'), // Nuevo botón
            };

            this.color = { r: 0, g: 0, b: 0, a: 1 };
            this.hsv = { h: 0, s: 0, v: 0 };
            this.customPalette = this._loadCustomPalette();
            this.blurPx = 0; // AÑADIDO: Estado para el blur
            
            this._initEventListeners();
            
            // Inicializar las paletas al cargar
            this._renderWebsafePalette();
            this._renderCustomPalette();
        }

        update(newColor, blurPx = 0) {
            this.color = { ...newColor };
            this.hsv = window.GradiantTools.rgbToHsv(this.color.r, this.color.g, this.color.b);
            this.blurPx = blurPx; // AÑADIDO: Actualizar estado del blur
            this.render();
        }

        render() {
            const { r, g, b, a } = this.color;
            const { h, s, v } = this.hsv;
            const { rgbToHex, hsvToRgb } = window.GradiantTools;

            this.dom.inputR.value = r;
            this.dom.inputG.value = g;
            this.dom.inputB.value = b;
            this.dom.inputA.value = Math.round(a * 100);
            this.dom.inputHex.value = rgbToHex(r, g, b);

            const pureHue = hsvToRgb(h, 100, 100);
            this.dom.colorPicker.style.background = `linear-gradient(to top, black, transparent), linear-gradient(to right, white, rgb(${pureHue.r}, ${pureHue.g}, ${pureHue.b}))`;
            this.dom.pickerHandle.style.left = `${s}%`;
            this.dom.pickerHandle.style.top = `${100 - v}%`;

            this.dom.lightnessSlider.style.background = `linear-gradient(to right, white, rgb(${pureHue.r}, ${pureHue.g}, ${pureHue.b}), black)`;
            // CORRECCIÓN 1: El deslizador de brillo (Lightness) ahora se mapea directamente al Valor (V) de HSV.
            let lightnessPercent = v / 100;
            this.dom.lightnessHandle.style.left = `${lightnessPercent * 100}%`;
            this.dom.lightnessHandle.textContent = Math.round(v);

            this.dom.hueHandle.style.left = `${h / 3.6}%`;
            this.dom.hueHandle.textContent = Math.round(h);

            this.dom.alphaHandle.style.left = `${a * 100}%`;
            this.dom.alphaHandle.textContent = Math.round(a * 100);
            this.dom.alphaSlider.style.background = `linear-gradient(to right, rgba(${r}, ${g}, ${b}, 0), rgba(${r}, ${g}, ${b}, 1)), repeating-linear-gradient(45deg, #ccc, #ccc 4px, #fff 4px, #fff 8px)`;
            
            // AÑADIDO: Renderizado de Blur
            // Mapea el valor de blur (0-25) a un porcentaje de 0-100 para la posición del handle
            const blurPercent = (this.blurPx / 25) * 100; // Máximo 25px
            this.dom.blurHandle.style.left = `${blurPercent}%`;
            this.dom.blurHandle.textContent = this.blurPx.toFixed(1); // Muestra con 1 decimal
        }

        // --- Lógica de la Paleta Personalizada ---

        _loadCustomPalette() {
            try {
                const savedPalette = localStorage.getItem('gradiantCustomPalette');
                return savedPalette ? JSON.parse(savedPalette) : [];
            } catch (e) {
                console.error("Error loading custom palette from localStorage", e);
                return [];
            }
        }
        
        _addCustomColor(color) {
            // Clona el color, asegurando que 'a' sea 1 para el almacenamiento (los swatches no muestran opacidad)
            const colorForStorage = { r: color.r, g: color.g, b: color.b, a: 1 };
            
            // Asegurar que solo se guarden 60 colores (límite FIFO)
            if (this.customPalette.length >= 60) {
                 this.customPalette.shift();
            }
            this.customPalette.push(colorForStorage);
            localStorage.setItem('gradiantCustomPalette', JSON.stringify(this.customPalette));
            this._renderCustomPalette();
        }
 
        _removeCustomColor(colorToRemove) {
            // Encuentra el índice del color a eliminar usando R, G, B como criterio de coincidencia.
            const index = this.customPalette.findIndex(c => 
                c.r === colorToRemove.r && 
                c.g === colorToRemove.g && 
                c.b === colorToRemove.b
            );

            if (index > -1) {
                this.customPalette.splice(index, 1);
                localStorage.setItem('gradiantCustomPalette', JSON.stringify(this.customPalette));
                this._renderCustomPalette();
            }
        }

        _renderCustomPalette() {
            if (!this.dom.customPaletteSwatches) return;
            this.dom.customPaletteSwatches.innerHTML = '';
            this.customPalette.forEach(color => this._createSwatch(color, this.dom.customPaletteSwatches));
        }

        _renderWebsafePalette() {
            if (!this.dom.websafePaletteSwatches) return;
            
            // Asegura que los valores son números enteros válidos
            const rows = parseInt(this.dom.rowsInput?.value, 10) || 10;
            const cols = parseInt(this.dom.colsInput?.value, 10) || 24;
            const startPercent = parseInt(this.dom.inputStartPercent?.value, 10) || 0;
            const endPercent = parseInt(this.dom.inputEndPercent?.value, 10) || 100;

            // 1. Validar y clamp rangos
            const finalStartPercent = Math.max(0, Math.min(100, startPercent));
            const finalEndPercent = Math.max(0, Math.min(100, endPercent));

            // 2. Actualizar el grid CSS dinámicamente
            this.dom.websafePaletteSwatches.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

            // 3. Generar la paleta
            const palette = window.GradiantTools.generateWebsafePalette(rows, cols, finalStartPercent, finalEndPercent); 

            this.dom.websafePaletteSwatches.innerHTML = '';
            
            palette.forEach(color => this._createSwatch(color, this.dom.websafePaletteSwatches));
        }

        _initEventListeners() {
            this.dom.inputR.addEventListener('change', () => this._handleRGBChange());
            this.dom.inputG.addEventListener('change', () => this._handleRGBChange());
            this.dom.inputB.addEventListener('change', () => this._handleRGBChange());
            this.dom.inputA.addEventListener('change', e => this._handleAlphaChange(parseInt(e.target.value, 10)));
            this.dom.inputHex.addEventListener('change', e => this._handleHexChange(e.target.value));

            // Eventos nativos del selector
            if (this.dom.nativePickerBtn) {
                this.dom.nativePickerBtn.addEventListener('click', () => this.dom.nativeColorInput.click());
                this.dom.nativeColorInput.addEventListener('input', e => this._handleHexChange(e.target.value));
            }
            
            // Evento para el nuevo botón "Añadir a Paleta"
            if (this.dom.addToPaletteBtn) {
                this.dom.addToPaletteBtn.addEventListener('click', () => this._addCustomColor(this.color));
            }


            // Eventos de arrastre
            this.dom.colorPicker.addEventListener('mousedown', e => this._handleSaturationValueDrag(e));
            this.dom.hueSlider.addEventListener('mousedown', e => this._handleSliderDrag(this.dom.hueSlider, percent => this._handleHueChange(percent * 3.6), e));
            this.dom.alphaSlider.addEventListener('mousedown', e => this._handleSliderDrag(this.dom.alphaSlider, percent => this._handleAlphaChange(percent), e));
            this.dom.lightnessSlider.addEventListener('mousedown', e => this._handleSliderDrag(this.dom.lightnessSlider, percent => this._handleLightnessChange(percent), e));
            // AÑADIDO: Evento para el slider de Blur
            if (this.dom.blurSlider) {
                this.dom.blurSlider.addEventListener('mousedown', e => this._handleSliderDrag(this.dom.blurSlider, percent => this._handleBlurChange(percent), e));
            }
            
            // Listener de la paleta dinámica: Interacción (Doble-click para añadir, Click para seleccionar)
            if (this.dom.websafePaletteSwatches) {
                this.dom.websafePaletteSwatches.addEventListener('click', e => {
                    const swatch = e.target.closest('.palette-swatch');
                    if (!swatch) return;
                    
                    const r = parseInt(swatch.dataset.r, 10);
                    const g = parseInt(swatch.dataset.g, 10);
                    const b = parseInt(swatch.dataset.b, 10);
                    const colorSelection = { r, g, b, a: this.color.a }; 
                    const colorForStorage = { r, g, b, a: 1 }; 

                    if (e.detail === 2) { // Doble click: añadir a la paleta personalizada
                        this._addCustomColor(colorForStorage);
                    } else { // Click simple: seleccionar color
                        this._notifyChange(colorSelection);
                    }
                });
            }
            
            // Listener de la paleta personalizada: Interacción (Doble-click para eliminar, Click para seleccionar)
            if (this.dom.customPaletteSwatches) {
                this.dom.customPaletteSwatches.addEventListener('click', e => { 
                    const swatch = e.target.closest('.palette-swatch');
                    if (!swatch) return;

                    const r = parseInt(swatch.dataset.r, 10);
                    const g = parseInt(swatch.dataset.g, 10);
                    const b = parseInt(swatch.dataset.b, 10);
                    const colorForRemoval = { r, g, b, a: 1 };
                    const colorForSelection = { r, g, b, a: this.color.a };

                    if (e.detail === 2) { // Doble click: ELIMINAR color de la paleta personalizada
                         this._removeCustomColor(colorForRemoval);
                    } else { // Click simple: seleccionar color
                         this._notifyChange(colorForSelection);
                    }
                });
            }
            
            // Listener del botón: Regenerar paleta
            if (this.dom.generatePaletteBtn) {
                 this.dom.generatePaletteBtn.addEventListener('click', () => {
                     // Solo regenerar si los valores son válidos (mínimo de filas y columnas)
                     const numRows = parseInt(this.dom.rowsInput?.value, 10);
                     const numCols = parseInt(this.dom.colsInput?.value, 10);
                     if (numRows > 0 && numCols > 1) {
                         this._renderWebsafePalette();
                     } else {
                         console.error("Filas deben ser > 0 y Columnas > 1.");
                     }
                 });
            }
            // Listener de los inputs numéricos (para forzar la regeneración al cambiar los valores)
            if (this.dom.rowsInput) this.dom.rowsInput.addEventListener('change', () => this._renderWebsafePalette());
            if (this.dom.colsInput) this.dom.colsInput.addEventListener('change', () => this._renderWebsafePalette());
            if (this.dom.inputStartPercent) this.dom.inputStartPercent.addEventListener('change', () => this._renderWebsafePalette());
            if (this.dom.inputEndPercent) this.dom.inputEndPercent.addEventListener('change', () => this._renderWebsafePalette());
        }
        
        _createSwatch(color, container) {
            const swatchEl = document.createElement('div');
            swatchEl.className = 'palette-swatch';
            swatchEl.style.backgroundColor = `rgb(${color.r}, ${color.g}, ${color.b})`;
            swatchEl.dataset.r = color.r;
            swatchEl.dataset.g = color.g;
            swatchEl.dataset.b = color.b;
            container.appendChild(swatchEl);
        }

        _handleRGBChange() {
            const newColor = {
                r: parseInt(this.dom.inputR.value, 10),
                g: parseInt(this.dom.inputG.value, 10),
                b: parseInt(this.dom.inputB.value, 10),
            };
            this._notifyChange(newColor);
        }

        _handleAlphaChange(percent) {
            this._notifyChange({ a: percent / 100 });
        }

        _handleHexChange(hexValue) {
            this._notifyChange(window.GradiantTools.hexToRgb(hexValue));
        }

        _handleHueChange(newHue) {
            const newColor = window.GradiantTools.hsvToRgb(newHue, this.hsv.s, this.hsv.v);
            this._notifyChange(newColor);
        }

        _handleLightnessChange(percent) {
            // CORRECCIÓN 2: Se usa 'percent' directamente ya que _handleSliderDrag lo pasa como 0-100
            let newV = Math.max(0, Math.min(100, percent)); 
            const newColor = window.GradiantTools.hsvToRgb(this.hsv.h, this.hsv.s, newV);
            this._notifyChange(newColor);
        }
        
        // AÑADIDO: Handler para el cambio de Blur (MODIFICADO para rango 0-25 con 0.1 de paso)
        _handleBlurChange(percent) {
            const maxBlur = 25; 
            
            // 1. Mapear 0-100% (del slider) a 0-25px
            const rawBlur = (percent / 100) * maxBlur; 
            
            // 2. Redondear a un decimal (0.1 step)
            // Math.round(valor * 10) / 10
            const newBlur = Math.round(rawBlur * 10) / 10; 

            // Actualizar la etiqueta del handle inmediatamente
            if (this.dom.blurHandle) {
                this.dom.blurHandle.textContent = newBlur.toFixed(1);
            }
            
            // Disparar evento
            const event = new CustomEvent('settingChange', {
                detail: { setting: 'blurpx', value: newBlur },
                bubbles: true,
                cancelable: true,
            });
            document.querySelector('.gradient-generator').dispatchEvent(event);
        }

        _handleSaturationValueDrag(e) {
            const onMouseMove = moveEvent => {
                const rect = this.dom.colorPicker.getBoundingClientRect();
                let s = Math.max(0, Math.min(100, ((moveEvent.clientX - rect.left) / rect.width) * 100));
                let v = Math.max(0, Math.min(100, 100 - ((moveEvent.clientY - rect.top) / rect.height) * 100));
                const newColor = window.GradiantTools.hsvToRgb(this.hsv.h, s, v);
                this._notifyChange(newColor);
            };
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', () => document.removeEventListener('mousemove', onMouseMove), { once: true });
            onMouseMove(e);
        }

        _handleSliderDrag(slider, callback, e) {
            const onMouseMove = moveEvent => {
                const rect = slider.getBoundingClientRect();
                let percent = (moveEvent.clientX - rect.left) / rect.width;
                percent = Math.max(0, Math.min(1, percent));
                callback(percent * 100);
            };
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', () => document.removeEventListener('mousemove', onMouseMove), { once: true });
            
            const initialRect = slider.getBoundingClientRect();
            let initialPercent = (e.clientX - initialRect.left) / initialRect.width;
            callback(Math.max(0, Math.min(1, initialPercent)) * 100);
        }

        _notifyChange(newColorData) {
            const finalColor = { ...this.color, ...newColorData };
            // Si la conversión de hexToRgb no incluye 'a', aseguramos que se mantenga el 'a' actual.
            if (newColorData.a === undefined) {
                 finalColor.a = this.color.a;
            }
            
            const event = new CustomEvent('colorChange', {
                detail: { color: finalColor },
                bubbles: true,
                cancelable: true,
            });
            document.querySelector('.gradient-generator').dispatchEvent(event);
        }
    }

    window.GradiantTools.ColorPicker = ColorPicker;
})();
