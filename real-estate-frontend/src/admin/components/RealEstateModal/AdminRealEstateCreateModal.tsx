import { API_ORIGIN, API_ROOT } from '../../../config/api'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type {
    Province,
    District,
    Ward,
    Street,
} from '../../../types/realEstate'
import SearchableSelect from '../../../components/SearchableSelect'
import PriceInput from '../../../components/PriceInput'
import type { ProjectLookupItem } from '../../../types/project'
import { parseIntegerInput } from '../../../utils/numberInput'
import {
    PROPERTY_TYPE_OPTIONS,
    REQUEST_OPTIONS,
} from '../../../constants/realEstateOptions'

const API_URL = `${API_ROOT}/real-estates`
const UPLOAD_API_URL = `${API_ROOT}/uploads/images`

interface Props {
    onClose: () => void
    onCreated: (id: number) => void
}

interface CreateForm {
    title: string
    type: string
    request: string
    address: string
    price: string
    priceRent: string
    acreage: string
    bedroom: string
    bath: string
    description: string
}

const initialForm: CreateForm = {
    title: '',
    type: '',
    request: '',
    address: '',
    price: '',
    priceRent: '',
    acreage: '',
    bedroom: '',
    bath: '',
    description: '',
}

function AdminRealEstateCreateModal({ onClose, onCreated }: Props) {
    const [form, setForm] = useState<CreateForm>(initialForm)
    const [provinceId, setProvinceId] = useState('')
    const [districtId, setDistrictId] = useState('')
    const [wardId, setWardId] = useState('')
    const [streetId, setStreetId] = useState('')

    // Dự án đã duyệt thuộc tỉnh đang chọn.
    const [projects, setProjects] = useState<ProjectLookupItem[]>([])
    const [projectId, setProjectId] = useState('')
    const [projectsLoading, setProjectsLoading] = useState(false)

    const [provinces, setProvinces] = useState<Province[]>([])
    const [districts, setDistricts] = useState<District[]>([])
    const [wards, setWards] = useState<Ward[]>([])
    const [streets, setStreets] = useState<Street[]>([])

    // Chuyển dữ liệu địa giới sang options cho SearchableSelect.
    const provinceOptions = useMemo(
        () => provinces.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [provinces],
    )

    const districtOptions = useMemo(
        () => districts.map((item) => ({
            value: String(item.id),
            label: [item.prefix, item.name].filter(Boolean).join(' '),
        })),
        [districts],
    )

    const wardOptions = useMemo(
        () => wards.map((item) => ({
            value: String(item.id),
            label: [item.prefix, item.name].filter(Boolean).join(' '),
        })),
        [wards],
    )

    const streetOptions = useMemo(
        () => streets.map((item) => ({
            value: String(item.id),
            label: [item.prefix, item.name].filter(Boolean).join(' '),
        })),
        [streets],
    )

    const projectOptions = useMemo(
        () => projects.map((item) => ({
            value: String(item.id),
            label: item.name || `Dự án #${item.id}`,
        })),
        [projects],
    )

    // Tải dự án đã duyệt khi Admin chọn tỉnh/thành.
    useEffect(() => {
        if (!provinceId) {
            const timer = window.setTimeout(() => {
                setProjects([])
            }, 0)

            return () => window.clearTimeout(timer)
        }

        const controller = new AbortController()

        async function loadProjects() {
            try {
                setProjectsLoading(true)

                const response = await fetch(
                    `${API_ORIGIN}/api/projects/lookup?provinceId=${provinceId}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    return
                }

                const data: ProjectLookupItem[] = await response.json()
                setProjects(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setProjects([])
            } finally {
                if (!controller.signal.aborted) {
                    setProjectsLoading(false)
                }
            }
        }

        void loadProjects()

        return () => controller.abort()
    }, [provinceId])

    function handleProjectChange(value: string) {
        setProjectId(value)

        const project = projects.find(
            (item) => String(item.id) === value,
        )

        if (!project) {
            return
        }

        if (project.provinceId != null) {
            setProvinceId(String(project.provinceId))
        }

        setDistrictId(
            project.districtId != null ? String(project.districtId) : '',
        )
        setWardId(project.wardId != null ? String(project.wardId) : '')
        setStreetId(project.streetId != null ? String(project.streetId) : '')

        if (project.districtId == null) {
            setWards([])
            setStreets([])
        }
    }

    const [selectedImages, setSelectedImages] = useState<File[]>([])
    const [imagePreviews, setImagePreviews] = useState<string[]>([])

    // Giữ URL xem trước trong ref để thu hồi khi đóng modal hoặc bỏ ảnh.
    const previewUrlsRef = useRef<string[]>([])

    // Thu hồi toàn bộ URL xem trước khi component bị gỡ khỏi giao diện.
    useEffect(() => {
        const previewUrls = previewUrlsRef.current

        return () => {
            previewUrls.forEach((url) => URL.revokeObjectURL(url))
            previewUrls.length = 0
        }
    }, [])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // Tải danh sách tỉnh/thành phố khi mở modal.
    useEffect(() => {
        let active = true

        fetch(`${API_ROOT}/provinces`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Không thể tải tỉnh/thành phố.')
                }
                return response.json()
            })
            .then((data: Province[]) => {
                if (active) setProvinces(data)
            })
            .catch((err: Error) => {
                if (active) setError(err.message)
            })

        return () => {
            active = false
        }
    }, [])

    // Tải quận/huyện theo tỉnh đã chọn.
    useEffect(() => {
        let active = true

        if (!provinceId) {
            return
        }

        fetch(
            `${API_ORIGIN}/api/districts?provinceId=${provinceId}`,
        )
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Không thể tải quận/huyện.')
                }
                return response.json()
            })
            .then((data: District[]) => {
                if (active) setDistricts(data)
            })
            .catch((err: Error) => {
                if (active) setError(err.message)
            })

        return () => {
            active = false
        }
    }, [provinceId])

    // Tải phường/xã và đường theo quận/huyện đã chọn.
    useEffect(() => {
        let active = true

        if (!districtId) {
            return
        }

        Promise.all([
            fetch(
                `${API_ORIGIN}/api/wards?districtId=${districtId}`,
            ),
            fetch(
                `${API_ORIGIN}/api/streets?districtId=${districtId}`,
            ),
        ])
            .then(async ([wardResponse, streetResponse]) => {
                if (!wardResponse.ok || !streetResponse.ok) {
                    throw new Error('Không thể tải phường/xã hoặc đường.')
                }

                const wardData: Ward[] = await wardResponse.json()
                const streetData: Street[] = await streetResponse.json()

                if (active) {
                    setWards(wardData)
                    setStreets(streetData)
                }
            })
            .catch((err: Error) => {
                if (active) setError(err.message)
            })

        return () => {
            active = false
        }
    }, [districtId])

    // Tạo ảnh xem trước được thực hiện ngay khi người dùng chọn file,
    // không dùng useEffect để tránh setState trong effect.
    function handleChange(
        event: ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
    ) {
        const { name, value } = event.target

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    function handleSelectImages(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''

        if (files.length === 0) return

        const combined = [...selectedImages, ...files]

        if (combined.length > 10) {
            setError('Bạn chỉ được chọn tối đa 10 ảnh.')
            return
        }

        const invalidFile = combined.find(
            (file) =>
                !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
                file.size > 5 * 1024 * 1024,
        )

        if (invalidFile) {
            setError(
                `File "${invalidFile.name}" không hợp lệ. Chỉ nhận JPG, PNG, WEBP tối đa 5MB mỗi ảnh.`,
            )
            return
        }

        setError('')

        // Tạo URL xem trước cho các file mới.
        const previewUrls = files.map((file) =>
            URL.createObjectURL(file),
        )

        previewUrlsRef.current = [
            ...previewUrlsRef.current,
            ...previewUrls,
        ]
        setImagePreviews((previous) => [...previous, ...previewUrls])
        setSelectedImages(combined)
    }

    // Bỏ một ảnh đã chọn và thu hồi URL xem trước tương ứng.
    function handleRemoveImage(index: number) {
        const previewUrl = imagePreviews[index]

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
            previewUrlsRef.current = previewUrlsRef.current.filter(
                (url) => url !== previewUrl,
            )
        }

        setSelectedImages((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index),
        )
        setImagePreviews((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index),
        )
    }

    function numberOrNull(value: string): number | null {
        if (!value.trim()) return null

        const number = Number(value)
        return Number.isFinite(number) ? number : null
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        const token = sessionStorage.getItem('token')

        if (!token) {
            setError('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        if (!form.title.trim() || !form.address.trim()) {
            setError('Vui lòng nhập tiêu đề và địa chỉ.')
            return
        }

        if (!form.type || !form.request) {
            setError('Vui lòng chọn loại bất động sản và mã giao dịch.')
            return
        }

        try {
            setLoading(true)

            // Bước 1: Upload từng ảnh và lấy URL do backend trả về.
            const uploadedUrls: string[] = []

            for (const image of selectedImages) {
                const imageData = new FormData()
                imageData.append('file', image)

                const uploadResponse = await fetch(UPLOAD_API_URL, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: imageData,
                })

                if (!uploadResponse.ok) {
                    const message = await uploadResponse.text()
                    throw new Error(
                        message || `Không thể tải ảnh "${image.name}" lên.`,
                    )
                }

                const result: { url: string } = await uploadResponse.json()
                uploadedUrls.push(result.url)
            }

            // Bước 2: Chuẩn bị dữ liệu gửi đến API tạo bất động sản.
            const payload = {
                title: form.title.trim(),
                type: Number(form.type),
                request: Number(form.request),
                address: form.address.trim(),

                provinceId: provinceId ? Number(provinceId) : null,
                districtId: districtId ? Number(districtId) : null,
                wardsId: wardId ? Number(wardId) : null,
                streetId: streetId ? Number(streetId) : null,

                project: projectId ? { id: Number(projectId) } : null,

                price: parseIntegerInput(form.price),
                priceRent: parseIntegerInput(form.priceRent),
                acreage: numberOrNull(form.acreage),
                bedroom: numberOrNull(form.bedroom),
                bath: numberOrNull(form.bath),
                description: form.description.trim() || null,

                // Database hiện tại lưu nhiều đường dẫn ảnh bằng dấu phẩy.
                photo: uploadedUrls.length ? uploadedUrls.join(',') : null,
            }

            // Bước 3: Gửi yêu cầu tạo mới đến backend.
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            })

            if (!response.ok) {
                const message = await response.text()

                if (response.status === 401) {
                    throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
                }

                if (response.status === 403) {
                    throw new Error('Bạn không có quyền thêm bất động sản.')
                }

                throw new Error(
                    message || `Thêm bất động sản thất bại (HTTP ${response.status}).`,
                )
            }

            const created: { id: number } = await response.json()
            onCreated(created.id)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi thêm bất động sản.',
            )
        } finally {
            setLoading(false)
        }
    }


    return (
        <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-create-title"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2000,
                overflowY: 'auto',
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
            }}
            onClick={() => {
                if (!loading) onClose()
            }}
        >
            <div
                className="modal-dialog modal-lg admin-edit-dialog"
                style={{
                    width: 'min(900px, calc(100vw - 32px))',
                    maxWidth: '900px',
                    margin: '16px auto',
                    transform: 'none',
                }}
                onClick={(event) => event.stopPropagation()}
            >
                <div
                    className="modal-content"
                    style={{
                        height: 'calc(100dvh - 32px)',
                        maxHeight: 'calc(100dvh - 32px)',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                    }}
                >
                    <form
                        onSubmit={handleSubmit}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: 1,
                            minHeight: 0,
                            overflow: 'hidden',
                        }}
                    >
                        <div
                            className="modal-header"
                            style={{
                                flex: '0 0 auto',
                                backgroundColor: '#fff',
                                zIndex: 2,
                                borderBottom: '1px solid #dee2e6',
                            }}
                        >
                            <h5
                                className="modal-title"
                                id="admin-create-title"
                            >
                                <i
                                    className="bi bi-plus-circle me-2"
                                    aria-hidden="true"
                                />
                                Thêm bất động sản
                            </h5>

                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Đóng"
                                disabled={loading}
                                onClick={onClose}
                            />
                        </div>

                        <div
                            className="modal-body"
                            style={{ overflowY: 'auto', minHeight: 0 }}
                        >
                            {error && (
                                <div className="alert alert-danger" role="alert">
                                    {error}
                                </div>
                            )}

                            <div className="row g-3">
                                <div className="col-12">
                                    <label htmlFor="create-title" className="form-label">
                                        Tiêu đề *
                                    </label>
                                    <input
                                        id="create-title"
                                        name="title"
                                        className="form-control"
                                        value={form.title}
                                        onChange={handleChange}
                                        maxLength={2000}
                                        required
                                    />
                                </div>

                                <div className="col-12">
                                    <label htmlFor="create-address" className="form-label">
                                        Địa chỉ chi tiết *
                                    </label>
                                    <input
                                        id="create-address"
                                        name="address"
                                        className="form-control"
                                        value={form.address}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-type" className="form-label">
                                        Loại bất động sản *
                                    </label>
                                    <SearchableSelect
                                        id="create-type"
                                        value={form.type}
                                        options={PROPERTY_TYPE_OPTIONS}
                                        onChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                type: value,
                                            }))
                                        }
                                        placeholder="-- Chọn loại bất động sản --"
                                        searchPlaceholder="Tìm loại bất động sản..."
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-request" className="form-label">
                                        Nhu cầu giao dịch *
                                    </label>
                                    <SearchableSelect
                                        id="create-request"
                                        value={form.request}
                                        options={REQUEST_OPTIONS}
                                        onChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                request: value,
                                            }))
                                        }
                                        placeholder="-- Chọn nhu cầu giao dịch --"
                                        searchPlaceholder="Tìm nhu cầu giao dịch..."
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-province" className="form-label">
                                        Tỉnh/Thành phố
                                    </label>
                                    <SearchableSelect
                                        id="create-province"
                                        value={provinceId}
                                        options={provinceOptions}
                                        onChange={(value) => {
                                            setProvinceId(value)
                                            setDistrictId('')
                                            setWardId('')
                                            setStreetId('')
                                            setDistricts([])
                                            setWards([])
                                            setStreets([])
                                            setProjectId('')
                                            setProjects([])
                                        }}
                                        placeholder="-- Chọn tỉnh/thành phố --"
                                        searchPlaceholder="Tìm tỉnh/thành phố..."
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-district" className="form-label">
                                        Quận/Huyện
                                    </label>
                                    <SearchableSelect
                                        id="create-district"
                                        value={districtId}
                                        options={districtOptions}
                                        onChange={(value) => {
                                            setDistrictId(value)
                                            setWardId('')
                                            setStreetId('')
                                            setWards([])
                                            setStreets([])
                                        }}
                                        placeholder="-- Chọn quận/huyện --"
                                        searchPlaceholder="Tìm quận/huyện..."
                                        disabled={!provinceId}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-ward" className="form-label">
                                        Phường/Xã
                                    </label>
                                    <SearchableSelect
                                        id="create-ward"
                                        value={wardId}
                                        options={wardOptions}
                                        onChange={setWardId}
                                        placeholder="-- Chọn phường/xã --"
                                        searchPlaceholder="Tìm phường/xã..."
                                        disabled={!districtId}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-street" className="form-label">
                                        Đường
                                    </label>
                                    <SearchableSelect
                                        id="create-street"
                                        value={streetId}
                                        options={streetOptions}
                                        onChange={setStreetId}
                                        placeholder="-- Chọn đường --"
                                        searchPlaceholder="Tìm đường..."
                                        disabled={!districtId}
                                    />
                                </div>

                                <div className="col-12">
                                    <label
                                        htmlFor="create-project"
                                        className="form-label"
                                    >
                                        Dự án (không bắt buộc)
                                    </label>

                                    <SearchableSelect
                                        id="create-project"
                                        value={projectId}
                                        options={projectOptions}
                                        onChange={handleProjectChange}
                                        placeholder={
                                            !provinceId
                                                ? '-- Chọn tỉnh/thành trước --'
                                                : projectsLoading
                                                    ? 'Đang tải dự án...'
                                                    : projects.length === 0
                                                        ? '-- Tỉnh này chưa có dự án đã duyệt --'
                                                        : '-- Chọn dự án --'
                                        }
                                        searchPlaceholder="Tìm dự án..."
                                        disabled={
                                            !provinceId || projectsLoading
                                        }
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-price" className="form-label">
                                        Giá bán
                                    </label>
                                    <PriceInput
                                        id="create-price"
                                        name="price"
                                        placeholder="Ví dụ: 1.000.000.000"
                                        value={form.price}
                                        onChange={(price) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                price,
                                            }))
                                        }
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label htmlFor="create-rent" className="form-label">
                                        Giá thuê
                                    </label>
                                    <PriceInput
                                        id="create-rent"
                                        name="priceRent"
                                        placeholder="Ví dụ: 10.000.000"
                                        value={form.priceRent}
                                        onChange={(priceRent) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                priceRent,
                                            }))
                                        }
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label htmlFor="create-acreage" className="form-label">
                                        Diện tích (m²)
                                    </label>
                                    <input
                                        id="create-acreage"
                                        name="acreage"
                                        type="number"
                                        min="0"
                                        step="any"
                                        className="form-control"
                                        value={form.acreage}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label htmlFor="create-bedroom" className="form-label">
                                        Phòng ngủ
                                    </label>
                                    <input
                                        id="create-bedroom"
                                        name="bedroom"
                                        type="number"
                                        min="0"
                                        className="form-control"
                                        value={form.bedroom}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label htmlFor="create-bath" className="form-label">
                                        Phòng tắm
                                    </label>
                                    <input
                                        id="create-bath"
                                        name="bath"
                                        type="number"
                                        min="0"
                                        className="form-control"
                                        value={form.bath}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-12">
                                    <label htmlFor="create-description" className="form-label">
                                        Mô tả
                                    </label>
                                    <textarea
                                        id="create-description"
                                        name="description"
                                        className="form-control"
                                        rows={4}
                                        value={form.description}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-12">
                                    <label htmlFor="create-photos" className="form-label fw-semibold">
                                        Ảnh bất động sản
                                    </label>
                                    <input
                                        id="create-photos"
                                        type="file"
                                        className="form-control"
                                        accept="image/jpeg,image/png,image/webp"
                                        multiple
                                        disabled={loading}
                                        onChange={handleSelectImages}
                                    />
                                    <div className="form-text">
                                        Chọn tối đa 10 ảnh JPG, PNG hoặc WEBP, tối đa 5MB mỗi ảnh.
                                    </div>

                                    {imagePreviews.length > 0 && (
                                        <div className="mt-3">
                                            <p className="fw-semibold mb-2">
                                                Ảnh đã chọn: {imagePreviews.length}
                                            </p>
                                            <div className="row g-3">
                                                {imagePreviews.map((url, index) => (
                                                    <div
                                                        key={`${url}-${index}`}
                                                        className="col-6 col-md-4 col-lg-3"
                                                    >
                                                        <img
                                                            src={url}
                                                            alt={`Ảnh xem trước ${index + 1}`}
                                                            className="img-fluid w-100"
                                                            style={{
                                                                height: 130,
                                                                objectFit: 'cover',
                                                                borderRadius: 8,
                                                            }}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-danger w-100 mt-2"
                                                            disabled={loading}
                                                            onClick={() =>
                                                                handleRemoveImage(index)
                                                            }
                                                        >
                                                            <i className="bi bi-trash me-1" aria-hidden="true" />
                                                            Bỏ ảnh này
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div
                            className="modal-footer"
                            style={{
                                flex: '0 0 auto',
                                backgroundColor: '#fff',
                                borderTop: '1px solid #dee2e6',
                                zIndex: 2,
                            }}
                        >
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={loading}
                                onClick={onClose}
                            >
                                Hủy
                            </button>

                            <button
                                type="submit"
                                className="btn btn-success"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                                        Thêm bất động sản
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )

}

export default AdminRealEstateCreateModal
