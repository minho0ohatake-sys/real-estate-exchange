
import { Link, NavLink } from 'react-router-dom'

type AdminSidebarProps = {
    collapsed: boolean
    mobileOpen: boolean
    onNavigate: () => void
}

/** Một mục menu trong sidebar. */
type AdminMenuItem = {
    label: string
    path: string
    icon: string
    end?: boolean
}

function AdminSidebar({
    collapsed,
    mobileOpen,
    onNavigate,
}: AdminSidebarProps) {
    const role = sessionStorage.getItem('role')
    const username = sessionStorage.getItem('username') || 'Người dùng'
    const isAdmin = role === 'ADMIN'
    const roleLabel = isAdmin ? 'Quản trị hệ thống' : 'HomeSeller'

    const menuItems: AdminMenuItem[] = [
        {
            label: 'Tổng quan',
            path: '/admin',
            icon: 'bi-speedometer2',
            end: true,
        },
        {
            label: 'Quản lý bất động sản',
            path: '/admin/real-estates',
            icon: 'bi-buildings',
        },
        {
            label: 'Duyệt tin đăng',
            path: '/admin/approvals',
            icon: 'bi-clipboard-check',
        },
        {
            label: 'Quản lý khách hàng',
            path: '/admin/customers',
            icon: 'bi-people',
        },
        ...(isAdmin
            ? [
                {
                    label: 'Quản lý dự án',
                    path: '/admin/projects',
                    icon: 'bi-building',
                },
                {
                    label: 'Tin nhắn liên hệ',
                    path: '/admin/contact-messages',
                    icon: 'bi-envelope-paper',
                },
                {
                    label: 'Quản lý nhân viên',
                    path: '/admin/employees',
                    icon: 'bi-person-badge',
                },
            ]
            : []),
    ]

    // Nhóm nghiệp vụ kinh doanh: ví và gói VIP.
    const businessItems: AdminMenuItem[] = [
        {
            label: 'Gói VIP',
            path: '/admin/vip-packages',
            icon: 'bi-gem',
        },
        {
            label: 'Ví người dùng',
            path: '/admin/wallets',
            icon: 'bi-wallet2',
        },
        {
            label: 'Giao dịch ví',
            path: '/admin/wallet-transactions',
            icon: 'bi-arrow-left-right',
        },
        {
            label: 'VIP đã bán',
            path: '/admin/vip-subscriptions',
            icon: 'bi-patch-check',
        },
    ]

    // Nhóm danh mục phụ trợ cho dự án.
    const catalogItems: AdminMenuItem[] = [
        {
            label: 'Chủ đầu tư',
            path: '/admin/investors',
            icon: 'bi-briefcase',
        },
        {
            label: 'Nhà thầu xây dựng',
            path: '/admin/contractors',
            icon: 'bi-tools',
        },
        {
            label: 'Đơn vị thiết kế',
            path: '/admin/design-units',
            icon: 'bi-pencil-square',
        },
        {
            label: 'Tiện ích',
            path: '/admin/utilities',
            icon: 'bi-lightning-charge',
        },
        {
            label: 'Liên kết vùng',
            path: '/admin/region-links',
            icon: 'bi-geo-alt',
        },
        {
            label: 'Mặt bằng',
            path: '/admin/master-layouts',
            icon: 'bi-layout-text-window',
        },
        {
            label: 'Bản đồ địa chỉ',
            path: '/admin/address-maps',
            icon: 'bi-map',
        },
        {
            label: 'Tọa độ',
            path: '/admin/locations',
            icon: 'bi-crosshair',
        },
    ]

    // Nhóm địa giới hành chính: 4 bảng quản lý riêng.
    const geographyItems: AdminMenuItem[] = [
        {
            label: 'Tỉnh/Thành phố',
            path: '/admin/geography/provinces',
            icon: 'bi-map',
        },
        {
            label: 'Quận/Huyện',
            path: '/admin/geography/districts',
            icon: 'bi-geo-alt',
        },
        {
            label: 'Phường/Xã',
            path: '/admin/geography/wards',
            icon: 'bi-pin-map',
        },
        {
            label: 'Đường/Phố',
            path: '/admin/geography/streets',
            icon: 'bi-signpost-split',
        },
    ]

    /** Render danh sách NavLink để tránh lặp markup giữa các nhóm. */
    function renderNavItems(items: AdminMenuItem[]) {
        return items.map((item) => (
            <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                title={collapsed ? item.label : undefined}
                onClick={onNavigate}
                className={({ isActive }) =>
                    `admin-nav-link ${isActive ? 'active' : ''}`
                }
            >
                <i
                    className={`bi ${item.icon}`}
                    aria-hidden="true"
                />
                <span className="admin-sidebar-text">
                    {item.label}
                </span>
            </NavLink>
        ))
    }

    return (
        <>
            <aside
                className={[
                    'admin-sidebar',
                    collapsed ? 'admin-sidebar-collapsed' : '',
                    mobileOpen ? 'admin-sidebar-open' : '',
                ]
                    .filter(Boolean)
                    .join(' ')}
            >
                <Link
                    to="/admin"
                    className="admin-brand"
                    title={collapsed ? 'Home24h Admin' : undefined}
                    onClick={onNavigate}
                >
                    <span className="admin-brand-logo">R</span>
                    <span className="admin-sidebar-text">
                        RealEstates Admin
                    </span>
                </Link>

                <div className="admin-user">
                    <div className="admin-user-avatar">
                        <i className="bi bi-person-fill" />
                    </div>

                    <div className="admin-sidebar-text">
                        <div className="admin-user-name">
                            {username}
                        </div>
                        <div className="admin-user-role">
                            {roleLabel}
                        </div>
                    </div>
                </div>

                <div className="admin-menu-title admin-sidebar-text">
                    QUẢN LÝ
                </div>

                <nav className="admin-navigation">
                    {renderNavItems(menuItems)}
                </nav>

                {isAdmin && (
                    <>
                        <div className="admin-menu-title admin-sidebar-text">
                            KINH DOANH
                        </div>

                        <nav className="admin-navigation">
                            {renderNavItems(businessItems)}
                        </nav>

                        <div className="admin-menu-title admin-sidebar-text">
                            DANH MỤC
                        </div>

                        <nav className="admin-navigation">
                            {renderNavItems(catalogItems)}
                        </nav>

                        <div className="admin-menu-title admin-sidebar-text">
                            ĐỊA GIỚI
                        </div>

                        <nav className="admin-navigation">
                            {renderNavItems(geographyItems)}
                        </nav>
                    </>
                )}

                <div className="admin-menu-title admin-sidebar-text">
                    HỆ THỐNG
                </div>

                <Link
                    to="/account/profile"
                    className="admin-nav-link"
                    title={collapsed ? 'Hồ sơ cá nhân' : undefined}
                    onClick={onNavigate}
                >
                    <i
                        className="bi bi-person-circle"
                        aria-hidden="true"
                    />
                    <span className="admin-sidebar-text">
                        Hồ sơ cá nhân
                    </span>
                </Link>

                <Link
                    to="/"
                    className="admin-nav-link"
                    title={collapsed ? 'Về trang người dùng' : undefined}
                    onClick={onNavigate}
                >
                    <i
                        className="bi bi-house-door"
                        aria-hidden="true"
                    />
                    <span className="admin-sidebar-text">
                        Về trang người dùng
                    </span>
                </Link>

                <div className="admin-sidebar-footer admin-sidebar-text">
                    <div>Real Estate Exchange</div>
                    <span>Hệ thống quản lý bất động sản</span>
                </div>
            </aside>

            {mobileOpen && (
                <button
                    type="button"
                    className="admin-sidebar-backdrop"
                    aria-label="Đóng menu"
                    onClick={onNavigate}
                />
            )}
        </>
    )
}

export default AdminSidebar
