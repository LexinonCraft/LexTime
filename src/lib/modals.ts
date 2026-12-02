import NiceModal from "@ebay/nice-modal-react"

import { DeleteActivityConfirmationModal as _DeleteActivityConfirmationModal } from "@/components/modals/activity"
import { CreateWorkItemModal as _CreateWorkItemModal,DeleteWorkItemConfirmationModal as _DeleteWorkItemConfirmationModal,EditWorkItemModal as _EditWorkItemModal, WorkItemNotFoundModal as _WorkItemNotFoundModal } from "@/components/modals/workItem"

export const EditWorkItemModal = NiceModal.create(_EditWorkItemModal)
export const WorkItemNotFoundModal = NiceModal.create(_WorkItemNotFoundModal)
export const CreateWorkItemModal = NiceModal.create(_CreateWorkItemModal)

export const DeleteActivityConfirmationModal = NiceModal.create(_DeleteActivityConfirmationModal)
export const DeleteWorkItemConfirmationModal = NiceModal.create(_DeleteWorkItemConfirmationModal)
