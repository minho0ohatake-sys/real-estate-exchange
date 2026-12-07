import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminModal from '../components/common/AdminModal'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatCurrency } from '../../utils/walletVipFormat'
import type {
    AdminVipPackage,
    AdminVipPackagePage,
} from '../../types/adminWalletVip'

const API_URL = `${API_ROOT}/admin/vip-packages`
const PAGE_SIZE = 10

interface PackageForm {
    code: string
    name: string
    durationDays: string
    price: string
    description: string
    isActive: boolean
    sortOrder: string
}

const EMPTY_FORM: PackageForm = {
    code: '',
    name: '',
    durationDays: '30',
    price: '149000',
    description: '',
    isActive: true,
    sortOrder: '0',
}

export default function AdminVipPackagesPage() {
    const { show } = useToast()

    const [packages, setPackages] = useState<AdminVipPackage[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingPackage, setEditingPackage] =
        useState<AdminVipPackage | null>(null)
    const [form, setForm] = useState<PackageForm>({ ...EMPTY_FORM })
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    const [deleteTarget, setDeleteTarget] =
        useState<AdminVipPackage | null>(null)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        async function loadPackages() {
            try {
                setLoading(true)
                setError('')

                const token = sessionStorage.getItem('token')
                const params = new URLSearchParams({
                    page: String(currentPage),
                    size: String(PAGE_SIZE),
                })

                const response = await fetch(
                    `${API_URL}?${params.toString()}`,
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
                            'Không thể tải danh sách gói VIP.',
                        ),
                    )
                }

                const data: AdminVipPackagePage =
                    await response.json()

                setPackages(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách gói VIP.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        const timer = window.setTimeout(() => {
            void loadPackages()
        }, 0)

        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [currentPage, refreshKey])

    function openCreateModal() {
        setEditingPackage(null)
        setForm({ ...EMPTY_FORM })
        setFormError('')
        setFormMode('create')
    }

    function openEditModal(vipPackage: AdminVipPackage) {
        setEditingPackage(vipPackage)
        setForm({
            code: vipPackage.code,
            name: vipPackage.name,
            durationDays: String(vipPackage.durationDays),
            price: String(vipPackage.price),
            description: vipPackage.description ?? '',
            isActive: vipPackage.isActive,
            sortOrder: String(vipPackage.sortOrder),
        })
        setFormError('')
        setFormMode('edit')
    }

    function closeFormModal() {
        if (saving) {
            return
        }

        setFormMode(null)
        setEditingPackage(null)
        setFormError('')
    }

    function updateField<K extends keyof PackageForm>(
        field: K,
        value: PackageForm[K],
    ) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!form.code.trim() || !form.name.trim()) {
            setFormError('Vui lòng nhập mã và tên gói VIP.')
            return
        }

        if (Number(form.durationDays) < 1) {
            setFormError('Thời hạn phải lớn hơn 0 ngày.')
            return
        }

        if (Number(form.price) <= 0) {
            setFormError('Giá gói VIP phải lớn hơn 0.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn.')
            return
        }

        const isEdit = formMode === 'edit' && editingPackage !== null

        try {
            setSaving(true)
            setFormError('')

            const response = await fetch(
                isEdit
                    ? `${API_URL}/${editingPackage.id}`
                    : API_URL,
                {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        code: form.code.trim(),
                        name: form.name.trim(),
                        durationDays: Number(form.durationDays),
                        price: Number(form.price),
                        description: form.description.trim() || null,
                        isActive: form.isActive,
                        sortOrder: Number(form.sortOrder) || 0,
                    }),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? 'Cập nhật gói VIP thất bại.'
                            : 'Thêm gói VIP thất bại.',
                    ),
                )
            }

            show(
                'success',
                isEdit
                    ? 'Đã cập nhật gói VIP.'
                    : 'Đã thêm gói VIP mới.',
            )

            setFormMode(null)
            setEditingPackage(null)

            if (!isEdit) {
                setCurrentPage(0)
            }

            setRefreshKey((value) => value + 1)
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể lưu gói VIP.'

            setFormError(message)
            show('error', message)
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete() {
        if (!deleteTarget) {
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn.')
            return
        }

        try {
            setDeleting(true)

            const response = await fetch(
                `${API_URL}/${deleteTarget.id}`,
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
                        'Xóa gói VIP thất bại.',
                    ),
                )
            }

            show('success', 'Đã xóa gói VIP.')
            setDeleteTarget(null)

            if (packages.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa gói VIP.',
            )
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    const columns: AdminTableColumn<AdminVipPackage>[] = [
        {
            key: 'id',
            header: 'ID',
            render: (vipPackage) => vipPackage.id,
        },
        {
            key: 'code',
            header: 'Mã gói',
            render: (vipPackage) => vipPackage.code,
        },
        {
            key: 'name',
            header: 'Tên gói',
            render: (vipPackage) => (
                <span className="fw-semibold">{vipPackage.name}</span>
            ),
        },
        {
            key: 'durationDays',
            header: 'Thời hạn',
            render: (vipPackage) => `${vipPackage.durationDays} ngày`,
        },
        {
            key: 'price',
            header: 'Giá',
            className: 'text-end',
            render: (vipPackage) => formatCurrency(vipPackage.price),
        },
        {
            key: 'isActive',
            header: 'Trạng thái',
            render: (vipPackage) => (
                <span
                    className={`badge ${
                        vipPackage.isActive
                            ? 'text-bg-success'
                            : 'text-bg-secondary'
                    }`}
                >
                    {vipPackage.isActive ? 'Đang bán' : 'Đã ẩn'}
                </span>
            ),
        },
        {
            key: 'sortOrder',
            header: 'Thứ tự',
            className: 'text-center',
            render: (vipPackage) => vipPackage.sortOrder,
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (vipPackage) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        title="Sửa gói VIP"
                        onClick={() => openEditModal(vipPackage)}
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
                        title="Xóa gói VIP"
                        onClick={() => setDeleteTarget(vipPackage)}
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
                title="Quản lý gói VIP"
                description="Thêm, sửa, ẩn hoặc xóa các gói VIP đang bán."
                actionLabel="Thêm gói VIP"
                onAction={openCreateModal}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách gói VIP
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} gói
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={packages}
                    loading={loading}
                    error={error}
                    emptyMessage="Chưa có gói VIP nào."
                    rowKey={(vipPackage) => vipPackage.id}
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
                            ? 'Thêm gói VIP'
                            : 'Sửa gói VIP'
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
                                form="vip-package-form"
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
                        id="vip-package-form"
                        onSubmit={handleSave}
                    >
                        {formError && (
                            <div className="alert alert-danger" role="alert">
                                {formError}
                            </div>
                        )}

                        <div className="row g-3">
                            <div className="col-md-6">
                                <label
                                    htmlFor="vip-code"
                                    className="form-label fw-semibold"
                                >
                                    Mã gói <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="vip-code"
                                    className="form-control"
                                    value={form.code}
                                    onChange={(event) =>
                                        updateField(
                                            'code',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={30}
                                    placeholder="VIP_30"
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-md-6">
                                <label
                                    htmlFor="vip-name"
                                    className="form-label fw-semibold"
                                >
                                    Tên gói <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="vip-name"
                                    className="form-control"
                                    value={form.name}
                                    onChange={(event) =>
                                        updateField(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={100}
                                    placeholder="VIP 30 ngày"
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-md-6">
                                <label
                                    htmlFor="vip-duration"
                                    className="form-label fw-semibold"
                                >
                                    Thời hạn (ngày){' '}
                                    <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="vip-duration"
                                    type="number"
                                    min="1"
                                    className="form-control"
                                    value={form.durationDays}
                                    onChange={(event) =>
                                        updateField(
                                            'durationDays',
                                            event.target.value,
                                        )
                                    }
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-md-6">
                                <label
                                    htmlFor="vip-price"
                                    className="form-label fw-semibold"
                                >
                                    Giá (VNĐ){' '}
                                    <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="vip-price"
                                    type="number"
                                    min="1"
                                    step="1000"
                                    className="form-control"
                                    value={form.price}
                                    onChange={(event) =>
                                        updateField(
                                            'price',
                                            event.target.value,
                                        )
                                    }
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-md-6">
                                <label
                                    htmlFor="vip-sort"
                                    className="form-label fw-semibold"
                                >
                                    Thứ tự hiển thị
                                </label>
                                <input
                                    id="vip-sort"
                                    type="number"
                                    className="form-control"
                                    value={form.sortOrder}
                                    onChange={(event) =>
                                        updateField(
                                            'sortOrder',
                                            event.target.value,
                                        )
                                    }
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-md-6 d-flex align-items-end">
                                <div className="form-check form-switch mb-2">
                                    <input
                                        id="vip-active"
                                        type="checkbox"
                                        className="form-check-input"
                                        checked={form.isActive}
                                        onChange={(event) =>
                                            updateField(
                                                'isActive',
                                                event.target.checked,
                                            )
                                        }
                                        disabled={saving}
                                    />
                                    <label
                                        className="form-check-label fw-semibold"
                                        htmlFor="vip-active"
                                    >
                                        Đang bán
                                    </label>
                                </div>
                            </div>

                            <div className="col-12">
                                <label
                                    htmlFor="vip-description"
                                    className="form-label fw-semibold"
                                >
                                    Mô tả
                                </label>
                                <textarea
                                    id="vip-description"
                                    className="form-control"
                                    rows={3}
                                    value={form.description}
                                    onChange={(event) =>
                                        updateField(
                                            'description',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={1000}
                                    disabled={saving}
                                />
                            </div>
                        </div>
                    </form>
                </AdminModal>
            )}

            {deleteTarget && (
                <AdminConfirmDialog
                    title="Xóa gói VIP"
                    message={`Bạn có chắc muốn xóa gói "${deleteTarget.name}"? Nếu gói đã có người mua, hãy tắt trạng thái "Đang bán" thay vì xóa.`}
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
