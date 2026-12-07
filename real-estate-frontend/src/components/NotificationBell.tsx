import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import './NotificationBell.css'

const API_URL = `${API_ROOT}/notifications`

type NotificationItem = {
    id: number
    type: string
    title: string
    message: string | null
    noteContent: string | null
    realEstateId: number | null
    projectId: number | null
    isRead: boolean
    createdAt: string
}

type PendingRealEstate = {
    id: number
    title: string | null
    address: string | null
    createBy: number | null
    dateCreate: string | null
}

type BellResponse = {
    unreadCount: number
    pendingCount: number
    pendingRealEstates: PendingRealEstate[]
    notifications: NotificationItem[]
}

interface NotificationBellProps {
    /** Giao diện người dùng thường hay giao diện quản trị. */
    variant: 'user' | 'admin'
}

/** Định dạng thời gian ngắn gọn cho danh sách thông báo. */
function formatTime(value: string): string {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return ''
    }

    return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
    })
}

/** Icon và màu theo loại thông báo. */
function getTypeIcon(type: string): { icon: string; color: string } {
    if (type === 'REAL_ESTATE_APPROVED') {
        return {
            icon: 'bi-check-circle-fill',
            color: 'text-success',
        }
    }

    if (type === 'REAL_ESTATE_REJECTED') {
        return {
            icon: 'bi-x-circle-fill',
            color: 'text-danger',
        }
    }

    if (type === 'PROJECT_PENDING') {
        return {
            icon: 'bi-hourglass-split',
            color: 'text-warning',
        }
    }

    if (type === 'PROJECT_APPROVED') {
        return {
            icon: 'bi-check-circle-fill',
            color: 'text-success',
        }
    }

    if (type === 'PROJECT_REJECTED') {
        return {
            icon: 'bi-x-circle-fill',
            color: 'text-danger',
        }
    }

    if (type === 'CONTACT_MESSAGE') {
        return {
            icon: 'bi-envelope-paper-fill',
            color: 'text-primary',
        }
    }

    return {
        icon: 'bi-chat-left-text-fill',
        color: 'text-primary',
    }
}

/**
 * Chuông thông báo dùng chung cho Header người dùng và AdminHeader.
 *
 * - USER: nhận thông báo tin đăng được duyệt hoặc bị từ chối.
 * - ADMIN: thấy số tin đang chờ duyệt và các ghi chú quan tâm của người dùng.
 */
export default function NotificationBell({
    variant,
}: NotificationBellProps) {
    const navigate = useNavigate()
    const token = sessionStorage.getItem('token')
    const role = sessionStorage.getItem('role')
    // Dữ liệu hiển thị theo vai trò thực tế, không phụ thuộc giao diện đang đứng.
    const isStaffView = role === 'ADMIN' || role === 'HOME_SELLER'

    const [open, setOpen] = useState(false)
    const [data, setData] = useState<BellResponse | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const wrapperRef = useRef<HTMLDivElement>(null)

    const load = useCallback(async () => {
        if (!token) {
            setData(null)
            return
        }

        try {
            setLoading(true)
            setError('')

            const response = await fetch(`${API_URL}/bell`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                throw new Error('Không thể tải thông báo.')
            }

            const result: BellResponse = await response.json()
            setData(result)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tải thông báo.',
            )
        } finally {
            setLoading(false)
        }
    }, [token])

    // Tải lần đầu, sau đó làm mới định kỳ để nhận thông báo mới.
    // Trì hoãn một nhịp để tránh gọi setState đồng bộ trong effect.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            void load()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [load])

    useEffect(() => {
        const timer = window.setInterval(() => {
            void load()
        }, 30000)

        return () => window.clearInterval(timer)
    }, [load])

    // Làm mới khi quay lại tab hoặc sau khi có thao tác tạo thông báo.
    useEffect(() => {
        function handleRefresh() {
            void load()
        }

        window.addEventListener('focus', handleRefresh)
        window.addEventListener('notifications-updated', handleRefresh)

        return () => {
            window.removeEventListener('focus', handleRefresh)
            window.removeEventListener(
                'notifications-updated',
                handleRefresh,
            )
        }
    }, [load])

    // Đóng dropdown khi click ra ngoài hoặc bấm Escape.
    useEffect(() => {
        if (!open) {
            return
        }

        function handlePointerDown(event: MouseEvent) {
            if (
                wrapperRef.current
                && !wrapperRef.current.contains(event.target as Node)
            ) {
                setOpen(false)
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('mousedown', handlePointerDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [open])

    const unreadCount = data?.unreadCount ?? 0
    const pendingCount = data?.pendingCount ?? 0
    const pendingRealEstates = data?.pendingRealEstates ?? []
    const notifications = data?.notifications ?? []

    /** Đánh dấu một thông báo đã đọc. */
    async function markRead(notification: NotificationItem) {
        if (!token || notification.isRead) {
            return
        }

        try {
            await fetch(`${API_URL}/${notification.id}/read`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            setData((previous) => {
                if (!previous) {
                    return previous
                }

                return {
                    ...previous,
                    unreadCount: Math.max(
                        0,
                        previous.unreadCount - 1,
                    ),
                    notifications: previous.notifications.map((item) =>
                        item.id === notification.id
                            ? { ...item, isRead: true }
                            : item,
                    ),
                }
            })
        } catch {
            // Không chặn thao tác điều hướng nếu cập nhật trạng thái đọc lỗi.
        }
    }

    /** Đánh dấu toàn bộ thông báo đã đọc. */
    async function markAllRead() {
        if (!token || unreadCount === 0) {
            return
        }

        try {
            const response = await fetch(`${API_URL}/read-all`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                throw new Error('Không thể cập nhật thông báo.')
            }

            setData((previous) => {
                if (!previous) {
                    return previous
                }

                return {
                    ...previous,
                    // ADMIN vẫn còn số tin đang chờ duyệt trên badge.
                    unreadCount:
                        isStaffView
                            ? previous.pendingCount
                            : 0,
                    notifications: previous.notifications.map((item) => ({
                        ...item,
                        isRead: true,
                    })),
                }
            })
        } catch {
            // Giữ nguyên trạng thái cũ nếu API lỗi.
        }
    }

    /** Mở trang liên quan và đánh dấu thông báo đã đọc. */
    function handleNotificationClick(notification: NotificationItem) {
        void markRead(notification)
        setOpen(false)

        // Dự án mới chờ duyệt: ADMIN mở trang quản lý dự án.
        if (notification.type === 'PROJECT_PENDING') {
            navigate(
                isStaffView
                    ? '/admin/projects'
                    : `/projects/${notification.projectId ?? ''}`,
            )
            return
        }

        // Thông báo duyệt/từ chối dự án.
        if (
            notification.type.startsWith('PROJECT_')
            && notification.projectId != null
        ) {
            navigate(`/projects/${notification.projectId}`)
            return
        }

        if (isStaffView) {
            if (notification.type === 'CONTACT_MESSAGE') {
                navigate('/admin/contact-messages')
            } else if (
                notification.type === 'INTEREST_NOTE'
                && notification.realEstateId != null
            ) {
                navigate(`/properties/${notification.realEstateId}`)
            } else {
                navigate('/admin/approvals')
            }

            return
        }

        if (notification.realEstateId != null) {
            navigate(`/properties/${notification.realEstateId}`)
        } else {
            navigate('/account/listings')
        }
    }

    return (
        <div className="notification-bell" ref={wrapperRef}>
            <button
                type="button"
                className={`notification-bell-trigger ${variant}`}
                onClick={() => {
                    setOpen((previous) => !previous)
                    void load()
                }}
                aria-label={
                    unreadCount > 0
                        ? `Thông báo, ${unreadCount} chưa đọc`
                        : 'Thông báo'
                }
                aria-expanded={open}
                title="Thông báo"
            >
                <i
                    className={
                        unreadCount > 0
                            ? 'bi bi-bell-fill'
                            : 'bi bi-bell'
                    }
                    aria-hidden="true"
                />

                {unreadCount > 0 && (
                    <span className="notification-bell-badge">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="notification-bell-panel">
                    <div className="notification-bell-header">
                        <div className="notification-bell-heading">
                            <strong>Thông báo</strong>
                            {unreadCount > 0 && (
                                <span className="badge bg-danger">
                                    {unreadCount}
                                </span>
                            )}
                        </div>

                        <button
                            type="button"
                            className="notification-bell-mark-all"
                            onClick={() => {
                                void markAllRead()
                            }}
                            disabled={unreadCount === 0}
                        >
                            Đánh dấu tất cả đã đọc
                        </button>
                    </div>

                    <div className="notification-bell-list">
                        {isStaffView && pendingCount > 0 && (
                            <div className="notification-bell-section">
                                <div className="notification-bell-section-title">
                                    <span>Tin chờ duyệt</span>
                                    <span className="badge bg-warning text-dark">
                                        {pendingCount}
                                    </span>
                                </div>

                                {pendingRealEstates.map((property) => (
                                    <Link
                                        key={property.id}
                                        to="/admin/approvals"
                                        className="notification-bell-item"
                                        onClick={() => setOpen(false)}
                                    >
                                        <i
                                            className="bi bi-hourglass-split notification-bell-item-icon text-warning"
                                            aria-hidden="true"
                                        />

                                        <span className="notification-bell-item-body">
                                            <span className="notification-bell-item-title">
                                                {property.title
                                                    || `Bất động sản #${property.id}`}
                                            </span>

                                            <span className="notification-bell-item-message">
                                                {property.address
                                                    || 'Chưa cập nhật địa chỉ'}
                                            </span>
                                        </span>
                                    </Link>
                                ))}

                                {pendingCount > pendingRealEstates.length && (
                                    <Link
                                        to="/admin/approvals"
                                        className="notification-bell-more"
                                        onClick={() => setOpen(false)}
                                    >
                                        Xem thêm {pendingCount - pendingRealEstates.length} tin...
                                    </Link>
                                )}
                            </div>
                        )}

                        <div className="notification-bell-section">
                            <div className="notification-bell-section-title">
                                <span>
                                    {isStaffView
                                        ? 'Thông báo quản trị'
                                        : 'Tin đăng của bạn'}
                                </span>
                            </div>

                            {loading && !data && (
                                <div className="notification-bell-empty">
                                    Đang tải thông báo...
                                </div>
                            )}

                            {!loading && error && (
                                <div className="notification-bell-empty text-danger">
                                    {error}
                                </div>
                            )}

                            {!loading
                                && !error
                                && notifications.length === 0 && (
                                    <div className="notification-bell-empty">
                                        {isStaffView
                                            ? 'Chưa có thông báo quản trị nào.'
                                            : 'Chưa có thông báo nào.'}
                                    </div>
                                )}

                            {notifications.map((notification) => {
                                const typeIcon = getTypeIcon(
                                    notification.type,
                                )

                                return (
                                    <button
                                        key={notification.id}
                                        type="button"
                                        className={`notification-bell-item ${
                                            notification.isRead
                                                ? ''
                                                : 'is-unread'
                                        }`}
                                        onClick={() =>
                                            handleNotificationClick(
                                                notification,
                                            )
                                        }
                                    >
                                        <i
                                            className={`bi ${typeIcon.icon} ${typeIcon.color} notification-bell-item-icon`}
                                            aria-hidden="true"
                                        />

                                        <span className="notification-bell-item-body">
                                            <span className="notification-bell-item-title">
                                                {notification.title}
                                            </span>

                                            {notification.message && (
                                                <span className="notification-bell-item-message">
                                                    {notification.message}
                                                </span>
                                            )}

                                            {notification.noteContent && (
                                                <span className="notification-bell-note">
                                                    “{notification.noteContent}”
                                                </span>
                                            )}

                                            <span className="notification-bell-time">
                                                {formatTime(
                                                    notification.createdAt,
                                                )}
                                            </span>
                                        </span>

                                        {!notification.isRead && (
                                            <span
                                                className="notification-bell-dot"
                                                aria-label="Chưa đọc"
                                            />
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="notification-bell-footer">
                        <Link
                            to={
                                isStaffView
                                    ? '/admin'
                                    : '/account/listings'
                            }
                            onClick={() => setOpen(false)}
                        >
                            {isStaffView
                                ? 'Xem trang quản trị'
                                : 'Xem bài đăng của tôi'}
                        </Link>
                    </div>
                </div>
            )}
        </div>
    )
}
