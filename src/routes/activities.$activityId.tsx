import { useEffect, useMemo, useRef, useState } from "react"
import NiceModal from "@ebay/nice-modal-react"
import { createFileRoute } from "@tanstack/react-router"
import { useLiveQuery } from "dexie-react-hooks"
import { Archive, ChevronLeft, CircleCheckBig, CircleEllipsis, Ellipsis, Pencil, Plus, Trash2, TriangleExclamationPoint } from "lucide-react"
import { useTranslation } from "react-i18next"

import DefaultTitleBarContent from "@/components/DefaultTitleBarContent"
import LoadingPage from "@/components/LoadingPage"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { useToast } from "@/components/ui/toast"
import { ActivityCardBase, ActivityControls } from "@/components/widgets/activity"
import { WorkItemCardBase } from "@/components/widgets/workItem"
import { archiveActivity, getSessionIntegrityViolations, unarchiveActivity } from "@/data/repositories/activitiesRepository"
import { type ActivityWithSessions, useActivity, useActivityActions } from "@/hooks/useActivities"
import useActivityStatus, { type ActivityState } from "@/hooks/useActivityStatus"
import useBack from "@/hooks/useBack"
import useElapsedTime from "@/hooks/useElapsedTime"
import { useNow } from "@/hooks/useNow"
import useOnScreen from "@/hooks/useOnScreen"
import { useWorkItemActions, useWorkItems } from "@/hooks/useWorkItems"
import TitleBarLayout from "@/layouts/TitleBarLayout"
import { ActivityNotFoundModal, DeleteActivityConfirmationModal, DeleteSessionsConfirmationModal, EditActivityModal, SessionEditorModal } from "@/lib/modals"
import { formatSessionDay, formatSessionEnd, formatSessionTime, groupSessionsByStartDay } from "@/lib/sessions"
import { formatDuration, formatRelativeTime } from "@/lib/time"
import { getFirstAncestors } from "@/lib/workItems"
import type { ActivitySession, WorkItem } from "@/types/domain"

export const Route = createFileRoute("/activities/$activityId")({
  component: RouteComponent,
})

function RouteComponent() {
  const { activityId } = Route.useParams()
  const { loading, activityWithSessions: activityRow } = useActivity(activityId)
  const items = useWorkItems()
  const { showToast } = useToast()

  const linkedItem = useMemo(() => {
    if (!activityRow) {
      return undefined
    }

    return items.find((item) => item.id === activityRow.activity.workItemId)
  }, [activityRow, items])

  const back = useBack(undefined)
  const { t } = useTranslation()
  const [titleVisible, titleMounted, titleRef] = useOnScreen()
  const activityState = useActivityStatus(activityId)
  const openedNotFoundModal = useRef<boolean>(false)

  useEffect(() => {
    if (!loading && !activityRow && !openedNotFoundModal.current) {
      NiceModal.show(ActivityNotFoundModal, { back })
      openedNotFoundModal.current = true
    }
  }, [loading, activityRow, openedNotFoundModal])

  if (!activityRow || !activityState) {
    return <LoadingPage />
  }

  async function handleArchiveActivity() {
    if (activityRow) {
      const { undo } = await archiveActivity(activityRow.activity.id)
      showToast(t($ => $.activity.toast.archived), { buttonLabel: t($ => $.generic.undo), onButtonClick: () => { undo(); showToast(t($ => $.activity.toast.unarchived)) } })
    }
  }

  async function handleUnarchiveActivity() {
    if (activityRow) {
      const { undo } = await unarchiveActivity(activityRow.activity.id)
      showToast(t($ => $.activity.toast.unarchived), { buttonLabel: t($ => $.generic.undo), onButtonClick: () => { undo(); showToast(t($ => $.activity.toast.archived)) } })
    }
  }

  return <TitleBarLayout titleBarContent={
    <DefaultTitleBarContent title={
      <span className={`line-clamp-1 transition-opacity duration-200 ${titleVisible || !titleMounted ? "opacity-0" : "opacity-100"}`}>{activityRow.activity.title || linkedItem?.title || "Untitled activity"}</span>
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
          {!activityRow.activity.archived && (
            <DropdownMenuItem onClick={handleArchiveActivity}>
              <Archive />
              {t($ => $.generic.archive)}
            </DropdownMenuItem>
          )}
          {activityRow.activity.archived && (
            <DropdownMenuItem onClick={handleUnarchiveActivity}>
              <Archive />
              {t($ => $.generic.unarchive)}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => NiceModal.show(DeleteActivityConfirmationModal, { activityId: activityRow.activity.id })}>
            <Trash2 />
            {t($ => $.generic.delete)}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    } />}>
    <div className="p-3 flex flex-col gap-3">
      <ElapsedTime activityRow={activityRow} />
      <ActivityHeader activityRow={activityRow} linkedItem={linkedItem} handleUnarchiveActivity={handleUnarchiveActivity} titleRef={titleRef} activityState={activityState} />
      {linkedItem && <LinkedItem linkedItem={linkedItem} />}
      <Sessions activityRow={activityRow} />
    </div>
  </TitleBarLayout>
}

function ElapsedTime({ activityRow }: { activityRow: ActivityWithSessions }) {
  const elapsedMs = useElapsedTime(activityRow.activity.id)
  return (
    <div className="flex items-center justify-center w-full h-50">
      {elapsedMs !== null && <span className="text-3xl">{formatDuration(elapsedMs, true)}</span>}
    </div>
  )
}

function ActivityHeader({ activityRow, linkedItem, handleUnarchiveActivity, titleRef, activityState }: { activityRow: ActivityWithSessions, linkedItem?: WorkItem, handleUnarchiveActivity: () => void, titleRef: React.Ref<HTMLElement | null>, activityState?: ActivityState }) {
  const { t } = useTranslation()
  const now = useNow()
  
  return (
    <ActivityCardBase
      activity={activityRow.activity}
      linkedItem={linkedItem}
      titleRef={titleRef}
      action={
        <CardAction>
          <Button variant="secondary" onClick={() => NiceModal.show(EditActivityModal, { activity: activityRow.activity })}><Pencil className="text-primary" /></Button>
        </CardAction>
      }
      description={t($ => $.generic.updatedAt, { time: formatRelativeTime(activityRow.activity.updatedAt, now, t) })}
      footer={activityRow.activity.archived ? (
        <CardFooter>
          <p>
            <span className="italic">{t($ => $.activity.detailsView.archivedNotice)}</span> (<a href="#" className="underline text-primary" onClick={handleUnarchiveActivity}>{t($ => $.generic.unarchive)}</a>)
          </p>
        </CardFooter>
      ) : (
        <ActivityControls activity={activityRow.activity} activityState={activityState} />
      )}
    />
  )
}

function LinkedItem({ linkedItem }: { linkedItem: WorkItem }) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { updateWorkItem } = useWorkItemActions()

  const ancestorsData = useLiveQuery(() => {
    return getFirstAncestors(linkedItem, 2)
  }, [linkedItem])

  async function handleMarkAsDone() {
    await updateWorkItem(linkedItem.id, { status: "done" })
    showToast(t($ => $.workItem.toast.markedAsDone), { buttonLabel: t($ => $.generic.undo), onButtonClick: async () => {
      await updateWorkItem(linkedItem.id, { status: "in_progress" })
      showToast(t($ => $.workItem.toast.updated))
    }, })
  }

  return (<>
    <h2 className="text-base font-semibold -mb-2.5">{t($ => $.activity.detailsView.relatedItemLabel)}</h2>
    <WorkItemCardBase
      workItem={linkedItem}
      ancestorsData={ancestorsData}
      footer={linkedItem.status == "in_progress" && (
        <CardFooter className="flex flex-row gap-2 items-stretch h-20">
          <Button variant="default" className="flex-1 flex h-full [&_svg]:size-6!" onClick={handleMarkAsDone}>
            <CircleCheckBig />
            <span>{t($ => $.workItem.card.markAsDone)}</span>
          </Button>
        </CardFooter>
      )}
      link
    />
  </>)
}

function Sessions({ activityRow }: { activityRow: ActivityWithSessions }) {
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>([])

  const { deleteActivitySessions } = useActivityActions()
  const { showToast } = useToast()

  const now = useNow()
  const { t } = useTranslation()

  const violatingSessionsIds = useLiveQuery(() => getSessionIntegrityViolations(activityRow.activity.id, now), [activityRow.activity.id], new Set())

  const sessionGroups = groupSessionsByStartDay(activityRow.sessions)

  const openSessionEditor = (session?: ActivitySession) => {
    NiceModal.show(SessionEditorModal, { activityId: activityRow.activity.id, session })
  }

  const toggleSelectionMode = () => {
    setSelectionMode((enabled) => !enabled)
    setSelectedSessionIds([])
  }

  const removeSessions = async (sessionIds: string[]) => {
    await new Promise<void>((resolve) => {
      NiceModal.show(DeleteSessionsConfirmationModal, { sessionIds, onConfirm: resolve })
    })

    setSelectedSessionIds([])
    setSelectionMode(false)
    await deleteActivitySessions(activityRow.activity.id, sessionIds)
    showToast(sessionIds.length === 1 ? t($ => $.activity.toast.sessionDeleted) : t($ => $.activity.toast.sessionsDeleted))
  }

  const toggleSessionSelection = (sessionId: string) => {
    setSelectedSessionIds((selected) => selected.includes(sessionId)
      ? selected.filter((id) => id !== sessionId)
      : [...selected, sessionId])
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{t($ => $.activity.detailsView.sessions)}</h2>
          <p className="text-sm text-muted-foreground">{t($ => $.activity.detailsView.sessionsRecorded, { count: activityRow.sessions.length })}</p>
        </div>
        <div className="flex items-center gap-2">
          {selectionMode && (
            <>
              <span className="text-sm text-muted-foreground">{t($ => $.activity.detailsView.sessionsSelected, { count: selectedSessionIds.length })}</span>
              <Button
                variant="destructive"
                size="icon"
                aria-label={t($ => $.activity.detailsView.deleteSelectedSessions)}
                title={t($ => $.activity.detailsView.deleteSelectedSessions)}
                disabled={selectedSessionIds.length === 0}
                onClick={() => void removeSessions(selectedSessionIds)}
              >
                <Trash2 />
              </Button>
            </>
          )}
          <Button variant="outline" onClick={toggleSelectionMode}>
            {selectionMode ? t($ => $.activity.detailsView.doneSelectSessions) : t($ => $.activity.detailsView.selectSessions)}
          </Button>
          <Button variant="default" onClick={() => openSessionEditor()}>
            <Plus />
            <span>{t($ => $.activity.detailsView.addSession)}</span>
          </Button>
        </div>
      </div>
      {violatingSessionsIds.size > 0 && (
        <Item variant="warning">
          <ItemMedia variant="image">
            <TriangleExclamationPoint />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{t($ => $.activity.detailsView.sessionIntegrityViolations)}</ItemTitle>
            <ItemDescription>{t($ => $.activity.detailsView.sessionIntegrityViolationsDescription)}</ItemDescription>
          </ItemContent>
        </Item>
      )}
      {sessionGroups.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t($ => $.activity.detailsView.noSessionsRecorded)}</p>
      ) : sessionGroups.map((group) => (
        <div key={group.dayKey} className="space-y-2">
          <h3 className="border-b pb-1 text-sm font-medium">{formatSessionDay(group.timestamp, now)}</h3>
          <div className="space-y-2">
            {group.sessions.map((session) => (
              <SessionCard
                session={session}
                selectionMode={selectionMode}
                selectedSessionIds={selectedSessionIds}
                toggleSessionSelection={toggleSessionSelection}
                openSessionEditor={openSessionEditor}
                removeSessions={removeSessions}
                warning={violatingSessionsIds.has(session.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

function SessionCard({ session, selectionMode, selectedSessionIds, toggleSessionSelection, openSessionEditor, removeSessions, warning }: {
  session: ActivitySession
  selectionMode: boolean
  selectedSessionIds: string[]
  toggleSessionSelection: (sessionId: string) => void
  openSessionEditor: (session: ActivitySession) => void
  removeSessions: (sessionIds: string[]) => void
  warning: boolean
}) {
  const now = useNow()
  const { t } = useTranslation()

  return (
    <Card key={session.id}>
      <CardHeader className="pb-2">
        <div className="flex min-w-0 items-center gap-2 pr-10">
          {selectionMode && (
            <input
              type="checkbox"
              aria-label="Select session"
              checked={selectedSessionIds.includes(session.id)}
              onChange={() => toggleSessionSelection(session.id)}
            />
          )}
          <CardTitle className="text-sm [&_svg]:!size-5 flex flex-row items-center gap-2">
            <span>Tracked session</span>
            {warning && <TriangleExclamationPoint className="text-amber-800" />}
          </CardTitle>
        </div>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="More session options" title="More session options">
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => openSessionEditor(session)}>
                <Pencil />
                {t($ => $.activity.detailsView.editSession)}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => void removeSessions([session.id])}>
                <Trash2 />
                {t($ => $.activity.detailsView.deleteSession)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-3">
        <SessionTime label={t($ => $.activity.detailsView.sessionStartShort)} value={formatSessionTime(session.startAt)} />
        <SessionTime
          label={t($ => $.activity.detailsView.sessionEndShort)}
          value={session.endAt === null
            ? t($ => $.activity.detailsView.sessionInProgress)
            : formatSessionEnd(session.startAt, session.endAt)}
        />
        <SessionTime
          label={t($ => $.activity.detailsView.sessionDuration)}
          value={formatDuration((session.endAt ?? now) - session.startAt)}
        />
      </CardContent>
    </Card>
  )
}

function SessionTime({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  )
}
