// Standard CSS for a node, straight from Figma.
//
// `getCSSAsync()` is Figma's own Dev-Mode engine: it resolves auto-layout to
// flexbox, computes padding/gap/border-radius/sizing and font properties, and
// returns them as a plain `{ "prop": "value" }` object. We deliberately do NOT
// convert this to Tailwind — Claude Code, which knows the project's actual
// Tailwind config, does that far more accurately than any generic mapper.

export async function resolveCss(
  node: SceneNode
): Promise<{ [key: string]: string }> {
  const maybe = node as unknown as {
    getCSSAsync?: () => Promise<{ [key: string]: string }>
  }
  if (typeof maybe.getCSSAsync !== 'function') {
    return {}
  }
  try {
    return await maybe.getCSSAsync()
  } catch (error) {
    return {}
  }
}
