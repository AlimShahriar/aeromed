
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
    if (
      !medicine ||
      !medicine._id ||
      medicine.stockQuantity <= 0 ||
      medicine.price == null
    ) {
      return false
    }

    let added = false

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item._id === medicine._id
      )

      if (existing) {
        if (existing.quantity >= medicine.stockQuantity) {
          return currentCart
        }

        added = true

        return currentCart.map((item) =>
          item._id === medicine._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      added = true

      return [
        ...currentCart,
        {
          _id: medicine._id,
          name: medicine.name,
          genericName: medicine.genericName,
          strength: medicine.strength,
          dosageForm: medicine.dosageForm,
          price: medicine.price,
          stockQuantity: medicine.stockQuantity,
          quantity: 1,
        },
      ]
    })

    return added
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
