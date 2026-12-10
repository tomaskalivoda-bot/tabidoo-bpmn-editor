# Tabidoo BPMN Studio

This is the initial **no-change baseline**. It preserves the uploaded working code without refactoring.

## Build

Requires Node.js. Run `npm run build` from the repository root. No `npm install` is necessary for this version.

Generated files in `dist/`:
- `widget.html` -> Tabidoo Free HTML widget, HTML tab
- `widget-script.js` -> Tabidoo Free HTML widget, Script tab
- `custom-script.js` -> Tabidoo Custom Script, Script tab

`npm test` checks that source files exist and the Tabidoo wrappers remain present. Build also verifies that each output file is byte-identical to its source.

## Important

- The JavaScript files use Tabidoo's TypeScript-style wrapper and **cannot** be validated by plain `node --check`.
- The build does **not** yet split modules, bundle dependencies, or implement NavigatedViewer.
- The build does **not** test runtime behavior in Tabidoo. Test in DEV before deploying to PROD.
- `src/` is the canonical source. Never edit `dist/` directly.
- Keep credentials and internal secrets out of this public repository.
