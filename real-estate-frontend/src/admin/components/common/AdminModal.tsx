import { useEffect, useId } from 'react'
import type { ReactNode } from 'react'

interface AdminModalProps {
    /** Tiêu đề modal. */
    title: string
    /** Nội dung chính. */
    children: ReactNode
    /** Đóng modal. */
    onClose: () => void
    /** Khu vực footer (nút lưu/hủy). */
    footer?: ReactNode
    /** Kích thước modal theo Bootstrap. */
    size?: 'sm' | 'lg' | 'xl'
    /** Không cho đóng khi đang gửi dữ liệu. */
    closeDisabled?: boolean
}

/** Map kích thước sang class của Bootstrap. */
const SIZE_CLASS: Record<NonNullable<AdminModalProps['size']>, string> = {
    sm: 'modal-sm',
    lg: 'modal-lg',
    xl: 'modal-xl',
}

/**
 * Modal dùng chung cho form thêm/sửa và xem chi tiết.
 *
 * Component tự xử lý:
 * - lớp phủ (backdrop)
 * - đóng bằng phím Escape
 * - thuộc tính accessibility cơ bản
 *
 * Cha quyết định việc render bằng điều kiện, ví dụ:
 *   {showForm && <AdminModal ... />}
 */
export default function AdminModal({
    title,
    children,
    onClose,
    footer,
    size = 'lg',
    closeDisabled = false,
}: AdminModalProps) {
    const titleId = useId()

    // Cho phép đóng modal bằng phím Escape, trừ khi đang gửi dữ liệu.
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && !closeDisabled) {
                onClose()
            }
        }

        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [onClose, closeDisabled])

    return (
        <>
            <div
                className="modal d-block"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
            >
                <div
                    className={`modal-dialog modal-dialog-centered ${SIZE_CLASS[size]}`}
                >
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2
                                id={titleId}
                                className="modal-title fs-5"
                            >
                                {title}
                            </h2>

                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Đóng"
                                onClick={onClose}
                                disabled={closeDisabled}
                            />
                        </div>

                        <div className="modal-body">{children}</div>

                        {footer && (
                            <div className="modal-footer">{footer}</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Lớp phủ giúp modal nổi bật và chặn thao tác phía sau. */}
            <div className="modal-backdrop show" />
        </>
    )
}
