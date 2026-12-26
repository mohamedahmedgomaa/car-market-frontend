import { fetchListings } from '@/utils/listings.js'

/**
 * Brands that have at least one approved listing: Map of brand id → Set of listing types.
 * Resolves to null when listings can't be loaded, so pickers can fall back to every brand.
 */
export const fetchListedBrandTypes = async ({ bestDealsOnly = false } = {}) => {
  const listings = await fetchListings()
  if (!listings) return null

  const typesByBrand = new Map()
  for (const car of listings) {
    if (bestDealsOnly && !Number(car.is_best_deal)) continue
    const brandId = car.brand?.id ?? car.brand_id
    if (!brandId) continue
    if (!typesByBrand.has(brandId)) typesByBrand.set(brandId, new Set())
    typesByBrand.get(brandId).add(car.type)
  }

  return typesByBrand
}

/**
 * Keep only brands with listings, optionally of one type ('car' | 'motorcycle').
 * The listing's own type wins over brand.type, which is wrong for some motorcycle brands.
 */
export const onlyListedBrands = (brands, listedTypes, type = null) => {
  if (!listedTypes) return brands.filter(b => !type || !b.type || b.type === type)

  return brands.filter(b => {
    const types = listedTypes.get(b.id)

    return Boolean(types) && (!type || types.has(type))
  })
}
