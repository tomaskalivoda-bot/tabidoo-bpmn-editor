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

