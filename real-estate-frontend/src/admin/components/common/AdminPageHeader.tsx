import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
    /** Tiêu đề trang quản trị. */
    title: string
    /** Mô tả ngắn bên dưới tiêu đề. */
    description?: string
    /** Nhãn của nút hành động chính, ví dụ "Thêm khách hàng". */
    actionLabel?: string
    /** Icon Bootstrap đứng trước nhãn nút. */
    actionIcon?: string
    /** Xử lý khi bấm nút hành động. */
    onAction?: () => void
    /** Vô hiệu hóa nút hành động khi đang tải dữ liệu. */
    actionDisabled?: boolean
    /** Nội dung bổ sung bên phải tiêu đề (badge, thông báo...). */
    extra?: ReactNode
}

/**
 * Header dùng chung cho các trang quản trị.
 * Giúp tiêu đề, mô tả và nút thêm mới có bố cục thống nhất.
 */
export default function AdminPageHeader({
    title,
    description,
    actionLabel,
    actionIcon = 'bi-plus-lg',
    onAction,
    actionDisabled = false,
    extra,
}: AdminPageHeaderProps) {
    return (
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <h1 className="h3 fw-bold mb-2">{title}</h1>

                {description && (
                    <p className="text-secondary mb-0">{description}</p>
                )}
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
                {extra}

                {actionLabel && onAction && (
                    <button
                        type="button"
                        className="btn btn-success"
                        onClick={onAction}
                        disabled={actionDisabled}
                    >
                        <i
                            className={`bi ${actionIcon} me-2`}
                            aria-hidden="true"
                        />
                        {actionLabel}
                    </button>
                )}
            </div>
        </div>
    )
}
