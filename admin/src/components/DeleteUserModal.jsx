import { AlertTriangle, X } from "lucide-react";

function DeleteUserModal({
    user,
    onCancel,
    onConfirm,
}) {
    if (!user) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
            onClick={onCancel}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-crown-surface border border-crown-line rounded-lg"
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-crown-line">
                    <h2 className="text-lg font-semibold text-white">
                        Delete User
                    </h2>

                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex items-center justify-center w-9 h-9 rounded-md text-gray-400 hover:text-white hover:bg-crown-raised transition"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="px-5 sm:px-6 py-6">
                    <div className="flex items-start gap-4">
                        <div className="flex items-center justify-center w-11 h-11 rounded-full bg-red-500/10 shrink-0">
                            <AlertTriangle
                                size={22}
                                className="text-red-400"
                            />
                        </div>

                        <div>
                            <h3 className="text-base font-medium text-white">
                                Delete this user?
                            </h3>

                            <p className="text-sm text-gray-400 mt-2 leading-6">
                                Are you sure you want to delete{" "}
                                <span className="text-white font-medium">
                                    "{user.name}"
                                </span>
                                ? This action cannot be undone.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-5 sm:px-6 py-4 border-t border-crown-line">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-md border border-crown-line text-gray-300 hover:bg-crown-raised hover:text-white text-sm font-medium transition"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition"
                    >
                        Delete User
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeleteUserModal;