export interface ComponentInfo {
  component: string
  variant?: { [key: string]: string }
  props?: { [key: string]: string }
}

// Component property keys come suffixed with a unique id (e.g. "label#12:0").
// Strip it so the output reads like real component props.
function cleanPropName(key: string): string {
  const hashIndex = key.indexOf('#')
  return hashIndex === -1 ? key : key.slice(0, hashIndex)
}

// Resolves an instance into its design-system component name + applied props.
// We use the component SET name for variants (e.g. "Button") and surface the
// variant selection ("size": "large") separately, so the output maps cleanly
// onto a code component like <Button size="large" />.
export async function resolveComponent(
  node: InstanceNode
): Promise<ComponentInfo | undefined> {
  const main = await node.getMainComponentAsync()
  if (!main) {
    return undefined
  }

  const name =
    main.parent && main.parent.type === 'COMPONENT_SET'
      ? main.parent.name
      : main.name
  const info: ComponentInfo = { component: name }

  const properties = node.componentProperties
  if (properties) {
    const variant: { [key: string]: string } = {}
    const props: { [key: string]: string } = {}
    for (const key of Object.keys(properties)) {
      const property = properties[key]
      const value =
        property.value === undefined || property.value === null
          ? ''
          : String(property.value)
      if (property.type === 'VARIANT') {
        variant[cleanPropName(key)] = value
      } else {
        props[cleanPropName(key)] = value
      }
    }
    if (Object.keys(variant).length > 0) {
      info.variant = variant
    }
    if (Object.keys(props).length > 0) {
      info.props = props
    }
  }

  return info
}
