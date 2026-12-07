import { API_ROOT } from '../../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import NotificationBell from '../../components/NotificationBell'

type AdminHeaderProps = {
    collapsed: boolean
    onToggleSidebar: () => void
}

type TrashCountResponse = {
    totalElements?: number
    totalPages?: number
    content?: unknown[]
}

const API_URL = `${API_ROOT}/real-estates`

function AdminHeader({
    collapsed,
    onToggleSidebar,
}: AdminHeaderProps) {
    const navigate = useNavigate()
    const location = useLocation()

    const token = sessionStorage.getItem('token')
    const role = sessionStorage.getItem('role')
    const isStaff = Boolean(
        token && (role === 'ADMIN' || role === 'HOME_SELLER'),
    )

    const [trashCount, setTrashCount] = useState(0)

    /**
     * Tải số lượng tin trong thùng rác để hiển thị badge.
     * Lỗi mạng không làm gián đoạn giao diện.
     */
    const fetchTrashCount = useCallback(async () => {
        if (!token || (role !== 'ADMIN' && role !== 'HOME_SELLER')) {
            setTrashCount(0)
            return
        }

        try {
            const response = await fetch(
                `${API_URL}/trash?page=0&size=1`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) return

            const data: TrashCountResponse = await response.json()

            setTrashCount(
                typeof data.totalElements === 'number'
                    ? data.totalElements
                    : 0,
            )
        } catch {
            // Không làm gián đoạn giao diện nếu API đếm tin trong thùng rác lỗi.
            // Badge sẽ giữ giá trị cũ (hoặc 0) và được cập nhật ở lần tải sau.
        }
    }, [token, role])

    // Cập nhật badge khi chuyển trang hoặc sau khi thùng rác thay đổi.
    // Trì hoãn một nhịp để tránh gọi setState đồng bộ trong effect.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchTrashCount()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [fetchTrashCount, location.pathname])

    useEffect(() => {
        function handleTrashUpdated() {
            void fetchTrashCount()
        }

        window.addEventListener('trash-updated', handleTrashUpdated)

        return () => {
            window.removeEventListener('trash-updated', handleTrashUpdated)
        }
    }, [fetchTrashCount])

    /** Đăng xuất và quay về trang đăng nhập. */
    function handleLogout() {
        const confirmed = window.confirm(
            'Bạn có chắc chắn muốn đăng xuất không?',
        )

        if (!confirmed) return

        sessionStorage.removeItem('token')
        sessionStorage.removeItem('role')

        navigate('/login', { replace: true })
    }

    return (
        <header className="admin-header">
            <div className="admin-header-left">
                <button
                    type="button"
                    className="admin-menu-toggle"
                    onClick={onToggleSidebar}
                    aria-label={
                        collapsed
                            ? 'Mở rộng thanh bên'
                            : 'Thu gọn thanh bên'
                    }
                    title={
                        collapsed
                            ? 'Mở rộng Sidebar'
                            : 'Thu gọn Sidebar'
                    }
                >
                    <i className="bi bi-list" aria-hidden="true" />
                </button>

                <div className="admin-header-heading">
                    <div className="admin-header-title">
                        Hệ thống quản trị
                    </div>

                    <div className="admin-header-subtitle">
                        Quản lý thông tin bất động sản
                    </div>
                </div>
            </div>

            <div className="admin-header-actions">
                {isStaff && <NotificationBell variant="admin" />}

                {isStaff && (
                    <Link
                        to="/admin/trash"
                        className="admin-header-button admin-trash-button"
                        title={`${trashCount} tin trong thùng rác`}
                        aria-label={`Thùng rác, ${trashCount} tin đã xóa`}
                    >
                        <i className="bi bi-trash" aria-hidden="true" />
                        <span>Thùng rác</span>

                        <span className="admin-trash-badge">
                            {trashCount > 99 ? '99+' : trashCount}
                        </span>
                    </Link>
                )}

                <Link
                    to="/"
                    className="admin-header-button admin-website-button"
                >
                    <i
                        className="bi bi-box-arrow-up-right"
                        aria-hidden="true"
                    />
                    <span>Xem website</span>
                </Link>

                {isStaff ? (
                    <button
                        type="button"
                        className="admin-header-button admin-logout-button"
                        onClick={handleLogout}
                    >
                        <i
                            className="bi bi-box-arrow-right"
                            aria-hidden="true"
                        />
                        <span>Đăng xuất</span>
                    </button>
                ) : (
                    <Link
                        to="/login"
                        className="admin-header-button admin-login-button"
                    >
                        <i
                            className="bi bi-box-arrow-in-right"
                            aria-hidden="true"
                        />
                        <span>Đăng nhập</span>
                    </Link>
                )}
            </div>
        </header>
    )
}

export default AdminHeader
