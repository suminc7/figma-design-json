import { EventHandler } from '@create-figma-plugin/utilities'

export interface ExportOptions {
  // When true, descend into design-system component instances instead of
  // stopping at the instance boundary and emitting just its name + variant.
  expandInstances: boolean
}

export interface ExportHandler extends EventHandler {
  name: 'EXPORT'
  handler: (options: ExportOptions) => void
}

export interface ExportResult {
  // Pretty-printed JSON, or '' when nothing is selected.
  json: string
  // Suggested download filename derived from the first selected node's name.
  filename: string
}

export interface ExportResultHandler extends EventHandler {
  name: 'EXPORT_RESULT'
  handler: (result: ExportResult) => void
}

// UI -> main: the window has mounted and is ready to receive an export.
// Used as a handshake so main pushes the JSON only once the listener exists.
export interface InitHandler extends EventHandler {
  name: 'INIT'
  handler: () => void
}

// main -> UI: trigger a blob download. Used by the Dev-Mode codegen "Save"
// action, where main posts to a top-level hidden iframe that does the download.
export interface DownloadHandler extends EventHandler {
  name: 'DOWNLOAD'
  handler: (result: ExportResult) => void
}
