import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import AdminHeader from './AdminHeader'
import AdminSidebar from './AdminSidebar'
import AdminFooter from './AdminFooter'

import '../styles/admin.css'

/**
 * Layout riêng cho khu vực quản trị.
 *
 * Trạng thái sidebar:
 * - Desktop: thu gọn/mở rộng, lưu bằng state `collapsed`.
 * - Mobile (<= 768px): mở dạng overlay, lưu bằng state `mobileOpen`.
 *
 * Route con được render qua Outlet bên trong thẻ main.
 */
function AdminLayout() {
    const [collapsed, setCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)

    /**
     * Nút toggle hoạt động khác nhau theo kích thước màn hình:
     * mobile mở overlay, desktop thu gọn sidebar.
     */
    function handleToggleSidebar() {
        if (window.innerWidth <= 768) {
            setMobileOpen((previous) => !previous)
        } else {
            setCollapsed((previous) => !previous)
        }
    }

    /** Đóng sidebar mobile sau khi người dùng chọn menu. */
    function handleNavigate() {
        setMobileOpen(false)
    }

    return (
        <div
            className={`admin-layout ${collapsed ? 'admin-layout-collapsed' : ''
                }`}
        >
            <AdminSidebar
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                onNavigate={handleNavigate}
            />

            <div
                className={`admin-main ${collapsed ? 'admin-main-collapsed' : ''
                    }`}
            >
                <AdminHeader
                    collapsed={collapsed}
                    onToggleSidebar={handleToggleSidebar}
                />

                <main className="admin-content">
                    <Outlet />
                </main>

                <AdminFooter />
            </div>
        </div>
    )
}

export default AdminLayout
