import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { FileText, FileSpreadsheet, FileJson, FileDown } from "lucide-react"

export default function ExportPage() {
  return (
    <>
      <AppHeader title="Export" />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <h2 className="text-lg font-semibold">Export Data</h2>
          <p className="text-sm text-muted-foreground">
            Download your financial data in various formats.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <FileText className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">CSV</CardTitle>
                <CardDescription>Spreadsheet-friendly</CardDescription>
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <FileSpreadsheet className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">Excel</CardTitle>
                <CardDescription>.xlsx format</CardDescription>
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <FileJson className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">JSON</CardTitle>
                <CardDescription>Machine-readable</CardDescription>
              </div>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex items-center justify-center rounded-lg bg-muted size-10">
                <FileDown className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">PDF</CardTitle>
                <CardDescription>Summary report</CardDescription>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </>
  )
}
