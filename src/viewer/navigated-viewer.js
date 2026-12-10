/*
 * BPMN Studio: read-only viewer adapter (not wired into Tabidoo yet).
 * This file is a source module for the next integration step.
 * Do not paste it into the Tabidoo widget on its own.
 */

function createNavigatedViewerAdapter(options) {
  const { loadLibrary, container, moddleExtensions } = options || {};
  if (typeof loadLibrary !== 'function') throw new Error('loadLibrary must be a function');
  if (!container) throw new Error('Viewer container is required');

  let viewer = null;
  const url = 'https://unpkg.com/bpmn-js@18.6.1/dist/bpmn-navigated-viewer.production.min.js';

  return {
    async initialize() {
      if (viewer) return viewer;
      const BpmnJS = await loadLibrary(url, 'BpmnJS');
      if (typeof BpmnJS !== 'function') throw new Error('NavigatedViewer library did not load');
      viewer = new BpmnJS({ container, moddleExtensions });
      return viewer;
    },
    async loadXML(xml) {
      if (!viewer) throw new Error('Viewer is not initialized');
      if (typeof xml !== 'string' || !xml.trim()) throw new Error('BPMN XML is empty');
      await viewer.importXML(xml);
      viewer.get('canvas').zoom('fit-viewport');
    },
    zoom(factor) {
      if (!viewer) return;
      if (!Number.isFinite(factor) || factor <= 0) return;
      const canvas = viewer.get('canvas');
      canvas.zoom(Math.max(0.2, Math.min(4, canvas.zoom() * factor)));
    },
    fit() {
      if (viewer) viewer.get('canvas').zoom('fit-viewport');
    },
    onElementClick(handler) {
      if (!viewer) throw new Error('Viewer is not initialized');
      if (typeof handler !== 'function') throw new Error('Click handler must be a function');
      viewer.on('element.click', handler);
    },
    destroy() {
      if (viewer) viewer.destroy();
      viewer = null;
    }
  };
}

// CommonJS export for local smoke tests; the future Tabidoo build will inline this module.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createNavigatedViewerAdapter };
}
