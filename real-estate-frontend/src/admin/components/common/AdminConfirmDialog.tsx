import AdminModal from './AdminModal'

interface AdminConfirmDialogProps {
    /** Tiêu đề hộp thoại. */
    title: string
    /** Nội dung cảnh báo. */
    message: string
    /** Nhãn nút xác nhận. */
    confirmLabel?: string
    /** Nhãn nút hủy. */
    cancelLabel?: string
    /** Đang xử lý thao tác (khóa nút). */
    processing?: boolean
    /** Xác nhận thao tác. */
    onConfirm: () => void
    /** Đóng hộp thoại. */
    onCancel: () => void
}

/**
 * Hộp thoại xác nhận dùng chung, thay cho window.confirm.
 * Thường dùng trước khi xóa dữ liệu.
 */
export default function AdminConfirmDialog({
    title,
    message,
    confirmLabel = 'Xóa',
    cancelLabel = 'Hủy',
    processing = false,
    onConfirm,
    onCancel,
}: AdminConfirmDialogProps) {
    return (
        <AdminModal
            title={title}
            size="sm"
            onClose={onCancel}
            closeDisabled={processing}
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        {cancelLabel}
                    </button>

                    <button
                        type="button"
                        className="btn btn-danger"
                        onClick={onConfirm}
                        disabled={processing}
                    >
                        {processing && (
                            <span
                                className="spinner-border spinner-border-sm me-2"
                                aria-hidden="true"
                            />
                        )}
                        {confirmLabel}
                    </button>
                </>
            }
        >
            <p className="mb-0">{message}</p>
        </AdminModal>
    )
}
