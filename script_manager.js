(function() {
    'use strict';
    
    // Lista de todos los módulos que necesita la aplicación.
const scripts = [
    'color_utils.js',
    'i18n_manager.js', // <--- NUEVA LÍNEA AÑADIDA
    'css_generator.js',
    'gradient_slider.js',
    'color_picker.js',
    'layer_manager.js',
    'settings_manager.js',
    'stop_list_manager.js',
    'presets_manager.js',
    'visualizers_manager.js',
    'preview_manager.js',
    'pattern_manager.js', 
    'app.js' // Debe ser el último para inicializar la aplicación.
];

    // Esta lógica calcula la ruta a la carpeta 'tools' correctamente.
    const base_path = document.currentScript.src.substring(0, document.currentScript.src.lastIndexOf("/") + 1) + 'tools/';
    
    let scriptsLoaded = 0;

    const onScriptLoad = () => {
        scriptsLoaded++;
        // Cuando todos los scripts se han cargado, se dispara el evento.
        if (scriptsLoaded === scripts.length) {
            document.dispatchEvent(new CustomEvent('modulesLoaded'));
        }
    };

    // Recorre la lista y crea una etiqueta <script> para cada archivo.
    scripts.forEach(script_name => {
        const script = document.createElement('script');
        script.src = base_path + script_name;
        script.onload = onScriptLoad;
        script.onerror = () => console.error(`Error al cargar el script: ${script_name}`);
        document.head.appendChild(script);
    });
})();