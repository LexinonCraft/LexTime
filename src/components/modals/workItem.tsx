import { useMemo } from "react"
import { useModal } from "@ebay/nice-modal-react"
import { Check, X } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import DefaultTitleBarContent from "@/components/DefaultTitleBarContent"
import ModalView, { ConfirmationModal, simpleModalHandler } from "@/components/ModalView"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { useWorkItemActions } from "@/hooks/useWorkItems"
import TitleBarLayout from "@/layouts/TitleBarLayout"
import { workItemStatuses } from "@/lib/workItems"
import { statusTranslation } from "@/lib/workItems"
import { router } from "@/main"
import type { WorkItem, WorkItemStatus } from "@/types/domain"

function EditWorkItemModalInternal({ ...props }: { action: "create", parentId?: string, showAfterSave?: boolean } | { action: "edit", workItem: WorkItem }) {
  const { t } = useTranslation()
  const { createWorkItem, updateWorkItem } = useWorkItemActions()
  const { showToast } = useToast()

  const formDefaultValues = useMemo(() => {
    switch (props.action) {
    case "create":
      return {
        title: "",
        tags: "",
        status: "none",
        description: "",
      }
    case "edit": {
      const workItem = props.workItem
      return {
        title: workItem.title,
        tags: workItem.tags.join(", "),
        status: workItem.status !== null ? workItem.status : "none",
        description: workItem.description,
      }
    }
    }
  }, [props])

  const form = useForm({
    defaultValues: formDefaultValues,
  })
  const formErrors = form.formState.errors

  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)

  async function handleSave() {
    const formData = form.getValues()
    const tagsList = formData.tags.split(",").map(tag => tag.trim())
    const status = formData.status === "none" ? null : formData.status as WorkItemStatus

    switch (props.action) {
    case "create": {
      await close()
      const createdItem = await createWorkItem({
        title: formData.title,
        tags: tagsList,
        status: status,
        description: formData.description,
        parentId: props.parentId,
      })
      showToast(t($ => $.workItem.toast.created))
      if (props.showAfterSave) {
        await router.navigate({ to: "/items/$itemId", params: { itemId: createdItem.id }})
      }
      break
    }
    case "edit": {
      await close()
      await updateWorkItem(props.workItem.id, {
        title: formData.title,
        tags: tagsList,
        status: status,
        description: formData.description,
      })
      showToast(t($ => $.workItem.toast.updated))
      break
    }
    }
  }

  function modalTitleTranslation() {
    switch (props.action) {
    case "create":
      return t($ => $.workItem.editor.createModalTitle)
    case "edit":
      return t($ => $.workItem.editor.editModalTitle)
    }
  }

  return (
    <ModalView height="medium" show={visible}>
      <TitleBarLayout modal titleBarContent={<DefaultTitleBarContent title={modalTitleTranslation()} leftIcons={<>
        <Button variant="ghost" aria-label="Close" className="[&_svg]:size-6! text-primary" onClick={close}>
          <X />
        </Button>
      </>} rightIcons={<>
        <Button variant="ghost" aria-label="Settings" className="[&_svg]:size-6! text-primary" onClick={form.handleSubmit(handleSave)}>
          <Check />
        </Button>
      </>} />} >
        <div className="p-5">
          <form>
            <FieldGroup>
              <Field data-invalid={formErrors.title !== undefined}>
                <FieldLabel>{t($ => $.workItem.editor.workItemTitleLabel)}</FieldLabel>
                <Input placeholder="Doing homework" {...form.register("title", { required: true })} aria-invalid={formErrors.title !== undefined} />
                {formErrors.title?.type === "required" && <FieldError>{t($ => $.workItem.editor.workItemTitleRequired)}</FieldError>}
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

export function CreateWorkItemModal({ parentId, showAfterSave }: { parentId?: string, showAfterSave?: boolean }) {
  return <EditWorkItemModalInternal action="create" parentId={parentId} showAfterSave={showAfterSave} />
}

export function EditWorkItemModal({ workItem }: { workItem: WorkItem }) {
  return <EditWorkItemModalInternal action="edit" workItem={workItem} />
}

export function DeleteWorkItemConfirmationModal({ workItemId, handleGoBack, onDeleted }: { workItemId: string, handleGoBack: () => void, onDeleted: (workItemId: string) => void }) {
  const { showToast } = useToast()
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { deleteWorkItem } = useWorkItemActions()
  const { t } = useTranslation()

  async function handleDelete() {
    await close()
    handleGoBack()
    await deleteWorkItem(workItemId)
    onDeleted(workItemId)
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
