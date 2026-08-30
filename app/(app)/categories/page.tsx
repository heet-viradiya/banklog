import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const defaultExpenseCategories = [
  "Food",
  "Groceries",
  "Shopping",
  "Transport",
  "Fuel",
  "Bills",
  "Rent",
  "Education",
  "Healthcare",
  "Entertainment",
  "Travel",
  "Personal",
  "Other",
]

const defaultIncomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Interest",
  "Gift",
  "Other",
]

export default function CategoriesPage() {
  return (
    <>
      <AppHeader title="Categories" />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <h2 className="text-lg font-semibold">Categories</h2>
          <p className="text-sm text-muted-foreground">
            Manage your income and expense categories.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Expense Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {defaultExpenseCategories.map((cat) => (
                  <Badge key={cat} variant="secondary">
                    {cat}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Income Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {defaultIncomeCategories.map((cat) => (
                  <Badge key={cat} variant="secondary">
                    {cat}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
