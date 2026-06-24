import { emit, on, showUI } from '@create-figma-plugin/utilities'

import { buildExport } from './export'
import { SAVE_WINDOW_HTML } from './saveWindow'
import { slugFilename } from './serialize/tokens'
import { ExportHandler, ExportResultHandler, InitHandler } from './types'

// Kept at module scope so the codegen "generate" callback and the "save" action
// share it reliably (figma.currentPage.selection is unreliable in codegen mode).
let lastJson = ''
let lastFilename = 'figma-design.json'

export default function (): void {
  if (figma.editorType === 'dev') {
    // Dev Mode codegen: inline JSON in the Code section + a Save window.
    //
    // The bundled (create-figma-plugin) UI renders BLANK in a codegen iframe, so
    // here we use a raw inline-HTML iframe (Figma's own codegen pattern) created
    // at the TOP LEVEL and hidden. We feed it the JSON via postMessage and reveal
    // it with figma.ui.show() on the "Save" action.
    figma.showUI(SAVE_WINDOW_HTML, {
      visible: false,
      width: 440,
      height: 600,
      title: 'DS JSON Export'
    })

    const pushToUI = function (): void {
      figma.ui.postMessage({
        type: 'DATA',
        json: lastJson,
        filename: lastFilename
      })
    }

    // The iframe posts READY on load; push whatever data we have so far.
    figma.ui.onmessage = function (message) {
      if (message && message.type === 'READY') {
        pushToUI()
      }
    }

    figma.codegen.on('generate', async function (event) {
      const output = await buildExport([event.node], true)
      lastJson = JSON.stringify(output, null, 2)
      lastFilename = slugFilename(event.node.name) + '.json'
      pushToUI() // keep the hidden window fresh
      return [{ title: 'Design System JSON', code: lastJson, language: 'JSON' }]
    })

    figma.codegen.on('preferenceschange', async function (event) {
      if (event.propertyName !== 'save') {
        return
      }
      pushToUI()
      figma.ui.show()
    })
    return
  }

  // Figma Design mode: a visible window that auto-shows the selection's JSON
  // with Copy / Save buttons right below it, live-updating on selection change.
  let expandInstances = true

  async function pushSelection(): Promise<void> {
    const selection = figma.currentPage.selection
    if (selection.length === 0) {
      emit<ExportResultHandler>('EXPORT_RESULT', { json: '', filename: '' })
      return
    }
    const output = await buildExport(selection, expandInstances)
    emit<ExportResultHandler>('EXPORT_RESULT', {
      json: JSON.stringify(output, null, 2),
      filename: slugFilename(selection[0].name) + '.json'
    })
  }

  on<InitHandler>('INIT', function () {
    void pushSelection()
  })

  on<ExportHandler>('EXPORT', async function (options) {
    expandInstances = options.expandInstances
    await pushSelection()
  })

  figma.on('selectionchange', function () {
    void pushSelection()
  })

  showUI({ height: 560, width: 400 })
}
