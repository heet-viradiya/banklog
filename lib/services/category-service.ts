import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  writeBatch,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import {
  Category,
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
  INITIAL_EXPENSE_CATEGORIES,
  INITIAL_INCOME_CATEGORIES,
} from "@/types/category"

function getCategoriesRef(userId: string) {
  return collection(db, "users", userId, "categories")
}

function sanitizeFirestoreData<T extends Record<string, any>>(
  obj: T
): Record<string, any> {
  const clean: Record<string, any> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value
    }
  }
  return clean
}

export async function initializeDefaultCategoriesIfEmpty(
  userId: string
): Promise<void> {
  const q = query(getCategoriesRef(userId))
  const snapshot = await getDocs(q)
  if (!snapshot.empty) return

  const batch = writeBatch(db)
  const now = Date.now()

  INITIAL_EXPENSE_CATEGORIES.forEach((name) => {
    const docRef = doc(getCategoriesRef(userId))
    batch.set(docRef, {
      name,
      type: "expense",
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })
  })

  INITIAL_INCOME_CATEGORIES.forEach((name) => {
    const docRef = doc(getCategoriesRef(userId))
    batch.set(docRef, {
      name,
      type: "income",
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })
  })

  await batch.commit()
}

export function subscribeToCategories(
  userId: string,
  onData: (categories: Category[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(getCategoriesRef(userId), orderBy("createdAt", "asc"))
  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        // Auto-initialize if empty
        await initializeDefaultCategoriesIfEmpty(userId)
        return
      }

      const list: Category[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          userId,
          name: data.name ?? "",
          type: (data.type as CategoryType) ?? "expense",
          isDefault: data.isDefault === true,
          isActive: data.isActive !== false,
          createdAt: Number(data.createdAt) || Date.now(),
          updatedAt: Number(data.updatedAt) || Date.now(),
        }
      })
      onData(list)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

export async function createCategory(
  userId: string,
  input: CreateCategoryInput
): Promise<string> {
  const now = Date.now()
  const payload = sanitizeFirestoreData({
    name: input.name.trim(),
    type: input.type,
    isDefault: false,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  })

  const docRef = await addDoc(getCategoriesRef(userId), payload)
  return docRef.id
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: UpdateCategoryInput
): Promise<void> {
  const docRef = doc(db, "users", userId, "categories", categoryId)
  const payload = sanitizeFirestoreData({
    ...(input.name ? { name: input.name.trim() } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    updatedAt: Date.now(),
  })
  await updateDoc(docRef, payload)
}

export async function toggleCategoryStatus(
  userId: string,
  categoryId: string,
  isActive: boolean
): Promise<void> {
  const docRef = doc(db, "users", userId, "categories", categoryId)
  await updateDoc(docRef, {
    isActive,
    updatedAt: Date.now(),
  })
}

export async function deleteCategory(
  userId: string,
  categoryId: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "categories", categoryId)
  await deleteDoc(docRef)
}
