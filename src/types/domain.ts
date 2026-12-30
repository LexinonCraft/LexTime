export type WorkItemStatus = "todo" | "in_progress" | "done"

export interface WorkItem {
  id: string
  title: string
  description: string
  status: WorkItemStatus | null
  tags: string[]
  parentId: string | null
  createdAt: number
  updatedAt: number
  archived: boolean
}

export interface Activity {
  id: string
  workItemId: string
  title: string
  tags: string[]
  createdAt: number
  updatedAt: number
  archived: boolean
}

export interface ActivitySession {
  id: string
  activityId: string
  startAt: number
  endAt: number | null
  running: number // 1 for running, 0 for stopped (we use number instead of boolean so we can create an index)
}

export interface AppSettings {
  id: "app"
  autoSeededAt: number | null
  updatedAt: number
  language: string
}

export interface SeedState {
  id: "seed"
  initializedAt: number
}
