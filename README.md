# DS JSON Export (Figma plugin)

Export a selected Figma frame or node to **design-system-token-aware JSON**, ready to paste into AI coding tools like Claude Code.

Generic exporters (e.g. `figma-to-json`) only dump raw values — hex colors, font pixels, opaque component keys — so the design system's semantic names are lost. This plugin resolves the **applied design-system names** (text style, color variable/style, component + variant) and puts them under `token`, alongside the literal standard CSS from Figma's `getCSSAsync()` under `css`.

It deliberately does **not** guess Tailwind classes — your coding agent converts the CSS using your real project config, which is far more accurate than any generic mapper.

## Output shape

```jsonc
{
  "meta": { "source": "Figma", "scope": "selection", "count": 1 },
  "tokens": {
    "typography": ["title-5", "body-1"],
    "color": ["gray-900", "white"],
    "effect": ["shadow-card"],
    "components": ["Button"]
  },
  "tree": {
    "type": "FRAME", "name": "Card",
    "token": { "background": "white", "shadow": "shadow-card" },
    "css": { "display": "flex", "flex-direction": "column", "gap": "16px", "padding": "24px", "border-radius": "8px" },
    "children": [
      {
        "type": "TEXT", "name": "Title", "text": "Hello",
        "token": { "typography": "title-5", "color": "gray-900" },
        "css": { "font-size": "24px", "font-weight": "700", "line-height": "32px", "color": "#111827" }
      },
      { "type": "INSTANCE", "name": "Button", "component": "Button", "variant": { "size": "large" } }
    ]
  }
}
```

- `token` — design-system semantic names (typography / color / component)
- `css` — standard CSS literals from `getCSSAsync()`
- Component instances are expanded by default (child nodes included) so nothing is omitted, while the `component` + `variant` name stays on the instance node.

## What it resolves

| Target | Figma API | Token source |
|---|---|---|
| Typography | `textStyleId` → `getStyleByIdAsync` | `TextStyle.name` (e.g. `title-5`) |
| Color (variable) | `boundVariables.fills/strokes` → `getVariableByIdAsync` | `Variable.name` (e.g. `gray-900`) |
| Color (style) | `fillStyleId`/`strokeStyleId` → `getStyleByIdAsync` | `PaintStyle.name` |
| Shadow | `effectStyleId` → `getStyleByIdAsync` | `EffectStyle.name` |
| Component | `getMainComponentAsync` + `componentProperties` | component (set) name + variant |

Token names are normalized to a clean slug (lowercase, separators → hyphen). Tweak the rule in `src/serialize/tokens.ts` (`tokenName`).

## Usage (Dev Mode)

1. Select a frame or node — the JSON appears in the Inspect panel's **Code** section.
2. Open the Code-section dropdown and click **"Save JSON to file…"** at the bottom.
3. A window opens with the JSON and two buttons:
   - **Copy** — copy the JSON to the clipboard
   - **Save .json** — download it as a `.json` file

> Figma's plugin sandbox cannot write to an arbitrary folder silently, so saving uses the browser/OS download (a Save dialog in the desktop app, or the Downloads folder).

## Build & install

```bash
npm install
npm run build      # generates manifest.json + build/main.js + build/ui.js
# during development: npm run watch
```

In the Figma desktop app: **Plugins → Development → Import plugin from manifest…** and pick this folder's `manifest.json`.

The manifest is generated at build time from the `figma-plugin` field in `package.json` (`documentAccess: "dynamic-page"` → async Figma APIs; `networkAccess: "none"` → the plugin sends no data anywhere).

## Stack

`create-figma-plugin` (Preact + esbuild), TypeScript, `@figma/plugin-typings`.
