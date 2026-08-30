"use client"

import React, { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  subscribeToCategories,
  toggleCategoryStatus,
  deleteCategory,
} from "@/lib/services/category-service"
import { Category, CategoryType } from "@/types/category"
import { CategoryFormDialog } from "@/components/categories/category-form-dialog"
import { toast } from "sonner"
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  Ban,
} from "lucide-react"

export default function CategoriesPage() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null)
  const [defaultCategoryType, setDefaultCategoryType] =
    useState<CategoryType>("expense")

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  )
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!user) return

    setLoading(true)
    const unsubscribe = subscribeToCategories(
      user.uid,
      (data) => {
        setCategories(data)
        setLoading(false)
      },
      (err) => {
        toast.error("Failed to load categories: " + err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [user])

  const filteredCategories = categories.filter((c) => {
    if (searchQuery.trim()) {
      return c.name.toLowerCase().includes(searchQuery.toLowerCase())
    }
    return true
  })

  const expenseCategories = filteredCategories.filter(
    (c) => c.type === "expense"
  )
  const incomeCategories = filteredCategories.filter((c) => c.type === "income")

  const handleOpenAdd = (type: CategoryType = "expense") => {
    setCategoryToEdit(null)
    setDefaultCategoryType(type)
    setFormOpen(true)
  }

  const handleEdit = (category: Category) => {
    setCategoryToEdit(category)
    setFormOpen(true)
  }

  const handleToggle = async (category: Category) => {
    if (!user) return
    try {
      const newStatus = !category.isActive
      await toggleCategoryStatus(user.uid, category.id, newStatus)
      toast.success(
        newStatus ? `"${category.name}" enabled` : `"${category.name}" disabled`
      )
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle status")
    }
  }

  const handleDeletePrompt = (category: Category) => {
    setCategoryToDelete(category)
    setDeleteOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!user || !categoryToDelete) return
    setDeleting(true)
    try {
      await deleteCategory(user.uid, categoryToDelete.id)
      toast.success(`"${categoryToDelete.name}" deleted`)
      setDeleteOpen(false)
      setCategoryToDelete(null)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete category")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <AppHeader
        title="Categories"
        action={
          <Button
            size="xs"
            onClick={() => handleOpenAdd("expense")}
            className="hidden sm:inline-flex"
          >
            <Plus data-icon="inline-start" />
            Add Category
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Quick Action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
            <p className="text-sm text-muted-foreground">
              Configure system defaults and custom transaction categories.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("expense")}
              className="text-rose-600 dark:text-rose-400"
            >
              <Plus data-icon="inline-start" />
              Add Expense Category
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("income")}
              className="text-emerald-600 dark:text-emerald-400"
            >
              <Plus data-icon="inline-start" />
              Add Income Category
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search categories..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Split Section: Expense & Income Categories */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Expense Categories Card */}
          <Card className="flex flex-col">
            <CardHeader className="border-b pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowUpRight className="size-4 text-rose-600" />
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Expense Categories
                    </CardTitle>
                    <CardDescription>
                      {expenseCategories.length} categories available
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleOpenAdd("expense")}
                >
                  <Plus data-icon="inline-start" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-3">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : expenseCategories.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No expense categories found.
                </p>
              ) : (
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {expenseCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between border border-border/40 p-2 transition-colors ${
                        !cat.isActive
                          ? "bg-muted/20 opacity-50"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="size-2 shrink-0 bg-rose-500" />
                        <span className="truncate text-xs font-medium">
                          {cat.name}
                        </span>
                        {cat.isDefault && (
                          <Badge
                            variant="outline"
                            className="h-3.5 px-1 py-0 text-[9px]"
                          >
                            Default
                          </Badge>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleToggle(cat)}
                          title={
                            cat.isActive
                              ? "Disable category"
                              : "Enable category"
                          }
                        >
                          {cat.isActive ? (
                            <CheckCircle2 className="size-3 text-emerald-600" />
                          ) : (
                            <Ban className="size-3 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleEdit(cat)}
                          title="Rename/Edit"
                        >
                          <Pencil className="size-3" />
                        </Button>
                        {!cat.isDefault && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDeletePrompt(cat)}
                            className="text-destructive hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Income Categories Card */}
          <Card className="flex flex-col">
            <CardHeader className="border-b pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowDownLeft className="size-4 text-emerald-600" />
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Income Categories
                    </CardTitle>
                    <CardDescription>
                      {incomeCategories.length} categories available
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleOpenAdd("income")}
                >
                  <Plus data-icon="inline-start" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-3">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : incomeCategories.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No income categories found.
                </p>
              ) : (
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {incomeCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between border border-border/40 p-2 transition-colors ${
                        !cat.isActive
                          ? "bg-muted/20 opacity-50"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="size-2 shrink-0 bg-emerald-500" />
                        <span className="truncate text-xs font-medium">
                          {cat.name}
                        </span>
                        {cat.isDefault && (
                          <Badge
                            variant="outline"
                            className="h-3.5 px-1 py-0 text-[9px]"
                          >
                            Default
                          </Badge>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleToggle(cat)}
                          title={
                            cat.isActive
                              ? "Disable category"
                              : "Enable category"
                          }
                        >
                          {cat.isActive ? (
                            <CheckCircle2 className="size-3 text-emerald-600" />
                          ) : (
                            <Ban className="size-3 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleEdit(cat)}
                          title="Rename/Edit"
                        >
                          <Pencil className="size-3" />
                        </Button>
                        {!cat.isDefault && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDeletePrompt(cat)}
                            className="text-destructive hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Form Dialog */}
      {user && (
        <>
          <CategoryFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            userId={user.uid}
            categoryToEdit={categoryToEdit}
            defaultType={defaultCategoryType}
          />

          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Category</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete category{" "}
                  <span className="font-semibold text-foreground">
                    "{categoryToDelete?.name}"
                  </span>
                  ? This will remove the custom category from your selection
                  list. Existing transactions using this category will retain
                  their history.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
                >
                  {deleting ? "Deleting..." : "Delete Category"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </>
  )
}
