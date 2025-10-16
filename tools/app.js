(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    /**
     * Inicializa todos los Managers y retorna un objeto con las instancias y DOM.
     */
    function _initializeManagers() {
        // Asegurarse de importar I18nManager
        const { GradientSlider, ColorPicker, LayerManager, SettingsManager, StopListManager, PresetsManager, VisualizersManager, PreviewManager } = window.GradiantTools;

        // 1. Colección de elementos DOM (Centralizado)
        const dom = {
            gradientGenerator: document.querySelector('.gradient-generator'),
            settingsContainer: document.querySelector('.settings-container'),
            presetsContainer: document.querySelector('.presets-container'),
            gradientPreview: document.getElementById('gradient-preview'),
            // Se añade el contenedor principal del slider
            gradientSliderContainer: document.querySelector('.gradient-slider-container'), 
            gradientBar: document.getElementById('gradient-bar'),
            stopInputsContainer: document.getElementById('stop-inputs'),
            stopList: document.getElementById('stop-list'),
            layerList: document.getElementById('layer-list'),
            angleRow: document.getElementById('angle-row'),
            radialSizeRow: document.getElementById('radial-size-row'),
            radialPositionRow: document.getElementById('radial-position-row'),
            xyInputsContainer: document.getElementById('xy-inputs-container'),
            patternShapeRow: document.getElementById('pattern-shape-row'),
            patternSizeRow: document.getElementById('pattern-size-row'),
            imageSettingsGroup: document.getElementById('image-settings-group'),
            imageSizeCustomRow: document.getElementById('image-size-custom-row'),
            
            // NUEVOS ELEMENTOS DEL PATRÓN DE TRANSPARENCIA
            transparencyPattern: document.getElementById('transparency-pattern'),
            toggleTransparencyBtn: document.getElementById('toggle-transparency-btn'),
            
            // NUEVO: Selector de Idioma
            languageSelector: document.getElementById('language-selector'),
        };

        // 2. Inicialización de Managers
        const managers = {
            gradientSlider: new GradientSlider(dom.gradientBar, dom.stopInputsContainer),
            colorPicker: new ColorPicker(),
            layerManager: new LayerManager({
                layerList: document.getElementById('layer-list'),
                addLayerBtn: document.getElementById('add-layer-btn'),
                deleteLayerBtn: document.getElementById('delete-layer-btn'),
                duplicateLayerBtn: document.getElementById('duplicate-layer-btn'),
                moveLayerUpBtn: document.getElementById('move-layer-up-btn'),
                moveLayerDownBtn: document.getElementById('move-layer-down-btn'),
            }),
            settingsManager: new SettingsManager(),
            stopListManager: new StopListManager(dom.stopList),
            presetsManager: new PresetsManager(),
            visualizersManager: new VisualizersManager(),
            previewManager: new PreviewManager(dom.gradientPreview),
        };

        return { dom, managers };
    }


    const initialize = () => {
        // Aseguramos que todas las utilidades estén disponibles
        const { generateLayerStyle, hexToRgb, I18nManager } = window.GradiantTools; 

        if (!document.querySelector('.gradient-generator')) {
            console.error("Error Crítico: El DOM no está listo...");
            return;
        }
        
        // --- 1. Estado Inicial ---
        let state = {
            layers: [{
                visible: true,
                type: 'linear',
                blendMode: 'normal',
                angle: 90,
                shapeSize: '50% 50%',
                position: 'center',
                patternType: 'stripes',
                patternSize: 20,
                imageUrl: 'https://picsum.photos/300/200',
                imageRepeat: 'repeat',
                imageSize: 'auto',
                imageSizeCustomX: 100,
                imageSizeCustomY: 100,
                imagePositionX: 50, 
                imagePositionY: 50,
                stops: [
                    { color: { r: 131, g: 58, b: 180, a: 1 }, position: 0 },
                    { color: { r: 253, g: 29, b: 29, a: 1 }, position: 50 },
                    { color: { r: 252, g: 176, b: 69, a: 1 }, position: 100 }
                ],
                activeStopIndex: 1,
                isSketchActive: false,
                blurPx: 0, 
            }],
            activeLayerIndex: 0,
            showTransparencyPattern: false, 
        };

        // --- 2. Inicialización de Managers y DOM ---
        const { dom, managers } = _initializeManagers();
        const { gradientSlider, colorPicker, layerManager, settingsManager, stopListManager, visualizersManager, previewManager } = managers;


        // --- FUNCIONES AUXILIARES DE DELEGACIÓN ---
        function updateControlsVisibility(activeLayer) {
            const isLinear = activeLayer.type === 'linear';
            const isRadial = activeLayer.type === 'radial';
            const isConic = activeLayer.type === 'conic';
            const isPattern = activeLayer.type === 'pattern';
            const isImage = activeLayer.type === 'image';
            const isSolid = activeLayer.type === 'solid';

            dom.patternShapeRow.style.display = isPattern ? 'flex' : 'none';
            dom.patternSizeRow.style.display = isPattern ? 'flex' : 'none';
            
            dom.imageSettingsGroup.style.display = isImage ? 'block' : 'none';
            dom.imageSizeCustomRow.style.display = (isImage && activeLayer.imageSize === 'custom') ? 'flex' : 'none';

            const showAngle = isLinear || isConic || (isPattern && activeLayer.patternType === 'stripes');
            dom.angleRow.style.display = showAngle ? 'flex' : 'none';
            dom.radialSizeRow.style.display = isRadial ? 'flex' : 'none';
            dom.radialPositionRow.style.display = isRadial || isConic ? 'flex' : 'none';
            dom.xyInputsContainer.style.display = (isRadial || isConic) && activeLayer.position.includes('%') ? 'flex' : 'none';
            
            // La capa de imagen/patrón/sólido no es arrastrable
            dom.gradientPreview.classList.toggle('is-draggable', !isLinear && !isPattern && !isSolid && !isImage); 

            // Mostrar el slider de stops para gradientes/patrones, pero NO para image y solid
            const showStopControls = !isImage && !isSolid;
            dom.gradientSliderContainer.style.display = showStopControls ? 'block' : 'none';
        }

        function updateGradientSlider(activeLayer) {
            // Tipos que tienen stops simplificados/restringidos a 0% y 100% (y no tienen funcionalidad de arrastre de stops)
            const isSimplifiedStopType = activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern';
            
            let layerToUpdate = activeLayer;
            
            if (isSimplifiedStopType) {
                const simplifiedStops = [];
                if (activeLayer.stops.length > 0) {
                    simplifiedStops.push({ ...activeLayer.stops[0], position: 0 });
                }
                if (activeLayer.stops.length > 1) {
                    simplifiedStops.push({ ...activeLayer.stops[activeLayer.stops.length - 1], position: 100 });
                } else if (activeLayer.stops.length > 0) {
                    simplifiedStops.push({ ...activeLayer.stops[0], position: 100 });
                }

                let simplifiedActiveIndex = 0;
                if (activeLayer.stops.length > 1 && activeLayer.activeStopIndex === activeLayer.stops.length - 1) {
                    simplifiedActiveIndex = 1;
                }
                
                // Coerción de tipo para el slider: Aseguramos que el slider funcione y muestre stops, 
                // incluso si la capa es 'image', 'solid' o 'pattern', pero la data de stops es simplificada.
                layerToUpdate = { 
                    ...activeLayer, 
                    type: 'linear', // Forzar tipo visible en el slider (para evitar restricciones internas)
                    isRestrictedType: true, // Bandera para indicar que no permite interacción de stops
                    stops: simplifiedStops, 
                    activeStopIndex: simplifiedActiveIndex 
                };
            }
            
            gradientSlider.update(layerToUpdate);
        }
        
        // --- FUNCIÓN PRINCIPAL DE ACTUALIZACIÓN ---
        function updateUI() {
            const activeLayer = state.layers[state.activeLayerIndex];
            if (!activeLayer) return;

            // 1. Delegar: Visibilidad de Controles de Interfaz
            updateControlsVisibility(activeLayer);
            
            // 2. Control del patrón de transparencia
            dom.transparencyPattern.classList.toggle('visible', state.showTransparencyPattern);
            dom.toggleTransparencyBtn.classList.toggle('active', state.showTransparencyPattern);

            const preview = dom.gradientPreview;
            // 3. Resetear propiedades de Preview
            preview.style.background = 'none';
            preview.style.backgroundColor = 'transparent';
            preview.style.backgroundImage = 'none';
            preview.style.backgroundSize = 'auto';
            preview.style.backgroundPosition = '0% 0%';
            preview.style.backgroundRepeat = 'repeat'; 
            preview.style.backgroundBlendMode = 'normal';
            preview.style.opacity = 1; // RESETEAMOS OPACIDAD
            preview.style.backdropFilter = 'none'; // RESETEAMOS BLUR
            preview.style.webkitBackdropFilter = 'none'; // RESETEAMOS BLUR WEBKIT
            preview.style.boxShadow = 'none'; // RESETEAMOS box-shadow
            
            const visibleLayers = state.layers.filter(l => l.visible);
            
            if (visibleLayers.length > 0) {
                const finalBackgroundImages = [];
                const finalBackgroundSizes = [];
                const finalBackgroundPositions = [];
                const finalBackgroundRepeats = [];
                const finalBlendModes = [];
                
                let activeLayerOpacity = 1;

                // Usamos la función importada generateLayerStyle
                if (typeof generateLayerStyle !== 'function') {
                    console.error("Error: generateLayerStyle no es una función. Asegure la carga de css_generator.js");
                    return; 
                }

                visibleLayers.forEach((layer, layerIndex) => {
                    const style = generateLayerStyle(layer); 
                    
                    const images = (style.backgroundImage || 'none').split(/, (?![^(]*\))/);
                    const sizes = (style.backgroundSize || 'auto').split(/, (?![^(]*\))/);
                    const positions = (style.backgroundPosition || '0% 0%').split(/, (?![^(]*\))/);
                    const repeats = (style.backgroundRepeat || 'repeat').split(/, (?![^(]*\))/);

                    finalBackgroundImages.push(...images);
                    finalBackgroundSizes.push(...sizes);
                    finalBackgroundPositions.push(...positions);
                    finalBackgroundRepeats.push(...repeats);
                    
                    // Capturamos la opacidad de la capa activa si es imagen
                    if (layer.type === 'image' && layerIndex === state.activeLayerIndex) {
                        activeLayerOpacity = style.__opacity !== undefined ? style.__opacity : 1;
                    }

                    // Añadir el modo de fusión para cada imagen/gradiente generado por la capa.
                    for (let i = 0; i < images.length; i++) {
                         finalBlendModes.push(layer.blendMode);
                    }
                });
                
                // Color de fondo de la capa más inferior
                const bottomLayerStyle = generateLayerStyle(visibleLayers[visibleLayers.length - 1]);
                preview.style.backgroundColor = bottomLayerStyle.backgroundColor || 'transparent';

                // Aplicar los estilos combinados.
                preview.style.backgroundImage = finalBackgroundImages.join(', ');
                preview.style.backgroundSize = finalBackgroundSizes.join(', ');
                preview.style.backgroundPosition = finalBackgroundPositions.join(', ');
                preview.style.backgroundRepeat = finalBackgroundRepeats.join(', ');
                preview.style.backgroundBlendMode = finalBlendModes.join(', ');
                preview.style.isolation = 'isolate'; // Necesario para que background-blend-mode funcione correctamente
                
                // --- LÓGICA DE BLUR GENERALIZADA Y OPACIDAD ESPECÍFICA ---
                
                // 1. Aplicar blur glassmorphism a CUALQUIER tipo de capa (si blurPx > 0)
                if (activeLayer.blurPx > 0) {
                    preview.style.backdropFilter = `blur(${activeLayer.blurPx}px)`;
                    preview.style.webkitBackdropFilter = `blur(${activeLayer.blurPx}px)`;
                    
                    // Efectos adicionales para mejor glassmorphism (fondo semi-transparente)
                    // CORRECCIÓN DEL SYNTAXERROR: Asegurando comillas simples.
                    preview.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'; 
                    preview.style.boxShadow = 'inset 0 0 0 1px rgba(255, 255, 255, 0.2)'; 
                } 
                
                // 2. Aplicar opacidad específica para imágenes (mantener esta lógica)
                if (activeLayer.type === 'image') {
                    preview.style.opacity = activeLayerOpacity;
                } else if (activeLayer.type !== 'image' && activeLayer.blurPx === 0) {
                    // Si NO es imagen y NO hay blur, aseguramos que el contenedor no tenga opacidad residual
                    preview.style.opacity = 1;
                }
            }
            
            // 4. Delegar: Actualizar Managers
            updateGradientSlider(activeLayer);

            layerManager.update(state.layers, state.activeLayerIndex);
            settingsManager.update(activeLayer);
            stopListManager.update(activeLayer);
            visualizersManager.update(activeLayer);
            visualizersManager.toggleAngle(activeLayer.isSketchActive && (activeLayer.type === 'linear' || (activeLayer.type === 'pattern' && activeLayer.patternType === 'stripes')));
            visualizersManager.togglePosition(activeLayer.isSketchActive && activeLayer.type === 'radial');
            visualizersManager.toggleConic(activeLayer.isSketchActive && activeLayer.type === 'conic');
            previewManager.update(activeLayer);
            
            // Pasar también el valor de blur al ColorPicker
            updateColorControls(activeLayer.blurPx); 
        }

        function updateColorControls(blurPx) { 
            const activeLayer = state.layers[state.activeLayerIndex];
            const activeStop = activeLayer.stops[activeLayer.activeStopIndex];
            if (!activeStop) return;
            colorPicker.update(activeStop.color, blurPx);
        }

        function setActiveStop(index) {
            state.layers[state.activeLayerIndex].activeStopIndex = parseInt(index, 10);
            updateUI();
        }

        function updateActiveColor(newColor) {
            const activeLayer = state.layers[state.activeLayerIndex];
            const stop = activeLayer.stops[activeLayer.activeStopIndex];
            stop.color = { ...stop.color, ...newColor };
            updateUI();
        }

        function getColorAtPosition(position, stops) {
            const sortedStops = [...stops].sort((a, b) => a.position - b.position);
            if (position <= sortedStops[0].position) return { ...sortedStops[0].color };
            if (position >= sortedStops[sortedStops.length - 1].position) return { ...sortedStops[sortedStops.length - 1].color };
            let stop1, stop2;
            for (let i = 0; i < sortedStops.length - 1; i++) {
                if (position >= sortedStops[i].position && position <= sortedStops[i + 1].position) {
                    stop1 = sortedStops[i];
                    stop2 = sortedStops[i + 1];
                    break;
                }
            }
            if (!stop1 || !stop2) return { r: 0, g: 0, b: 0, a: 1 };
            const positionRatio = (position - stop1.position) / (stop2.position - stop1.position);
            const { rgbToHsv, hsvToRgb } = window.GradiantTools; 

            // Interpolar colores en RGB
            const r = Math.round(stop1.color.r + (stop2.color.r - stop1.color.r) * positionRatio);
            const g = Math.round(stop1.color.g + (stop2.color.g - stop1.color.g) * positionRatio);
            const b = Math.round(stop1.color.b + (stop2.color.b - stop1.color.b) * positionRatio);
            const a = stop1.color.a + (stop2.color.a - stop1.color.a) * positionRatio;
            return { r, g, b, a };
        }

        // --- Event Listeners (Control de Estado) ---
        dom.gradientGenerator.addEventListener('colorChange', e => updateActiveColor(e.detail.color));
        
        // Manejar el evento 'settingChange' para el blur, que proviene del ColorPicker
        dom.gradientGenerator.addEventListener('settingChange', e => {
            if (e.detail.setting === 'blurpx') {
                const activeLayer = state.layers[state.activeLayerIndex];
                activeLayer.blurPx = e.detail.value;
                updateUI();
            }
        });
        
        // Manejador del nuevo botón
        if (dom.toggleTransparencyBtn) {
            dom.toggleTransparencyBtn.addEventListener('click', () => {
                state.showTransparencyPattern = !state.showTransparencyPattern;
                updateUI();
            });
        }
        
        // --- Lógica de Cambio de Idioma ---
        if (dom.languageSelector && I18nManager) {
            // 1. Establecer el idioma inicial basado en el selector (o 'es' por defecto)
            I18nManager.setLanguage(dom.languageSelector.value || 'es'); 
            
            // 2. Escuchar el cambio en el selector e invocar el setLanguage del manager
            dom.languageSelector.addEventListener('change', (e) => {
                I18nManager.setLanguage(e.target.value);
            });
        }
        // --- Fin Lógica de Cambio de Idioma ---

        dom.gradientBar.addEventListener('stopSelect', e => {
            const activeLayer = state.layers[state.activeLayerIndex];
            // Solo image, solid y pattern tienen stops simplificados
            if (activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern') {
                if (e.detail.index === 0) {
                    setActiveStop(0);
                } else {
                    // Mapea el stop final visible (índice 1) al índice del último stop real de la capa.
                    setActiveStop(activeLayer.stops.length - 1);
                }
            } else {
                setActiveStop(e.detail.index);
            }
        });

        dom.gradientBar.addEventListener('stopRemove', e => {
            const activeLayer = state.layers[state.activeLayerIndex];
            // Solo image, solid y pattern tienen stops restringidos
            if (activeLayer.stops.length <= 2 || activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern') return;

            let indexToRemove = e.detail.index;
            activeLayer.stops.splice(indexToRemove, 1);
            if (activeLayer.activeStopIndex >= indexToRemove) {
                activeLayer.activeStopIndex = Math.max(0, activeLayer.activeStopIndex - 1);
            }
            updateUI();
        });

        dom.gradientBar.addEventListener('stopMove', e => {
            const activeLayer = state.layers[state.activeLayerIndex];
            // Solo image, solid y pattern tienen stops restringidos
            if (activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern') return;
            
            const stopToMove = activeLayer.stops[e.detail.index];
            stopToMove.position = e.detail.position;
            activeLayer.stops.sort((a, b) => a.position - b.position);
            activeLayer.activeStopIndex = activeLayer.stops.indexOf(stopToMove);
            updateUI();
        });
        dom.gradientBar.addEventListener('stopAdd', e => {
            const activeLayer = state.layers[state.activeLayerIndex];
            // Solo image, solid y pattern tienen stops restringidos
            if (activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern') return;

            const newColor = getColorAtPosition(e.detail.position, activeLayer.stops);
            const newStop = { color: newColor, position: e.detail.position };
            activeLayer.stops.push(newStop);
            activeLayer.stops.sort((a, b) => a.position - b.position);
            activeLayer.activeStopIndex = activeLayer.stops.indexOf(newStop);
            updateUI();
        });
        dom.layerList.addEventListener('layerAction', e => {
            const { type, index, blendMode } = e.detail;
            const currentIndex = state.activeLayerIndex;
            switch (type) {
                case 'add':
                    const newLayer = JSON.parse(JSON.stringify(state.layers[currentIndex]));
                    // Asegurar valores por defecto si son nulos/indefinidos en la copia
                    newLayer.patternType = newLayer.patternType || 'stripes';
                    newLayer.patternSize = newLayer.patternSize || 20;
                    
                    // Copiar propiedades de imagen (generalmente de la capa 0 para mantener consistencia)
                    newLayer.imageUrl = state.layers[currentIndex].imageUrl; 
                    newLayer.imageRepeat = state.layers[currentIndex].imageRepeat;
                    newLayer.imageSize = state.layers[currentIndex].imageSize;
                    newLayer.imageSizeCustomX = state.layers[currentIndex].imageSizeCustomX;
                    newLayer.imageSizeCustomY = state.layers[currentIndex].imageSizeCustomY;
                    newLayer.imagePositionX = state.layers[currentIndex].imagePositionX;
                    newLayer.imagePositionY = state.layers[currentIndex].imagePositionY;
                    newLayer.blurPx = state.layers[currentIndex].blurPx || 0; // Copiar blur

                    // Asegurar que las capas de imagen/sólido/patrón tengan 2 stops.
                    if (newLayer.type === 'image' || newLayer.type === 'solid' || newLayer.type === 'pattern') {
                         newLayer.stops = newLayer.stops.slice(0, 2);
                         newLayer.activeStopIndex = 0;
                    }

                    state.layers.push(newLayer);
                    state.activeLayerIndex = state.layers.length - 1;
                    break;
                case 'delete':
                    if (state.layers.length > 1) {
                        state.layers.splice(currentIndex, 1);
                        state.activeLayerIndex = Math.max(0, currentIndex - 1);
                    }
                    break;
                case 'duplicate':
                    state.layers.splice(currentIndex + 1, 0, JSON.parse(JSON.stringify(state.layers[currentIndex])));
                    state.activeLayerIndex++;
                    break;
                case 'moveUp':
                    if (currentIndex > 0) {
                        const [m] = state.layers.splice(currentIndex, 1);
                        state.layers.splice(currentIndex - 1, 0, m);
                        state.activeLayerIndex--;
                    }
                    break;
                case 'moveDown':
                    if (currentIndex < state.layers.length - 1) {
                        const [m] = state.layers.splice(currentIndex, 1);
                        state.layers.splice(currentIndex + 1, 0, m);
                        state.activeLayerIndex++;
                    }
                    break;
                case 'select':
                    state.activeLayerIndex = index;
                    break;
                case 'toggleVisibility':
                    state.layers[index].visible = !state.layers[index].visible;
                    break;
                case 'changeBlendMode':
                    state.layers[index].blendMode = blendMode;
                    break;
                case 'toggleSketchVisualizer':
                    state.layers[index].isSketchActive = !state.layers[index].isSketchActive;
                    break;
            }
            updateUI();
        });
        dom.settingsContainer.addEventListener('settingChange', e => {
            const { setting, value } = e.detail;
            const activeLayer = state.layers[state.activeLayerIndex];
            const oldType = activeLayer.type; // Capturamos el tipo anterior
            const keyMap = { 
                gradienttype: 'type', 
                angle: 'angle', 
                radialsize: 'shapeSize', 
                radialposition: 'position',
                patterntype: 'patternType',
                patternsize: 'patternSize',
                imageurl: 'imageUrl',
                imagerepeat: 'imageRepeat',
                imagesize: 'imageSize',
            };
            
            const stateKey = keyMap[setting];

            if (setting === 'imagesizecustom') {
                 const [x, y] = value.split(' ');
                 activeLayer.imageSizeCustomX = parseFloat(x);
                 activeLayer.imageSizeCustomY = parseFloat(y);
            } else if (setting === 'imagepositionx' || setting === 'imagepositiony') { 
                const key = setting === 'imagepositionx' ? 'imagePositionX' : 'imagePositionY';
                activeLayer[key] = parseFloat(value);
            } else if (stateKey) {
                activeLayer[stateKey] = (setting === 'patternsize' || setting === 'angle') ? parseFloat(value) : value;
                
                // Si el tipo CAMBIA
                if (stateKey === 'type') {
                    // Consideramos 'image', 'solid' y 'pattern' como tipos sin stops completos.
                    const isNewTypeSimplified = (value === 'image' || value === 'solid' || value === 'pattern');
                    const isOldTypeSimplified = (oldType === 'image' || oldType === 'solid' || oldType === 'pattern');
                    
                    // Lógica de transición de stops:
                    
                    // Transición de SIMPLE (image/solid/pattern) a COMPLETO (linear/radial/conic)
                    if (isOldTypeSimplified && !isNewTypeSimplified && activeLayer.stops.length <= 2) {
                        if (activeLayer.stops.length === 2) {
                            // Restaurar el estado inicial de 3 stops.
                            const colorMiddle = { ...activeLayer.stops[1].color };
                            activeLayer.stops.splice(1, 0, { color: colorMiddle, position: 50 }); // Insertar en la posición de índice 1 (el medio)
                            activeLayer.activeStopIndex = 1; // Seleccionar el stop del medio.
                        }
                    }
                    
                    // Transición de COMPLETO a SIMPLE (image/solid/pattern)
                    else if (isNewTypeSimplified && !isOldTypeSimplified && activeLayer.stops.length > 2) {
                        // Reducir la capa a 2 stops, asegurando el color del stop inicial y final.
                        const color0 = activeLayer.stops[0].color;
                        const colorLast = activeLayer.stops[activeLayer.stops.length - 1].color; // Color del 100%

                        activeLayer.stops = [
                            { color: color0, position: 0 },
                            { color: colorLast, position: 100 }
                        ];
                        activeLayer.activeStopIndex = 0;
                    }
                }
            }
            updateUI();
        });
        dom.stopList.addEventListener('stopListAction', e => {
            const { type, index, color, position } = e.detail;
            const activeLayer = state.layers[state.activeLayerIndex];
            // Solo 'image', 'solid' y 'pattern' tienen stops simulados
            const isSimplifiedLayer = activeLayer.type === 'image' || activeLayer.type === 'solid' || activeLayer.type === 'pattern';
            
            switch (type) {
                case 'select':
                    // Si es una capa simplificada, sólo podemos seleccionar los stops 'simulados' 0 y 1
                    if (isSimplifiedLayer) {
                        setActiveStop(index === 0 ? 0 : activeLayer.stops.length - 1);
                    } else {
                        setActiveStop(index);
                    }
                    break;
                case 'delete':
                    // Eliminar solo si no es simplificada y tiene más de 2 stops
                    if (activeLayer.stops.length > 2 && !isSimplifiedLayer) {
                        activeLayer.stops.splice(index, 1);
                        if (activeLayer.activeStopIndex >= index) {
                            activeLayer.activeStopIndex = Math.max(0, activeLayer.activeStopIndex - 1);
                        }
                        updateUI();
                    }
                    break;
                case 'changeColor':
                    // Para capas simplificadas, solo cambiamos los stops 0 y 1 si existen
                    if (isSimplifiedLayer && activeLayer.stops.length === 2 && index === 1) {
                         Object.assign(activeLayer.stops[1].color, color);
                    } else if (isSimplifiedLayer && activeLayer.stops.length > 0 && index === 0) {
                         Object.assign(activeLayer.stops[0].color, color);
                    } else if (!isSimplifiedLayer) {
                         Object.assign(activeLayer.stops[index].color, color);
                    }
                    updateUI();
                    break;
                case 'changePosition':
                    if (!isSimplifiedLayer) {
                         activeLayer.stops[index].position = position;
                         // Reordenar y re-seleccionar después de un cambio manual
                         activeLayer.stops.sort((a, b) => a.position - b.position);
                         activeLayer.activeStopIndex = activeLayer.stops.indexOf(activeLayer.stops.find(s => s.position === position && s.color.r === activeLayer.stops[index].color.r)); // Mejorar la búsqueda
                         updateUI();
                    }
                    break;
                case 'reorder':
                    if (!isSimplifiedLayer) {
                        const { fromIndex, toIndex } = e.detail;
                        const [movedStop] = activeLayer.stops.splice(fromIndex, 1);
                        activeLayer.stops.splice(toIndex, 0, movedStop);
                        state.layers[state.activeLayerIndex].activeStopIndex = toIndex;
                        updateUI();
                    }
                    break;
            }
        });
        dom.presetsContainer.addEventListener('presetSelected', e => {
            const activeLayer = state.layers[state.activeLayerIndex];
            activeLayer.stops = e.detail.stops.map(s => ({ color: { ...hexToRgb(s.color), a: 1 }, position: s.position }));
            setActiveStop(0);
        });
        dom.gradientPreview.addEventListener('previewInteraction', e => {
            const { type, value } = e.detail;
            const activeLayer = state.layers[state.activeLayerIndex];
            
            // Si es sólido o patrón, no se permiten interacciones de arrastre de gradiente
            if (activeLayer.type === 'solid' || activeLayer.type === 'pattern') return; 

            // Lógica para arrastre de imagen
            if (type === 'imagePosition') {
                activeLayer.imagePositionX = value.x;
                activeLayer.imagePositionY = value.y;
            } 
            // Manejo de gradientes y posición/tamaño
            else { 
                // Al arrastrar, asegurarse de que el modo de posición/tamaño sea "custom"
                if (type === 'shapeSize' && !activeLayer.shapeSize.includes('%')) {
                    activeLayer.shapeSize = '50% 50%';
                    settingsManager.render(); // Forzar la actualización del control de tamaño
                }
                if (type === 'position' && !activeLayer.position.includes('%')) {
                    activeLayer.position = '50% 50%';
                     settingsManager.render(); // Forzar la actualización del control de posición
                }

                const keyMap = { angle: 'angle', shapeSize: 'shapeSize', position: 'position' };
                if (keyMap[type]) {
                    activeLayer[keyMap[type]] = value;
                }
            }

            updateUI();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                // Prevenir eliminar si el foco está en un input
                if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return; 

                const activeLayer = state.layers[state.activeLayerIndex];
                // Permitir eliminar si no es una capa simplificada y tiene más de 2 stops
                if (activeLayer.stops.length > 2 && activeLayer.type !== 'image' && activeLayer.type !== 'solid' && activeLayer.type !== 'pattern') {
                    activeLayer.stops.splice(activeLayer.activeStopIndex, 1);
                    activeLayer.activeStopIndex = Math.max(0, activeLayer.activeStopIndex - 1);
                    updateUI();
                }
            }
        });

        // --- Inicio ---
        updateUI();
    };

    window.GradiantTools.initializeApp = initialize;

})();