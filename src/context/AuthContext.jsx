
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
} from 'react'

import { getCurrentUser, logoutUser } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionWarning, setSessionWarning] = useState('')

  // Restore the session when the application starts
  useEffect(() => {
    let cancelled = false
    try {
      localStorage.removeItem('aeromedToken')
      localStorage.removeItem('aeromedUser')
    } catch {
      // Session security does not depend on browser localStorage.
    }

    const restoreSession = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (!cancelled) {
          setUser(currentUser)
          setSessionWarning('')
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          if (!cancelled) {
            setUser(null)
            setSessionWarning('')
          }
        } else if (!cancelled) {
          setUser(null)
          setSessionWarning(
            'Your session could not be verified right now. Some account actions may be unavailable.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [])

  // Update authentication state after login or registration
  const setAuth = useCallback((data) => {
    setUser(data.user)
    setSessionWarning('')
    try {
      localStorage.removeItem('aeromedToken')
      localStorage.removeItem('aeromedUser')
    } catch {
      // HttpOnly cookies remain authoritative.
    }
  }, [])

  // Clear authentication data
  const logout = useCallback(() => {
    setUser(null)
    setSessionWarning('')
    try {
      localStorage.removeItem('aeromedToken')
      localStorage.removeItem('aeromedUser')
    } catch {
      // HttpOnly cookies are cleared by the server.
    }
    logoutUser().catch(() => {})
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionWarning,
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
