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