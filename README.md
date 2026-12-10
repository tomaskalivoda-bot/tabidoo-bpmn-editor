# Tabidoo BPMN Studio: modularization step 1

This is a **no-functional-change** first modularization step.

## Files

- `src/widget/studio.js`: BPMN Studio application body, isolated from the Tabidoo wrapper.
- `src/widget/tabidoo-prefix.txt` and `tabidoo-suffix.txt`: the exact original Tabidoo wrapper and surrounding content.
- `src/widget-script.js`: **frozen baseline** used to check byte-for-byte equality. Do not edit it.
- `src/widget.html`, `src/custom-script.js`: unchanged baseline inputs.
- `scripts/build.js`: assembles the widget and verifies it against the frozen baseline.
- `dist/`: the three outputs to paste into Tabidoo.

## Build on Mac

Run `npm run build`, then `npm test`. No package installation required.

**Do not paste into Tabidoo yet.** The first step only reorganizes sources. `npm run build` will fail if the generated widget differs from the original baseline. When implementing actual features later, this equality check will need to be replaced by targeted regression tests.

## Next step

Once the baseline build is confirmed, extract one isolated feature from `studio.js` into its own module while preserving execution order and Tabidoo's script wrapper. Do not add NavigatedViewer until the refactoring is verified.

No runtime validation in Tabidoo has been performed. Never put secrets into the public GitHub repository.
