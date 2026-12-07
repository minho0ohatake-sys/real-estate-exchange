import { API_ORIGIN, API_ROOT } from '../../config/api'

import { useEffect, useMemo, useState } from 'react'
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
    CatalogPageResponse,
    MasterLayout,
} from '../../types/catalog'
import type { Project, ProjectResponse } from '../../types/project'

const API_URL = `${API_ROOT}/master-layouts`
const PROJECT_API_URL = `${API_ROOT}/projects`
const PAGE_SIZE = 10

/** Dữ liệu form thêm/sửa mặt bằng. */
interface MasterLayoutForm {
    projectId: string
    name: string
    acreage: string
    apartmentList: string
    photo: string
    description: string
}

const EMPTY_FORM: MasterLayoutForm = {
    projectId: '',
    name: '',
    acreage: '',
    apartmentList: '',
    photo: '',
    description: '',
}

/** Chuyển giá trị số từ API sang chuỗi cho input. */
function toInput(value: number | string | null | undefined): string {
    return value == null ? '' : String(value)
}

/** Chuyển chuỗi rỗng thành null trước khi gửi backend. */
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

/** Ghép đường dẫn ảnh tương đối với backend. */
function getImageUrl(photo: string | null): string | null {
    if (!photo) {
        return null
    }

    if (photo.startsWith('http://') || photo.startsWith('https://')) {
        return photo
    }

    return `${API_ORIGIN}${photo.startsWith('/') ? '' : '/'}${photo}`
}

/**
 * Trang quản lý mặt bằng điển hình của dự án.
 *
 * Mỗi mặt bằng bắt buộc thuộc một dự án, nên form dùng SearchableSelect
 * để chọn dự án thay vì nhập ID thủ công.
 */
export default function AdminMasterLayoutsPage() {
    // Hàm show có identity ổn định, dùng an toàn trong dependency useEffect.
    const { show } = useToast()

    const [layouts, setLayouts] = useState<MasterLayout[]>([])
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingLayout, setEditingLayout] = useState<MasterLayout | null>(
        null,
    )
    const [form, setForm] = useState<MasterLayoutForm>({ ...EMPTY_FORM })
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    const [deleteTarget, setDeleteTarget] = useState<MasterLayout | null>(null)
    const [deleting, setDeleting] = useState(false)

    // Tải danh sách dự án để hiển thị tên và làm options cho form.
    useEffect(() => {
        const controller = new AbortController()

        async function loadProjects() {
            try {
                const response = await fetch(
                    `${PROJECT_API_URL}?page=0&size=100`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách dự án.',
                        ),
                    )
                }

                const data: ProjectResponse = await response.json()
                setProjects(data.content ?? [])
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                show(
                    'error',
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách dự án.',
                )
            }
        }

        void loadProjects()

        return () => controller.abort()
    }, [show])

    // Tải danh sách mặt bằng; dùng /search khi có từ khóa.
    useEffect(() => {
        const controller = new AbortController()

        async function loadLayouts() {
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

                const response = await fetch(
                    `${url}?${params.toString()}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách mặt bằng.',
                        ),
                    )
                }

                const data: CatalogPageResponse<MasterLayout> =
                    await response.json()

                setLayouts(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách mặt bằng.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadLayouts()

        return () => controller.abort()
    }, [currentPage, searchKeyword, refreshKey])

    // Map ID dự án sang tên để hiển thị trong bảng.
    const projectMap = useMemo(
        () => new Map(projects.map((project) => [project.id, project.name])),
        [projects],
    )

    const projectOptions = useMemo(
        () => projects.map((project) => ({
            value: String(project.id),
            label: project.name || `Dự án #${project.id}`,
        })),
        [projects],
    )

    /** Lấy tên dự án từ ID. */
    function getProjectName(projectId: number): string {
        return projectMap.get(projectId) ?? `Dự án #${projectId}`
    }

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

    /** Mở modal thêm mặt bằng. */
    function openCreateModal() {
        setEditingLayout(null)
        setForm({ ...EMPTY_FORM })
        setFormError('')
        setFormMode('create')
    }

    /** Mở modal sửa mặt bằng. */
    function openEditModal(layout: MasterLayout) {
        setEditingLayout(layout)
        setForm({
            projectId: String(layout.projectId),
            name: layout.name ?? '',
            acreage: toInput(layout.acreage),
            apartmentList: layout.apartmentList ?? '',
            photo: layout.photo ?? '',
            description: layout.description ?? '',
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
        setEditingLayout(null)
        setFormError('')
    }

    /** Lưu mặt bằng mới hoặc cập nhật mặt bằng đang sửa. */
    async function handleSave() {
        if (!form.name.trim()) {
            setFormError('Vui lòng nhập tên mặt bằng.')
            return
        }

        if (!form.projectId) {
            setFormError('Vui lòng chọn dự án.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const isEdit = formMode === 'edit' && editingLayout !== null

        try {
            setSaving(true)
            setFormError('')

            const href = isEdit
                ? `${API_URL}/${editingLayout.id}`
                : API_URL

            const response = await fetch(href, {
                method: isEdit ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    projectId: Number(form.projectId),
                    name: form.name.trim(),
                    acreage: numberOrNull(form.acreage),
                    apartmentList: trimOrNull(form.apartmentList),
                    photo: trimOrNull(form.photo),
                    description: trimOrNull(form.description),
                }),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? 'Cập nhật mặt bằng thất bại.'
                            : 'Thêm mặt bằng thất bại.',
                    ),
                )
            }

            show(
                'success',
                isEdit
                    ? 'Đã cập nhật mặt bằng.'
                    : 'Đã thêm mặt bằng mới.',
            )

            setFormMode(null)
            setEditingLayout(null)

            if (!isEdit) {
                setCurrentPage(0)
            }

            setRefreshKey((value) => value + 1)
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể lưu mặt bằng.'

            setFormError(message)
            show('error', message)
        } finally {
            setSaving(false)
        }
    }

    /** Xóa mặt bằng sau khi xác nhận. */
    async function handleDelete() {
        if (!deleteTarget) {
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
                        'Xóa mặt bằng thất bại.',
                    ),
                )
            }

            show('success', 'Đã xóa mặt bằng.')
            setDeleteTarget(null)

            if (layouts.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa mặt bằng.'

            show('error', message)
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    const columns: AdminTableColumn<MasterLayout>[] = [
        { key: 'id', header: 'ID', render: (layout) => layout.id },
        {
            key: 'name',
            header: 'Tên mặt bằng',
            render: (layout) => layout.name,
        },
        {
            key: 'project',
            header: 'Dự án',
            render: (layout) => getProjectName(layout.projectId),
        },
        {
            key: 'acreage',
            header: 'Diện tích',
            render: (layout) => layout.acreage ?? '—',
        },
        {
            key: 'apartmentList',
            header: 'Danh sách căn hộ',
            render: (layout) => layout.apartmentList || '—',
        },
        {
            key: 'photo',
            header: 'Ảnh',
            render: (layout) => {
                const url = getImageUrl(layout.photo)

                return url ? (
                    <a href={url} target="_blank" rel="noreferrer">
                        Xem ảnh
                    </a>
                ) : (
                    '—'
                )
            },
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (layout) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        title="Sửa mặt bằng"
                        onClick={() => openEditModal(layout)}
                    >
                        <i className="bi bi-pencil-square" aria-hidden="true" />
                        <span className="ms-1">Sửa</span>
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        title="Xóa mặt bằng"
                        onClick={() => setDeleteTarget(layout)}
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
                title="Quản lý mặt bằng"
                description="Quản lý mặt bằng điển hình của các dự án bất động sản."
                actionLabel="Thêm mặt bằng"
                onAction={openCreateModal}
            />

            <AdminSearchBar
                inputId="master-layout-keyword"
                label="Tìm kiếm mặt bằng"
                placeholder="Nhập tên hoặc mô tả mặt bằng..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách mặt bằng
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} mặt bằng
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={layouts}
                    loading={loading}
                    error={error}
                    emptyMessage="Không tìm thấy mặt bằng nào."
                    rowKey={(layout) => layout.id}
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
                            ? 'Thêm mặt bằng'
                            : 'Sửa mặt bằng'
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
                                form="master-layout-form"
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
                        id="master-layout-form"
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
                            <div className="col-12 col-md-6">
                                <label
                                    htmlFor="master-layout-project"
                                    className="form-label fw-semibold"
                                >
                                    Dự án <span className="text-danger">*</span>
                                </label>
                                <SearchableSelect
                                    id="master-layout-project"
                                    value={form.projectId}
                                    options={projectOptions}
                                    onChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            projectId: value,
                                        }))
                                    }
                                    placeholder="-- Chọn dự án --"
                                    searchPlaceholder="Tìm dự án..."
                                />
                            </div>

                            <div className="col-12 col-md-6">
                                <label
                                    htmlFor="master-layout-name"
                                    className="form-label fw-semibold"
                                >
                                    Tên mặt bằng <span className="text-danger">*</span>
                                </label>
                                <input
                                    id="master-layout-name"
                                    className="form-control"
                                    value={form.name}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            name: event.target.value,
                                        }))
                                    }
                                    maxLength={1000}
                                    required
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-6">
                                <label
                                    htmlFor="master-layout-acreage"
                                    className="form-label fw-semibold"
                                >
                                    Diện tích (m²)
                                </label>
                                <input
                                    id="master-layout-acreage"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="form-control"
                                    value={form.acreage}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            acreage: event.target.value,
                                        }))
                                    }
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12 col-md-6">
                                <label
                                    htmlFor="master-layout-photo"
                                    className="form-label fw-semibold"
                                >
                                    Đường dẫn ảnh
                                </label>
                                <input
                                    id="master-layout-photo"
                                    className="form-control"
                                    value={form.photo}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            photo: event.target.value,
                                        }))
                                    }
                                    maxLength={5000}
                                    placeholder="/uploads/ten-anh.jpg"
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12">
                                <label
                                    htmlFor="master-layout-apartments"
                                    className="form-label fw-semibold"
                                >
                                    Danh sách căn hộ
                                </label>
                                <textarea
                                    id="master-layout-apartments"
                                    className="form-control"
                                    rows={2}
                                    value={form.apartmentList}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            apartmentList: event.target.value,
                                        }))
                                    }
                                    maxLength={1000}
                                    disabled={saving}
                                />
                            </div>

                            <div className="col-12">
                                <label
                                    htmlFor="master-layout-description"
                                    className="form-label fw-semibold"
                                >
                                    Mô tả
                                </label>
                                <textarea
                                    id="master-layout-description"
                                    className="form-control"
                                    rows={3}
                                    value={form.description}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            description: event.target.value,
                                        }))
                                    }
                                    maxLength={5000}
                                    disabled={saving}
                                />
                            </div>
                        </div>
                    </form>
                </AdminModal>
            )}

            {deleteTarget && (
                <AdminConfirmDialog
                    title="Xóa mặt bằng"
                    message={`Bạn có chắc muốn xóa mặt bằng "${deleteTarget.name}"? Thao tác này không thể hoàn tác.`}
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
