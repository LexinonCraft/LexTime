import { useModal } from "@ebay/nice-modal-react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, simpleModalHandler } from "@/components/ModalView"
import { useToast } from "@/components/ui/toast"
import { useActivityActions } from "@/hooks/useActivities"

export function DeleteActivityConfirmationModal({ activityId }: { activityId: string }) {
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
