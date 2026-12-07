import { API_ROOT } from '../../config/api'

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
import type { CatalogPageResponse } from '../../types/catalog'
import type {
    District,
    Province,
} from '../../types/realEstate'

const API_BASE = API_ROOT
const PAGE_SIZE = 10

/** Cấp đơn vị hành chính được quản lý trên trang. */
export type GeographyLevel = 'province' | 'district' | 'ward' | 'street'

/**
 * Cấu trúc dữ liệu dùng chung cho 4 bảng địa giới.
 * Các trường không áp dụng ở từng cấp sẽ có giá trị null/undefined.
 */
interface GeographyRecord {
    id: number
    name: string
    prefix?: string | null
    code?: string | null
    provinceId?: number | null
    districtId?: number | null
}

interface GeographyForm {
    name: string
    prefix: string
    code: string
    provinceId: string
    districtId: string
}

const EMPTY_FORM: GeographyForm = {
    name: '',
    prefix: '',
    code: '',
    provinceId: '',
    districtId: '',
}

interface GeographyLevelConfig {
    title: string
    singular: string
    description: string
    endpoint: string
    searchPlaceholder: string
    hasPrefix: boolean
    hasProvince: boolean
    hasDistrict: boolean
    nameMaxLength: number
}

/** Cấu hình riêng cho từng cấp địa giới. */
const LEVEL_CONFIGS: Record<GeographyLevel, GeographyLevelConfig> = {
    province: {
        title: 'Quản lý tỉnh/thành phố',
        singular: 'tỉnh/thành phố',
        description:
            'Tra cứu, thêm, sửa và xóa tỉnh/thành phố trong hệ thống.',
        endpoint: `${API_BASE}/provinces`,
        searchPlaceholder: 'Nhập tên hoặc mã tỉnh/thành phố...',
        hasPrefix: false,
        hasProvince: false,
        hasDistrict: false,
        nameMaxLength: 50,
    },
    district: {
        title: 'Quản lý quận/huyện',
        singular: 'quận/huyện',
        description:
            'Tra cứu, thêm, sửa và xóa quận/huyện theo tỉnh/thành phố.',
        endpoint: `${API_BASE}/districts`,
        searchPlaceholder: 'Nhập tên quận/huyện...',
        hasPrefix: true,
        hasProvince: true,
        hasDistrict: false,
        nameMaxLength: 100,
    },
    ward: {
        title: 'Quản lý phường/xã',
        singular: 'phường/xã',
        description:
            'Tra cứu, thêm, sửa và xóa phường/xã theo quận/huyện.',
        endpoint: `${API_BASE}/wards`,
        searchPlaceholder: 'Nhập tên phường/xã...',
        hasPrefix: true,
        hasProvince: true,
        hasDistrict: true,
        nameMaxLength: 50,
    },
    street: {
        title: 'Quản lý đường/phố',
        singular: 'đường/phố',
        description:
            'Tra cứu, thêm, sửa và xóa đường/phố theo quận/huyện.',
        endpoint: `${API_BASE}/streets`,
        searchPlaceholder: 'Nhập tên đường/phố...',
        hasPrefix: true,
        hasProvince: true,
        hasDistrict: true,
        nameMaxLength: 100,
    },
}

interface AdminGeographyPageProps {
    level: GeographyLevel
}

/** Chuyển chuỗi rỗng thành null trước khi gửi backend. */
function trimOrNull(value: string): string | null {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
}

/**
 * Trang CRUD dùng chung cho 4 bảng địa giới:
 * tỉnh/thành phố, quận/huyện, phường/xã và đường/phố.
 *
 * Form tự hiển thị select cha theo cấp đang quản lý. Ví dụ khi thêm
 * phường/xã, phải chọn tỉnh/thành phố trước rồi mới chọn quận/huyện.
 */
export default function AdminGeographyPage({
    level,
}: AdminGeographyPageProps) {
    const config = LEVEL_CONFIGS[level]
    // `show` có identity ổn định nên dùng an toàn trong dependency của effect.
    const { show } = useToast()
    const formId = `geography-${level}-form`

    const [records, setRecords] = useState<GeographyRecord[]>([])
    const [provinces, setProvinces] = useState<Province[]>([])
    const [districts, setDistricts] = useState<District[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingRecord, setEditingRecord] = useState<GeographyRecord | null>(
        null,
    )
    const [form, setForm] = useState<GeographyForm>({ ...EMPTY_FORM })
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    const [deleteTarget, setDeleteTarget] = useState<GeographyRecord | null>(
        null,
    )
    const [deleting, setDeleting] = useState(false)

    // Tải danh sách tỉnh/thành phố để hiển thị tên và làm options cho form.
    useEffect(() => {
        if (!config.hasProvince) {
            return
        }

        const controller = new AbortController()

        async function loadProvinces() {
            try {
                const response = await fetch(
                    `${API_BASE}/provinces`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách tỉnh/thành phố.',
                        ),
                    )
                }

                const data: Province[] = await response.json()
                setProvinces(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                show('error', 
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách tỉnh/thành phố.',
                )
            }
        }

        void loadProvinces()

        return () => controller.abort()
    }, [config.hasProvince, show])

    // Tải toàn bộ quận/huyện để tra cứu tên và lọc theo tỉnh khi chọn.
    useEffect(() => {
        if (!config.hasDistrict) {
            return
        }

        const controller = new AbortController()

        async function loadDistricts() {
            try {
                const response = await fetch(
                    `${API_BASE}/districts`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách quận/huyện.',
                        ),
                    )
                }

                const data: District[] = await response.json()
                setDistricts(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                show('error', 
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách quận/huyện.',
                )
            }
        }

        void loadDistricts()

        return () => controller.abort()
    }, [config.hasDistrict, show])

    // Tải danh sách địa giới; dùng /search khi có từ khóa.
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

                let url = `${config.endpoint}/paged`

                if (searchKeyword.trim()) {
                    url = `${config.endpoint}/search`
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
                            `Không thể tải danh sách ${config.singular}.`,
                        ),
                    )
                }

                const data: CatalogPageResponse<GeographyRecord> =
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
        config.singular,
        currentPage,
        searchKeyword,
        refreshKey,
    ])

    // Map ID sang tên để hiển thị cột cha trong bảng.
    const provinceMap = useMemo(
        () => new Map(provinces.map((province) => [province.id, province])),
        [provinces],
    )

    const districtMap = useMemo(
        () => new Map(districts.map((district) => [district.id, district])),
        [districts],
    )

    const provinceOptions = useMemo(
        () => provinces.map((province) => ({
            value: String(province.id),
            label: province.name || `Tỉnh/Thành phố #${province.id}`,
        })),
        [provinces],
    )

    // Chỉ hiển thị quận/huyện thuộc tỉnh đang chọn.
    const districtOptions = useMemo(
        () => districts
            .filter(
                (district) =>
                    !form.provinceId
                    || String(district.provinceId) === form.provinceId,
            )
            .map((district) => ({
                value: String(district.id),
                label: district.name || `Quận/Huyện #${district.id}`,
            })),
        [districts, form.provinceId],
    )

    /** Lấy tên tỉnh/thành phố từ ID. */
    function getProvinceName(provinceId?: number | null): string {
        if (provinceId == null) {
            return '—'
        }

        const province = provinceMap.get(provinceId)
        return province?.name ?? `Tỉnh/Thành phố #${provinceId}`
    }

    /** Lấy tên quận/huyện từ ID. */
    function getDistrictName(districtId?: number | null): string {
        if (districtId == null) {
            return '—'
        }

        const district = districtMap.get(districtId)
        return district?.name ?? `Quận/Huyện #${districtId}`
    }

    /** Suy ra tỉnh/thành phố của bản ghi, kể cả khi chỉ có districtId. */
    function getRecordProvinceName(record: GeographyRecord): string {
        if (record.provinceId != null) {
            return getProvinceName(record.provinceId)
        }

        if (record.districtId != null) {
            const district = districtMap.get(record.districtId)
            return getProvinceName(district?.provinceId)
        }

        return '—'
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

    /** Mở modal thêm mới. */
    function openCreateModal() {
        setEditingRecord(null)
        setForm({ ...EMPTY_FORM })
        setFormError('')
        setFormMode('create')
    }

    /** Mở modal chỉnh sửa với dữ liệu của bản ghi. */
    function openEditModal(record: GeographyRecord) {
        setEditingRecord(record)
        setForm({
            name: record.name ?? '',
            prefix: record.prefix ?? '',
            code: record.code ?? '',
            provinceId:
                record.provinceId != null
                    ? String(record.provinceId)
                    : '',
            districtId:
                record.districtId != null
                    ? String(record.districtId)
                    : '',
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
        setEditingRecord(null)
        setFormError('')
    }

    /** Cập nhật một trường trong form. */
    function updateFormField(field: keyof GeographyForm, value: string) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
    }

    /** Lưu bản ghi mới hoặc cập nhật bản ghi đang sửa. */
    async function handleSave() {
        if (!form.name.trim()) {
            setFormError(`Vui lòng nhập tên ${config.singular}.`)
            return
        }

        if (config.hasProvince && !form.provinceId) {
            setFormError('Vui lòng chọn tỉnh/thành phố.')
            return
        }

        if (config.hasDistrict && !form.districtId) {
            setFormError('Vui lòng chọn quận/huyện.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const isEdit = formMode === 'edit' && editingRecord !== null

        const payload: Record<string, unknown> = {
            name: form.name.trim(),
        }

        if (config.hasPrefix) {
            payload.prefix = trimOrNull(form.prefix)
        }

        if (level === 'province') {
            payload.code = trimOrNull(form.code)
        }

        if (config.hasProvince) {
            payload.provinceId = Number(form.provinceId)
        }

        if (config.hasDistrict) {
            payload.districtId = Number(form.districtId)
        }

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
                    body: JSON.stringify(payload),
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

            show('success', 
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
            show('error', message)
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
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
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

            show('success', `Đã xóa ${config.singular}.`)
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

            show('error', message)
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    /** Lấy tên hiển thị của bản ghi để dùng trong thông báo xóa. */
    function getRecordName(record: GeographyRecord): string {
        return record.name?.trim() ? record.name : `#${record.id}`
    }

    const columns: AdminTableColumn<GeographyRecord>[] = [
        {
            key: 'id',
            header: 'ID',
            render: (record) => record.id,
        },
        {
            key: 'name',
            header: `Tên ${config.singular}`,
            render: (record) => record.name || '—',
        },
        ...(config.hasPrefix
            ? [
                {
                    key: 'prefix',
                    header: 'Loại',
                    render: (record: GeographyRecord) =>
                        record.prefix || '—',
                },
            ]
            : []),
        ...(config.hasProvince
            ? [
                {
                    key: 'province',
                    header: 'Tỉnh/Thành phố',
                    render: (record: GeographyRecord) =>
                        getRecordProvinceName(record),
                },
            ]
            : []),
        ...(config.hasDistrict
            ? [
                {
                    key: 'district',
                    header: 'Quận/Huyện',
                    render: (record: GeographyRecord) =>
                        getDistrictName(record.districtId),
                },
            ]
            : []),
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (record) => (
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

            <AdminSearchBar
                inputId={`geography-${level}-keyword`}
                label={`Tìm kiếm ${config.singular}`}
                placeholder={config.searchPlaceholder}
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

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
                            <div className="alert alert-danger" role="alert">
                                {formError}
                            </div>
                        )}

                        <div className="row g-3">
                            {config.hasProvince && (
                                <div className="col-12 col-md-6">
                                    <label
                                        htmlFor={`${formId}-province`}
                                        className="form-label fw-semibold"
                                    >
                                        Tỉnh/Thành phố{' '}
                                        <span className="text-danger">*</span>
                                    </label>

                                    <SearchableSelect
                                        id={`${formId}-province`}
                                        value={form.provinceId}
                                        options={provinceOptions}
                                        onChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                provinceId: value,
                                                // Đổi tỉnh thì phải chọn lại quận/huyện.
                                                districtId: '',
                                            }))
                                        }
                                        placeholder="-- Chọn tỉnh/thành phố --"
                                        searchPlaceholder="Tìm tỉnh/thành phố..."
                                        disabled={saving}
                                    />
                                </div>
                            )}

                            {config.hasDistrict && (
                                <div className="col-12 col-md-6">
                                    <label
                                        htmlFor={`${formId}-district`}
                                        className="form-label fw-semibold"
                                    >
                                        Quận/Huyện{' '}
                                        <span className="text-danger">*</span>
                                    </label>

                                    <SearchableSelect
                                        id={`${formId}-district`}
                                        value={form.districtId}
                                        options={districtOptions}
                                        onChange={(value) =>
                                            updateFormField(
                                                'districtId',
                                                value,
                                            )
                                        }
                                        placeholder={
                                            form.provinceId
                                                ? '-- Chọn quận/huyện --'
                                                : '-- Chọn tỉnh/thành phố trước --'
                                        }
                                        searchPlaceholder="Tìm quận/huyện..."
                                        disabled={saving || !form.provinceId}
                                    />
                                </div>
                            )}

                            <div className="col-12 col-md-6">
                                <label
                                    htmlFor={`${formId}-name`}
                                    className="form-label fw-semibold"
                                >
                                    Tên {config.singular}{' '}
                                    <span className="text-danger">*</span>
                                </label>

                                <input
                                    id={`${formId}-name`}
                                    className="form-control"
                                    value={form.name}
                                    onChange={(event) =>
                                        updateFormField(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={config.nameMaxLength}
                                    placeholder={`Nhập tên ${config.singular}`}
                                    required
                                    disabled={saving}
                                />
                                <div className="form-text">
                                    Tối đa {config.nameMaxLength} ký tự.
                                </div>
                            </div>

                            {config.hasPrefix && (
                                <div className="col-12 col-md-6">
                                    <label
                                        htmlFor={`${formId}-prefix`}
                                        className="form-label fw-semibold"
                                    >
                                        Loại đơn vị hành chính
                                    </label>

                                    <input
                                        id={`${formId}-prefix`}
                                        className="form-control"
                                        value={form.prefix}
                                        onChange={(event) =>
                                            updateFormField(
                                                'prefix',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={20}
                                        placeholder="Ví dụ: Quận, Huyện, Phường, Xã"
                                        disabled={saving}
                                    />
                                </div>
                            )}

                            {level === 'province' && (
                                <div className="col-12 col-md-6">
                                    <label
                                        htmlFor={`${formId}-code`}
                                        className="form-label fw-semibold"
                                    >
                                        Mã tỉnh/thành phố
                                    </label>

                                    <input
                                        id={`${formId}-code`}
                                        className="form-control"
                                        value={form.code}
                                        onChange={(event) =>
                                            updateFormField(
                                                'code',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={20}
                                        placeholder="Ví dụ: 79"
                                        disabled={saving}
                                    />
                                </div>
                            )}
                        </div>
                    </form>
                </AdminModal>
            )}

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
