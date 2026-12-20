import { Link } from "@tanstack/react-router"
import { Pause, StepForward } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Hashtag, TagList } from "@/components/Tag"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/toast"
import { useActivityActions } from "@/hooks/useActivities"
import { type ActivityState } from "@/hooks/useActivityStatus"
import useElapsedTime from "@/hooks/useElapsedTime"
import { useNow } from "@/hooks/useNow"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import type { Activity, WorkItem } from "@/types/domain"

export function ActivityControls({ activity, activityState }: { activity: Activity, activityState?: ActivityState }) {
  const { startActivity, stopActivity } = useActivityActions()
  const { t } = useTranslation()
  const now = useNow()
  const { showToast } = useToast()

  return (
    <CardFooter className="flex flex-row gap-2 items-stretch">
      <Button variant="default" className={cn(
        "flex-1 flex h-14 [&_svg]:size-6!",
        activityState == "not_running" ? "text-green-800 bg-green-200" : "text-black bg-gray-200"
      )} disabled={activityState === "running"} onClick={async () => {
        await startActivity(activity.id, now)
        showToast(t($ => $.activity.toast.started))
      }}>
        <StepForward />
      </Button>
      <Button variant="secondary" className={cn(
        "flex-1 flex h-14 [&_svg]:size-6!",
        activityState == "running" ? "text-orange-800 bg-orange-200" : "text-black bg-gray-200"
      )} disabled={activityState !== "running"} onClick={async () => {
        await stopActivity(activity.id, now)
        showToast(t($ => $.activity.toast.stopped))
      }}>
        <Pause />
      </Button>
    </CardFooter>
  )
}

export function ActivityCardBase({ activity, linkedItem, titleRef, action, description, footer, link }: { activity: Activity, linkedItem?: WorkItem, titleRef?: React.Ref<HTMLElement | null>, action?: React.ReactNode, description: React.ReactNode, footer?: React.ReactNode, link?: boolean }) {
  return (
    <Card>
      <CardHeader className="relative">
        {link && (
          <Link
            to="/activities/$activityId"
            params={{ activityId: activity.id }}
            className="absolute inset-0 z-0"
          />
        )}
        <CardTitle><span ref={titleRef}>{activity.title || linkedItem?.title || "Untitled activity"}</span></CardTitle>
        <CardDescription>
          <TagList>
            {activity.tags.map(tag => <Hashtag key={tag} tag={tag} />)}
          </TagList>
          {description}
        </CardDescription>
        {action}
      </CardHeader>
      {footer}
    </Card>
  )
}

export function ActivityCardElapsedTime({ activity }: { activity: Activity }) {
  const elapsedTime = useElapsedTime(activity.id)
  const { t } = useTranslation()

  return (
    <>
      {elapsedTime !== null && t($ => $.generic.tracked, { time: formatDuration(elapsedTime) })}
    </>
  )
}
