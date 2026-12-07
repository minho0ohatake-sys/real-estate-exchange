import { useContext } from 'react'

import { ToastContext } from './toastContext'

/**
 * Hook truy cập hệ thống thông báo.
 *
 * Ví dụ:
 *   const toast = useToast()
 *   toast.success('Lưu thành công')
 *   toast.error('Không thể kết nối máy chủ')
 */
export function useToast() {
    const context = useContext(ToastContext)

    if (!context) {
        throw new Error(
            'useToast phải được sử dụng bên trong ToastProvider.',
        )
    }

    return context
}
