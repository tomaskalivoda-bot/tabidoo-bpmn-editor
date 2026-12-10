(async (doo: IDoo): Promise<IBpmnEditor> => { // do not change this line
    // place your code here
// Custom scripts > BPMN Editor > Script. Rozhrani d.ts zustava beze zmeny.
let modeler: any = null;
const initialize = async (containerId: string): Promise<any> => {
  const BpmnJS = await doo.functions.scripts.downloadScript('https://unpkg.com/bpmn-js@18.6.1/dist/bpmn-modeler.development.js', 'BpmnJS');
  if (!BpmnJS) throw new Error('Nepodarilo se nacist knihovnu bpmn-js.');
  const container = document.getElementById(containerId);
  if (!container) throw new Error('Kontejner nenalezen: ' + containerId);
  if (modeler) modeler.destroy();
  modeler = new BpmnJS({
    container,
    moddleExtensions: {
      pk: {
        name: 'ProcessRepository',
        uri: 'https://example.org/process-repository/bpmn',
        prefix: 'pk',
        xml: { tagAlias: 'lowerCase' },
        types: [{
          name: 'Navigation',
          extends: ['bpmn:Task'],
          properties: [
            { name: 'targetDiagramKey', isAttr: true, type: 'String' },
            { name: 'linkType', isAttr: true, type: 'String' },
            { name: 'textColor', isAttr: true, type: 'String' }
          ]
        }]
      }
    }
  });
  return modeler;
};
const loadDiagram = async (xml: string): Promise<void> => {
  if (!modeler) throw new Error('Editor neni inicializovany.');
  await modeler.importXML(xml);
  modeler.get('canvas').zoom('fit-viewport');
};
const getDiagramXml = async (): Promise<string> => {
  if (!modeler) throw new Error('Editor neni inicializovany.');
  return (await modeler.saveXML({ format: true })).xml;
};
const resizeActivity = (elementId: string, width: number, height: number): void => {
  if (!modeler) throw new Error('Editor neni inicializovany.');
  const el = modeler.get('elementRegistry').get(elementId);
  if (!el) throw new Error('Element nenalezen: ' + elementId);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 60 || height < 40) throw new Error('Neplatne rozmery.');
  modeler.get('modeling').resizeShape(el, { x: el.x, y: el.y, width, height });
};
const destroy = (): void => { if (modeler) { modeler.destroy(); modeler = null; } };
return { initialize, loadDiagram, getDiagramXml, resizeActivity, destroy };

}) // do not change this line