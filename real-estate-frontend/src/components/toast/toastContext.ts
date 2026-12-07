import { createContext } from 'react'

/**
 * Các loại thông báo được hỗ trợ.
 * - success: thao tác thành công
 * - error: thao tác thất bại
 * - info: thông tin chung
 * - warning: cảnh báo
 */
export type ToastType = 'success' | 'error' | 'info' | 'warning'

/**
 * Một thông báo đang hiển thị trên giao diện.
 */
export interface ToastItem {
    id: number
    type: ToastType
    message: string
}

/**
 * API mà các component dùng để hiển thị thông báo.
 */
export interface ToastContextValue {
    /** Hiển thị thông báo theo loại chỉ định. */
    show: (type: ToastType, message: string) => void
    /** Hiển thị thông báo thành công. */
    success: (message: string) => void
    /** Hiển thị thông báo lỗi. */
    error: (message: string) => void
    /** Hiển thị thông báo thông tin. */
    info: (message: string) => void
    /** Hiển thị thông báo cảnh báo. */
    warning: (message: string) => void
    /** Đóng một thông báo theo ID. */
    remove: (id: number) => void
    /** Danh sách thông báo đang hiển thị. */
    toasts: ToastItem[]
}

/**
 * Context dùng chung cho toàn bộ ứng dụng.
 * Tách riêng khỏi Provider để tránh import vòng giữa Provider và hook.
 */
export const ToastContext = createContext<ToastContextValue | null>(null)
