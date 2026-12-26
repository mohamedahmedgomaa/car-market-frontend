// Who is signed in on the public site: a regular user or a showroom (seller).
//
// Showroom logins copy their token to `user_token` so the /user pages open for them, so a
// `user_token` on its own doesn't mean a regular user. Ids of the two kinds overlap (user #5 and
// seller #5 are different people): never use an id without checking the account type first.

const readJson = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

/** @returns {{ type: 'user' | 'seller' | null, token: string | null, data: object | null }} */
export const currentAccount = () => {
  const userToken = localStorage.getItem('user_token')
  const sellerToken = localStorage.getItem('seller_token')

  if (userToken && userToken !== sellerToken)
    return { type: 'user', token: userToken, data: readJson('user_data') }

  if (sellerToken)
    return { type: 'seller', token: sellerToken, data: readJson('seller_data') }

  return { type: null, token: null, data: null }
}

/** Regular user session, for features tied to a user account such as favorites. */
export const userSession = () => {
  const { type, token, data } = currentAccount()
  if (type !== 'user')
    return { token: null, userId: null }

  return { token, userId: data?.id ? Number(data.id) : null }
}

/** Save fresh account details and let the navbar pick them up. */
export const saveAccountData = data => {
  const { type } = currentAccount()
  if (!type)
    return

  if (type === 'seller')
    localStorage.setItem('seller_data', JSON.stringify(data))

  localStorage.setItem('user_data', JSON.stringify(data))
  window.dispatchEvent(new Event('auth:changed'))
}

/** Forget a showroom session, including the copy kept under the user keys. */
export const clearSellerSession = () => {
  if (localStorage.getItem('user_token') === localStorage.getItem('seller_token')) {
    localStorage.removeItem('user_token')
    localStorage.removeItem('user_data')
  }
  localStorage.removeItem('seller_token')
  localStorage.removeItem('seller_data')
  if (localStorage.getItem('user_type') === 'seller')
    localStorage.removeItem('user_type')
}

/** Up to two letters for the account circle. */
export const accountInitials = account => {
  const words = String(account?.name || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length)
    return 'U'

  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)

  return letters.toUpperCase()
}
