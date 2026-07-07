export function getStoredSession() {
  const token = localStorage.getItem('huddleToken')
  const rawUser = localStorage.getItem('huddleUser')

  if (!token || !rawUser) {
    return { token: null, user: null }
  }

  try {
    return { token, user: JSON.parse(rawUser) }
  } catch {
    localStorage.removeItem('huddleToken')
    localStorage.removeItem('huddleUser')
    return { token: null, user: null }
  }
}

export function storeSession({ token, user }) {
  localStorage.setItem('huddleToken', token)
  localStorage.setItem('huddleUser', JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem('huddleToken')
  localStorage.removeItem('huddleUser')
}
