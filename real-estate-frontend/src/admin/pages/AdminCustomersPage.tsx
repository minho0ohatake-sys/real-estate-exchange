import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import CustomerFormModal from '../components/CustomerModal/CustomerFormModal'
import CustomerDetailModal from '../components/CustomerModal/CustomerDetailModal'
import {
    EMPTY_CUSTOMER_FORM,
    customerFormToPayload,
    customerToForm,
} from '../components/CustomerModal/customerForm'
import type { CustomerFormValues } from '../components/CustomerModal/customerForm'
import type { Customer, CustomerResponse } from '../../types/customer'
import { useToast } from '../../components/toast/useToast'
import SearchableSelect from '../../components/SearchableSelect'
import { getApiErrorMessage } from '../../utils/apiError'

const API_URL = `${API_ROOT}/customers`
const DEFAULT_PAGE_SIZE = '10'

/** Các lựa chọn số dòng hiển thị trên mỗi trang. */
const PAGE_SIZE_OPTIONS = [
    { value: '10', label: '10 dòng/trang' },
    { value: '20', label: '20 dòng/trang' },
    { value: '50', label: '50 dòng/trang' },
]

/** Hiển thị ngày theo định dạng Việt Nam. */
function formatDate(value: string | null): string {
    if (!value) {
        return '—'
    }

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return value
    }

    return date.toLocaleDateString('vi-VN')
}

/**
 * Trang quản lý khách hàng.
 *
 * Chức năng:
 * - Xem danh sách, tìm kiếm, phân trang.
 * - Thêm, sửa, xóa khách hàng.
 * - Xem số bất động sản của từng khách hàng.
 * - Xem chi tiết và danh sách bất động sản của khách hàng.
 */
export default function AdminCustomersPage() {
    const toast = useToast()
    const role = sessionStorage.getItem('role')
    const isAdmin = role === 'ADMIN'

    // Dữ liệu danh sách và trạng thái tải.
    const [customers, setCustomers] = useState<Customer[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Từ khóa đang gõ và từ khóa đã áp dụng để tìm kiếm.
    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    // Phân trang do backend trả về.
    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)

    // Số dòng mỗi trang, cho phép Admin thay đổi.
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

    // Tăng giá trị này để buộc tải lại danh sách sau khi thêm/sửa/xóa.
    const [refreshKey, setRefreshKey] = useState(0)

    // Trạng thái modal thêm/sửa.
    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(
        null,
    )
    const [form, setForm] = useState<CustomerFormValues>({
        ...EMPTY_CUSTOMER_FORM,
    })
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    // Khách hàng đang xem chi tiết.
    const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null)

    // Khách hàng đang chờ xác nhận xóa.
    const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(
        null,
    )
    const [deleting, setDeleting] = useState(false)

    /**
     * Tải danh sách khách hàng từ backend.
     * Nếu có từ khóa thì gọi API /search, ngược lại gọi API danh sách.
     */
    useEffect(() => {
        const controller = new AbortController()

        async function fetchCustomers() {
            try {
                setLoading(true)
                setError('')

                const params = new URLSearchParams({
                    page: String(currentPage),
                    size: pageSize,
                })

                let url = API_URL

                if (searchKeyword.trim()) {
                    url = `${API_URL}/search`
                    params.set('keyword', searchKeyword.trim())
                }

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
                            'Không thể tải danh sách khách hàng.',
                        ),
                    )
                }

                const data: CustomerResponse = await response.json()

                setCustomers(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách khách hàng.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void fetchCustomers()

        return () => controller.abort()
    }, [currentPage, pageSize, searchKeyword, refreshKey])

    /** Áp dụng từ khóa tìm kiếm và quay về trang đầu. */
    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }

    /** Xóa từ khóa và bộ lọc hiện tại. */
    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    /** Mở modal thêm khách hàng với dữ liệu trống. */
    function openCreateModal() {
        setEditingCustomer(null)
        setForm({ ...EMPTY_CUSTOMER_FORM })
        setFormError('')
        setFormMode('create')
    }

    /** Mở modal sửa khách hàng với dữ liệu hiện tại. */
    function openEditModal(customer: Customer) {
        setEditingCustomer(customer)
        setForm(customerToForm(customer))
        setFormError('')
        setFormMode('edit')
    }

    /** Đóng modal thêm/sửa và xóa trạng thái lỗi. */
    function closeFormModal() {
        if (saving) {
            return
        }

        setFormMode(null)
        setEditingCustomer(null)
        setFormError('')
    }

    /**
     * Gửi dữ liệu form lên backend.
     * Dùng POST khi thêm mới và PUT khi chỉnh sửa.
     */
    async function handleSave() {
        if (!form.contactName.trim()) {
            setFormError('Vui lòng nhập tên khách hàng.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const isEdit = formMode === 'edit' && editingCustomer !== null

        try {
            setSaving(true)
            setFormError('')

            const response = await fetch(
                isEdit ? `${API_URL}/${editingCustomer.id}` : API_URL,
                {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(customerFormToPayload(form)),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? 'Cập nhật khách hàng thất bại.'
                            : 'Thêm khách hàng thất bại.',
                    ),
                )
            }

            toast.success(
                isEdit
                    ? 'Đã cập nhật khách hàng.'
                    : 'Đã thêm khách hàng mới.',
            )

            setFormMode(null)
            setEditingCustomer(null)

            // Khi thêm mới, quay về trang đầu vì danh sách sắp xếp mới nhất trước.
            // Khi sửa, giữ nguyên trang hiện tại.
            if (!isEdit) {
                setCurrentPage(0)
            }

            setRefreshKey((value) => value + 1)
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể lưu khách hàng.'

            setFormError(message)
            toast.error(message)
        } finally {
            setSaving(false)
        }
    }

    /**
     * Xóa khách hàng sau khi người dùng xác nhận.
     * Backend sẽ trả 409 nếu khách hàng còn bất động sản liên kết.
     */
    async function handleDelete() {
        if (!deletingCustomer) {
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
                `${API_URL}/${deletingCustomer.id}`,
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
                        'Xóa khách hàng thất bại.',
                    ),
                )
            }

            toast.success('Đã xóa khách hàng.')

            setDeletingCustomer(null)

            // Nếu vừa xóa dòng cuối của trang, quay về trang trước.
            if (customers.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa khách hàng.'

            toast.error(message)
            setDeletingCustomer(null)
        } finally {
            setDeleting(false)
        }
    }

    // Cấu hình các cột của bảng khách hàng.
    const columns: AdminTableColumn<Customer>[] = [
        {
            key: 'id',
            header: 'ID',
            render: (customer) => customer.id,
        },
        {
            key: 'contactName',
            header: 'Khách hàng',
            render: (customer) => (
                <div>
                    <div className="fw-semibold">
                        {customer.contactName || '—'}
                    </div>
                    <div className="small text-secondary">
                        {customer.contactTitle || 'Chưa cập nhật chức danh'}
                    </div>
                </div>
            ),
        },
        {
            key: 'mobile',
            header: 'Điện thoại',
            render: (customer) => customer.mobile || '—',
        },
        {
            key: 'email',
            header: 'Email',
            render: (customer) => customer.email || '—',
        },
        {
            key: 'realEstateCount',
            header: 'Số BĐS',
            className: 'text-center',
            render: (customer) => {
                const count = customer.realEstateCount ?? 0

                return (
                    <span
                        className={`badge ${count > 0 ? 'text-bg-primary' : 'text-bg-secondary'}`}
                    >
                        {count}
                    </span>
                )
            },
        },
        {
            key: 'createDate',
            header: 'Ngày tạo',
            render: (customer) => formatDate(customer.createDate),
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (customer) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        title="Xem chi tiết khách hàng"
                        onClick={() => setDetailCustomer(customer)}
                    >
                        <i className="bi bi-eye" aria-hidden="true" />
                        <span className="ms-1">Xem</span>
                    </button>

                    {isAdmin && (
                        <>
                            <button
                                type="button"
                                className="btn btn-outline-success btn-sm"
                                title="Sửa khách hàng"
                                onClick={() => openEditModal(customer)}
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
                                title="Xóa khách hàng"
                                onClick={() =>
                                    setDeletingCustomer(customer)
                                }
                            >
                                <i
                                    className="bi bi-trash"
                                    aria-hidden="true"
                                />
                                <span className="ms-1">Xóa</span>
                            </button>
                        </>
                    )}
                </div>
            ),
        },
    ]

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title="Quản lý khách hàng"
                description="Tra cứu thông tin khách hàng và số bất động sản đang liên kết."
                actionLabel={isAdmin ? 'Thêm khách hàng' : undefined}
                onAction={isAdmin ? openCreateModal : undefined}
            />

            <AdminSearchBar
                inputId="admin-customer-keyword"
                label="Tìm kiếm khách hàng"
                placeholder="Nhập tên, email hoặc số điện thoại..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách khách hàng
                    </h2>

                    <div className="d-flex flex-wrap align-items-center gap-3">
                        <span className="text-secondary small">
                            Tổng số: {totalElements} khách hàng
                        </span>

                        <div style={{ width: 150 }}>
                            <SearchableSelect
                                id="customer-page-size"
                                value={pageSize}
                                options={PAGE_SIZE_OPTIONS}
                                onChange={(value) => {
                                    setPageSize(value)
                                    setCurrentPage(0)
                                }}
                                placeholder="Số dòng"
                                searchable={false}
                                ariaLabel="Số dòng mỗi trang"
                            />
                        </div>
                    </div>
                </div>

                <AdminTable
                    columns={columns}
                    rows={customers}
                    loading={loading}
                    error={error}
                    emptyMessage="Không tìm thấy khách hàng nào."
                    rowKey={(customer) => customer.id}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {/* Modal thêm/sửa khách hàng */}
            {formMode && (
                <CustomerFormModal
                    mode={formMode}
                    values={form}
                    onChange={setForm}
                    error={formError}
                    saving={saving}
                    onClose={closeFormModal}
                    onSubmit={() => {
                        void handleSave()
                    }}
                />
            )}

            {/* Modal xem chi tiết và bất động sản của khách hàng */}
            {detailCustomer && (
                <CustomerDetailModal
                    customer={detailCustomer}
                    onClose={() => setDetailCustomer(null)}
                />
            )}

            {/* Hộp thoại xác nhận xóa */}
            {deletingCustomer && (
                <AdminConfirmDialog
                    title="Xóa khách hàng"
                    message={`Bạn có chắc muốn xóa khách hàng "${
                        deletingCustomer.contactName ||
                        `#${deletingCustomer.id}`
                    }"? Thao tác này không thể hoàn tác.`}
                    processing={deleting}
                    onConfirm={() => {
                        void handleDelete()
                    }}
                    onCancel={() => setDeletingCustomer(null)}
                />
            )}
        </div>
    )
}
