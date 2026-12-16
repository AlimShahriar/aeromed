import prisma from '../config/prisma.js'

function formatCartItem(item) {
  const medicine = item.medicine
  return {
    _id: medicine.id,
    name: medicine.name,
    genericName: medicine.genericName,
    strength: medicine.strength,
    dosageForm: medicine.dosageForm,
    price: medicine.price == null ? null : Number(medicine.price),
    stockQuantity: medicine.stockQuantity,
    quantity: item.quantity,
  }
}

async function readCart(userId) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: { medicine: true },
    orderBy: { createdAt: 'asc' },
  })

  return items
    .filter((item) => item.medicine.isActive && item.medicine.stockQuantity > 0)
    .map((item) => formatCartItem({
      ...item,
      quantity: Math.min(item.quantity, item.medicine.stockQuantity),
    }))
}

async function normalizeRequestedItems(items) {
  if (!Array.isArray(items)) {
    throw Object.assign(new Error('Cart items must be an array.'), { status: 400 })
  }

  const requested = new Map()
  for (const item of items) {
    const medicineId = item?.medicineId || item?._id
    const quantity = Number(item?.quantity)
    if (typeof medicineId !== 'string' || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw Object.assign(new Error('Cart contains an invalid medicine or quantity.'), { status: 400 })
    }
    requested.set(medicineId, (requested.get(medicineId) || 0) + quantity)
  }

  const medicines = await prisma.medicine.findMany({
    where: {
      id: { in: [...requested.keys()] },
      isActive: true,
    },
  })

  const medicineById = new Map(medicines.map((medicine) => [medicine.id, medicine]))
  return [...requested.entries()].flatMap(([medicineId, quantity]) => {
    const medicine = medicineById.get(medicineId)
    if (!medicine || medicine.stockQuantity < 1) return []
    return [{
      medicineId,
      quantity: Math.min(quantity, medicine.stockQuantity),
    }]
  })
}

export async function getCart(req, res) {
  return res.json({ cart: await readCart(req.user.id) })
}

export async function replaceCart(req, res) {
  try {
    const items = await normalizeRequestedItems(req.body?.items)
    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { userId: req.user.id } }),
      ...items.map((item) => prisma.cartItem.create({
        data: { userId: req.user.id, medicineId: item.medicineId, quantity: item.quantity },
      })),
    ])
    return res.json({ cart: await readCart(req.user.id) })
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message })
    throw error
  }
}

export async function mergeCart(req, res) {
  try {
    const requested = await normalizeRequestedItems(req.body?.items)
    const existing = await prisma.cartItem.findMany({
      where: { userId: req.user.id },
      include: { medicine: true },
    })
    const existingById = new Map(existing.map((item) => [item.medicineId, item]))

    const merged = requested.map((item) => {
      const medicine = existingById.get(item.medicineId)?.medicine
      const stockQuantity = medicine?.stockQuantity
      const existingQuantity = existingById.get(item.medicineId)?.quantity || 0
      return {
        ...item,
        quantity: Math.min(
          existingQuantity + item.quantity,
          Number.isSafeInteger(stockQuantity) ? stockQuantity : item.quantity
        ),
      }
    })

    if (merged.length > 0) {
      await prisma.$transaction(merged.map((item) =>
        prisma.cartItem.upsert({
          where: {
            userId_medicineId: {
              userId: req.user.id,
              medicineId: item.medicineId,
            },
          },
          create: { userId: req.user.id, medicineId: item.medicineId, quantity: item.quantity },
          update: { quantity: { set: item.quantity } },
        })
      ))
    }

    return res.json({ cart: await readCart(req.user.id) })
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message })
    throw error
  }
}

export async function updateCartItem(req, res) {
  const quantity = Number(req.body?.quantity)
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    return res.status(400).json({ message: 'Quantity must be a positive integer.' })
  }

  const medicine = await prisma.medicine.findUnique({
    where: { id: req.params.medicineId },
  })
  if (!medicine || !medicine.isActive || medicine.stockQuantity < 1) {
    await prisma.cartItem.deleteMany({
      where: { userId: req.user.id, medicineId: req.params.medicineId },
    })
    return res.json({ cart: await readCart(req.user.id) })
  }

  await prisma.cartItem.upsert({
    where: {
      userId_medicineId: {
        userId: req.user.id,
        medicineId: medicine.id,
      },
    },
    create: {
      userId: req.user.id,
      medicineId: medicine.id,
      quantity: Math.min(quantity, medicine.stockQuantity),
    },
    update: { quantity: Math.min(quantity, medicine.stockQuantity) },
  })
  return res.json({ cart: await readCart(req.user.id) })
}

export async function removeCartItem(req, res) {
  await prisma.cartItem.deleteMany({
    where: { userId: req.user.id, medicineId: req.params.medicineId },
  })
  return res.json({ cart: await readCart(req.user.id) })
}
