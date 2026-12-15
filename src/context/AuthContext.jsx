
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import { getCurrentUser } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the session when the application starts
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('aeromedToken')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser(token)
        setUser(currentUser)
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          localStorage.removeItem('aeromedToken')
          localStorage.removeItem('aeromedUser')
        }
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Update authentication state after login or registration
  const setAuth = (data) => {
    localStorage.setItem('aeromedToken', data.token)
    localStorage.setItem('aeromedUser', JSON.stringify(data.user))
    setUser(data.user)
  }

  // Clear authentication data
  const logout = () => {
    localStorage.removeItem('aeromedToken')
    localStorage.removeItem('aeromedUser')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        setAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook for accessing authentication
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
