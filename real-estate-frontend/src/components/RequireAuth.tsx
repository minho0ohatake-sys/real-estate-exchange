import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import {
    clearAuthSession,
    getSessionToken,
    isTokenExpired,
} from '../utils/authSession'

/**
 * Bảo vệ các route yêu cầu đăng nhập.
 *
 * - Chưa có token: chuyển tới /login và lưu lại URL hiện tại.
 * - Token hết hạn: xóa phiên rồi chuyển tới /login.
 * - Hợp lệ: render route con thông qua <Outlet />.
 *
 * Đây là lớp bảo vệ phía giao diện. Backend vẫn kiểm tra JWT
 * và quyền của từng API.
 */
export default function RequireAuth() {
    const location = useLocation()
    const token = getSessionToken()
    const expired = token !== null && isTokenExpired(token)

    // Xóa phiên hết hạn sau khi render để tránh cập nhật state
    // của component khác ngay trong lúc render.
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

    return <Outlet />
}
