import { useCallback, useEffect, useState } from "react"
import { useModal } from "@ebay/nice-modal-react"
import { useLiveQuery } from "dexie-react-hooks"
import { Check, CircleX, TriangleExclamationPoint,X } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import DefaultTitleBarContent from "@/components/DefaultTitleBarContent"
import ModalView, { ConfirmationModal, simpleModalHandler } from "@/components/ModalView"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { useToast } from "@/components/ui/toast"
import { checkSessionIntegrity } from "@/data/repositories/activitiesRepository"
import { useActivityActions } from "@/hooks/useActivities"
import { useNow } from "@/hooks/useNow"
import TitleBarLayout from "@/layouts/TitleBarLayout"
import { toDateTimeLocalValue } from "@/lib/time"
import type { Activity, ActivitySession } from "@/types/domain"

export function EditActivityModal({ activity }: { activity: Activity }) {
  const { updateActivity } = useActivityActions()
  const { showToast } = useToast()
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: {
      title: activity.title,
      tags: activity.tags.join(", "),
    },
  })

  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)

  function handleSave() {
    close();
    updateActivity(activity.id, {
      title: form.getValues("title"),
      tags: form.getValues("tags").split(",").map(tag => tag.trim()),
    })
    showToast(t($ => $.activity.toast.updated))
  }

  return (
    <ModalView height="medium" show={visible}>
      <TitleBarLayout modal titleBarContent={<DefaultTitleBarContent title={t($ => $.activity.editor.modalTitle)} leftIcons={<>
        <Button variant="ghost" aria-label="Close" className="[&_svg]:size-6! text-primary" onClick={close}>
          <X />
        </Button>
      </>} rightIcons={<>
        <Button variant="ghost" aria-label="Settings" className="[&_svg]:size-6! text-primary" onClick={handleSave}>
          <Check />
        </Button>
      </>} />} >
        <div className="p-5">
          <form>
            <FieldGroup>
              <Field>
                <FieldLabel>{t($ => $.activity.editor.activityTitleLabel)}</FieldLabel>
                <Input placeholder="Doing homework" {...form.register("title")} />
                <FieldDescription>{t($ => $.activity.editor.activityTitleDescription)}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel>{t($ => $.activity.editor.tagsLabel)}</FieldLabel>
                <Input {...form.register("tags")} />
                <FieldDescription>{t($ => $.activity.editor.tagsDescription)}</FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </div>
      </TitleBarLayout>
    </ModalView>
  )
}

export function DeleteActivityConfirmationModal({ activityId, onDeleted }: { activityId: string, onDeleted?: (activityId: string) => void }) {
  const { showToast } = useToast()
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { deleteActivity } = useActivityActions()
  const { t } = useTranslation()

  async function handleDelete() {
    // await router.navigate({ to: "/" })
    await deleteActivity(activityId)
    await close()
    showToast(t($ => $.activity.toast.deleted))
    onDeleted?.(activityId)
  }

  return (
    <ConfirmationModal
      prompt={t($ => $.activity.modal.deleteQuestion)}
      subtext={t($ => $.generic.cannotBeUndone)}
      buttons={[
        {
          label: t($ => $.generic.delete), variant: "destructive", onClick: handleDelete
        },
        { label: t($ => $.generic.cancel), onClick: () => close() }
      ]}
      show={visible}
    />
  )
}

export function SessionEditorModal({ activityId, session }: { activityId: string, session?: ActivitySession }) {
  const { addActivitySession, updateActivitySession } = useActivityActions()
  const { showToast } = useToast()
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const form = useForm({
    defaultValues: {
      startAt: toDateTimeLocalValue(session?.startAt ?? Date.now() - 60 * 60 * 1000),
      endAt: session
        ? session.endAt === null ? "" : toDateTimeLocalValue(session.endAt)
        : toDateTimeLocalValue(Date.now()),
    }
  })

  const saveSession = useCallback(async () => {
    const startTimestamp = new Date(form.getValues("startAt")).getTime()
    const endTimestamp = form.getValues("endAt") ? new Date(form.getValues("endAt")).getTime() : null

    try {
      close()
      if (session) {
        await updateActivitySession(activityId, session.id, { startAt: startTimestamp, endAt: endTimestamp })
        showToast("Session updated")
      } else {
        await addActivitySession(activityId, { startAt: startTimestamp, endAt: endTimestamp })
        showToast("Session added")
      }
    } catch {
      showToast("Unable to save session")
    }
  }, [form, session, activityId, addActivitySession, updateActivitySession, showToast, close])

  const startAt = form.watch("startAt")
  const endAt = form.watch("endAt")

  const now = useNow()
  const { t } = useTranslation()
  const liveSessionIntegrity = useLiveQuery(() => checkSessionIntegrity({ sessionId: session && session.id, activityId: activityId, startAt: new Date(startAt).getTime(), endAt: endAt ? new Date(endAt).getTime() : undefined }, now), [session, startAt, endAt])
  const [sessionIntegrity, setSessionIntegrity] = useState(liveSessionIntegrity)
  useEffect(() => {
    if (modal.visible) {
      setSessionIntegrity(liveSessionIntegrity)
    }
  }, [liveSessionIntegrity, modal.visible])

  return (
    <ModalView
      height="medium"
      show={visible}
    >
      <TitleBarLayout modal titleBarContent={<DefaultTitleBarContent title={session ? t($ => $.activity.detailsView.editSession) : t($ => $.activity.detailsView.newSession)} leftIcons={
        <Button variant="ghost" aria-label="Close" className="[&_svg]:size-6! text-primary" onClick={close}>
          <X />
        </Button>
      } rightIcons={
        <Button variant="ghost" aria-label="Save" className="[&_svg]:size-6! text-primary" onClick={saveSession}>
          <Check />
        </Button>
      } />}>
        <div className="p-5 flex flex-col gap-2">
          <form id="activity-session-form" onSubmit={(e) => { e.preventDefault(); saveSession(); }}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="session-start">{t($ => $.activity.detailsView.sessionStart)}</FieldLabel>
                <Input id="session-start" type="datetime-local" required {...form.register("startAt")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="session-end">{t($ => $.activity.detailsView.sessionEnd)}</FieldLabel>
                <InputGroup>
                  <InputGroupInput id="session-end" type="datetime-local" {...form.register("endAt")} />
                  <InputGroupButton onClick={() => form.setValue("endAt", "")}>
                    <CircleX className={endAt !== "" ? "text-primary" : "text-muted-foreground"} />
                  </InputGroupButton>
                </InputGroup>
                <FieldDescription>{t($ => $.activity.detailsView.sessionEndDescription)}</FieldDescription>
              </Field>
            </FieldGroup>
          </form>
          {sessionIntegrity?.overlappingSession && (
            <Item variant="warning">
              <ItemMedia variant="image">
                <TriangleExclamationPoint />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{t($ => $.activity.detailsView.overlappingSessions)}</ItemTitle>
                <ItemDescription>{sessionIntegrity.overlappingSession.end ? t($ => $.activity.detailsView.overlappingSessionsDescription, { start: new Date(sessionIntegrity.overlappingSession.start).toLocaleString(), end: new Date(sessionIntegrity.overlappingSession.end).toLocaleString() }) : t($ => $.activity.detailsView.overlappingSessionsDescriptionRunning, { start: new Date(sessionIntegrity.overlappingSession.start).toLocaleString() })}</ItemDescription>
              </ItemContent>
            </Item>
          )}
          {sessionIntegrity?.startEndOrder && sessionIntegrity.startEndOrder !== "valid" && (
            <Item variant="warning">
              <ItemMedia variant="image">
                <TriangleExclamationPoint />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{t($ => $.activity.detailsView.invalidSessionTiming)}</ItemTitle>
                <ItemDescription>
                  {sessionIntegrity.startEndOrder === "end_before_start" && t($ => $.activity.detailsView.endBeforeStart)}
                  {sessionIntegrity.startEndOrder === "now_before_start" && t($ => $.activity.detailsView.nowBeforeStart)}
                </ItemDescription>
              </ItemContent>
            </Item>
          )}
        </div>
      </TitleBarLayout>
    </ModalView>
  )
}

export function DeleteSessionsConfirmationModal({ sessionIds, onConfirm }: { sessionIds: string[], onConfirm: () => void }) {
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)

  return (
    <ConfirmationModal
      prompt={`Are you sure you want to delete ${sessionIds.length == 1 ? "this session" : `${sessionIds.length} sessions`}?`}
      buttons={[
        {
          label: "Delete", variant: "destructive", onClick: () => {
            close()
            onConfirm()
          }
        },
        { label: "Cancel", onClick: () => close() }
      ]}
      show={visible}
    />
  )
}

export function ActivityNotFoundModal({ back }: { back: () => void }) {
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { t } = useTranslation()

  return (
    <ConfirmationModal
      prompt={t($ => $.activity.detailsView.notFound)}
      buttons={[
        { label: t($ => $.generic.ok), onClick: () => { close(); back(); } }
      ]}
      show={visible}
    />
  )
}
