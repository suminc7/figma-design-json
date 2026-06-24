import { tokenName } from './tokens'

export interface TypographySegment {
  text: string
  token?: string
}

export interface TypographyResult {
  // Set when a single named text style applies to the whole node.
  token?: string
  // Set when the node mixes multiple text styles; one entry per run.
  segments?: Array<TypographySegment>
}

// Resolves the named text style applied to a text node into a typography token.
// The style NAME is the token (e.g. "body1", "title1"). When no named style is
// applied we return nothing — the literal font values still live in `css`.
export async function resolveTypography(
  node: TextNode
): Promise<TypographyResult | undefined> {
  const styleId = node.textStyleId

  // Single style across the whole node.
  if (typeof styleId === 'string' && styleId !== '') {
    const style = await figma.getStyleByIdAsync(styleId)
    if (style) {
      return { token: tokenName(style.name) }
    }
    return undefined
  }

  // Mixed styles -> resolve per styled segment.
  if (styleId === figma.mixed) {
    const runs = node.getStyledTextSegments(['textStyleId'])
    const segments: Array<TypographySegment> = []
    for (const run of runs) {
      let token: string | undefined
      if (run.textStyleId) {
        const style = await figma.getStyleByIdAsync(run.textStyleId)
        if (style) {
          token = tokenName(style.name)
        }
      }
      segments.push({ text: run.characters, token })
    }

    // Collapse to a single token if every run shares it.
    const tokens = segments.map(function (segment) {
      return segment.token
    })
    const allSame =
      tokens.length > 0 &&
      tokens.every(function (value) {
        return value !== undefined && value === tokens[0]
      })
    if (allSame) {
      return { token: tokens[0] }
    }
    return { segments }
  }

  return undefined
}
