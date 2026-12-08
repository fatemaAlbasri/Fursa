import { useEffect, useState } from 'react'
import { api } from '../../shared/api.js'
import { userInitials } from '../../shared/utils/jobFormat.js'
import { USER_UPDATED_EVENT } from '../utils/profile.js'

// user initials for the navbar avatar
export default function UserInitials() {
  const [user, setUser] = useState(null)

  // any error here just means show nothing
  useEffect(() => {
    if (!localStorage.getItem('token')) return
    let ignore = false // stops a late answer from updating after leaving the page
    api('/auth/me')
      .then((data) => {
        if (!ignore) setUser(data.user)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  // The Profile page saved a new name -> show the new initials without reloading
  useEffect(() => {
    const update = (e) => setUser((current) => ({ ...current, ...e.detail }))
    window.addEventListener(USER_UPDATED_EVENT, update)
    return () => window.removeEventListener(USER_UPDATED_EVENT, update)
  }, [])

  // Still loading, not signed in, or no name -> nothing to show
  const initials = user ? userInitials(user.first_name, user.last_name) : ''
  if (!initials) return null

  const fullName = `${user.first_name} ${user.last_name}`
  return (
    <span title={fullName} aria-label={`Signed in as ${fullName}`}>
      {initials}
    </span>
  )
}
