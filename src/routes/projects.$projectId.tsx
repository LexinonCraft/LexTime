import { useEffect, useMemo, useRef, useState } from "react"
import NiceModal from "@ebay/nice-modal-react"
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router"
import { useLiveQuery } from "dexie-react-hooks"
import { Archive, ChevronLeft, CircleCheckBig, CircleEllipsis, Ellipsis, ListChecks, Pause, Pencil, Plus, Save, StepForward } from "lucide-react"
import { Trash2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import DefaultTitleBarContent from "@/components/DefaultTitleBarContent"
import LoadingPage from "@/components/LoadingPage"
import { Hashtag, StatusTag, TagList } from "@/components/Tag"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem,DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/toast"
import { createActivity, listActivitiesForWorkItem } from "@/data/repositories/activitiesRepository"
import { archiveWorkItem, listSubItems, unarchiveWorkItem, updateWorkItem } from "@/data/repositories/workItemsRepository"
import { useActivityActions } from "@/hooks/useActivities"
import useActivityStatus from "@/hooks/useActivityStatus"
import useBack from "@/hooks/useBack"
import useElapsedTime from "@/hooks/useElapsedTime"
import { useNow } from "@/hooks/useNow"
import useOnScreen from "@/hooks/useOnScreen"
import { useWorkItem } from "@/hooks/useWorkItems"
import TitleBarLayout from "@/layouts/TitleBarLayout"
import { CreateWorkItemModal, DeleteActivityConfirmationModal, DeleteWorkItemConfirmationModal, EditWorkItemModal, WorkItemNotFoundModal } from "@/lib/modals"
import { formatDuration } from "@/lib/time"
import { cn } from "@/lib/utils"
import { getFirstAncestors, statusTranslation } from "@/lib/workItems"
import { statusBackgroundColor,statusTextColor } from "@/lib/workItems"
import type { Activity, WorkItem } from "@/types/domain"

export const Route = createFileRoute("/projects/$projectId")({
  component: RouteComponent,
  remountDeps: ({ params }) => ({ projectId: params.projectId }),
  validateSearch: (search: { tab?: string } & SearchSchemaInput) => ({ tab: search?.tab })
})

function RouteComponent() {
  const { projectId } = Route.useParams()
  const { tab } = Route.useSearch()
  const { loading, item: workItem } = useWorkItem(projectId)
  const [titleVisible, titleMounted, titleRef] = useOnScreen()

  const back = useBack("/projects")
  const navigate = Route.useNavigate()

  const { t } = useTranslation()
  const { showToast } = useToast()
  
  const openedNotFoundModal = useRef<boolean>(false)

  const [ancestorsData, setAncestorsData] = useState<{ ancestors: WorkItem[], truncated: boolean } | null>(null)
  useEffect(() => {
    async function fetchAncestors() {
      if (!workItem) {
        return
      }
      const result = await getFirstAncestors(workItem, 2)
      setAncestorsData(result)
    }
    fetchAncestors()
  }, [workItem])

  async function showNotFoundModal() {
    await NiceModal.show(WorkItemNotFoundModal)
    back()
  }

  useEffect(() => {
    if (!loading && !workItem && !openedNotFoundModal.current) {
      openedNotFoundModal.current = true
      showNotFoundModal()
    }
  }, [loading, workItem, openedNotFoundModal])

  if (!workItem || !ancestorsData) {
    return <LoadingPage />
  }

  async function handleArchiveWorkItem() {
    if (workItem) {
      const { undo } = await archiveWorkItem(workItem.id)
      showToast(t($ => $.workItem.toast.archived), { buttonLabel: t($ => $.generic.undo), onButtonClick: () => { undo(); showToast(t($ => $.workItem.toast.unarchived)) } })
    }
  }
  
  async function handleUnarchiveWorkItem() {
    if (workItem) {
      const { undo } = await unarchiveWorkItem(workItem.id)
      showToast(t($ => $.workItem.toast.unarchived), { buttonLabel: t($ => $.generic.undo), onButtonClick: () => { undo(); showToast(t($ => $.workItem.toast.archived)) } })
    }
  }

  return (
    <TitleBarLayout titleBarContent={
      <DefaultTitleBarContent title={
        <span className={`line-clamp-1 transition-opacity duration-200 ${titleVisible || !titleMounted ? "opacity-0" : "opacity-100"}`}>{workItem.title}</span>
      } leftIcons={
        <Button variant="ghost" aria-label="Back" className="[&_svg]:!size-6 text-primary" onClick={back}>
          <ChevronLeft />
        </Button>
      } rightIcons={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="[&_svg]:!size-6 text-primary">
              <CircleEllipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {workItem.archived ? (
              <DropdownMenuItem onClick={handleUnarchiveWorkItem}>
                <Archive />
                {t($ => $.generic.unarchive)}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={handleArchiveWorkItem}>
                <Archive />
                {t($ => $.generic.archive)}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onClick={() => NiceModal.show(DeleteWorkItemConfirmationModal, { workItemId: workItem.id, handleGoBack: back })}>
              <Trash2 />
              {t($ => $.generic.delete)}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      } />
    }>
      <div className="p-3 flex flex-col gap-3 h-full">
        <WorkItemHeader workItem={workItem} titleRef={titleRef} ancestorsData={ancestorsData} handleUnarchiveWorkItem={handleUnarchiveWorkItem} />
        <Tabs defaultValue={tab ?? "activities"} onValueChange={value => navigate({ search: { tab: value }, replace: true })}>
          <TabsList variant="line" className="w-full">
            <TabsTrigger value="activities">{t($ => $.workItem.detailsView.activitiesLabel)}</TabsTrigger>
            <TabsTrigger value="subItems">{t($ => $.workItem.detailsView.subItemsLabel)}</TabsTrigger>
          </TabsList>
          <TabsContent value="subItems">
            <SubItems workItem={workItem} />
          </TabsContent>
          <TabsContent value="activities">
            <Activities workItem={workItem} />
          </TabsContent>
        </Tabs>
      </div>
    </TitleBarLayout>
  )
}

function WorkItemHeader({ workItem, titleRef, ancestorsData, handleUnarchiveWorkItem }: { workItem: WorkItem, titleRef: React.Ref<HTMLElement | null>, ancestorsData: { ancestors: WorkItem[], truncated: boolean }, handleUnarchiveWorkItem: () => Promise<void> }) {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const descriptionLines = useMemo(() => {
    return workItem.description?.split(/\r?\n/) || []
  }, [workItem.description])

  async function handleTransitionFromTodo() {
    await updateWorkItem(workItem.id, { status: "in_progress" })
    await createActivity({ workItemId: workItem.id, startNow: true })
    showToast(t($ => $.workItem.toast.transitionFromTodo))
  }

  async function handleMarkAsDone() {
    await updateWorkItem(workItem.id, { status: "done" })
    showToast(t($ => $.workItem.toast.markedAsDone))
  }

  function shouldShowCardFooter() {
    return workItem.status === "todo" || workItem.status === "in_progress" || workItem.archived
  }

  function cardFooterContent() {
    if (workItem.archived) {
      return (
        <p><span className="italic">{t($ => $.workItem.detailsView.archived)}</span> (<a href="#" className="underline text-primary" onClick={handleUnarchiveWorkItem}>{t($ => $.generic.unarchive)}</a>)</p>
      )
    }

    switch (workItem.status) {
    case "todo":
      return (
        <div className="flex flex-col gap-2 w-full">
          <Button variant="default" className="text-green-800 bg-green-200 w-full flex h-12 [&_svg]:size-6!" onClick={handleTransitionFromTodo}>
            <StepForward />
            <span>{t($ => $.workItem.detailsView.transitionFromTodoButton)}</span>
          </Button>
          <p className="text-muted-foreground">
            {t($ => $.generic.thisWill)}
            <ul className="list-disc list-inside">
              <li>{t($ => $.workItem.detailsView.transitionFromTodoNewState)}</li>
              <li>{t($ => $.workItem.detailsView.transitionFromTodoStartActivity)}</li>
            </ul>
          </p>
        </div>
      )
    case "in_progress":
      return (
        <Button variant="default" className="flex-1 flex h-12 [&_svg]:size-6!" onClick={handleMarkAsDone}>
          <CircleCheckBig />
          <span>{t($ => $.workItem.card.markAsDone)}</span>
        </Button>
      )
    case "done":
      return null
    default:
      return null
    }
  }

  return (
    <section className="space-y-3">
      <Card>
        <CardHeader>
          {ancestorsData.ancestors.length > 0 && (
            <CardDescription>
              {ancestorsData.truncated && <span>... / </span>}
              {ancestorsData.ancestors.toReversed().map((ancestor) => (
                <span key={ancestor.id}>
                  <Link to="/projects/$projectId" params={{ projectId: ancestor.id }} className="underline">{ancestor.title}</Link>
                  {" / "}
                </span>
              ))}
            </CardDescription>
          )}
          <CardTitle ref={titleRef as React.RefObject<HTMLDivElement>}>{workItem?.title}</CardTitle>
          <TagList>
            {workItem.status && (
              <StatusTag
                status={statusTranslation(workItem.status, t)}
                textColor={statusTextColor(workItem.status)}
                backgroundColor={statusBackgroundColor(workItem.status)}
              />
            )}
            {workItem.tags?.map((tag) => (
              <Hashtag tag={tag} key={tag} />
            ))}
          </TagList>
          <CardAction>
            <Button variant="secondary" onClick={() => NiceModal.show(EditWorkItemModal, { workItem })}><Pencil className="text-primary" /></Button>
          </CardAction>
        </CardHeader>
        {workItem.description && (
          <CardContent>
            {descriptionLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </CardContent>
        )}
        {shouldShowCardFooter() && (
          <CardFooter>
            {cardFooterContent()}
          </CardFooter>
        )}
      </Card>
    </section>
  )
}

 
function SubItems({ workItem }: { workItem: WorkItem }) {
  const { t } = useTranslation()
  const subItems = useLiveQuery(async () => {
    return await listSubItems(workItem.id)
  }, [workItem.id], null)

  function addSubItem() {
    NiceModal.show(CreateWorkItemModal, { parentId: workItem.id })
  }

  return (
    <section className="space-y-3 h-full">
      {subItems?.length == 0 ? (
        <div className="flex flex-col items-center justify-center h-full">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListChecks />
              </EmptyMedia>
              <EmptyTitle>{t($ => $.workItem.detailsView.subItemsLabel)}</EmptyTitle>
              <EmptyDescription>{t($ => $.workItem.detailsView.noSubItems)}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="default" className="flex items-center w-full h-12" onClick={addSubItem}>
                <Plus className="text-white" />
                <span>{t($ => $.workItem.detailsView.addSubItem)}</span>
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (<>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{t($ => $.workItem.detailsView.subItemsLabel)}</h2>
          <Button variant="default" size="sm" className="flex items-center" onClick={addSubItem}>
            <Plus className="text-white" />
            <span>{t($ => $.generic.add)}</span>
          </Button>
        </div>
        {subItems === null ? (
          <div className="flex justify-center items-center w-full">
            <Spinner />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {subItems.map((subItem) => (
              <SubItemCard key={subItem.id} subItem={subItem} />
            ))}
          </div>
        )}
      </>)}
    </section>
  )
}

function SubItemCard({ subItem }: { subItem: WorkItem }) {
  const { t } = useTranslation()

  return (
    <Card size="sm" className="relative">
      <Link to="/projects/$projectId" params={{ projectId: subItem.id }} className="absolute inset-0 z-0" />
      <CardHeader>
        <CardTitle>{subItem.title}</CardTitle>
        <TagList>
          {subItem.status && (
            <StatusTag
              status={statusTranslation(subItem.status, t)}
              textColor={statusTextColor(subItem.status)}
              backgroundColor={statusBackgroundColor(subItem.status)}
            />
          )}
          {subItem.tags?.map((tag) => (
            <Hashtag tag={tag} key={tag} />
          ))}
        </TagList>
        <CardAction className="z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost">
                <Ellipsis className="text-primary" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => NiceModal.show(EditWorkItemModal, { workItem: subItem })}>
                <Pencil />
                {t($ => $.generic.edit)}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => NiceModal.show(DeleteWorkItemConfirmationModal, { workItemId: subItem.id, handleGoBack: () => {} })}>
                <Trash2 />
                {t($ => $.generic.delete)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      {subItem.description && (
        <CardContent>
          <p className="line-clamp-2">{subItem.description}</p>
        </CardContent>
      )}
    </Card>
  )
}

function Activities({ workItem }: { workItem: WorkItem }) {
  const { t } = useTranslation()

  const activities = useLiveQuery(async () => {
    return await listActivitiesForWorkItem(workItem.id)
  }, [workItem.id], null)

  const [newActivityMode, setNewActivityMode] = useState(false)
  const showNewActivityCard = newActivityMode || (activities?.length === 0)

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t($ => $.workItem.detailsView.activitiesLabel)}</h2>
        {!showNewActivityCard && (
          <Button variant="default" size="sm" className="flex items-center" onClick={() => setNewActivityMode(true)}>
            <Plus className="text-white" />
            <span>{t($ => $.generic.add)}</span>
          </Button>
        )}
      </div>
      {showNewActivityCard && <NewActivityCard workItem={workItem} first={activities?.length === 0} onActivityCreated={() => setNewActivityMode(false)} />}
      {activities === null ? (
        <div className="flex justify-center items-center w-full">
          <Spinner />
        </div>
      ) : (
        activities.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} />
        ))
      )
      }
    </section>
  )
}

function NewActivityCard({ workItem, first, onActivityCreated }: { workItem: WorkItem, first: boolean, onActivityCreated: () => void }) {
  const { t } = useTranslation()

  const newActivityForm = useForm({
    defaultValues: {
      title: "",
      tags: ""
    },
  })

  async function handleCreateActivity(startInstantly: boolean) {
    const { title, tags } = newActivityForm.getValues()
    newActivityForm.reset()
    await createActivity({
      workItemId: workItem.id,
      title,
      tags: tags.split(",").map(tag => tag.trim()),
      startNow: startInstantly
    })
    onActivityCreated()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t($ => first ? $.workItem.detailsView.newActivityFirst : $.workItem.detailsView.newActivity)}</CardTitle>
      </CardHeader>
      <CardContent>
        <form>
          <FieldGroup>
            <Field>
              <Input placeholder={t($ => $.activity.editor.activityTitleLabel)} {...newActivityForm.register("title")} />
            </Field>
            <Field>
              <Input placeholder={t($ => $.activity.editor.tagsLabel)} {...newActivityForm.register("tags")} />
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        <Button variant="default" className="text-green-800 bg-green-200 w-full flex h-12 [&_svg]:size-6!" onClick={() => handleCreateActivity(true)}>
          <StepForward />
          <span>{t($ => $.workItem.detailsView.createAndStartActivity)}</span>
        </Button>
        <Button variant="secondary" className="text-orange-800 bg-orange-200 w-full flex h-12 [&_svg]:size-6!" onClick={() => handleCreateActivity(false)}>
          <Save />
          <span>{t($ => $.workItem.detailsView.createPausedActivity)}</span>
        </Button>
      </CardFooter>
    </Card>
  )
}

function ActivityCard({ activity }: { activity: Activity }) {
  const { startActivity, stopActivity } = useActivityActions()
  const { t } = useTranslation()
  const { showToast } = useToast()
  const now = useNow()
  const activityState = useActivityStatus(activity.id)
  const elapsedTime = useElapsedTime(activity.id)

  return (
    <Card>
      <CardHeader className="relative">
        <Link
          to="/activities/$activityId"
          params={{ activityId: activity.id }}
          className="absolute inset-0 z-0"
        />
        <CardTitle>{activity.title.length > 0 ? activity.title : t($ => $.workItem.detailsView.untitledActivity)}</CardTitle>
        <CardDescription>
          <TagList>
            {activity.tags.map(tag => <Hashtag key={tag} tag={tag} />)}
          </TagList>
          {elapsedTime !== null && t($ => $.generic.tracked, { time: formatDuration(elapsedTime) })}
        </CardDescription>
        <CardAction className="z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost"><Ellipsis className="text-primary" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem variant="destructive" onClick={() => { NiceModal.show(DeleteActivityConfirmationModal, { activityId: activity.id }) }}>
                <Trash2 />
                {t($ => $.generic.delete)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardFooter className="flex flex-row gap-2 items-stretch">
        {activity.archived ? (
          <p className="italic">
            {t($ => $.activity.detailsView.archivedNotice)}
          </p>
        ) : (<>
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
        </>)}
      </CardFooter>
    </Card>
  )
}
