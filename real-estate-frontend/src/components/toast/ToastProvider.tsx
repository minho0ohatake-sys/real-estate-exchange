import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { ToastContext } from './toastContext'
import type { ToastItem, ToastType, ToastContextValue } from './toastContext'
import ToastContainer from './ToastContainer'

/** Thời gian tự động đóng một thông báo (mili giây). */
const AUTO_DISMISS_MS = 4000

/** Số thông báo tối đa hiển thị cùng lúc để không che khuất giao diện. */
const MAX_TOASTS = 4

interface ToastProviderProps {
    children: ReactNode
}

/**
 * Provider quản lý hàng đợi thông báo (toast) của toàn ứng dụng.
 *
 * Cách dùng:
 *   <ToastProvider>
 *       <App />
 *   </ToastProvider>
 *
 * Sau đó ở bất kỳ component con nào:
 *   const toast = useToast()
 *   toast.success('Lưu thành công')
 */
export default function ToastProvider({ children }: ToastProviderProps) {
    const [toasts, setToasts] = useState<ToastItem[]>([])

    // ID tăng dần, tránh trùng khi hiển thị nhiều thông báo liên tiếp.
    const nextIdRef = useRef(1)

    // Lưu timer của từng toast để có thể hủy khi người dùng đóng thủ công.
    const timersRef = useRef<Map<number, number>>(new Map())

    /**
     * Đóng một toast và hủy timer tương ứng.
     */
    const remove = useCallback((id: number) => {
        const timer = timersRef.current.get(id)

        if (timer !== undefined) {
            window.clearTimeout(timer)
            timersRef.current.delete(id)
        }

        setToasts((current) => current.filter((toast) => toast.id !== id))
    }, [])

    /**
     * Thêm một toast mới và hẹn giờ tự đóng.
     * Nếu vượt quá MAX_TOASTS, toast cũ nhất sẽ bị loại bỏ.
     */
    const show = useCallback(
        (type: ToastType, message: string) => {
            const id = nextIdRef.current
            nextIdRef.current += 1

            setToasts((current) => [
                ...current.slice(-(MAX_TOASTS - 1)),
                { id, type, message },
            ])

            const timer = window.setTimeout(() => {
                remove(id)
            }, AUTO_DISMISS_MS)

            timersRef.current.set(id, timer)
        },
        [remove],
    )

    // Dọn toàn bộ timer khi Provider bị gỡ khỏi cây component.
    useEffect(() => {
        const timers = timersRef.current

        return () => {
            timers.forEach((timer) => window.clearTimeout(timer))
            timers.clear()
        }
    }, [])

    /**
     * Gom các hàm tiện ích thành một object ổn định.
     * `show` và `remove` đã được useCallback nên có thể dùng an toàn
     * trong dependency array của useEffect ở component khác.
     */
    const value = useMemo<ToastContextValue>(
        () => ({
            toasts,
            show,
            remove,
            success: (message: string) => show('success', message),
            error: (message: string) => show('error', message),
            info: (message: string) => show('info', message),
            warning: (message: string) => show('warning', message),
        }),
        [toasts, show, remove],
    )

    return (
        <ToastContext.Provider value={value}>
            {children}
            <ToastContainer />
        </ToastContext.Provider>
    )
}
