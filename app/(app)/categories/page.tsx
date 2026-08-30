"use client"

import React, { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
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
  Tags,
} from "lucide-react"

export default function CategoriesPage() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null)
  const [defaultCategoryType, setDefaultCategoryType] = useState<CategoryType>("expense")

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

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  )

  const expenseCategories = filteredCategories.filter((c) => c.type === "expense")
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

  const handleDelete = async (category: Category) => {
    if (!user) return
    try {
      await deleteCategory(user.uid, category.id)
      toast.success(`"${category.name}" deleted`)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete category")
    }
  }

  return (
    <>
      <AppHeader title="Categories" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Quick Action */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
            <p className="text-sm text-muted-foreground">
              Organize income and expenses with default and custom categories.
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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search categories..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Categories Dual Grid */}
        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
              </div>
            </Card>
            <Card className="p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
              </div>
            </Card>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Expense Categories */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    <ArrowUpRight className="size-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Expense Categories</CardTitle>
                    <CardDescription>
                      {expenseCategories.filter((c) => c.isActive).length} Active •{" "}
                      {expenseCategories.filter((c) => !c.isActive).length} Disabled
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => handleOpenAdd("expense")}
                >
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {expenseCategories.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    No expense categories match your search.
                  </p>
                ) : (
                  expenseCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between rounded-xl border p-2.5 transition-colors ${
                        !cat.isActive ? "bg-muted/40 opacity-60" : "bg-card"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-sm truncate">{cat.name}</span>
                        {!cat.isActive && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            Disabled
                          </Badge>
                        )}
                        {!cat.isDefault && (
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                            Custom
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title={cat.isActive ? "Disable category" : "Enable category"}
                          onClick={() => handleToggle(cat)}
                        >
                          {cat.isActive ? (
                            <CheckCircle2 className="size-3.5 text-emerald-600" />
                          ) : (
                            <Ban className="size-3.5 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title="Rename"
                          onClick={() => handleEdit(cat)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {!cat.isDefault && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            title="Delete"
                            onClick={() => handleDelete(cat)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Income Categories */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <ArrowDownLeft className="size-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Income Categories</CardTitle>
                    <CardDescription>
                      {incomeCategories.filter((c) => c.isActive).length} Active •{" "}
                      {incomeCategories.filter((c) => !c.isActive).length} Disabled
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => handleOpenAdd("income")}
                >
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {incomeCategories.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    No income categories match your search.
                  </p>
                ) : (
                  incomeCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between rounded-xl border p-2.5 transition-colors ${
                        !cat.isActive ? "bg-muted/40 opacity-60" : "bg-card"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-sm truncate">{cat.name}</span>
                        {!cat.isActive && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            Disabled
                          </Badge>
                        )}
                        {!cat.isDefault && (
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                            Custom
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title={cat.isActive ? "Disable category" : "Enable category"}
                          onClick={() => handleToggle(cat)}
                        >
                          {cat.isActive ? (
                            <CheckCircle2 className="size-3.5 text-emerald-600" />
                          ) : (
                            <Ban className="size-3.5 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title="Rename"
                          onClick={() => handleEdit(cat)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {!cat.isDefault && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            title="Delete"
                            onClick={() => handleDelete(cat)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Category Form Dialog */}
      {user && (
        <CategoryFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          userId={user.uid}
          categoryToEdit={categoryToEdit}
          defaultType={defaultCategoryType}
        />
      )}
    </>
  )
}
