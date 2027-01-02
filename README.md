# BankLog

A personal money tracker for several bank accounts: what came in, what went out, and where it went.

**[Open the app](https://banklog.vercel.app)**

## What it does

- **Accounts.** Keep a balance for each bank account and correct it when needed.
- **Transactions.** Record income, spending and transfers between accounts, and change or delete many at once.
- **Categories.** Group spending your own way.
- **Recurring entries.** Set up payments and income that repeat.
- **Reports.** See charts of income and spending.
- **Import and export.** Bring in CSV or Excel files. Export to CSV, Excel, PDF or JSON.

## Built with

Next.js 16, React 19, TypeScript, Firebase Authentication, Cloud Firestore, Tailwind CSS 4, shadcn/ui, Recharts, SheetJS and jsPDF.

## Run it on your computer

You need Node.js, pnpm and your own Firebase project with Firestore and email and Google sign-in turned on.

1. Install the packages:

   ```bash
   pnpm install
   ```

2. Create a file named `.env.local`:

   ```bash
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   ```

3. Start the app:

   ```bash
   pnpm dev
   ```

Firestore security rules are not part of this repository. Before using real data, add rules that let each person read and change only their own records.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the app at http://localhost:3000 |
| `pnpm build` | Makes the production build |
| `pnpm start` | Runs the production build |
| `pnpm lint` | Checks the code style |
| `pnpm typecheck` | Checks the types |

Built by [Heet Viradiya](https://heet-viradiya.vercel.app).
