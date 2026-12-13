import NiceModal from "@ebay/nice-modal-react"

import { ActivityNotFoundModal as _ActivityNotFoundModal,DeleteActivityConfirmationModal as _DeleteActivityConfirmationModal,DeleteSessionsConfirmationModal as _DeleteSessionsConfirmationModal,EditActivityModal as _EditActivityModal, SessionEditorModal as _SessionEditorModal } from "@/components/modals/activity"
import { CreateWorkItemModal as _CreateWorkItemModal,DeleteWorkItemConfirmationModal as _DeleteWorkItemConfirmationModal,EditWorkItemModal as _EditWorkItemModal, WorkItemNotFoundModal as _WorkItemNotFoundModal } from "@/components/modals/workItem"

export const EditWorkItemModal = NiceModal.create(_EditWorkItemModal)
export const WorkItemNotFoundModal = NiceModal.create(_WorkItemNotFoundModal)
export const CreateWorkItemModal = NiceModal.create(_CreateWorkItemModal)
export const DeleteWorkItemConfirmationModal = NiceModal.create(_DeleteWorkItemConfirmationModal)

export const EditActivityModal = NiceModal.create(_EditActivityModal)
export const DeleteActivityConfirmationModal = NiceModal.create(_DeleteActivityConfirmationModal)
export const SessionEditorModal = NiceModal.create(_SessionEditorModal)
export const DeleteSessionsConfirmationModal = NiceModal.create(_DeleteSessionsConfirmationModal)
export const ActivityNotFoundModal = NiceModal.create(_ActivityNotFoundModal)

