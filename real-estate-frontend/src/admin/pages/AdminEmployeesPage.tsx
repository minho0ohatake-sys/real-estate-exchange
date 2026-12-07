import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminModal from '../components/common/AdminModal'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import SearchableSelect from '../../components/SearchableSelect'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'
import type {
    Employee,
    EmployeePageResponse,
} from '../../types/employee'

const API_URL = `${API_ROOT}/employees`
const PAGE_SIZE = 10

/** Lựa chọn vai trò tài khoản. */
const USER_LEVEL_OPTIONS = [
    { value: '0', label: 'Khách hàng' },
    { value: '1', label: 'HomeSeller' },
    { value: '2', label: 'Quản trị viên' },
]

/** Lựa chọn trạng thái kích hoạt. */
const ACTIVATED_OPTIONS = [
    { value: 'Y', label: 'Đang hoạt động' },
    { value: 'N', label: 'Đã khóa' },
]

/** Dữ liệu form thêm/sửa nhân viên. */
interface EmployeeForm {
    lastName: string
    firstName: string
    username: string
    email: string
    password: string
    title: string
    titleOfCourtesy: string
    homePhone: string
    extension: string
    address: string
    city: string
    region: string
    postalCode: string
    country: string
    activated: string
    userLevel: string
    reportsTo: string
    notes: string
    photo: string
    birthDate: string
    hireDate: string
}

const EMPTY_FORM: EmployeeForm = {
    lastName: '',
    firstName: '',
    username: '',
    email: '',
    password: '',
    title: '',
    titleOfCourtesy: '',
    homePhone: '',
    extension: '',
    address: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    activated: 'Y',
    userLevel: '0',
    reportsTo: '',
    notes: '',
    photo: '',
    birthDate: '',
    hireDate: '',
}

/** Chuyển giá trị API sang chuỗi cho input. */
function toInput(value: string | number | null | undefined): string {
    return value == null ? '' : String(value)
}

/** Chuyển chuỗi rỗng thành null. */
function trimOrNull(value: string): string | null {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
}

/** Chuyển chuỗi nhập thành số hoặc null. */
function numberOrNull(value: string): number | null {
    if (!value.trim()) {
        return null
    }

    const number = Number(value)
    return Number.isFinite(number) ? number : null
}

/**
 * Chuyển giá trị input date (YYYY-MM-DD) sang LocalDateTime cho backend.
 * Nếu để trống thì trả null.
 */
function toDateTime(value: string): string | null {
    if (!value.trim()) {
        return null
    }

    return value.includes('T') ? value : `${value}T00:00:00`
}

/** Lấy phần ngày (YYYY-MM-DD) từ chuỗi datetime của API. */
function toDateInput(value: string | null): string {
    return value ? value.slice(0, 10) : ''
}

/** Hiển thị vai trò từ userLevel. */
function getRoleLabel(level: number | null): string {
    if (level === 2) {
        return 'Quản trị viên'
    }

    if (level === 1) {
        return 'HomeSeller'
    }

    return 'Khách hàng'
}

/**
 * Trang quản lý nhân viên.
 *
 * Lưu ý: API dùng khóa chính `employeeID` thay vì `id`.
 * Mật khẩu chỉ bắt buộc khi tạo mới; khi sửa, để trống để giữ mật khẩu cũ.
 */
export default function AdminEmployeesPage() {
    // Hàm show có identity ổn định, dùng an toàn trong dependency useEffect.
    const { show } = useToast()

    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(
        null,
    )
    const [form, setForm] = useState<EmployeeForm>({ ...EMPTY_FORM })
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)
    // Khi sửa, mật khẩu hiện tại không hiển thị; chỉ hiện ô nhập khi Admin
    // chủ động chọn đổi mật khẩu.
    const [changePassword, setChangePassword] = useState(false)

    const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null)
    const [deleting, setDeleting] = useState(false)

    /** Tải danh sách nhân viên; dùng /search khi có từ khóa. */
    useEffect(() => {
        const controller = new AbortController()

        async function loadEmployees() {
            try {
                setLoading(true)
                setError('')

                const params = new URLSearchParams({
                    page: String(currentPage),
                    size: String(PAGE_SIZE),
                })

                let url = API_URL

                if (searchKeyword.trim()) {
                    url = `${API_URL}/search`
                    params.set('keyword', searchKeyword.trim())
                }

                const token = sessionStorage.getItem('token')

                if (!token) {
                    throw new Error(
                        'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
                    )
                }

                const response = await fetch(
                    `${url}?${params.toString()}`,
                    {
                        signal: controller.signal,
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách nhân viên.',
                        ),
                    )
                }

                const data: EmployeePageResponse = await response.json()

                setEmployees(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách nhân viên.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadEmployees()

        return () => controller.abort()
    }, [currentPage, searchKeyword, refreshKey])

    /** Áp dụng từ khóa tìm kiếm. */
    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }

    /** Xóa bộ lọc. */
    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    /** Mở modal thêm nhân viên. */
    function openCreateModal() {
        setEditingEmployee(null)
        setForm({ ...EMPTY_FORM })
        setFormError('')
        setChangePassword(false)
        setFormMode('create')
    }

    /** Mở modal sửa nhân viên. */
    function openEditModal(employee: Employee) {
        setEditingEmployee(employee)
        setChangePassword(false)
        setForm({
            lastName: employee.lastName ?? '',
            firstName: employee.firstName ?? '',
            username: employee.username ?? '',
            email: employee.email ?? '',
            password: '',
            title: employee.title ?? '',
            titleOfCourtesy: employee.titleOfCourtesy ?? '',
            homePhone: employee.homePhone ?? '',
            extension: employee.extension ?? '',
            address: employee.address ?? '',
            city: employee.city ?? '',
            region: employee.region ?? '',
            postalCode: employee.postalCode ?? '',
            country: employee.country ?? '',
            activated: employee.activated ?? '',
            userLevel: toInput(employee.userLevel),
            reportsTo: toInput(employee.reportsTo),
            notes: employee.notes ?? '',
            photo: employee.photo ?? '',
            birthDate: toDateInput(employee.birthDate),
            hireDate: toDateInput(employee.hireDate),
        })
        setFormError('')
        setFormMode('edit')
    }

    /** Đóng modal thêm/sửa. */
    function closeFormModal() {
        if (saving) {
            return
        }

        setFormMode(null)
        setEditingEmployee(null)
        setFormError('')
        setChangePassword(false)
    }

    /** Cập nhật một trường trong form. */
    function updateField(field: keyof EmployeeForm, value: string) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
    }

    /** Lưu nhân viên mới hoặc cập nhật nhân viên đang sửa. */
    async function handleSave() {
        if (!form.lastName.trim() || !form.firstName.trim()) {
            setFormError('Vui lòng nhập họ và tên nhân viên.')
            return
        }

        if (!form.username.trim()) {
            setFormError('Vui lòng nhập tên đăng nhập.')
            return
        }

        if (!form.email.trim()) {
            setFormError('Vui lòng nhập email.')
            return
        }

        const isEdit = formMode === 'edit' && editingEmployee !== null

        if (!isEdit && form.password.trim().length < 8) {
            setFormError('Mật khẩu phải có ít nhất 8 ký tự.')
            return
        }

        if (isEdit && changePassword
            && form.password.trim().length < 8) {
            setFormError('Mật khẩu mới phải có ít nhất 8 ký tự.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const payload: Record<string, unknown> = {
            lastName: form.lastName.trim(),
            firstName: form.firstName.trim(),
            username: trimOrNull(form.username),
            email: trimOrNull(form.email),
            title: trimOrNull(form.title),
            titleOfCourtesy: trimOrNull(form.titleOfCourtesy),
            homePhone: trimOrNull(form.homePhone),
            extension: trimOrNull(form.extension),
            address: trimOrNull(form.address),
            city: trimOrNull(form.city),
            region: trimOrNull(form.region),
            postalCode: trimOrNull(form.postalCode),
            country: trimOrNull(form.country),
            activated: trimOrNull(form.activated),
            userLevel: numberOrNull(form.userLevel) ?? 0,
            reportsTo: numberOrNull(form.reportsTo),
            notes: trimOrNull(form.notes),
            photo: trimOrNull(form.photo),
            birthDate: toDateTime(form.birthDate),
            hireDate: toDateTime(form.hireDate),
        }

        // Khi sửa, chỉ gửi mật khẩu nếu Admin chủ động chọn đổi mật khẩu.
        if ((!isEdit || changePassword) && form.password.trim()) {
            payload.password = form.password.trim()
        }

        try {
            setSaving(true)
            setFormError('')

            const response = await fetch(
                isEdit
                    ? `${API_URL}/${editingEmployee.employeeID}`
                    : API_URL,
                {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(payload),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? 'Cập nhật nhân viên thất bại.'
                            : 'Thêm nhân viên thất bại.',
                    ),
                )
            }

            show(
                'success',
                isEdit
                    ? 'Đã cập nhật nhân viên.'
                    : 'Đã thêm nhân viên mới.',
            )

            setFormMode(null)
            setEditingEmployee(null)

            if (!isEdit) {
                setCurrentPage(0)
            }

            setRefreshKey((value) => value + 1)
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể lưu nhân viên.'

            setFormError(message)
            show('error', message)
        } finally {
            setSaving(false)
        }
    }

    /** Xóa nhân viên sau khi xác nhận. */
    async function handleDelete() {
        if (!deleteTarget) {
            return
        }

        const currentEmployeeId = sessionStorage.getItem('employeeId')

        // Không cho Admin tự xóa tài khoản đang đăng nhập.
        if (currentEmployeeId === String(deleteTarget.employeeID)) {
            show('error', 'Không thể xóa tài khoản đang đăng nhập.')
            setDeleteTarget(null)
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setDeleting(true)

            const response = await fetch(
                `${API_URL}/${deleteTarget.employeeID}`,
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
                        'Xóa nhân viên thất bại.',
                    ),
                )
            }

            show('success', 'Đã xóa nhân viên.')
            setDeleteTarget(null)

            if (employees.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa nhân viên.'

            show('error', message)
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    const columns: AdminTableColumn<Employee>[] = [
        {
            key: 'employeeID',
            header: 'ID',
            render: (employee) => employee.employeeID,
        },
        {
            key: 'fullName',
            header: 'Họ tên',
            render: (employee) => (
                <div>
                    <div className="fw-semibold">
                        {employee.lastName} {employee.firstName}
                    </div>
                    <div className="small text-secondary">
                        {employee.title || 'Chưa cập nhật chức danh'}
                    </div>
                </div>
            ),
        },
        {
            key: 'username',
            header: 'Tên đăng nhập',
            render: (employee) => employee.username || '—',
        },
        {
            key: 'email',
            header: 'Email',
            render: (employee) => employee.email || '—',
        },
        {
            key: 'role',
            header: 'Vai trò',
            render: (employee) => (
                <span
                    className={`badge ${
                        employee.userLevel === 2
                            ? 'text-bg-success'
                            : employee.userLevel === 1
                                ? 'text-bg-info'
                                : 'text-bg-secondary'
                    }`}
                >
                    {getRoleLabel(employee.userLevel)}
                </span>
            ),
        },
        {
            key: 'activated',
            header: 'Kích hoạt',
            render: (employee) => (
                <span
                    className={`badge ${
                        employee.activated === 'Y'
                            ? 'text-bg-success'
                            : 'text-bg-danger'
                    }`}
                >
                    {employee.activated === 'Y' ? 'Hoạt động' : 'Đã khóa'}
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (employee) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        title="Sửa nhân viên"
                        onClick={() => openEditModal(employee)}
                    >
                        <i className="bi bi-pencil-square" aria-hidden="true" />
                        <span className="ms-1">Sửa</span>
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        title="Xóa nhân viên"
                        onClick={() => setDeleteTarget(employee)}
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
                title="Quản lý nhân viên"
                description="Quản lý tài khoản nhân viên và quyền truy cập hệ thống."
                actionLabel="Thêm nhân viên"
                onAction={openCreateModal}
            />

            <AdminSearchBar
                inputId="employee-keyword"
                label="Tìm kiếm nhân viên"
                placeholder="Nhập tên, username, email hoặc thành phố..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách nhân viên
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} nhân viên
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={employees}
                    loading={loading}
                    error={error}
                    emptyMessage="Không tìm thấy nhân viên nào."
                    rowKey={(employee) => employee.employeeID}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {formMode && (
                <AdminModal
                    title={
                        formMode === 'create'
                            ? 'Thêm nhân viên'
                            : 'Sửa nhân viên'
                    }
                    size="xl"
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
                                form="employee-form"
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
                        id="employee-form"
                        onSubmit={(event) => {
                            event.preventDefault()
                            void handleSave()
                        }}
                    >
                        {formError && (
                            <div className="alert alert-danger" role="alert">
                                {formError}
                            </div>
                        )}

                        <div className="row g-3">
                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-last-name"
                                    className="form-label fw-semibold"
                                >
                                    Họ <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="employee-last-name"
                                    className="form-control"
                                    value={form.lastName}
                                    onChange={(event) =>
                                        updateField(
                                            'lastName',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={20}
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-first-name"
                                    className="form-label fw-semibold"
                                >
                                    Tên <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="employee-first-name"
                                    className="form-control"
                                    value={form.firstName}
                                    onChange={(event) =>
                                        updateField(
                                            'firstName',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={10}
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-username"
                                    className="form-label fw-semibold"
                                >
                                    Tên đăng nhập <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="employee-username"
                                    className="form-control"
                                    value={form.username}
                                    onChange={(event) =>
                                        updateField(
                                            'username',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={50}
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-email"
                                    className="form-label fw-semibold"
                                >
                                    Email <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="employee-email"
                                    type="email"
                                    className="form-control"
                                    value={form.email}
                                    onChange={(event) =>
                                        updateField('email', event.target.value)
                                    }
                                    maxLength={255}
                                    required
                                    disabled={saving}
                                />
                            </div>

                            {formMode === 'create' ? (
                                <div className="col-12 col-md-3">
                                    <label
                                        htmlFor="employee-password"
                                        className="form-label fw-semibold"
                                    >
                                        Mật khẩu{' '}
                                        <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        id="employee-password"
                                        type="password"
                                        className="form-control"
                                        value={form.password}
                                        onChange={(event) =>
                                            updateField(
                                                'password',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={255}
                                        minLength={8}
                                        autoComplete="new-password"
                                        required
                                        placeholder="Tối thiểu 8 ký tự"
                                        disabled={saving}
                                    />
                                </div>
                            ) : (
                                <>
                                    <div className="col-12 col-md-3">
                                        <div className="form-check mt-4 pt-2">
                                            <input
                                                id="employee-change-password"
                                                type="checkbox"
                                                className="form-check-input"
                                                checked={changePassword}
                                                onChange={(event) => {
                                                    setChangePassword(
                                                        event.target.checked,
                                                    )

                                                    if (
                                                        !event.target.checked
                                                    ) {
                                                        updateField(
                                                            'password',
                                                            '',
                                                        )
                                                    }
                                                }}
                                                disabled={saving}
                                            />
                                            <label
                                                className="form-check-label fw-semibold"
                                                htmlFor="employee-change-password"
                                            >
                                                Đổi mật khẩu
                                            </label>
                                        </div>

                                        <div className="form-text">
                                            Mật khẩu hiện tại không được hiển thị.
                                        </div>
                                    </div>

                                    {changePassword && (
                                        <div className="col-12 col-md-3">
                                            <label
                                                htmlFor="employee-password"
                                                className="form-label fw-semibold"
                                            >
                                                Mật khẩu mới{' '}
                                                <span className="text-danger">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                id="employee-password"
                                                type="password"
                                                className="form-control"
                                                value={form.password}
                                                onChange={(event) =>
                                                    updateField(
                                                        'password',
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={255}
                                                minLength={8}
                                                autoComplete="new-password"
                                                required
                                                placeholder="Tối thiểu 8 ký tự"
                                                disabled={saving}
                                            />
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-role"
                                    className="form-label fw-semibold"
                                >
                                    Vai trò
                                </label>
                                <SearchableSelect
                                    id="employee-role"
                                    value={form.userLevel}
                                    options={USER_LEVEL_OPTIONS}
                                    onChange={(value) =>
                                        updateField('userLevel', value)
                                    }
                                    placeholder="-- Chọn vai trò --"
                                    searchable={false}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-activated"
                                    className="form-label fw-semibold"
                                >
                                    Trạng thái
                                </label>
                                <SearchableSelect
                                    id="employee-activated"
                                    value={form.activated}
                                    options={ACTIVATED_OPTIONS}
                                    onChange={(value) =>
                                        updateField('activated', value)
                                    }
                                    placeholder="-- Chọn trạng thái --"
                                    searchable={false}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-title"
                                    className="form-label fw-semibold"
                                >
                                    Chức danh
                                </label>
                                <input
                                    id="employee-title"
                                    className="form-control"
                                    value={form.title}
                                    onChange={(event) =>
                                        updateField('title', event.target.value)
                                    }
                                    maxLength={30}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-courtesy"
                                    className="form-label fw-semibold"
                                >
                                    Danh xưng
                                </label>
                                <input
                                    id="employee-courtesy"
                                    className="form-control"
                                    value={form.titleOfCourtesy}
                                    onChange={(event) =>
                                        updateField(
                                            'titleOfCourtesy',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={25}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-phone"
                                    className="form-label fw-semibold"
                                >
                                    Điện thoại
                                </label>
                                <input
                                    id="employee-phone"
                                    type="tel"
                                    className="form-control"
                                    value={form.homePhone}
                                    onChange={(event) =>
                                        updateField(
                                            'homePhone',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={24}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-extension"
                                    className="form-label fw-semibold"
                                >
                                    Extension
                                </label>
                                <input
                                    id="employee-extension"
                                    className="form-control"
                                    value={form.extension}
                                    onChange={(event) =>
                                        updateField(
                                            'extension',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={4}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-reports-to"
                                    className="form-label fw-semibold"
                                >
                                    Báo cáo cho (ID)
                                </label>
                                <input
                                    id="employee-reports-to"
                                    type="number"
                                    step="1"
                                    className="form-control"
                                    value={form.reportsTo}
                                    onChange={(event) =>
                                        updateField(
                                            'reportsTo',
                                            event.target.value,
                                        )
                                    }
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-birth-date"
                                    className="form-label fw-semibold"
                                >
                                    Ngày sinh
                                </label>
                                <input
                                    id="employee-birth-date"
                                    type="date"
                                    className="form-control"
                                    value={form.birthDate}
                                    onChange={(event) =>
                                        updateField(
                                            'birthDate',
                                            event.target.value,
                                        )
                                    }
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-hire-date"
                                    className="form-label fw-semibold"
                                >
                                    Ngày vào làm
                                </label>
                                <input
                                    id="employee-hire-date"
                                    type="date"
                                    className="form-control"
                                    value={form.hireDate}
                                    onChange={(event) =>
                                        updateField(
                                            'hireDate',
                                            event.target.value,
                                        )
                                    }
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-photo"
                                    className="form-label fw-semibold"
                                >
                                    Ảnh
                                </label>
                                <input
                                    id="employee-photo"
                                    className="form-control"
                                    value={form.photo}
                                    onChange={(event) =>
                                        updateField('photo', event.target.value)
                                    }
                                    maxLength={50}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12">
                                <label
                                    htmlFor="employee-address"
                                    className="form-label fw-semibold"
                                >
                                    Địa chỉ
                                </label>
                                <input
                                    id="employee-address"
                                    className="form-control"
                                    value={form.address}
                                    onChange={(event) =>
                                        updateField(
                                            'address',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={60}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-city"
                                    className="form-label fw-semibold"
                                >
                                    Thành phố
                                </label>
                                <input
                                    id="employee-city"
                                    className="form-control"
                                    value={form.city}
                                    onChange={(event) =>
                                        updateField('city', event.target.value)
                                    }
                                    maxLength={15}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-region"
                                    className="form-label fw-semibold"
                                >
                                    Vùng
                                </label>
                                <input
                                    id="employee-region"
                                    className="form-control"
                                    value={form.region}
                                    onChange={(event) =>
                                        updateField(
                                            'region',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={15}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-postal-code"
                                    className="form-label fw-semibold"
                                >
                                    Mã bưu chính
                                </label>
                                <input
                                    id="employee-postal-code"
                                    className="form-control"
                                    value={form.postalCode}
                                    onChange={(event) =>
                                        updateField(
                                            'postalCode',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={10}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-3">
                                <label
                                    htmlFor="employee-country"
                                    className="form-label fw-semibold"
                                >
                                    Quốc gia
                                </label>
                                <input
                                    id="employee-country"
                                    className="form-control"
                                    value={form.country}
                                    onChange={(event) =>
                                        updateField(
                                            'country',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={15}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12">
                                <label
                                    htmlFor="employee-notes"
                                    className="form-label fw-semibold"
                                >
                                    Ghi chú
                                </label>
                                <textarea
                                    id="employee-notes"
                                    className="form-control"
                                    rows={3}
                                    value={form.notes}
                                    onChange={(event) =>
                                        updateField('notes', event.target.value)
                                    }
                                    disabled={saving}
                                />
                            </div>
                        </div>
                    </form>
                </AdminModal>
            )}

            {deleteTarget && (
                <AdminConfirmDialog
                    title="Xóa nhân viên"
                    message={`Bạn có chắc muốn xóa nhân viên "${deleteTarget.lastName} ${deleteTarget.firstName}"? Thao tác này không thể hoàn tác.`}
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
