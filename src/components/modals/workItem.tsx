import { useMemo } from "react"
import { useModal } from "@ebay/nice-modal-react"
import { Check, X } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import DefaultTitleBarContent from "@/components/DefaultTitleBarContent"
import ModalView, { ConfirmationModal, simpleModalHandler } from "@/components/ModalView"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { useWorkItemActions } from "@/hooks/useWorkItems"
import TitleBarLayout from "@/layouts/TitleBarLayout"
import { workItemStatuses } from "@/lib/workItems"
import { statusTranslation } from "@/lib/workItems"
import type { WorkItem, WorkItemStatus } from "@/types/domain"

type WorkItemFormData = {
  title: string
  tags: string[]
  status: WorkItemStatus | null
  description: string
}

function EditWorkItemModalInternal({ workItemFormData, action, handleSave }: { workItemFormData: WorkItemFormData, action: "create" | "edit", handleSave: (_: WorkItemFormData) => void }) {
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: {
      title: workItemFormData.title,
      tags: workItemFormData.tags.join(", "),
      status: workItemFormData.status ? (workItemFormData.status as string) : "none",
      description: workItemFormData.description,
    },
  })

  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)

  function handleSaveInternal() {
    const statusKey = form.getValues("status")
    handleSave({
      ...workItemFormData,
      title: form.getValues("title"),
      tags: form.getValues("tags").split(",").map(tag => tag.trim()),
      status: statusKey === "none" ? null : statusKey as WorkItemStatus,
      description: form.getValues("description"),
    })
  }

  function modalTitleTranslation() {
    switch (action) {
    case "create":
      return t($ => $.workItem.editor.createModalTitle)
    case "edit":
      return t($ => $.workItem.editor.editModalTitle)
    }
  }

  return (
    <ModalView height="medium" show={visible}>
      <TitleBarLayout titleBarContent={<DefaultTitleBarContent title={modalTitleTranslation()} leftIcons={<>
        <Button variant="ghost" aria-label="Close" className="[&_svg]:size-6! text-primary" onClick={close}>
          <X />
        </Button>
      </>} rightIcons={<>
        <Button variant="ghost" aria-label="Settings" className="[&_svg]:size-6! text-primary" onClick={handleSaveInternal}>
          <Check />
        </Button>
      </>} />} >
        <div className="p-5">
          <form>
            <FieldGroup>
              <Field>
                <FieldLabel>{t($ => $.workItem.editor.workItemTitleLabel)}</FieldLabel>
                <Input placeholder="Doing homework" {...form.register("title")} />
                <FieldDescription>{t($ => $.workItem.editor.workItemTitleDescription)}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel>{t($ => $.workItem.editor.tagsLabel)}</FieldLabel>
                <Input {...form.register("tags")} />
                <FieldDescription>{t($ => $.workItem.editor.tagsDescription)}</FieldDescription>
              </Field>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>{t($ => $.workItem.editor.statusLabel)}</FieldLabel>
                    <Select name={field.name} value={field.value as WorkItemStatus} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-100">
                        <SelectGroup>
                          <SelectLabel>
                            {t($ => $.workItem.editor.statusSelectLabel)}
                          </SelectLabel>
                          {[...workItemStatuses, null].map((status) => (
                            <SelectItem value={status ?? "none"} key={status ?? "none"}>
                              {status ? statusTranslation(status, t) : t($ => $.workItem.editor.statusSelectNone)}
                            </SelectItem>
                          ))} 
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldDescription>{t($ => $.workItem.editor.statusDescription)}</FieldDescription>
                  </Field>
                )}
              />
              <Field>
                <FieldLabel>{t($ => $.workItem.editor.workItemDescriptionLabel)}</FieldLabel>
                <Textarea placeholder={t($ => $.workItem.editor.workItemDescriptionPlaceholder)} {...form.register("description")} />
                <FieldDescription>{t($ => $.workItem.editor.workItemDescriptionDescription)}</FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </div>
      </TitleBarLayout>
    </ModalView>
  )
}

export function CreateWorkItemModal({ parentId }: { parentId?: string }) {
  const { createWorkItem } = useWorkItemActions()
  const { showToast } = useToast()
  const modal = useModal()
  const { close } = simpleModalHandler(modal)
  const { t } = useTranslation()

  function handleSave(workItemFormData: WorkItemFormData) {
    close()
    createWorkItem({
      title: workItemFormData.title,
      tags: workItemFormData.tags,
      status: workItemFormData.status,
      description: workItemFormData.description,
      parentId,
    })
    showToast(t($ => $.workItem.toast.created))
  }

  const initialWorkItemFormData: WorkItemFormData = useMemo(() => ({
    title: "",
    tags: [],
    status: "todo",
    description: "",
  }), [])

  return <EditWorkItemModalInternal workItemFormData={initialWorkItemFormData} action="create" handleSave={handleSave} />
}

export function EditWorkItemModal({ workItem }: { workItem: WorkItem }) {
  const { updateWorkItem } = useWorkItemActions()
  const { showToast } = useToast()
  const modal = useModal()
  const { close } = simpleModalHandler(modal)
  const { t } = useTranslation()

  function handleSave(workItemFormData: WorkItemFormData) {
    close()
    updateWorkItem(workItem.id, {
      title: workItemFormData.title,
      tags: workItemFormData.tags,
      status: workItemFormData.status,
      description: workItemFormData.description,
    })
    showToast(t($ => $.workItem.toast.updated))
  }

  const initialWorkItemFormData = useMemo(() => ({
    title: workItem.title,
    tags: workItem.tags,
    status: workItem.status,
    description: workItem.description,
  }), [workItem])

  return <EditWorkItemModalInternal workItemFormData={initialWorkItemFormData} action="edit" handleSave={handleSave} />
}

export function DeleteWorkItemConfirmationModal({ workItemId, handleGoBack }: { workItemId: string, handleGoBack: () => void }) {
  const { showToast } = useToast()
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { deleteWorkItem } = useWorkItemActions()
  const { t } = useTranslation()

  async function handleDelete() {
    await close()
    handleGoBack()
    await deleteWorkItem(workItemId)
    showToast(t($ => $.workItem.toast.deleted))
  }

  return (
    <ConfirmationModal
      prompt={t($ => $.workItem.modal.deleteQuestion)}
      subtext={t($ => $.generic.cannotBeUndone)}
      buttons={[
        {
          label: t($ => $.generic.delete), variant: "destructive", onClick: handleDelete
        },
        { label: t($ => $.generic.cancel), onClick: close }
      ]}
      show={visible}
    />
  )
}

export function WorkItemNotFoundModal() {
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { t } = useTranslation()

  return (
    <ConfirmationModal
      prompt={t($ => $.workItem.detailsView.notFound)}
      buttons={[
        { label: t($ => $.generic.ok), onClick: () => { modal.resolve(); close(); } }
      ]}
      show={visible}
    />
  )
}
