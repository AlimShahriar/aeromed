
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useAuth } from './AuthContext'
import { mergeCustomerCart, replaceCustomerCart } from '../services/cartService'

const CartContext = createContext(null)

const CART_STORAGE_KEY = 'aeromedCart'

function readCart() {
  try {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY)
    if (!savedCart) return []

    const parsedCart = JSON.parse(savedCart)
    if (!Array.isArray(parsedCart)) return []

    return parsedCart.flatMap((item) => {
      if (
        !item ||
        typeof item._id !== 'string' ||
        typeof item.name !== 'string'
      ) {
        return []
      }

      const price = Number(item.price)
      const stockQuantity = Number(item.stockQuantity)
      const quantity = Number(item.quantity)

      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isSafeInteger(stockQuantity) ||
        stockQuantity < 1 ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return []
      }

      return [{
        ...item,
        price,
        stockQuantity,
        quantity: Math.min(quantity, stockQuantity),
      }]
    })
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCart)
  const [storageWarning, setStorageWarning] = useState('')
  const { user, loading: authLoading } = useAuth()
  const mergedUserId = useRef(null)

  useEffect(() => {
    if (authLoading || !user || mergedUserId.current === user.id) return

    mergedUserId.current = user.id
    const guestItems = readCart()
    mergeCustomerCart(
      guestItems.map((item) => ({
        medicineId: item._id,
        quantity: item.quantity,
      }))
    )
      .then((data) => {
        const serverCart = Array.isArray(data.cart) ? data.cart : []
        setCart(serverCart)
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(serverCart))
        setStorageWarning('')
      })
      .catch((error) => {
        if (error?.status !== 401) {
          setStorageWarning('Your cart is available locally, but could not be saved to your account.')
        }
      })
  }, [authLoading, user])

  const persistCart = (nextCart) => {
    setCart(nextCart)
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart))
      setStorageWarning('')
    } catch {
      setStorageWarning(
        'This browser could not save your cart. Keep this page open until checkout.'
      )
    }

    if (user) {
      replaceCustomerCart(
        nextCart.map((item) => ({
          medicineId: item._id,
          quantity: item.quantity,
        }))
      ).catch((error) => {
        if (error?.status !== 401) {
          setStorageWarning('Your cart changed locally, but could not be saved to your account.')
        }
      })
    }
  }

  const addToCart = (medicine) => {
    const medicineId = medicine?._id || medicine?.id
    const price = Number(medicine?.price)
    const stockQuantity = Number(medicine?.stockQuantity)

    if (
      typeof medicineId !== 'string' ||
      !medicineId.trim() ||
      medicine?.price == null ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isSafeInteger(stockQuantity) ||
      stockQuantity <= 0
    ) {
      return false
    }

    const currentExisting = cart.find((item) => item._id === medicineId)

    if (currentExisting && currentExisting.quantity >= stockQuantity) {
      return false
    }

    const nextCart = currentExisting
      ? cart.map((item) =>
          item._id === medicineId
            ? {
                ...item,
                name: medicine.name,
                genericName: medicine.genericName,
                strength: medicine.strength,
                dosageForm: medicine.dosageForm,
                price,
                stockQuantity,
                quantity: item.quantity + 1,
              }
            : item
        )
      : [
          ...cart,
          {
          _id: medicineId,
          name: medicine.name,
          genericName: medicine.genericName,
          strength: medicine.strength,
          dosageForm: medicine.dosageForm,
          price,
          stockQuantity,
          quantity: 1,
          },
        ]
    persistCart(nextCart)

    return true
  }

  const updateQuantity = (medicineId, quantity) => {
    const requestedQuantity = Number(quantity)
    if (!Number.isSafeInteger(requestedQuantity)) return

    persistCart(
      cart.map((item) =>
        item._id === medicineId
          ? Number.isSafeInteger(item.stockQuantity) &&
            item.stockQuantity > 0
            ? {
                ...item,
                quantity: Math.min(
                  Math.max(1, requestedQuantity),
                  item.stockQuantity
                ),
              }
            : item
          : item
      )
    )
  }

  const removeFromCart = (medicineId) => {
    persistCart(
      cart.filter((item) => item._id !== medicineId)
    )
  }

  const clearCart = () => {
    persistCart([])
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        cartTotal,
        storageWarning,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart must be used inside CartProvider')
  }

  return context
}
