import { brandArabicMap } from '@/utils/brandTranslations.js'
import { fetchListings } from '@/utils/listings.js'

/* ---------- Text normalisation (Arabic + English) ---------- */
const normalize = value => String(value ?? '')
  .toLowerCase()
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .normalize('NFD')
  .replace(/[\u0300-\u036F\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/[^a-z0-9\u0621-\u064A]+/g, ' ')
  .replace(/([a-z])(?=[\u0621-\u064A])|([\u0621-\u064A])(?=[a-z])/g, '$1$2 ')
  .trim()

const tokenize = value => normalize(value).split(' ').filter(Boolean)

const STOP_WORDS = new Set([
  'car', 'cars', 'model', 'for', 'sale', 'the', 'a', 'in',
  'عربيه', 'عربيات', 'سياره', 'سيارات', 'موديل', 'للبيع', 'عايز', 'عاوز', 'في', 'من',
])

// Titles of sold listings say nothing about the vehicle
const TITLE_NOISE = new Set(['sold', 'تم', 'البيع'])

/* ---------- Brand aliases: any spelling → English brand name ---------- */
const EXTRA_ALIASES = {
  mercedes: ['benz', 'merc', 'mercedes benz'],
  volkswagen: ['vw'],
  chevrolet: ['chevy'],
  'land rover': ['range rover', 'landrover'],
}

const BRAND_ALIASES = [...Object.entries(brandArabicMap), ...Object.entries(EXTRA_ALIASES)]
  .flatMap(([brand, aliases]) => aliases.map(alias => [normalize(alias), normalize(brand)]))
  .sort((a, b) => b[0].length - a[0].length)

const replaceBrandAliases = text => {
  let padded = ` ${text} `
  for (const [alias, brand] of BRAND_ALIASES)
    padded = padded.replaceAll(` ${alias} `, ` ${brand} `)

  return padded.trim()
}

/* ---------- Latin letters spelled in Arabic: "جي ال كي" → glk ---------- */
const SPELLED_LETTERS = {
  'ايه': ['a'], 'اي': ['e', 'a', 'i'], 'بي': ['b', 'p'], 'سي': ['c'], 'دي': ['d'], 'اف': ['f'],
  'جي': ['g', 'j'], 'اتش': ['h'], 'جيه': ['j'], 'كي': ['k'], 'كيه': ['k'], 'ال': ['l'], 'ام': ['m'],
  'ان': ['n'], 'او': ['o'], 'كيو': ['q'], 'ار': ['r'], 'اس': ['s'], 'تي': ['t'], 'يو': ['u'],
  'في': ['v'], 'دبليو': ['w'], 'اكس': ['x'], 'واي': ['y'], 'زد': ['z'],
}

const combine = (prefixes, letters) => prefixes.flatMap(p => letters.map(l => p + l))

/** Split the query into terms; each term is a list of equivalent spellings. */
const parseQuery = text => {
  const words = replaceBrandAliases(normalize(text).replace(/([a-z\u0621-\u064A]{3,})((?:19|20)\d{2})\b/g, '$1 $2'))
    .split(' ')
    .filter(Boolean)

  const lettersOf = word => SPELLED_LETTERS[word] || (/^[a-z]$/.test(word) ? [word] : null)
  const terms = []

  for (let i = 0; i < words.length;) {
    let spelled = ['']
    let end = i
    while (end < words.length && lettersOf(words[end])) {
      spelled = combine(spelled, lettersOf(words[end]))
      end++
    }

    const letterCount = end - i
    const next = words[end]

    if (letterCount === 1 && /^\d{1,3}$/.test(next || '')) {
      // "ام 5" / "e 200" → m5 / e200
      terms.push(spelled.map(s => s + next))
      i = end + 1
    }
    else if (letterCount > 1) {
      terms.push(spelled)
      i = end
    }
    else {
      if (!STOP_WORDS.has(words[i])) terms.push([words[i], ...(letterCount ? spelled : [])])
      i++
    }
  }

  return terms
}

/* ---------- Listing index ---------- */
const withJoinedPairs = tokens => new Set([
  ...tokens,
  ...tokens.slice(1).map((token, i) => tokens[i] + token),
])

const indexes = new WeakMap()

const indexListing = car => {
  if (!indexes.has(car)) {
    const name = [car.brand?.name?.en, car.brand?.name?.ar, car.model?.name?.en, car.model?.name?.ar]
    const title = typeof car.title === 'object' ? [car.title?.en, car.title?.ar] : [car.title]

    indexes.set(car, {
      name: new Set(name.flatMap(n => [...withJoinedPairs(tokenize(n))])),
      title: new Set(title.flatMap(n => [...withJoinedPairs(tokenize(n).filter(w => !TITLE_NOISE.has(w)))])),
      year: String(car.year ?? ''),
    })
  }

  return indexes.get(car)
}

const editDistance = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }

  return row[b.length]
}

const some = (set, test) => {
  for (const token of set) {
    if (test(token)) return true
  }

  return false
}

/** How well one spelling matches a listing: 0 = not at all. */
const scoreSpelling = (spelling, index) => {
  if (index.name.has(spelling)) return 10
  if (index.year === spelling) return 6
  if (index.title.has(spelling)) return 7

  if (/^\d+$/.test(spelling)) {
    // "200" finds E200 but not 2006 or 1200
    const bounded = new RegExp(`(^|\\D)${spelling}(\\D|$)`)
    if (some(index.name, w => bounded.test(w))) return 6

    return some(index.title, w => bounded.test(w)) ? 5 : 0
  }

  if (spelling.length >= 2 && some(index.name, w => w.startsWith(spelling))) return 8
  if (spelling.length >= 3 && some(index.name, w => w.includes(spelling))) return 5
  if (spelling.length >= 3 && some(index.title, w => w.startsWith(spelling))) return 4

  return 0
}

const isTypoOf = (spelling, index) => {
  if (spelling.length < 4 || /\d/.test(spelling)) return false
  const allowed = spelling.length >= 7 ? 2 : 1

  return some(index.name, w => Math.abs(w.length - spelling.length) <= allowed && editDistance(spelling, w) <= allowed)
}

const best = (spellings, score) => Math.max(...spellings.map(score))

/**
 * Rank listings against free text.
 * exact: every word matched. Otherwise the closest listings that share the brand or model.
 */
export const rankListings = (listings, text) => {
  const terms = parseQuery(text)
  if (!terms.length) return { cars: listings, exact: true }

  const indexed = listings.map(car => ({ car, index: indexListing(car) }))

  const scoresByTerm = terms.map(spellings => {
    const scores = indexed.map(({ index }) => best(spellings, s => scoreSpelling(s, index)))
    if (scores.some(Boolean)) return scores

    // Only treat a word as a typo when no listing has it as written
    return indexed.map(({ index }) => (spellings.some(s => isTypoOf(s, index)) ? 3 : 0))
  })

  const rows = indexed.map(({ car, index }, i) => {
    const scores = scoresByTerm.map(s => s[i])

    return {
      car,
      total: scores.reduce((a, b) => a + b, 0),
      matched: scores.filter(Boolean).length,
      sharesName: terms.some((spellings, k) => scores[k] && !spellings.every(s => /^\d+$/.test(s))
        && some(index.name, w => spellings.some(s => s.length >= 2 && (w.includes(s) || isTypoOf(s, index))))),
    }
  })

  const exact = rows.filter(r => r.matched === terms.length)
  const picked = exact.length ? exact : rows.filter(r => r.sharesName)

  return {
    cars: picked.sort((a, b) => b.total - a.total).map(r => r.car),
    exact: exact.length > 0,
  }
}

/** Search every approved listing. Resolves to null when listings can't be loaded. */
export const searchListings = async text => {
  const listings = await fetchListings()

  return listings ? rankListings(listings, text) : null
}

/** Switch between cars and motorcycles when only the other type has what was typed. */
export const resolveSearchType = (result, currentType) => {
  if (!result?.exact || !result.cars.length) return currentType
  if (result.cars.some(c => c.type === currentType)) return currentType

  return result.cars[0].type
}
