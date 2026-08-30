"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createCategory, updateCategory } from "@/lib/services/category-service"
import { Category, CategoryType } from "@/types/category"
import { toast } from "sonner"
import { ArrowDownLeft, ArrowUpRight } from "lucide-react"

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  categoryToEdit?: Category | null
  defaultType?: CategoryType
  onSuccess?: () => void
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  userId,
  categoryToEdit,
  defaultType = "expense",
  onSuccess,
}: CategoryFormDialogProps) {
  const isEditing = Boolean(categoryToEdit)

  const [name, setName] = useState("")
  const [type, setType] = useState<CategoryType>(defaultType)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (categoryToEdit) {
      setName(categoryToEdit.name)
      setType(categoryToEdit.type)
    } else {
      setName("")
      setType(defaultType)
    }
  }, [categoryToEdit, defaultType, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Please enter a category name")
      return
    }

    setSubmitting(true)
    try {
      if (isEditing && categoryToEdit) {
        await updateCategory(userId, categoryToEdit.id, {
          name: name.trim(),
        })
        toast.success("Category updated successfully")
      } else {
        await createCategory(userId, {
          name: name.trim(),
          type,
        })
        toast.success("Category created successfully")
      }

      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to save category")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Category" : "New Category"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Rename this category."
              : "Create a custom category for classifying your transactions."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {!isEditing && (
            <div className="flex flex-col gap-2">
              <Label>Category Type</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType("expense")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                    type === "expense"
                      ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20"
                      : "border-border hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <ArrowUpRight className="size-4" />
                  <span>Expense</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType("income")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                    type === "income"
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/20"
                      : "border-border hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <ArrowDownLeft className="size-4" />
                  <span>Income</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="category-name">Category Name</Label>
            <Input
              id="category-name"
              placeholder={type === "expense" ? "e.g. Subscriptions" : "e.g. Dividend"}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
