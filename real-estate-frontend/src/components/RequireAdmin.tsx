import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import {
    clearAuthSession,
    getSessionRole,
    getSessionToken,
    isTokenExpired,
} from '../utils/authSession'

interface RequireAdminProps {
    /**
     * true: chỉ ADMIN mới được vào (các trang quản trị hệ thống).
     * false/không truyền: ADMIN và HOME_SELLER đều được vào.
     */
    adminOnly?: boolean
}

/**
 * Bảo vệ khu vực quản trị (/admin/**).
 *
 * - Chưa đăng nhập hoặc token hết hạn: chuyển tới /login.
 * - ADMIN: được vào mọi trang quản trị.
 * - HOME_SELLER: chỉ được vào các trang nghiệp vụ được phép.
 * - CUSTOMER: chuyển tới trang 403.
 *
 * Việc chặn ở đây chỉ nhằm mục đích giao diện.
 * Backend vẫn trả 401/403 nếu gọi API không đúng quyền.
 */
export default function RequireAdmin({
    adminOnly = false,
}: RequireAdminProps) {
    const location = useLocation()
    const token = getSessionToken()
    const role = getSessionRole()
    const expired = token !== null && isTokenExpired(token)

    // Dọn phiên hết hạn để Header không hiển thị thông tin cũ.
    useEffect(() => {
        if (expired) {
            clearAuthSession()
        }
    }, [expired])

    if (!token || expired) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location.pathname + location.search,
                }}
            />
        )
    }

    const allowed = adminOnly
        ? role === 'ADMIN'
        : role === 'ADMIN' || role === 'HOME_SELLER'

    if (!allowed) {
        return <Navigate to="/403" replace />
    }

    return <Outlet />
}
