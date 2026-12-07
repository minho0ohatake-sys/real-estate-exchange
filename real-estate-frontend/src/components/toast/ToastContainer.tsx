import { useToast } from './useToast'
import type { ToastType } from './toastContext'

/**
 * Màu nền theo loại thông báo (Bootstrap 5).
 */
const TOAST_BACKGROUND: Record<ToastType, string> = {
    success: 'text-bg-success',
    error: 'text-bg-danger',
    info: 'text-bg-info',
    warning: 'text-bg-warning',
}

/**
 * Icon tương ứng với từng loại thông báo.
 */
const TOAST_ICON: Record<ToastType, string> = {
    success: 'bi-check-circle-fill',
    error: 'bi-x-circle-fill',
    info: 'bi-info-circle-fill',
    warning: 'bi-exclamation-triangle-fill',
}

/**
 * Nút đóng màu tối trên nền sáng, màu trắng trên nền đậm.
 */
const TOAST_CLOSE: Record<ToastType, string> = {
    success: 'btn-close btn-close-white',
    error: 'btn-close btn-close-white',
    info: 'btn-close',
    warning: 'btn-close',
}

/**
 * Khu vực hiển thị các toast ở góc trên bên phải.
 * Component này được render tự động bên trong ToastProvider.
 */
export default function ToastContainer() {
    const { toasts, remove } = useToast()

    // Không render gì khi không có thông báo để tránh chiếm không gian.
    if (toasts.length === 0) {
        return null
    }

    return (
        <div
            className="toast-container position-fixed top-0 end-0 p-3"
            style={{ zIndex: 1080 }}
            aria-live="polite"
            aria-atomic="false"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`toast show border-0 shadow ${TOAST_BACKGROUND[toast.type]}`}
                    role="alert"
                    aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
                    aria-atomic="true"
                >
                    <div className="d-flex align-items-center">
                        <i
                            className={`bi ${TOAST_ICON[toast.type]} ms-3 fs-5`}
                            aria-hidden="true"
                        />

                        <div className="toast-body">{toast.message}</div>

                        <button
                            type="button"
                            className={`${TOAST_CLOSE[toast.type]} me-2 m-auto`}
                            aria-label="Đóng thông báo"
                            onClick={() => remove(toast.id)}
                        />
                    </div>
                </div>
            ))}
        </div>
    )
}
