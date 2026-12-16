import prisma from '../config/prisma.js'

// Keep the existing frontend response format compatible.
function formatMedicine(medicine) {
  if (!medicine) return null

  return {
    ...medicine,
    _id: medicine.id,
    price: medicine.price === null ? null : Number(medicine.price),
    sourceMrp: medicine.sourceMrp === null
      ? null
      : Number(medicine.sourceMrp),
  }
}

// Public medicine catalogue
export async function searchMedicines(
  query = '',
  category = '',
  limit = 20,
  offset = 0
) {
  const where = {
    isActive: true,
  }

  if (query) {
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { genericName: { contains: query, mode: 'insensitive' } },
      { manufacturer: { contains: query, mode: 'insensitive' } },
      { strength: { contains: query, mode: 'insensitive' } },
      { dosageForm: { contains: query, mode: 'insensitive' } },
      { category: { contains: query, mode: 'insensitive' } },
    ]
  }

  if (category && category !== 'All') {
    where.category = category
  }

  const [medicines, total] = await Promise.all([
    prisma.medicine.findMany({
      where,
      orderBy: [
        { name: 'asc' },
        { manufacturer: 'asc' },
        { id: 'asc' },
      ],
      skip: offset,
      take: limit,
    }),

    prisma.medicine.count({ where }),
  ])

  return {
    medicines: medicines.map(formatMedicine),
    total,
    limit,
    offset,
  }
}

export async function listMedicineCategories(prismaClient = prisma) {
  const rows = await prismaClient.medicine.findMany({
    where: { isActive: true },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  })

  return rows
    .map(({ category }) => category)
    .filter((category) => typeof category === 'string' && category.trim())
}

export async function findPublicMedicineById(id, prismaClient = prisma) {
  const medicine = await prismaClient.medicine.findFirst({
    where: { id, isActive: true },
  })
  return formatMedicine(medicine)
}

// Admin: retrieve all medicines, including inactive ones
export async function getInventory(
  query = '',
  limit = 20,
  offset = 0,
  status = 'all'
) {
  const where = {}

  if (status === 'active') where.isActive = true
  if (status === 'inactive') where.isActive = false
  if (status === 'out-of-stock') where.stockQuantity = 0

  if (query) {
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { genericName: { contains: query, mode: 'insensitive' } },
      { manufacturer: { contains: query, mode: 'insensitive' } },
      { strength: { contains: query, mode: 'insensitive' } },
    ]
  }

  const [medicines, total] = await Promise.all([
    prisma.medicine.findMany({
      where,
      orderBy: [
        { name: 'asc' },
        { manufacturer: 'asc' },
        { id: 'asc' },
      ],
      skip: offset,
      take: limit,
    }),

    prisma.medicine.count({ where }),
  ])

  return {
    medicines: medicines.map(formatMedicine),
    total,
    limit,
    offset,
  }
}

// Admin: update inventory fields
export async function updateInventory(medicineId, updates) {
  try {
    const medicine = await prisma.medicine.update({
      where: { id: medicineId },
      data: updates,
    })

    return formatMedicine(medicine)
  } catch (error) {
    if (error.code === 'P2025') {
      return null
    }

    throw error
  }
}

export async function createMedicineRecord(medicineData) {
  const medicine = await prisma.medicine.create({
    data: {
      ...medicineData,
      source: 'admin',
    },
  })
  return formatMedicine(medicine)
}

export async function updateMedicineRecord(medicineId, updates) {
  try {
    const medicine = await prisma.medicine.update({
      where: { id: medicineId },
      data: updates,
    })
    return formatMedicine(medicine)
  } catch (error) {
    if (error.code === 'P2025') return null
    throw error
  }
}
