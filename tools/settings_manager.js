(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class SettingsManager {
        constructor() {
            this.dom = {
                settingsContainer: document.querySelector('.settings-container'),
                gradientType: document.getElementById('gradient-type'),
                inputAngle: document.getElementById('input-angle'),
                radialPosition: document.getElementById('radial-position'),
                ellipseX: document.getElementById('ellipse-x'),
                ellipseY: document.getElementById('ellipse-y'),
                posX: document.getElementById('pos-x'),
                posY: document.getElementById('pos-y'),
                patternType: document.getElementById('pattern-type'),
                patternSize: document.getElementById('input-pattern-size'),
                // --- CONTROLES DE IMAGEN ---
                inputImageUrl: document.getElementById('input-image-url'),
                imageRepeat: document.getElementById('image-repeat'),
                imageSize: document.getElementById('image-size'),
                imgSizeX: document.getElementById('img-size-x'),
                imgSizeY: document.getElementById('img-size-y'),
                imgPosX: document.getElementById('img-pos-x'), 
                imgPosY: document.getElementById('img-pos-y'),
                imageUploadInput: document.getElementById('image-upload-input'), // Referencia al input de archivo oculto
                imageUploadBtn: document.getElementById('image-upload-btn'), // Referencia al botón de subir
                // ---------------------------
            };
            this.layer = null;
            this._initEventListeners();
        }

        update(layer) {
            this.layer = layer;
            this.render();
        }

        render() {
            if (!this.layer || !this.dom.gradientType) return;

            this.dom.gradientType.value = this.layer.type;
            this.dom.inputAngle.value = this.layer.angle;
            this.dom.patternType.value = this.layer.patternType || 'stripes';
            this.dom.patternSize.value = this.layer.patternSize || 20;

            // Propiedades de Imagen
            if (this.layer.type === 'image') {
                // Si la URL es una Data URL muy larga (archivo local), no la mostramos completamente
                this.dom.inputImageUrl.value = (this.layer.imageUrl && this.layer.imageUrl.length > 200 && this.layer.imageUrl.startsWith('data:')) ? 
                    '[Local file loaded...]' : 
                    (this.layer.imageUrl || 'https://picsum.photos/300/200');
                
                this.dom.imageRepeat.value = this.layer.imageRepeat || 'repeat';
                this.dom.imageSize.value = this.layer.imageSize || 'auto';
                this.dom.imgSizeX.value = this.layer.imageSizeCustomX || 100;
                this.dom.imgSizeY.value = this.layer.imageSizeCustomY || 100;
                this.dom.imgPosX.value = this.layer.imagePositionX || 50; 
                this.dom.imgPosY.value = this.layer.imagePositionY || 50;
            }

            // Propiedades de Radial/Cónico
            const [shapeX, shapeY] = (this.layer.shapeSize || '50% 50%').split(' ').map(s => parseFloat(s) || 50);
            this.dom.ellipseX.value = shapeX;
            this.dom.ellipseY.value = shapeY;
            
            if ((this.layer.position || 'center').includes('%')) {
                this.dom.radialPosition.value = 'custom';
                const [x, y] = this.layer.position.split(' ');
                this.dom.posX.value = parseFloat(x) || 50;
                this.dom.posY.value = parseFloat(y) || 50;
            } else {
                this.dom.radialPosition.value = this.layer.position;
            }
        }

        _initEventListeners() {
            if (this.dom.settingsContainer) {
                this.dom.settingsContainer.addEventListener('change', e => {
                    const target = e.target;
                    let value = target.value;
                    let setting = '';
                    
                    const idToSettingMap = {
                        'gradient-type': 'gradienttype',
                        'input-angle': 'angle',
                        'radial-position': 'radialposition',
                        'pattern-type': 'patterntype',
                        'input-pattern-size': 'patternsize',
                        'input-image-url': 'imageurl',
                        'image-repeat': 'imagerepeat',
                        'image-size': 'imagesize',
                    };
                    setting = idToSettingMap[target.id];

                    if (setting === 'radialposition' && value === 'custom' && this.dom.posX && this.dom.posY) {
                        value = `${this.dom.posX.value}% ${this.dom.posY.value}%`;
                    }

                    if(setting) {
                        this._dispatchEvent('settingChange', { setting, value });
                    }
                });
            }

            const handleCustomInput = (e) => {
                const isRadialSize = e.target.id === 'ellipse-x' || e.target.id === 'ellipse-y';
                const isRadialPos = e.target.id === 'pos-x' || e.target.id === 'pos-y';
                const isImageSize = e.target.id === 'img-size-x' || e.target.id === 'img-size-y';
                const isImagePos = e.target.id === 'img-pos-x' || e.target.id === 'img-pos-y'; 

                if(isRadialSize && this.dom.ellipseX && this.dom.ellipseY){
                    const sizeValue = `${this.dom.ellipseX.value}% ${this.dom.ellipseY.value}%`;
                    this._dispatchEvent('settingChange', { setting: 'radialsize', value: sizeValue });
                }
                
                if (isRadialPos && this.dom.radialPosition && this.dom.radialPosition.value === 'custom' && this.dom.posX && this.dom.posY) {
                    const posValue = `${this.dom.posX.value}% ${this.dom.posY.value}%`;
                    this._dispatchEvent('settingChange', { setting: 'radialposition', value: posValue });
                }
                
                if (isImageSize && this.dom.imageSize && this.dom.imageSize.value === 'custom' && this.dom.imgSizeX && this.dom.imgSizeY) {
                    const sizeValue = `${this.dom.imgSizeX.value}% ${this.dom.imgSizeY.value}%`;
                    this._dispatchEvent('settingChange', { setting: 'imagesizecustom', value: sizeValue });
                }
                
                if (isImagePos && this.dom.imgPosX && this.dom.imgPosY) { 
                    const settingX = e.target.id === 'img-pos-x' ? 'imagepositionx' : 'imagepositiony';
                    this._dispatchEvent('settingChange', { setting: settingX, value: e.target.value });
                }
            };
            
            // Adjuntar listeners de input para valores numéricos personalizados
            if (this.dom.ellipseX) this.dom.ellipseX.addEventListener('input', handleCustomInput);
            if (this.dom.ellipseY) this.dom.ellipseY.addEventListener('input', handleCustomInput);
            if (this.dom.posX) this.dom.posX.addEventListener('input', handleCustomInput);
            if (this.dom.posY) this.dom.posY.addEventListener('input', handleCustomInput);
            
            if (this.dom.imgSizeX) this.dom.imgSizeX.addEventListener('input', handleCustomInput);
            if (this.dom.imgSizeY) this.dom.imgSizeY.addEventListener('input', handleCustomInput);
            
            if (this.dom.imgPosX) this.dom.imgPosX.addEventListener('input', handleCustomInput);
            if (this.dom.imgPosY) this.dom.imgPosY.addEventListener('input', handleCustomInput);
            
            // Listener para el botón de subir imagen
            if (this.dom.imageUploadBtn && this.dom.imageUploadInput) {
                this.dom.imageUploadBtn.addEventListener('click', () => {
                    this.dom.imageUploadInput.click();
                });
                this.dom.imageUploadInput.addEventListener('change', (e) => {
                    this._handleImageUpload(e.target.files);
                });
            }
        }
        
        // Maneja la carga de una imagen local y la convierte a Data URL
        _handleImageUpload(files) {
            if (files.length === 0) return;
            const file = files[0];
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const dataUrl = e.target.result;
                // Dispara un evento como si se hubiera escrito la URL
                this._dispatchEvent('settingChange', { setting: 'imageurl', value: dataUrl });
                // Limpiar el input de archivo para poder subir el mismo archivo de nuevo si es necesario
                this.dom.imageUploadInput.value = null;
            };
            
            reader.readAsDataURL(file);
        }

        _dispatchEvent(eventName, detail) {
            if (!this.dom.settingsContainer) return;
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.dom.settingsContainer.dispatchEvent(event);
        }
    }

    window.GradiantTools.SettingsManager = SettingsManager;
})();