import { useEffect,useMemo,useState } from 'react'
import NiceModal from '@ebay/nice-modal-react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CircleCheckBig, Ellipsis, FilePlus, Pencil, Plus, Settings, StepForward, Trash2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import DefaultTitleBarContent from '@/components/DefaultTitleBarContent'
import LoadingPage from '@/components/LoadingPage'
import { Button } from '@/components/ui/button'
import { CardAction, CardFooter } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { useToast } from '@/components/ui/toast'
import { ActivityCardBase, ActivityCardElapsedTime, ActivityControls } from '@/components/widgets/activity'
import { WorkItemCardBase } from '@/components/widgets/workItem'
import { useActivity, useActivityActions } from '@/hooks/useActivities'
import useActivityStatus from '@/hooks/useActivityStatus'
import useGreeting from '@/hooks/useGreeting'
import useOnScreen from '@/hooks/useOnScreen'
import { useWorkItem, useWorkItemActions } from '@/hooks/useWorkItems'
import TitleBarLayout from '@/layouts/TitleBarLayout'
import { db } from '@/lib/db'
import { CreateWorkItemModal, DeleteActivityConfirmationModal, DeleteWorkItemConfirmationModal, EditWorkItemModal } from '@/lib/modals'
import { cn } from '@/lib/utils'
import { type AncestorsData,getFirstAncestors } from '@/lib/workItems'
import { router } from '@/main'

export const Route = createFileRoute('/')({
  component: RouteComponent,
})

function RouteComponent() {
  const [runningActivities, setRunningActivities] = useState<string[] | null>(null) 
  useEffect(() => {
    async function fetchRunningActivities() {
      // TODO: Add field and index for faster querying of running activities
      const activities = (await db.activitySessions.filter(session => session.endAt === null).toArray()).map(session => session.activityId)
      setRunningActivities([...new Set(activities)])
    }
    fetchRunningActivities()
  }, [])

  const [rawRecentActivities, setRawRecentActivities] = useState<string[] | null>(null)
  useEffect(() => {
    async function fetchRecentActivities() {
      const activities = (await db.activities.orderBy('updatedAt').reverse().limit(8).toArray()).map(activity => activity.id)
      setRawRecentActivities(activities)
    }
    fetchRecentActivities()
  }, [])
  const recentActivities = useMemo(() => {
    if (!rawRecentActivities) return null
    if (!runningActivities) return rawRecentActivities
    return rawRecentActivities.filter(activityId => !runningActivities.includes(activityId))
  }, [rawRecentActivities, runningActivities])

  const [recentWorkItems, setRecentWorkItems] = useState<string[] | null>(null)
  useEffect(() => {
    async function fetchRecentWorkItems() {
      const workItems = (await db.workItems.orderBy('updatedAt').reverse().limit(8).toArray()).map(workItem => workItem.id)
      setRecentWorkItems(workItems)
    }
    fetchRecentWorkItems()
  }, [])

  const [titleOnScreen, titleOnScreenReady, titleRef] = useOnScreen()
  const greeting = useGreeting()
  const { t } = useTranslation()

  if (runningActivities === null || recentActivities === null || recentWorkItems === null) return <LoadingPage />

  return (
    <TitleBarLayout titleBarContent={
      <DefaultTitleBarContent title="Home" rightIcons={<Button variant="ghost" aria-label="Settings" className="[&_svg]:!size-6 text-primary">
        <Link to="/settings">
          <Settings />
        </Link>
      </Button>} />
    } hideable hide={titleOnScreen || !titleOnScreenReady}>
      <div className="p-3 h-full">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="text-3xl font-bold" ref={titleRef as React.Ref<HTMLHeadingElement>}>{greeting}</h1>
          <Button variant="ghost" aria-label="Settings" className="[&_svg]:!size-6 text-primary">
            <Link to="/settings">
              <Settings />
            </Link>
          </Button>
        </div>
        {runningActivities && runningActivities.length > 0 && (
          <>
            <h2 className="my-3 text-2xl font-bold">{t($ => $.home.runningActivities)}</h2>
            <div className="space-y-3">
              {runningActivities?.map((activityId) => (
                <ActivityCard
                  key={activityId}
                  activityId={activityId}
                  onDeleted={(activityId) => setRunningActivities(prev => prev ? prev.filter(id => id !== activityId) : [])}
                />
              ))}
            </div>
          </>
        )}
        {recentActivities && recentActivities.length > 0 && (
          <>
            <h2 className="my-3 text-2xl font-bold">{t($ => $.home.recentActivities)}</h2>
            <div className="space-y-3">
              {recentActivities?.map((activityId) => (
                <ActivityCard
                  key={activityId}
                  activityId={activityId}
                  onDeleted={(activityId) => setRawRecentActivities(prev => prev ? prev.filter(id => id !== activityId) : [])}
                />
              ))}
            </div>
          </>
        )}
        {recentWorkItems && recentWorkItems.length > 0 && (
          <>
            <h2 className="my-3 text-2xl font-bold">{t($ => $.home.recentWorkItems)}</h2>
            <div className="space-y-3">
              {recentWorkItems?.map((workItemId) => (
                <WorkItemCard
                  key={workItemId}
                  workItemId={workItemId}
                  onStartedActivity={(activityId) => setRunningActivities(prev => prev ? [...prev, activityId] : [activityId])}
                  onDeleted={(workItemId) => setRecentWorkItems(prev => prev ? prev.filter(id => id !== workItemId) : [])}
                />
              ))}
            </div>
          </>
        )}
        {runningActivities.length === 0 && recentActivities.length === 0 && recentWorkItems.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <X />
                </EmptyMedia>
                <EmptyTitle>{t($ => $.home.emptyTitle)}</EmptyTitle>
                <EmptyDescription>{t($ => $.home.emptyDescription)}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="default" className="flex items-center w-full h-12" onClick={() => NiceModal.show(CreateWorkItemModal)}>
                  <Plus className="text-white" />
                  <span>{t($ => $.home.createFirstWorkItem)}</span>
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        )}
      </div>
    </TitleBarLayout>
  )
}

function ActivityCard({ activityId, onDeleted }: { activityId: string, onDeleted: (activityId: string) => void }) {
  const { activityWithSessions, loading: activityLoading } = useActivity(activityId)
  const workItem = useWorkItem(activityWithSessions?.activity.workItemId)
  const activityState = useActivityStatus(activityId)
  const { t } = useTranslation()

  function handleDeleted() {
    onDeleted(activityId)
  }

  if (activityLoading || !activityWithSessions) return null

  return (
    <ActivityCardBase
      activity={activityWithSessions.activity}
      linkedItem={workItem.item}
      action={
        <CardAction className="z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost"><Ellipsis className="text-primary" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem variant="destructive" onClick={() => { NiceModal.show(DeleteActivityConfirmationModal, { activityId, onDeleted: handleDeleted }) }}>
                <Trash2 />
                {t($ => $.generic.delete)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      }
      description={<ActivityCardElapsedTime activity={activityWithSessions.activity} />}
      footer={
        <ActivityControls activity={activityWithSessions.activity} activityState={activityState} />
      }
      link
    />
  )
}

function WorkItemCard({ workItemId, onStartedActivity, onDeleted }: { workItemId: string, onStartedActivity: (activityId: string) => void, onDeleted: (workItemId: string) => void }) {
  const { item, loading } = useWorkItem(workItemId)
  const { updateWorkItem } = useWorkItemActions()
  const ancestorsData = useLiveQuery(() => {
    if (!item) return new Promise<AncestorsData>(resolve => resolve({ ancestors: [], truncated: false }))
    return getFirstAncestors(item, 2)
  }, [item])
  const { showToast } = useToast()
  const { t } = useTranslation()
  const { createActivity } = useActivityActions()

  if (!item || loading) return null

  async function handleMarkAsDone() {
    await updateWorkItem(workItemId, { status: "done" })
    showToast(t($ => $.workItem.toast.markedAsDone), { buttonLabel: t($ => $.generic.undo), onButtonClick: async () => {
      await updateWorkItem(workItemId, { status: "in_progress" })
      showToast(t($ => $.workItem.toast.updated))
    }, })
  }

  async function handleStartNewActivity() {
    const activity = await createActivity({ workItemId, startNow: true })
    showToast(t($ => $.home.toast.activityStarted), { buttonLabel: t($ => $.generic.view), onButtonClick: async () => {
      await router.navigate({ to: "/activities/$activityId", params: { activityId: activity.id }})
    } })
    onStartedActivity(activity.id)
  }

  function shouldShowCardFooter() {
    if (!item) return false
    return item.status === "in_progress"
  }

  function cardFooterContent() {
    if (!item) return null

    switch (item.status) {
    // TODO: maybe add footer for "todo" status as well
    case "in_progress":
      return (
        <CardFooter className="flex flex-row gap-2 items-stretch">
          <Button variant="default" className={cn(
            "flex-1 flex h-14 [&_svg]:size-6!"
          )} onClick={async () => {
            await handleMarkAsDone()
          }}>
            <CircleCheckBig />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className={cn(
                "flex-1 flex h-14 [&_svg]:size-6!"
              )}>
                <FilePlus />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={handleStartNewActivity}>
                <StepForward />
                {t($ => $.home.startNewActivity)}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => NiceModal.show(CreateWorkItemModal, { parentId: workItemId, showAfterSave: true })}>
                <Plus />
                {t($ => $.home.newSubItem)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardFooter>
      )
    default:
      return null
    }
  }

  return (
    <WorkItemCardBase
      workItem={item}
      ancestorsData={ancestorsData}
      action={
        <CardAction className="z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost">
                <Ellipsis className="text-primary" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => NiceModal.show(EditWorkItemModal, { workItem: item })}>
                <Pencil />
                {t($ => $.generic.edit)}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => NiceModal.show(DeleteWorkItemConfirmationModal, { workItemId: workItemId, handleGoBack: () => {}, onDeleted })}>
                <Trash2 />
                {t($ => $.generic.delete)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      }
      footer={
        shouldShowCardFooter() ? cardFooterContent() : null
      }
      link
    />
  )
}
