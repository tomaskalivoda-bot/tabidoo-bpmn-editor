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

