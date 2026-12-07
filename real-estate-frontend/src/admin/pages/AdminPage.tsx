
import { Link } from 'react-router-dom'

// Danh sách module hiển thị trên dashboard quản trị.
// Mỗi module là một thẻ điều hướng nhanh tới trang CRUD tương ứng.
const adminModules = [
    {
        title: 'Quản lý bất động sản',
        description:
            'Xem danh sách, tìm kiếm, thêm, sửa và xóa bất động sản.',
        icon: 'bi-buildings',
        path: '/admin/real-estates',
        action: 'Quản lý bất động sản',
    },
    {
        title: 'Duyệt tin đăng',
        description:
            'Theo dõi và xử lý các tin đăng theo nghiệp vụ duyệt tin.',
        icon: 'bi-clipboard-check',
        path: '/admin/approvals',
        action: 'Xem tin đăng',
    },
    {
        title: 'Quản lý khách hàng',
        description:
            'Tra cứu khách hàng và xem thông tin liên quan.',
        icon: 'bi-people',
        path: '/admin/customers',
        action: 'Quản lý khách hàng',
    },
    {
        title: 'Quản lý chủ đầu tư',
        description:
            'Thêm, sửa, xóa chủ đầu tư của các dự án bất động sản.',
        icon: 'bi-briefcase',
        path: '/admin/investors',
        action: 'Quản lý chủ đầu tư',
    },
    {
        title: 'Quản lý nhà thầu',
        description:
            'Quản lý đơn vị thi công của các dự án.',
        icon: 'bi-tools',
        path: '/admin/contractors',
        action: 'Quản lý nhà thầu',
    },
    {
        title: 'Quản lý đơn vị thiết kế',
        description:
            'Quản lý đơn vị thiết kế của các dự án.',
        icon: 'bi-pencil-square',
        path: '/admin/design-units',
        action: 'Quản lý đơn vị thiết kế',
    },
    {
        title: 'Quản lý tiện ích',
        description:
            'Quản lý danh sách tiện ích dùng cho dự án.',
        icon: 'bi-lightning-charge',
        path: '/admin/utilities',
        action: 'Quản lý tiện ích',
    },
    {
        title: 'Quản lý liên kết vùng',
        description:
            'Quản lý các địa điểm liên kết vùng của dự án.',
        icon: 'bi-geo-alt',
        path: '/admin/region-links',
        action: 'Quản lý liên kết vùng',
    },
    {
        title: 'Quản lý nhân viên',
        description:
            'Quản lý tài khoản, vai trò và trạng thái nhân viên.',
        icon: 'bi-person-badge',
        path: '/admin/employees',
        action: 'Quản lý nhân viên',
    },
    {
        title: 'Gói VIP',
        description:
            'Thêm, sửa, ẩn hoặc xóa các gói VIP đang bán.',
        icon: 'bi-gem',
        path: '/admin/vip-packages',
        action: 'Quản lý gói VIP',
    },
    {
        title: 'Ví người dùng',
        description:
            'Theo dõi số dư ví và điều chỉnh thủ công khi cần.',
        icon: 'bi-wallet2',
        path: '/admin/wallets',
        action: 'Quản lý ví',
    },
    {
        title: 'Giao dịch ví',
        description:
            'Xem lịch sử nạp tiền, mua VIP và điều chỉnh số dư.',
        icon: 'bi-arrow-left-right',
        path: '/admin/wallet-transactions',
        action: 'Xem giao dịch',
    },
    {
        title: 'VIP đã bán',
        description:
            'Theo dõi các gói VIP đã bán và hủy khi cần.',
        icon: 'bi-patch-check',
        path: '/admin/vip-subscriptions',
        action: 'Xem VIP đã bán',
    },
    {
        title: 'Quản lý mặt bằng',
        description:
            'Quản lý mặt bằng điển hình của các dự án.',
        icon: 'bi-layout-text-window',
        path: '/admin/master-layouts',
        action: 'Quản lý mặt bằng',
    },
    {
        title: 'Bản đồ địa chỉ',
        description:
            'Quản lý địa chỉ và tọa độ dùng cho bất động sản.',
        icon: 'bi-map',
        path: '/admin/address-maps',
        action: 'Quản lý bản đồ',
    },
    {
        title: 'Quản lý tọa độ',
        description:
            'Quản lý các cặp tọa độ địa lý trong hệ thống.',
        icon: 'bi-crosshair',
        path: '/admin/locations',
        action: 'Quản lý tọa độ',
    },
]

function AdminPage() {
    const role = sessionStorage.getItem('role')
    const isAdmin = role === 'ADMIN'

    const visibleModules = isAdmin
        ? adminModules
        : adminModules.filter((module) =>
            [
                '/admin/real-estates',
                '/admin/approvals',
                '/admin/customers',
            ].includes(module.path),
        )

    return (
        <div className="container-fluid py-2">
            {/* Tiêu đề khu vực quản trị. */}
            <div className="mb-4">
                <span className="badge text-bg-success mb-2">
                    KHU VỰC QUẢN TRỊ
                </span>

                <h1 className="h3 fw-bold mb-2">
                    Tổng quan hệ thống
                </h1>

                <p className="text-secondary mb-0">
                    Quản lý hoạt động của dự án Real Estate Exchange.
                </p>
            </div>

            <div className="row g-4">
                {visibleModules.map((module) => (
                    <div
                        className="col-12 col-md-6 col-xl-4"
                        key={module.path}
                    >
                        <div className="card h-100 border-0 shadow-sm">
                            <div className="card-body p-4">
                                <div className="admin-module-icon mb-3">
                                    <i
                                        className={`bi ${module.icon}`}
                                        aria-hidden="true"
                                    />
                                </div>

                                <h2 className="h5 fw-bold">
                                    {module.title}
                                </h2>

                                <p className="text-secondary">
                                    {module.description}
                                </p>

                                <Link
                                    to={module.path}
                                    className="btn btn-success"
                                >
                                    {module.action}
                                </Link>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default AdminPage
