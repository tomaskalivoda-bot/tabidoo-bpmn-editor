# Tabidoo BPMN Studio: modularization step 2

The original application behavior is preserved by **byte-identical reconstruction** of the entire widget script. No code logic has been changed.

## Source structure

- `src/widget/studio-before-formatting.js`: code before the formatting block.
- `src/widget/formatting.js`: selection helpers, colors, toolbar controls, activity sizing and resize handles.
- `src/widget/studio-after-formatting.js`: remaining editor logic including navigation, storage and initialization.
- `src/widget/tabidoo-prefix.txt`, `tabidoo-suffix.txt`: original Tabidoo wrapper.
- `src/widget/studio.js`: frozen step-1 baseline; do not edit.
- `src/widget-script.js`: frozen original baseline; do not edit.
- `src/widget.html`, `src/custom-script.js`: unchanged.
- `dist/`: generated Tabidoo paste-ready files.

## Run

From the project root on Mac: `npm run build` and `npm test`. No package installation is required.

The build concatenates source fragments in their original lexical scope and original order. It checks that the combined studio equals the step-1 baseline and the generated widget equals the original widget **byte for byte**.

This is a first physical separation of the formatting region, not yet independent ES modules. Its helpers still rely on the surrounding editor's variables. Future steps can refactor those dependencies with regression tests.

Do not paste into Tabidoo yet: no functional changes were made. Runtime in Tabidoo has not been tested. Never upload credentials to a public repository.
