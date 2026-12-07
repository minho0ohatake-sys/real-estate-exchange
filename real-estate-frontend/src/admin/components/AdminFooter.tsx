/**
 * Footer hiển thị ở cuối khu vực quản trị.
 * Năm được lấy tự động để không phải cập nhật thủ công mỗi năm.
 */
function AdminFooter() {
    return (
        <footer className="admin-footer">
            <span>
                © {new Date().getFullYear()} Real Estate Exchange
            </span>

            <span className="admin-footer-description">
                Hệ thống quản lý bất động sản
            </span>
        </footer>
    )
}

export default AdminFooter
