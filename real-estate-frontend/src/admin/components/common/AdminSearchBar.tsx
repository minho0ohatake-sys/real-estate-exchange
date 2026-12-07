import type { FormEvent } from 'react'

interface AdminSearchBarProps {
    /** ID của input, dùng để nối label htmlFor. */
    inputId: string
    /** Nhãn hiển thị phía trên input. */
    label: string
    /** Gợi ý trong input. */
    placeholder?: string
    /** Giá trị hiện tại của input. */
    value: string
    /** Cập nhật giá trị khi người dùng gõ. */
    onChange: (value: string) => void
    /** Xử lý khi submit form tìm kiếm. */
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
    /** Xóa từ khóa và bộ lọc. */
    onReset: () => void
    /** Khóa nút trong lúc đang tải dữ liệu. */
    loading?: boolean
}

/**
 * Thanh tìm kiếm dùng chung cho các trang quản trị.
 * Gồm input, nút tìm kiếm và nút xóa lọc.
 */
export default function AdminSearchBar({
    inputId,
    label,
    placeholder = 'Nhập từ khóa tìm kiếm...',
    value,
    onChange,
    onSubmit,
    onReset,
    loading = false,
}: AdminSearchBarProps) {
    return (
        <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
                <form
                    className="row g-3 align-items-end"
                    onSubmit={onSubmit}
                >
                    <div className="col-12 col-md-8 col-lg-9">
                        <label
                            htmlFor={inputId}
                            className="form-label fw-semibold"
                        >
                            {label}
                        </label>

                        <input
                            id={inputId}
                            type="search"
                            className="form-control"
                            placeholder={placeholder}
                            value={value}
                            onChange={(event) =>
                                onChange(event.target.value)
                            }
                            disabled={loading}
                        />
                    </div>

                    <div className="col-12 col-md-4 col-lg-3 d-flex gap-2">
                        <button
                            type="submit"
                            className="btn btn-success flex-grow-1"
                            disabled={loading}
                        >
                            <i
                                className="bi bi-search me-2"
                                aria-hidden="true"
                            />
                            Tìm kiếm
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={onReset}
                            disabled={loading}
                        >
                            Xóa lọc
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
