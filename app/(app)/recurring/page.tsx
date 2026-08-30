import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default function RecurringPage() {
  return (
    <>
      <AppHeader title="Recurring Transactions" />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Recurring Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Set up automatic repeating transactions like salary, rent, or
              subscriptions.
            </p>
          </div>
          <Button disabled>
            <Plus data-icon="inline-start" />
            Add Recurring
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Scheduled Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No recurring transactions set up yet.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
