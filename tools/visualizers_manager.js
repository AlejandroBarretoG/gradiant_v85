(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class VisualizersManager {
        constructor() {
            this.dom = {
                angleLineOverlay: document.getElementById('angle-line-overlay'),
                angleLine: document.querySelector('#angle-line-overlay .angle-line'),
                sketchOverlay: document.getElementById('position-sketch-overlay'),
                conicSketchOverlay: document.getElementById('conic-sketch-overlay'),
            };
            this.layer = null;
            this.isSketchBuilt = false;
            this.isConicSketchBuilt = false;
            this.positionMap = {
                'top left': '0% 0%', 'top': '50% 0%', 'top right': '100% 0%',
                'left': '0% 50%', 'center': '50% 50%', 'right': '100% 50%',
                'bottom left': '0% 100%', 'bottom': '50% 100%', 'bottom right': '100% 100%'
            };
        }

        update(layer) {
            this.layer = layer;
            this.updateAngleVisualizer();
            this.updatePositionVisualizer();
            this.updateConicVisualizer();
        }

        updateAngleVisualizer() {
            if (this.layer && this.dom.angleLineOverlay.classList.contains('visible')) {
                // El ángulo CSS es 'de la derecha', el ángulo de la UI se calcula desde 'arriba' (90 grados)
                this.dom.angleLine.style.transform = `rotate(${this.layer.angle - 90}deg)`;
            }
        }

        updatePositionVisualizer() {
            if (!this.layer || !this.dom.sketchOverlay.classList.contains('visible')) return;

            const point = this.dom.sketchOverlay.querySelector('.sketch-point');
            if (!point) return;

            // Mapear posiciones preestablecidas o usar coordenadas %
            let positionString = this.layer.position.trim().toLowerCase();
            if (this.positionMap[positionString]) {
                positionString = this.positionMap[positionString];
            }

            const [x, y] = positionString.split(' ');
            point.style.left = x || '50%';
            point.style.top = y || '50%';
        }
        
        updateConicVisualizer() {
            if (!this.layer || !this.dom.conicSketchOverlay.classList.contains('visible')) return;

            const point = this.dom.conicSketchOverlay.querySelector('.sketch-point');
            const line = this.dom.conicSketchOverlay.querySelector('.angle-line');
            if (!point || !line) return;

            // Mapear posiciones preestablecidas o usar coordenadas %
            let positionString = this.layer.position.trim().toLowerCase();
            if (this.positionMap[positionString]) {
                positionString = this.positionMap[positionString];
            }
            const [x, y] = positionString.split(' ');
            
            // Posición del centro (punto y línea)
            point.style.left = x || '50%';
            point.style.top = y || '50%';
            line.style.left = x || '50%';
            line.style.top = y || '50%';
            
            // Rotación de la línea de inicio
            line.style.transform = `rotate(${this.layer.angle}deg)`;
        }

        toggleAngle(show) {
            this.dom.angleLineOverlay.classList.toggle('visible', show);
            if(show) this.updateAngleVisualizer();
        }
        
        togglePosition(show) {
            this.dom.sketchOverlay.classList.toggle('visible', show);
            if (show && !this.isSketchBuilt) {
                // Construye el sketch de posición (grid y punto central)
                this.dom.sketchOverlay.innerHTML = '';
                const grid = document.createElement('div');
                grid.className = 'sketch-grid';
                ['33.33%', '66.66%'].forEach(pos => {
                    const vLine = document.createElement('div');
                    vLine.className = 'sketch-grid-line vertical';
                    vLine.style.left = pos;
                    grid.appendChild(vLine);
                    const hLine = document.createElement('div');
                    hLine.className = 'sketch-grid-line horizontal';
                    hLine.style.top = pos;
                    grid.appendChild(hLine);
                });
                this.dom.sketchOverlay.appendChild(grid);
                const point = document.createElement('div');
                point.className = 'sketch-point active';
                this.dom.sketchOverlay.appendChild(point);
                this.isSketchBuilt = true;
            }
            if(show) this.updatePositionVisualizer();
        }

        toggleConic(show) {
            this.dom.conicSketchOverlay.classList.toggle('visible', show);
            if (show && !this.isConicSketchBuilt) {
                // Construye el sketch cónico (punto central y línea de ángulo)
                this.dom.conicSketchOverlay.innerHTML = '';
                const point = document.createElement('div');
                point.className = 'sketch-point active';
                const line = document.createElement('div');
                line.className = 'angle-line';
                this.dom.conicSketchOverlay.append(point, line);
                this.isConicSketchBuilt = true;
            }
            if(show) this.updateConicVisualizer();
        }
    }

    window.GradiantTools.VisualizersManager = VisualizersManager;
})();