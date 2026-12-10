import type { ProductVariantInput } from '../catalog/json-ld'

type OptionDef = { name?: string | null }
type VariantDoc = {
  title?: string | null
  sku?: string | null
  price?: number | null
  available?: boolean | null
  option1?: string | null
  option2?: string | null
  option3?: string | null
}

const isSize = (name: string | null | undefined) => /^sizes?$/i.test(name?.trim() ?? '')
const isColor = (name: string | null | undefined) => /^colou?rs?$/i.test(name?.trim() ?? '')

/**
 * Turns a product's variants into structured-data input. Which option is the size or the colour
 * follows the option names ("Size", "Colors"); other options are left out rather than guessed.
 */
export function variantsForSchema(
  options: readonly OptionDef[] | null | undefined,
  variants: readonly VariantDoc[] | null | undefined,
): ProductVariantInput[] {
  const names = (options ?? []).map((option) => option.name)

  return (variants ?? []).map((variant) => {
    const values = [variant.option1, variant.option2, variant.option3]
    const pick = (matches: (name: string | null | undefined) => boolean) =>
      values.find((_, index) => matches(names[index]))?.trim() || null

    return {
      title: variant.title?.trim() || null,
      sku: variant.sku?.trim() || null,
      price: variant.price ?? null,
      available: variant.available !== false,
      size: pick(isSize),
      color: pick(isColor),
    }
  })
}
