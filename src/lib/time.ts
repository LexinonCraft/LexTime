import type { TFunction } from "i18next"

export function formatDuration(ms: number, full: boolean = false): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return full ? `${hours}h ${minutes}m ${seconds}s` : `${hours}h ${minutes}m`
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`
  }

  return `${seconds}s`
}

export function formatRelativeTime(timestamp: number, now = Date.now(), t: TFunction): string {
  const diffMs = Math.max(0, now - timestamp)
  const diffMin = Math.floor(diffMs / 60000)

  if (diffMin < 1) return t($ => $.generic.justNow)
  if (diffMin < 60) return t($ => $.generic.minutesAgo, { time: diffMin })

  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return t($ => $.generic.hoursAgo, { time: diffHours })

  const diffDays = Math.floor(diffHours / 24)
  return t($ => $.generic.daysAgo, { time: diffDays })
}

export function getLocalDayKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function toDateTimeLocalValue(timestamp: number): string {
  const date = new Date(timestamp)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
