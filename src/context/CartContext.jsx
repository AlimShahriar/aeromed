
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

const CartContext = createContext(null)

const CART_STORAGE_KEY = 'aeromedCart'

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY)
      return savedCart ? JSON.parse(savedCart) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  }, [cart])

  const addToCart = (medicine) => {
    const medicineId = medicine?._id || medicine?.id
    const price = Number(medicine?.price)
    const stockQuantity = Number(medicine?.stockQuantity)

    if (
      !medicineId ||
      medicine?.price == null ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(stockQuantity) ||
      stockQuantity <= 0
    ) {
      return false
    }

    const currentExisting = cart.find((item) => item._id === medicineId)

    if (currentExisting && currentExisting.quantity >= stockQuantity) {
      return false
    }

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item._id === medicineId
      )

      if (existing) {
        if (existing.quantity >= stockQuantity) {
          return currentCart
        }

        return currentCart.map((item) =>
          item._id === medicineId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [
        ...currentCart,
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
    })

    return true
  }

  const updateQuantity = (medicineId, quantity) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item._id === medicineId
            ? {
                ...item,
                quantity: Math.min(
                  Math.max(1, Number(quantity) || 1),
                  item.stockQuantity
                ),
              }
            : item
        )
    )
  }

  const removeFromCart = (medicineId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item._id !== medicineId)
    )
  }

  const clearCart = () => {
    setCart([])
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
