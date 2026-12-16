
import { useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'

import Home from './pages/Home'
import AboutPage from './pages/AboutPage'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Medicines from './pages/Medicines'
import MedicineDetails from './pages/MedicineDetails'
import Cart from './pages/Cart'
import Orders from './pages/Orders'
import OrderDetails from './pages/OrderDetails'
import Profile from './pages/Profile'
import AdminInventory from './pages/AdminInventory'
import AdminOrders from './pages/AdminOrders'
import AdminDashboard from './pages/AdminDashboard'
import AdminTeam from './pages/AdminTeam'
import AcceptAdminInvitation from './pages/AcceptAdminInvitation'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

const siteOrigin = 'https://aeromed-xi.vercel.app'

function getPageMetadata(pathname) {
  if (pathname === '/') {
    return {
      title: 'AeroMed | Medicine marketplace',
      description:
        'Explore medicines, product information and ordering through AeroMed, an educational medicine marketplace project in Bangladesh.',
      indexable: true,
    }
  }

  if (pathname === '/about') {
    return {
      title: 'About AeroMed | Our mission and vision',
      description:
        'Learn about AeroMed, a student-led educational project exploring medicine access, technology and a future drone-delivery vision for Bangladesh.',
      indexable: true,
    }
  }

  if (pathname === '/medicines' || pathname.startsWith('/medicines/')) {
    return {
      title:
        pathname === '/medicines'
          ? 'Browse medicines | AeroMed'
          : 'Medicine information | AeroMed',
      description:
        'Browse the AeroMed medicine catalogue and review product information in our educational marketplace.',
      indexable: true,
    }
  }

  return {
    title: 'AeroMed',
    description:
      'AeroMed is an educational medicine marketplace project in Bangladesh.',
    indexable: false,
  }
}

function updateMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector)
  if (element) element.setAttribute(attribute, value)
}

function PageMetadata() {
  const { pathname } = useLocation()

  useEffect(() => {
    const metadata = getPageMetadata(pathname)
    const canonicalUrl = `${siteOrigin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`
    document.title = metadata.title

    updateMeta('meta[name="description"]', 'content', metadata.description)
    updateMeta(
      'meta[name="robots"]',
      'content',
      metadata.indexable ? 'index,follow' : 'noindex,nofollow'
    )
    updateMeta('meta[property="og:title"]', 'content', metadata.title)
    updateMeta('meta[property="og:description"]', 'content', metadata.description)
    updateMeta('meta[property="og:url"]', 'content', canonicalUrl)
    updateMeta('meta[name="twitter:title"]', 'content', metadata.title)
    updateMeta(
      'meta[name="twitter:description"]',
      'content',
      metadata.description
    )

    const canonical = document.head.querySelector('link[rel="canonical"]')
    if (canonical) canonical.setAttribute('href', canonicalUrl)
  }, [pathname])

  return null
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <PageMetadata />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/drone-delivery" element={<Navigate to="/medicines" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route
              path="/admin/invitations/accept"
              element={<AcceptAdminInvitation />}
            />

            <Route path="/cart" element={<Cart />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/medicines"
              element={<Medicines />}
            />
            <Route
              path="/medicines/:id"
              element={<MedicineDetails />}
            />

            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              }
            />

            <Route
              path="/orders/:id"
              element={
                <ProtectedRoute>
                  <OrderDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/inventory"
              element={
                <AdminRoute>
                  <AdminInventory />
                </AdminRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />

            <Route
              path="/admin/orders"
              element={
                <AdminRoute>
                  <AdminOrders />
                </AdminRoute>
              }
            />

            <Route
              path="/admin/team"
              element={
                <AdminRoute>
                  <AdminTeam />
                </AdminRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  )
}

export default App
