import { useEffect, useMemo, useRef, useState } from 'react'

/** Một lựa chọn trong dropdown. */
export interface SearchableSelectOption {
    value: string
    label: string
}

interface SearchableSelectProps {
    /** ID của nút chọn, dùng để nối với label. */
    id?: string
    /** Giá trị đang chọn. */
    value: string
    /** Danh sách lựa chọn. */
    options: SearchableSelectOption[]
    /** Cập nhật giá trị khi chọn. */
    onChange: (value: string) => void
    /** Nội dung hiển thị khi chưa chọn. */
    placeholder?: string
    /** Gợi ý trong ô tìm kiếm. */
    searchPlaceholder?: string
    /** Khóa dropdown. */
    disabled?: boolean
    /** Số option tối đa render mỗi lần để tránh lag với danh sách lớn. */
    maxVisibleOptions?: number
    /** Class bổ sung cho nút chọn (ví dụ form-control-lg). */
    className?: string
    /** Có hiển thị ô tìm kiếm trong menu hay không. */
    searchable?: boolean
    /** Nhãn accessibility khi không có <label htmlFor>. */
    ariaLabel?: string
}

/**
 * Dropdown tự render thay cho <select> native.
 *
 * Lý do:
 * - Popup của <select> native có thể rộng hơn khung và tràn ra ngoài màn hình,
 *   đặc biệt trên mobile/tablet khi option có nội dung dài.
 * - Component này giới hạn menu trong đúng chiều rộng của ô nhập
 *   (`left: 0; right: 0`) nên không thể tràn ngang.
 * - Có ô tìm kiếm để lọc nhanh danh sách tỉnh/huyện/xã/đường rất dài.
 */
export default function SearchableSelect({
    id,
    value,
    options,
    onChange,
    placeholder = '-- Chọn --',
    searchPlaceholder = 'Tìm kiếm...',
    disabled = false,
    maxVisibleOptions = 100,
    className = '',
    searchable = true,
    ariaLabel,
}: SearchableSelectProps) {
    const [open, setOpen] = useState(false)
    const [keyword, setKeyword] = useState('')

    const wrapperRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)

    // Tìm option tương ứng với giá trị đang chọn.
    const selectedOption = useMemo(
        () => options.find((option) => option.value === value),
        [options, value],
    )

    // Lọc option theo từ khóa, không phân biệt hoa/thường.
    const filteredOptions = useMemo(() => {
        const normalized = keyword.trim().toLowerCase()

        if (!normalized) {
            return options
        }

        return options.filter((option) =>
            option.label.toLowerCase().includes(normalized),
        )
    }, [keyword, options])

    // Chỉ render tối đa maxVisibleOptions để danh sách 10.000+ dòng không lag.
    const visibleOptions = useMemo(
        () => filteredOptions.slice(0, maxVisibleOptions),
        [filteredOptions, maxVisibleOptions],
    )

    // Đóng dropdown khi click ra ngoài.
    useEffect(() => {
        if (!open) {
            return
        }

        function handlePointerDown(event: MouseEvent) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target as Node)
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

    // Khi mở dropdown, đưa focus vào ô tìm kiếm (nếu có).
    useEffect(() => {
        if (open && searchable) {
            searchRef.current?.focus()
        }
    }, [open, searchable])

    function handleSelect(optionValue: string) {
        onChange(optionValue)
        setOpen(false)
        setKeyword('')
    }

    function handleToggle() {
        if (disabled) {
            return
        }

        setOpen((previous) => !previous)
        setKeyword('')
    }

    return (
        <div className="searchable-select" ref={wrapperRef}>
            <button
                id={id}
                type="button"
                className={`form-control searchable-select-trigger ${open ? 'is-open' : ''} ${className}`}
                onClick={handleToggle}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
            >
                <span
                    className={
                        selectedOption ? '' : 'text-secondary'
                    }
                >
                    {selectedOption?.label ?? placeholder}
                </span>

                <i
                    className={`bi bi-chevron-${open ? 'up' : 'down'} searchable-select-caret`}
                    aria-hidden="true"
                />
            </button>

            {open && (
                <div className="searchable-select-menu" role="listbox">
                    {searchable && (
                        <div className="p-2 border-bottom">
                            <input
                                ref={searchRef}
                                type="search"
                                className="form-control form-control-sm"
                                placeholder={searchPlaceholder}
                                value={keyword}
                                onChange={(event) =>
                                    setKeyword(event.target.value)
                                }
                            />
                        </div>
                    )}

                    <div className="searchable-select-options">
                        {visibleOptions.length === 0 ? (
                            <div className="px-3 py-2 small text-secondary">
                                Không tìm thấy lựa chọn phù hợp.
                            </div>
                        ) : (
                            visibleOptions.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="option"
                                    aria-selected={
                                        option.value === value
                                    }
                                    className={`searchable-select-option ${
                                        option.value === value
                                            ? 'is-selected'
                                            : ''
                                    }`}
                                    onClick={() =>
                                        handleSelect(option.value)
                                    }
                                >
                                    {option.label}
                                </button>
                            ))
                        )}

                        {filteredOptions.length > visibleOptions.length && (
                            <div className="px-3 py-2 small text-secondary">
                                Còn{' '}
                                {filteredOptions.length -
                                    visibleOptions.length}{' '}
                                kết quả. Gõ để thu hẹp danh sách.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
