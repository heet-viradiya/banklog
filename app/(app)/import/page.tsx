import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Upload, FileSpreadsheet } from "lucide-react"

export default function ImportPage() {
  return (
    <>
      <AppHeader title="Import" />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <h2 className="text-lg font-semibold">Import Data</h2>
          <p className="text-sm text-muted-foreground">
            Import transactions from CSV or Excel files.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <Upload className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">CSV Import</CardTitle>
                <CardDescription>
                  Import from comma-separated files
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <FileSpreadsheet className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">Excel Import</CardTitle>
                <CardDescription>
                  Import from .xlsx spreadsheets
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </>
  )
}
