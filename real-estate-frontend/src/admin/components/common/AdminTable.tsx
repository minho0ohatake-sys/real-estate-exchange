import type { Key, ReactNode } from 'react'

/**
 * Mô tả một cột trong bảng quản trị.
 */
export interface AdminTableColumn<T> {
    /** Khóa duy nhất của cột. */
    key: string
    /** Tiêu đề hiển thị ở thead. */
    header: string
    /** Class CSS bổ sung cho ô (căn phải, độ rộng...). */
    className?: string
    /** Hàm render nội dung ô từ dữ liệu của dòng. */
    render: (row: T) => ReactNode
}

interface AdminTableProps<T> {
    /** Danh sách cột. */
    columns: AdminTableColumn<T>[]
    /** Dữ liệu của trang hiện tại. */
    rows: T[]
    /** Đang tải dữ liệu hay không. */
    loading?: boolean
    /** Thông báo lỗi khi tải dữ liệu thất bại. */
    error?: string
    /** Thông báo khi không có dữ liệu. */
    emptyMessage?: string
    /** Lấy khóa duy nhất cho mỗi dòng. */
    rowKey: (row: T) => Key
}

/**
 * Bảng dữ liệu dùng chung cho khu vực quản trị.
 *
 * Component xử lý sẵn 3 trạng thái: đang tải, lỗi và không có dữ liệu.
 * Nhờ vậy các trang CRUD không phải lặp lại logic hiển thị.
 */
export default function AdminTable<T>({
    columns,
    rows,
    loading = false,
    error = '',
    emptyMessage = 'Không có dữ liệu.',
    rowKey,
}: AdminTableProps<T>) {
    return (
        <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                                className={column.className}
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {loading ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="text-center text-secondary py-4"
                            >
                                <span
                                    className="spinner-border spinner-border-sm me-2"
                                    aria-hidden="true"
                                />
                                Đang tải dữ liệu...
                            </td>
                        </tr>
                    ) : error ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="text-center text-danger py-4"
                            >
                                {error}
                            </td>
                        </tr>
                    ) : rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="text-center text-secondary py-4"
                            >
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row) => (
                            <tr key={rowKey(row)}>
                                {columns.map((column) => (
                                    <td
                                        key={column.key}
                                        className={column.className}
                                    >
                                        {column.render(row)}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    )
}
