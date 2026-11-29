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
import { statusTranslationKey } from "@/lib/workItems"
import type { WorkItem, WorkItemStatus } from "@/types/domain"

export function EditWorkItemModal({ workItem }: { workItem: WorkItem }) {
  const { updateWorkItem } = useWorkItemActions()
  const { showToast } = useToast()
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: {
      title: workItem.title,
      tags: workItem.tags.join(", "),
      status: workItem.status ? (workItem.status as string) : "none",
      description: workItem.description,
    },
  })

  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)

  function handleSave() {
    close()
    const statusKey = form.getValues("status")
    updateWorkItem(workItem.id, {
      title: form.getValues("title"),
      tags: form.getValues("tags").split(",").map(tag => tag.trim()),
      status: statusKey === "none" ? null : statusKey as WorkItemStatus,
      description: form.getValues("description"),
    })
    showToast(t("workItem.toast.updated"))
  }

  return (
    <ModalView height="medium" show={visible}>
      <TitleBarLayout titleBarContent={<DefaultTitleBarContent title={t("workItem.editor.modalTitle")} leftIcons={<>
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
                <FieldLabel>{t("workItem.editor.workItemTitleLabel")}</FieldLabel>
                <Input placeholder="Doing homework" {...form.register("title")} />
                <FieldDescription>{t("workItem.editor.workItemTitleDescription")}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel>{t("workItem.editor.tagsLabel")}</FieldLabel>
                <Input {...form.register("tags")} />
                <FieldDescription>{t("workItem.editor.tagsDescription")}</FieldDescription>
              </Field>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>{t("workItem.editor.statusLabel")}</FieldLabel>
                    <Select name={field.name} value={field.value as WorkItemStatus} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-100">
                        <SelectGroup>
                          <SelectLabel>
                            {t("workItem.editor.statusSelectLabel")}
                          </SelectLabel>
                          {[...workItemStatuses, null].map((status) => (
                            <SelectItem value={status ?? "none"} key={status ?? "none"}>
                              {t(status ? statusTranslationKey(status) : "workItem.editor.statusSelectNone")}
                            </SelectItem>
                          ))} 
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldDescription>{t("workItem.editor.statusDescription")}</FieldDescription>
                  </Field>
                )}
              />
              <Field>
                <FieldLabel>{t("workItem.editor.workItemDescriptionLabel")}</FieldLabel>
                <Textarea placeholder={t("workItem.editor.workItemDescriptionPlaceholder")} {...form.register("description")} />
                <FieldDescription>{t("workItem.editor.workItemDescriptionDescription")}</FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </div>
      </TitleBarLayout>
    </ModalView>
  )
}

export function WorkItemNotFoundModal() {
  const modal = useModal()
  const { visible, close } = simpleModalHandler(modal)
  const { t } = useTranslation()

  return (
    <ConfirmationModal
      prompt={t("workItem.detailsView.notFound")}
      buttons={[
        { label: t("generic.ok"), onClick: () => { modal.resolve(); close(); } }
      ]}
      show={visible}
    />
  )
}
