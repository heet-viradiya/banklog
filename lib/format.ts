export function formatCurrency(
  amount: number,
  currency: string = "INR",
  locale: string = "en-IN"
): string {
  const symbol = currency === "INR" || currency === "₹" ? "₹" : currency
  
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency === "₹" ? "INR" : currency,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${symbol}${amount.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(timestamp))
}
