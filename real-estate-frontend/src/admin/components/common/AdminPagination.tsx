interface AdminPaginationProps {
    /** Trang hiện tại, bắt đầu từ 0. */
    page: number
    /** Tổng số trang do backend trả về. */
    totalPages: number
    /** Khóa nút khi đang tải dữ liệu. */
    loading?: boolean
    /** Gọi khi người dùng chuyển trang. */
    onChange: (page: number) => void
}

/**
 * Footer phân trang dùng chung cho bảng quản trị.
 * Component được đặt bên trong card chứa bảng.
 */
export default function AdminPagination({
    page,
    totalPages,
    loading = false,
    onChange,
}: AdminPaginationProps) {
    return (
        <div className="card-footer bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <span className="small text-secondary">
                Trang {totalPages === 0 ? 0 : page + 1}
                {' / '}
                {totalPages}
            </span>

            <div className="d-flex gap-2">
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={loading || page <= 0}
                    onClick={() => onChange(page - 1)}
                >
                    <i
                        className="bi bi-chevron-left me-1"
                        aria-hidden="true"
                    />
                    Trước
                </button>

                <button
                    type="button"
                    className="btn btn-outline-success btn-sm"
                    disabled={
                        loading ||
                        totalPages === 0 ||
                        page >= totalPages - 1
                    }
                    onClick={() => onChange(page + 1)}
                >
                    Sau
                    <i
                        className="bi bi-chevron-right ms-1"
                        aria-hidden="true"
                    />
                </button>
            </div>
        </div>
    )
}
