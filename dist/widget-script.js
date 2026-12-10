(async (doo: IDoo) => { // do not change this line
    // place your code here

/*
 * BPMN Studio pro Free HTML widget v Tabidoo
 * Verze: 2026-12-04
 *
 * Změny:
 * - jedna společná formátovací lišta;
 * - odstraněna barva textu a veškeré vlastní zásahy do SVG textů;
 * - 12 bezpečných barev výplně přes standardní modeling.setColor();
 * - změna typu aktivity zachová x, y, šířku a výšku;
 * - automatická výška reaguje jen na přejmenování, ne na změnu typu;
 * - čtyři rohové úchyty používají standardní službu resize z diagram-js.
 */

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
(async function startBpmnStudio() {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const root = $('pk-bpmn-editor');

  if (!root) {
    console.error('[BPMN] Kontejner #pk-bpmn-editor nebyl nalezen.');
    return;
  }

  const ui = {
    toolsToggle: $('pk-tools-toggle'),
    formatbar: $('pk-formatbar'),
    newDiagram: $('pk-new'),
    openFile: $('pk-open-file'),
    exportDiagram: $('pk-export'),
    saveLocal: $('pk-save-local'),
    loadLocal: $('pk-load-local'),
    fit: $('pk-fit'),
    autoHeight: $('pk-auto-height'),
    width: $('pk-width'),
    height: $('pk-height'),
    applySize: $('pk-apply-size'),
    selectActivities: $('pk-select-activities'),
    unifySize: $('pk-unify-size'),
    linkTarget: $('pk-link-target'),
    linkType: $('pk-link-type'),
    saveLink: $('pk-save-link'),
    removeLink: $('pk-remove-link'),
    swatches: $('pk-swatches'),
    fill: $('pk-fill'),
    stroke: $('pk-stroke'),
    applyColor: $('pk-apply-color'),
    resetColor: $('pk-reset-color'),
    canvas: $('pk-bpmn-canvas'),
    toast: $('pk-toast')
  };

  const STORAGE_KEY = 'pk-bpmn-studio-diagram-v2';
  const TOOLS_KEY = 'pk-bpmn-studio-formatbar-open';
  const MIN_ACTIVITY_WIDTH = 60;
  const MIN_ACTIVITY_HEIGHT = 40;
  const DEFAULT_STROKE = '#334155';
  const PALETTE = [
    { name: 'Světle modrá', value: '#DBEAFE' },
    { name: 'Světle zelená', value: '#DCFCE7' },
    { name: 'Tyrkysová', value: '#CCFBF1' },
    { name: 'Mátová', value: '#D1FAE5' },
    { name: 'Žlutá', value: '#FEF9C3' },
    { name: 'Oranžová', value: '#FFEDD5' },
    { name: 'Růžová', value: '#FCE7F3' },
    { name: 'Červená', value: '#FEE2E2' },
    { name: 'Fialová', value: '#F3E8FF' },
    { name: 'Levandulová', value: '#EDE9FE' },
    { name: 'Šedá', value: '#F1F5F9' },
    { name: 'Bílá', value: '#FFFFFF' }
  ];

  const EMPTY_DIAGRAM = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
  xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0"
  xmlns:pk="https://pk-solvent.cz/schema/bpmn"
  id="Definitions_1"
  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="false">
    <bpmn:startEvent id="StartEvent_1">
      <bpmn:outgoing>Flow_1</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:task id="Activity_1" name="Nová aktivita">
      <bpmn:incoming>Flow_1</bpmn:incoming>
      <bpmn:outgoing>Flow_2</bpmn:outgoing>
    </bpmn:task>
    <bpmn:endEvent id="EndEvent_1">
      <bpmn:incoming>Flow_2</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:sequenceFlow id="Flow_1" sourceRef="StartEvent_1" targetRef="Activity_1" />
    <bpmn:sequenceFlow id="Flow_2" sourceRef="Activity_1" targetRef="EndEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="150" y="152" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Activity_1_di" bpmnElement="Activity_1">
        <dc:Bounds x="235" y="130" width="150" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_1_di" bpmnElement="EndEvent_1">
        <dc:Bounds x="435" y="152" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Flow_1_di" bpmnElement="Flow_1">
        <di:waypoint x="186" y="170" />
        <di:waypoint x="235" y="170" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_2_di" bpmnElement="Flow_2">
        <di:waypoint x="385" y="170" />
        <di:waypoint x="435" y="170" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

  let modeler;
  let registry;
  let modeling;
  let selection;
  let overlays;
  let eventBus;
  let canvas;
  let resizeTool;
  let toastTimer;
  let resizeOverlayIds = [];
  let linkOverlayIds = [];
  let resizeObserver;

  function say(message, isError) {
    if (!ui.toast) return;
    window.clearTimeout(toastTimer);
    ui.toast.textContent = message;
    ui.toast.classList.toggle('pk-error', Boolean(isError));
    ui.toast.classList.add('pk-show');
    toastTimer = window.setTimeout(() => ui.toast.classList.remove('pk-show'), isError ? 6000 : 2800);
  }

  function errorMessage(error) {
    return error && error.message ? error.message : String(error);
  }

  function isActivity(element) {
    const bo = element && element.businessObject;
    return Boolean(
      element && !element.labelTarget && bo &&
      typeof bo.$instanceOf === 'function' && bo.$instanceOf('bpmn:Activity')
    );
  }

  function isShape(element) {
    return Boolean(
      element && !element.labelTarget && !element.waypoints &&
      Number.isFinite(element.x) && Number.isFinite(element.y) &&
      Number.isFinite(element.width) && Number.isFinite(element.height)
    );
  }

  function selectedElements() {
    return (selection.get() || []).filter(Boolean);
  }

  function selectedActivities() {
    return selectedElements().filter(isActivity);
  }

  function colorTargets() {
    return selectedElements().filter((element) => isShape(element) && element.type !== 'label');
  }

  function singleSelectedActivity() {
    const items = selectedActivities();
    return items.length === 1 ? items[0] : null;
  }

  function parseDimension(input, min, label) {
    const value = Number(input.value);
    if (!Number.isFinite(value) || value < min) {
      throw new Error(`${label} musí být alespoň ${min} px.`);
    }
    return Math.round(value);
  }

  function resizeActivity(element, width, height, x, y) {
    if (!isActivity(element)) return;
    const bounds = {
      x: Number.isFinite(x) ? x : element.x,
      y: Number.isFinite(y) ? y : element.y,
      width: Math.max(MIN_ACTIVITY_WIDTH, Math.round(width)),
      height: Math.max(MIN_ACTIVITY_HEIGHT, Math.round(height))
    };
    modeling.resizeShape(element, bounds);
  }

  function refreshCanvas() {
    window.requestAnimationFrame(() => {
      try {
        canvas.resized();
      } catch (error) {
        console.warn('[BPMN] Canvas resize:', error);
      }
    });
  }

  function fitViewport() {
    try {
      canvas.zoom('fit-viewport');
    } catch (error) {
      console.warn('[BPMN] Fit viewport:', error);
    }
  }

  function updateToolbarForSelection() {
    const activities = selectedActivities();
    const one = activities.length === 1 ? activities[0] : null;

    if (one) {
      ui.width.value = Math.round(one.width);
      ui.height.value = Math.round(one.height);
      readLinkIntoToolbar(one);
    } else {
      ui.linkTarget.value = '';
      ui.linkType.value = 'process-detail';
    }

    ui.applySize.disabled = activities.length === 0;
    ui.unifySize.disabled = activities.length < 2;
    ui.saveLink.disabled = !one;
    ui.removeLink.disabled = !one;
    ui.applyColor.disabled = colorTargets().length === 0;
    ui.resetColor.disabled = colorTargets().length === 0;

    renderResizeHandles();
  }

  function setFormatbarOpen(open) {
    ui.formatbar.hidden = !open;
    ui.toolsToggle.classList.toggle('pk-btn-active', open);
    ui.toolsToggle.setAttribute('aria-expanded', String(open));
    ui.toolsToggle.textContent = open ? '⚙ Formátování ▴' : '⚙ Formátování ▾';
    try { localStorage.setItem(TOOLS_KEY, open ? '1' : '0'); } catch (_) { /* ignore */ }
    refreshCanvas();
  }

  function buildPalette() {
    ui.swatches.textContent = '';
    PALETTE.forEach((color) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pk-swatch';
      button.title = `${color.name} ${color.value}`;
      button.setAttribute('aria-label', color.name);
      button.style.backgroundColor = color.value;
      button.addEventListener('click', () => {
        ui.fill.value = color.value;
        applyColors(color.value, ui.stroke.value || DEFAULT_STROKE);
      });
      ui.swatches.appendChild(button);
    });
  }

  function applyColors(fill, stroke) {
    const items = colorTargets();
    if (!items.length) {
      say('Nejdříve označ jeden nebo více objektů.', true);
      return;
    }
    try {
      // Pouze standardní API bpmn.io. Žádný zásah do SVG ani barvy textu.
      modeling.setColor(items, { fill, stroke });
      say(`Barvy nastaveny pro ${items.length} objektů.`);
    } catch (error) {
      console.error('[BPMN COLORS]', error);
      say(`Chyba nastavení barev: ${errorMessage(error)}`, true);
    }
  }

  function resetColors() {
    const items = colorTargets();
    if (!items.length) {
      say('Nejdříve označ jeden nebo více objektů.', true);
      return;
    }
    try {
      modeling.setColor(items, null);
      say('Výchozí barvy byly obnoveny.');
    } catch (error) {
      console.error('[BPMN COLORS]', error);
      say(`Chyba obnovení barev: ${errorMessage(error)}`, true);
    }
  }

  function removeResizeHandles() {
    resizeOverlayIds.forEach((id) => {
      try { overlays.remove(id); } catch (_) { /* already removed */ }
    });
    resizeOverlayIds = [];
  }

  function addResizeHandle(element, direction, position) {
    if (!resizeTool || typeof resizeTool.activate !== 'function') return;
    const handle = document.createElement('div');
    handle.className = 'pk-resize-handle';
    handle.dataset.direction = direction;
    handle.title = 'Změnit velikost';
    handle.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      resizeTool.activate(event, element, direction);
    });
    const id = overlays.add(element, { position, html: handle, show: { minZoom: 0.35 } });
    resizeOverlayIds.push(id);
  }

  function renderResizeHandles() {
    removeResizeHandles();
    const activity = singleSelectedActivity();
    if (!activity) return;

    addResizeHandle(activity, 'nw', { top: -6, left: -6 });
    addResizeHandle(activity, 'ne', { top: -6, right: -6 });
    addResizeHandle(activity, 'sw', { bottom: -6, left: -6 });
    addResizeHandle(activity, 'se', { bottom: -6, right: -6 });
  }

  function getLink(element) {
    const bo = element && element.businessObject;
    if (!bo) return { target: '', type: 'process-detail' };
    const attrs = bo.$attrs || {};
    const read = (name) => {
      if (typeof bo.get === 'function') {
        try {
          const value = bo.get(name);
          if (value != null) return value;
        } catch (_) { /* use $attrs */ }
      }
      return attrs[name];
    };
    return {
      target: read('pk:targetDiagramKey') || '',
      type: read('pk:linkType') || 'process-detail'
    };
  }

  function readLinkIntoToolbar(element) {
    const link = getLink(element);
    ui.linkTarget.value = link.target;
    ui.linkType.value = link.type;
  }

  function updateLinkProperties(element, target, type) {
    // Custom script doo.bpmnEditor musí mít načtený pk moddle descriptor z předchozí verze.
    // updateProperties je undo/redo bezpečné a zajistí serializaci atributů do BPMN XML.
    const properties = {
      'pk:targetDiagramKey': target || undefined,
      'pk:linkType': target ? type : undefined
    };
    modeling.updateProperties(element, properties);
  }

  function removeLinkBadges() {
    linkOverlayIds.forEach((id) => {
      try { overlays.remove(id); } catch (_) { /* already removed */ }
    });
    linkOverlayIds = [];
  }

  function renderLinkBadges() {
    removeLinkBadges();
    registry.filter(isActivity).forEach((element) => {
      const link = getLink(element);
      if (!link.target) return;
      const badge = document.createElement('div');
      badge.className = 'pk-link-badge';
      badge.textContent = '↗';
      badge.title = `Odkaz: ${link.target}`;
      const id = overlays.add(element, {
        position: { top: -10, right: -10 },
        html: badge,
        show: { minZoom: 0.35 }
      });
      linkOverlayIds.push(id);
    });
  }

  function installDimensionPreserver() {
    /*
     * bpmn-js mění typ přes příkaz shape.replace. Nový typ může dostat výchozí
     * rozměr z elementFactory. Před příkazem uložíme původní bounds a po výměně
     * je standardním resize příkazem vrátíme. Omezení na Activity zabrání změně
     * pravidel pro události, brány, pooly a další prvky.
     */
    eventBus.on('commandStack.shape.replace.preExecute', 5000, (event) => {
      const context = event && event.context;
      const oldShape = context && context.oldShape;
      if (!context || !isActivity(oldShape)) return;
      context.__pkOriginalActivityBounds = {
        x: oldShape.x,
        y: oldShape.y,
        width: oldShape.width,
        height: oldShape.height
      };
    });

    eventBus.on('commandStack.shape.replace.postExecuted', -5000, (event) => {
      const context = event && event.context;
      const bounds = context && context.__pkOriginalActivityBounds;
      const newShape = context && context.newShape;
      if (!bounds || !isActivity(newShape)) return;

      const changed =
        newShape.x !== bounds.x || newShape.y !== bounds.y ||
        newShape.width !== bounds.width || newShape.height !== bounds.height;

      if (changed) {
        resizeActivity(newShape, bounds.width, bounds.height, bounds.x, bounds.y);
      }
    });
  }

  function estimateRequiredHeight(element) {
    const name = String((element.businessObject && element.businessObject.name) || '').trim();
    if (!name) return MIN_ACTIVITY_HEIGHT;

    const usableWidth = Math.max(36, element.width - 28);
    const charsPerLine = Math.max(6, Math.floor(usableWidth / 7));
    const paragraphs = name.split(/\r?\n/);
    let lines = 0;

    paragraphs.forEach((paragraph) => {
      const words = paragraph.trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines += 1;
        return;
      }
      let current = 0;
      words.forEach((word) => {
        const length = Math.max(1, word.length);
        if (!current) {
          lines += Math.max(1, Math.ceil(length / charsPerLine));
          current = length % charsPerLine;
        } else if (current + 1 + length <= charsPerLine) {
          current += 1 + length;
        } else {
          lines += Math.max(1, Math.ceil(length / charsPerLine));
          current = length % charsPerLine;
        }
      });
    });

    return Math.max(MIN_ACTIVITY_HEIGHT, Math.ceil(lines * 15 + 20));
  }

  function installAutoHeight() {
    // Zásadně neposloucháme element.changed ani shape.replace.
    // Výška se mění jen tehdy, když uživatel skutečně upravil vlastnost name.
    eventBus.on('commandStack.element.updateProperties.postExecuted', (event) => {
      if (!ui.autoHeight.checked) return;
      const context = event && event.context;
      const properties = context && context.properties;
      const element = context && context.element;
      if (!properties || !Object.prototype.hasOwnProperty.call(properties, 'name') || !isActivity(element)) return;

      window.requestAnimationFrame(() => {
        try {
          const required = estimateRequiredHeight(element);
          if (required > element.height) {
            resizeActivity(element, element.width, required);
          }
        } catch (error) {
          console.warn('[BPMN AUTO HEIGHT]', error);
        }
      });
    });
  }

  async function importDiagram(xml, message) {
    try {
      removeResizeHandles();
      removeLinkBadges();
      await doo.bpmnEditor.loadDiagram(xml);
      fitViewport();
      renderLinkBadges();
      updateToolbarForSelection();
      if (message) say(message);
    } catch (error) {
      console.error('[BPMN IMPORT]', error);
      say(`Diagram se nepodařilo načíst: ${errorMessage(error)}`, true);
      throw error;
    }
  }

  async function getXml() {
    return doo.bpmnEditor.getDiagramXml();
  }

  async function exportDiagram() {
    try {
      const xml = await getXml();
      const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `diagram-${new Date().toISOString().slice(0, 10)}.bpmn`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      say('BPMN byl exportován.');
    } catch (error) {
      console.error('[BPMN EXPORT]', error);
      say(`Export se nezdařil: ${errorMessage(error)}`, true);
    }
  }

  function wireUi() {
    ui.toolsToggle.addEventListener('click', () => setFormatbarOpen(ui.formatbar.hidden));

    ui.newDiagram.addEventListener('click', async () => {
      if (!window.confirm('Vytvořit nový diagram? Neuložené změny budou ztraceny.')) return;
      await importDiagram(EMPTY_DIAGRAM, 'Nový diagram byl vytvořen.');
    });

    ui.openFile.addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const xml = await file.text();
        await importDiagram(xml, `Načten soubor ${file.name}.`);
      } finally {
        event.target.value = '';
      }
    });

    ui.exportDiagram.addEventListener('click', exportDiagram);

    ui.saveLocal.addEventListener('click', async () => {
      try {
        localStorage.setItem(STORAGE_KEY, await getXml());
        say('Diagram byl uložen do tohoto prohlížeče.');
      } catch (error) {
        say(`Lokální uložení se nezdařilo: ${errorMessage(error)}`, true);
      }
    });

    ui.loadLocal.addEventListener('click', async () => {
      try {
        const xml = localStorage.getItem(STORAGE_KEY);
        if (!xml) {
          say('V tomto prohlížeči není uložený diagram.', true);
          return;
        }
        await importDiagram(xml, 'Lokální diagram byl načten.');
      } catch (error) {
        say(`Lokální načtení se nezdařilo: ${errorMessage(error)}`, true);
      }
    });

    ui.fit.addEventListener('click', fitViewport);

    ui.applySize.addEventListener('click', () => {
      try {
        const items = selectedActivities();
        if (!items.length) throw new Error('Nejdříve označ jednu nebo více aktivit.');
        const width = parseDimension(ui.width, MIN_ACTIVITY_WIDTH, 'Šířka');
        const height = parseDimension(ui.height, MIN_ACTIVITY_HEIGHT, 'Výška');
        items.forEach((element) => resizeActivity(element, width, height));
        say(`Rozměry byly nastaveny pro ${items.length} aktivit.`);
      } catch (error) {
        say(errorMessage(error), true);
      }
    });

    ui.selectActivities.addEventListener('click', () => {
      const activities = registry.filter(isActivity);
      selection.select(activities);
      say(`Označeno aktivit: ${activities.length}.`);
    });

    ui.unifySize.addEventListener('click', () => {
      const items = selectedActivities();
      if (items.length < 2) {
        say('Označ nejdříve vzorovou aktivitu a alespoň jednu další.', true);
        return;
      }
      const sample = items[0];
      items.slice(1).forEach((element) => resizeActivity(element, sample.width, sample.height));
      ui.width.value = Math.round(sample.width);
      ui.height.value = Math.round(sample.height);
      say(`Velikost ${items.length - 1} aktivit byla sjednocena podle první označené.`);
    });

    ui.applyColor.addEventListener('click', () => applyColors(ui.fill.value, ui.stroke.value));
    ui.resetColor.addEventListener('click', resetColors);

    ui.saveLink.addEventListener('click', () => {
      const element = singleSelectedActivity();
      const target = ui.linkTarget.value.trim();
      if (!element) {
        say('Pro odkaz označ právě jednu aktivitu.', true);
        return;
      }
      if (!target) {
        say('Zadej diagram_key cílového diagramu.', true);
        return;
      }
      try {
        updateLinkProperties(element, target, ui.linkType.value);
        renderLinkBadges();
        say(`Odkaz na ${target} byl uložen.`);
      } catch (error) {
        console.error('[BPMN LINK]', error);
        say('Odkaz se nepodařilo uložit. Ověř, že Custom script obsahuje pk moddle descriptor.', true);
      }
    });

    ui.removeLink.addEventListener('click', () => {
      const element = singleSelectedActivity();
      if (!element) {
        say('Pro odebrání odkazu označ právě jednu aktivitu.', true);
        return;
      }
      try {
        updateLinkProperties(element, '', ui.linkType.value);
        ui.linkTarget.value = '';
        renderLinkBadges();
        say('Odkaz byl odebrán.');
      } catch (error) {
        console.error('[BPMN LINK]', error);
        say(`Odkaz se nepodařilo odebrat: ${errorMessage(error)}`, true);
      }
    });
  }

  async function initialize() {
    try {
      if (
    typeof doo === 'undefined' ||
    typeof doo.bpmnEditor?.initialize !== 'function'
) {
    throw new Error('Custom script doo.bpmnEditor není dostupný.');
}

      modeler = await doo.bpmnEditor.initialize('pk-bpmn-canvas');
      registry = modeler.get('elementRegistry');
      modeling = modeler.get('modeling');
      selection = modeler.get('selection');
      overlays = modeler.get('overlays');
      eventBus = modeler.get('eventBus');
      canvas = modeler.get('canvas');

      try {
        resizeTool = modeler.get('resize');
      } catch (_) {
        resizeTool = null;
        console.warn('[BPMN] Služba resize není dostupná; rohové úchyty nebudou zobrazeny.');
      }

      buildPalette();
      wireUi();
      installDimensionPreserver();
      installAutoHeight();

      eventBus.on('selection.changed', updateToolbarForSelection);
      eventBus.on('commandStack.changed', () => {
        renderLinkBadges();
        renderResizeHandles();
      });
      eventBus.on('import.done', () => {
        renderLinkBadges();
        updateToolbarForSelection();
        refreshCanvas();
      });

      resizeObserver = new ResizeObserver(refreshCanvas);
      resizeObserver.observe(root);

      let formatbarOpen = true;
      try { formatbarOpen = localStorage.getItem(TOOLS_KEY) !== '0'; } catch (_) { /* default true */ }
      setFormatbarOpen(formatbarOpen);

      await importDiagram(EMPTY_DIAGRAM, 'Diagram připraven.');
      // Viewer stays independent from Modeler; only XML crosses the boundary.
      const viewerContainer = $('pk-bpmn-viewer');
      const viewButton = $('pk-mode-view');
      const editButton = $('pk-mode-edit');
      let readOnlyViewer = null;
      let modeBusy = false;
      const mobile = () => window.matchMedia('(max-width: 700px)').matches;
      const setModeUi = (view) => {
        root.classList.toggle('pk-readonly', view);
        ui.canvas.hidden = view;
        viewerContainer.hidden = !view;
        viewButton.setAttribute('aria-pressed', String(view));
        editButton.setAttribute('aria-pressed', String(!view));
        // Editing controls are inaccessible in read-only mode.
        root.querySelectorAll('.pk-mainbar > :not(#pk-mode-view):not(#pk-mode-edit):not(.pk-brand):not(.pk-spacer)').forEach(el => {
          el.classList.add('pk-edit-control');
        });
      };
      const switchMode = async (view) => {
        if (modeBusy || (mobile() && !view)) return;
        modeBusy = true;
        try {
          if (view) {
            const xml = await getXml();
            if (!readOnlyViewer) {
              readOnlyViewer = createNavigatedViewerAdapter({
                container: viewerContainer,
                loadLibrary: (url, globalName) => doo.functions.scripts.downloadScript(url, globalName)
              });
              await readOnlyViewer.initialize();
            }
            setModeUi(true);
            await readOnlyViewer.loadXML(xml);
          } else {
            setModeUi(false);
            refreshCanvas();
            window.setTimeout(fitViewport, 50);
          }
        } catch (error) {
          setModeUi(false);
          say('Prohlížeč se nepodařilo spustit: ' + errorMessage(error), true);
          console.error('[BPMN VIEWER]', error);
        } finally { modeBusy = false; }
      };
      viewButton.addEventListener('click', () => switchMode(true));
      editButton.addEventListener('click', () => switchMode(false));
      if (mobile()) {
        editButton.hidden = true;
        await switchMode(true);
      }

    } catch (error) {
      console.error('[BPMN INIT]', error);
      say(`Editor se nepodařilo spustit: ${errorMessage(error)}`, true);
    }
  }

  window.addEventListener('beforeunload', () => {
    if (resizeObserver) resizeObserver.disconnect();
  }, { once: true });

  await initialize();
})();



   
}) // do not change this line