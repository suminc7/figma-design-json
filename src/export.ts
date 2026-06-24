import { serializeNode, SerializedNode } from './serialize/node'
import { createLegend, legendToObject } from './serialize/tokens'

export interface ExportOutput {
  meta: { source: string; scope: string; count: number }
  tokens: ReturnType<typeof legendToObject>
  tree: SerializedNode | Array<SerializedNode>
}

// Builds the token-aware export object for one or more nodes. Shared by the
// design-mode UI (button) and the Dev-Mode codegen handler.
export async function buildExport(
  nodes: ReadonlyArray<SceneNode>,
  expandInstances: boolean
): Promise<ExportOutput> {
  const legend = createLegend()
  const trees: Array<SerializedNode> = []
  for (const node of nodes) {
    trees.push(await serializeNode(node, { expandInstances, legend }))
  }
  return {
    meta: { source: 'Figma', scope: 'selection', count: nodes.length },
    tokens: legendToObject(legend),
    tree: trees.length === 1 ? trees[0] : trees
  }
}
