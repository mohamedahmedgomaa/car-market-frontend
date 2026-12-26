import carsUserApi from '@/api/user/carUserApi.js'

const PAGE_SIZE = 200
const CACHE_MS = 2 * 60 * 1000

let cached = null

const loadListings = async () => {
  const listings = []
  let page = 1
  let hasMore = true

  while (hasMore) {
    const res = await carsUserApi.getAll({ page, perPage: PAGE_SIZE, 'filter[status]': 'approved' })

    listings.push(...(res.data?.data || []))
    hasMore = Boolean(res.data?.meta?.hasMorePages)
    page++
  }

  return listings
}

/** Every approved listing, cached for two minutes. Resolves to null when the request fails. */
export const fetchListings = () => {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.promise

  const promise = loadListings().catch(err => {
    console.error('Failed to load listings:', err)
    cached = null

    return null
  })

  cached = { at: Date.now(), promise }

  return promise
}
