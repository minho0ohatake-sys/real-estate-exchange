import { useEffect, useId, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import AdminPageHeader from './AdminPageHeader'
import AdminSearchBar from './AdminSearchBar'
import AdminTable from './AdminTable'
import type { AdminTableColumn } from './AdminTable'
import AdminPagination from './AdminPagination'
import AdminModal from './AdminModal'
import AdminConfirmDialog from './AdminConfirmDialog'
import { useToast } from '../../../components/toast/useToast'
import { getApiErrorMessage } from '../../../utils/apiError'
import type { CatalogPageResponse } from '../../../types/catalog'

/** Kiểu input được hỗ trợ trong form danh mục. */
export type AdminFieldType =
    | 'text'
    | 'textarea'
    | 'number'
    | 'email'
    | 'tel'
    | 'url'

/** Mô tả một trường trong form thêm/sửa. */
export interface AdminFieldConfig<T> {
    key: keyof T & string
    label: string
    type?: AdminFieldType
    required?: boolean
    maxLength?: number
    placeholder?: string
    rows?: number
    step?: string
    /** Class cho cột Bootstrap, mặc định textarea chiếm 12 cột. */
    colClassName?: string
    /** Chỉ hiển thị khi thêm mới, ẩn khi chỉnh sửa (ví dụ khóa chính thủ công). */
    createOnly?: boolean
}

/** Mô tả một cột trong bảng danh sách. */
export interface AdminColumnConfig<T> {
    key: keyof T & string
    label: string
    className?: string
    render?: (row: T) => ReactNode
}

/** Cấu hình đầy đủ cho một trang quản trị danh mục. */
export interface AdminEntityConfig<T extends { id: number }> {
    key: string
    title: string
    description: string
    singular: string
    endpoint: string
    searchable?: boolean
    searchPlaceholder?: string
    columns: AdminColumnConfig<T>[]
    fields: AdminFieldConfig<T>[]
}

interface AdminEntityPageProps<T extends { id: number }> {
    config: AdminEntityConfig<T>
}

const PAGE_SIZE = 10

/**
 * Trang CRUD dùng chung cho các bảng danh mục đơn giản.
 *
 * Chức năng:
 * - Danh sách + tìm kiếm + phân trang.
 * - Thêm/sửa bằng modal sinh tự động từ config.
 * - Xóa có xác nhận.
 * - Hiển thị toast và lỗi API thống nhất.
 *
 * Nhờ component này, mỗi bảng chỉ cần khai báo cột và trường dữ liệu
 * thay vì lặp lại toàn bộ logic CRUD.
 */
export default function AdminEntityPage<T extends { id: number }>({
    config,
}: AdminEntityPageProps<T>) {
    const toast = useToast()
    const formId = useId()

    const [records, setRecords] = useState<T[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingRecord, setEditingRecord] = useState<T | null>(null)
    const [form, setForm] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    const [deleteTarget, setDeleteTarget] = useState<T | null>(null)
    const [deleting, setDeleting] = useState(false)

    // Form rỗng được tạo từ danh sách trường trong config.
    const emptyForm = useMemo(() => {
        const values: Record<string, string> = {}

        for (const field of config.fields) {
            values[field.key] = ''
        }

        return values
    }, [config.fields])

    /**
     * Tải danh sách từ API.
     * Chỉ gọi /search khi có từ khóa và config cho phép tìm kiếm.
     */
    useEffect(() => {
        const controller = new AbortController()

        async function loadRecords() {
            try {
                setLoading(true)
                setError('')

                const params = new URLSearchParams({
                    page: String(currentPage),
                    size: String(PAGE_SIZE),
                })

                let url = config.endpoint

                if (config.searchable && searchKeyword.trim()) {
                    url = `${config.endpoint}/search`
                    params.set('keyword', searchKeyword.trim())
                }

                // Gửi JWT nếu có để dùng được cả endpoint công khai và ADMIN.
                const token = sessionStorage.getItem('token')

                const response = await fetch(
                    `${url}?${params.toString()}`,
                    {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            `Không thể tải danh sách ${config.singular}.`,
                        ),
                    )
                }

                const data: CatalogPageResponse<T> =
                    await response.json()

                setRecords(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : `Không thể tải danh sách ${config.singular}.`,
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadRecords()

        return () => controller.abort()
    }, [
        config.endpoint,
        config.searchable,
        config.singular,
        currentPage,
        searchKeyword,
        refreshKey,
    ])

    /** Áp dụng từ khóa tìm kiếm. */
    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }

    /** Xóa bộ lọc tìm kiếm. */
    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    /** Mở modal thêm mới. */
    function openCreateModal() {
        setEditingRecord(null)
        setForm({ ...emptyForm })
        setFormError('')
        setFormMode('create')
    }

    /** Mở modal chỉnh sửa với dữ liệu của bản ghi. */
    function openEditModal(record: T) {
        const values: Record<string, string> = {}

        for (const field of config.fields) {
            const value = record[field.key]
            values[field.key] = value == null ? '' : String(value)
        }

        setEditingRecord(record)
        setForm(values)
        setFormError('')
        setFormMode('edit')
    }

    /** Đóng modal thêm/sửa. */
    function closeFormModal() {
        if (saving) {
            return
        }

        setFormMode(null)
        setEditingRecord(null)
        setFormError('')
    }

    /** Cập nhật một trường trong form. */
    function updateFormField(field: string, value: string) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
    }

    /**
     * Chuyển dữ liệu form thành payload.
     * Chuỗi rỗng thành null; trường number được ép kiểu số.
     */
    function buildPayload(): Record<string, unknown> {
        const payload: Record<string, unknown> = {}

        for (const field of config.fields) {
            const rawValue = form[field.key]?.trim() ?? ''

            if (rawValue === '') {
                payload[field.key] = null
                continue
            }

            if (field.type === 'number') {
                const numberValue = Number(rawValue)
                payload[field.key] = Number.isFinite(numberValue)
                    ? numberValue
                    : null
            } else {
                payload[field.key] = rawValue
            }
        }

        return payload
    }

    /** Lưu bản ghi mới hoặc cập nhật bản ghi đang sửa. */
    async function handleSave() {
        // Kiểm tra các trường bắt buộc trước khi gọi API.
        for (const field of config.fields) {
            if (field.required && !form[field.key]?.trim()) {
                setFormError(`Vui lòng nhập ${field.label.toLowerCase()}.`)
                return
            }
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const isEdit = formMode === 'edit' && editingRecord !== null

        try {
            setSaving(true)
            setFormError('')

            const response = await fetch(
                isEdit
                    ? `${config.endpoint}/${editingRecord.id}`
                    : config.endpoint,
                {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(buildPayload()),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? `Cập nhật ${config.singular} thất bại.`
                            : `Thêm ${config.singular} thất bại.`,
                    ),
                )
            }

            toast.success(
                isEdit
                    ? `Đã cập nhật ${config.singular}.`
                    : `Đã thêm ${config.singular} mới.`,
            )

            setFormMode(null)
            setEditingRecord(null)

            if (!isEdit) {
                setCurrentPage(0)
            }

            setRefreshKey((value) => value + 1)
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : `Không thể lưu ${config.singular}.`

            setFormError(message)
            toast.error(message)
        } finally {
            setSaving(false)
        }
    }

    /** Xóa bản ghi sau khi người dùng xác nhận. */
    async function handleDelete() {
        if (!deleteTarget) {
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setDeleting(true)

            const response = await fetch(
                `${config.endpoint}/${deleteTarget.id}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        `Xóa ${config.singular} thất bại.`,
                    ),
                )
            }

            toast.success(`Đã xóa ${config.singular}.`)

            setDeleteTarget(null)

            if (records.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : `Không thể xóa ${config.singular}.`

            toast.error(message)
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    /** Lấy tên hiển thị của bản ghi để dùng trong thông báo xóa. */
    function getRecordName(record: T): string {
        const value = (record as Record<string, unknown>).name
        return typeof value === 'string' && value.trim()
            ? value
            : `#${record.id}`
    }

    // Chuyển config cột sang cấu trúc của AdminTable.
    const columns: AdminTableColumn<T>[] = [
        ...config.columns.map((column) => ({
            key: column.key,
            header: column.label,
            className: column.className,
            render:
                column.render ??
                ((row: T) => {
                    const value = row[column.key]
                    return value == null || value === ''
                        ? '—'
                        : String(value)
                }),
        })),
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (record: T) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        title={`Sửa ${config.singular}`}
                        onClick={() => openEditModal(record)}
                    >
                        <i
                            className="bi bi-pencil-square"
                            aria-hidden="true"
                        />
                        <span className="ms-1">Sửa</span>
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        title={`Xóa ${config.singular}`}
                        onClick={() => setDeleteTarget(record)}
                    >
                        <i className="bi bi-trash" aria-hidden="true" />
                        <span className="ms-1">Xóa</span>
                    </button>
                </div>
            ),
        },
    ]

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title={config.title}
                description={config.description}
                actionLabel={`Thêm ${config.singular}`}
                onAction={openCreateModal}
            />

            {config.searchable && (
                <AdminSearchBar
                    inputId={`${config.key}-keyword`}
                    label={`Tìm kiếm ${config.singular}`}
                    placeholder={
                        config.searchPlaceholder ??
                        `Nhập tên ${config.singular}...`
                    }
                    value={keyword}
                    onChange={setKeyword}
                    onSubmit={handleSearch}
                    onReset={handleResetSearch}
                    loading={loading}
                />
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách {config.singular}
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} bản ghi
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={records}
                    loading={loading}
                    error={error}
                    emptyMessage={`Không tìm thấy ${config.singular} nào.`}
                    rowKey={(record) => record.id}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {/* Modal thêm/sửa được sinh tự động từ config.fields */}
            {formMode && (
                <AdminModal
                    title={
                        formMode === 'create'
                            ? `Thêm ${config.singular}`
                            : `Sửa ${config.singular}`
                    }
                    onClose={closeFormModal}
                    closeDisabled={saving}
                    footer={
                        <>
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={closeFormModal}
                                disabled={saving}
                            >
                                Hủy
                            </button>

                            <button
                                type="submit"
                                form={formId}
                                className="btn btn-success"
                                disabled={saving}
                            >
                                {saving && (
                                    <span
                                        className="spinner-border spinner-border-sm me-2"
                                        aria-hidden="true"
                                    />
                                )}
                                {formMode === 'create'
                                    ? 'Thêm mới'
                                    : 'Lưu thay đổi'}
                            </button>
                        </>
                    }
                >
                    <form
                        id={formId}
                        onSubmit={(event) => {
                            event.preventDefault()
                            void handleSave()
                        }}
                    >
                        {formError && (
                            <div
                                className="alert alert-danger"
                                role="alert"
                            >
                                {formError}
                            </div>
                        )}

                        <div className="row g-3">
                            {config.fields.map((field) => {
                                // Trường createOnly (ví dụ ID nhập tay) chỉ hiện khi thêm.
                                if (field.createOnly && formMode === 'edit') {
                                    return null
                                }

                                const isTextarea =
                                    field.type === 'textarea'

                                const inputId = `${formId}-${field.key}`

                                return (
                                    <div
                                        key={field.key}
                                        className={
                                            field.colClassName ??
                                            (isTextarea
                                                ? 'col-12'
                                                : 'col-12 col-md-6')
                                        }
                                    >
                                        <label
                                            htmlFor={inputId}
                                            className="form-label fw-semibold"
                                        >
                                            {field.label}

                                            {field.required && (
                                                <span className="text-danger ms-1">
                                                    *
                                                </span>
                                            )}
                                        </label>

                                        {isTextarea ? (
                                            <textarea
                                                id={inputId}
                                                className="form-control"
                                                rows={field.rows ?? 3}
                                                value={
                                                    form[field.key] ?? ''
                                                }
                                                onChange={(event) =>
                                                    updateFormField(
                                                        field.key,
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={field.maxLength}
                                                placeholder={field.placeholder}
                                                required={field.required}
                                                disabled={saving}
                                            />
                                        ) : (
                                            <input
                                                id={inputId}
                                                type={field.type ?? 'text'}
                                                className="form-control"
                                                value={
                                                    form[field.key] ?? ''
                                                }
                                                onChange={(event) =>
                                                    updateFormField(
                                                        field.key,
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={field.maxLength}
                                                placeholder={field.placeholder}
                                                step={field.step}
                                                required={field.required}
                                                disabled={saving}
                                            />
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </form>
                </AdminModal>
            )}

            {/* Hộp thoại xác nhận xóa */}
            {deleteTarget && (
                <AdminConfirmDialog
                    title={`Xóa ${config.singular}`}
                    message={`Bạn có chắc muốn xóa ${config.singular} "${getRecordName(
                        deleteTarget,
                    )}"? Thao tác này không thể hoàn tác.`}
                    processing={deleting}
                    onConfirm={() => {
                        void handleDelete()
                    }}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    )
}
