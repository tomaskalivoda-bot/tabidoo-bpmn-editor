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

