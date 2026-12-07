import { API_ORIGIN, API_ROOT } from '../config/api'

import { useEffect, useMemo, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type {
    RealEstate,
    Province,
    District,
    Ward,
    Street,
} from '../types/realEstate'
import SearchableSelect from '../components/SearchableSelect'
import PriceInput from '../components/PriceInput'
import type { ProjectLookupItem } from '../types/project'
import { parseIntegerInput } from '../utils/numberInput'
import {
    PROPERTY_TYPE_OPTIONS,
    REQUEST_OPTIONS,
} from '../constants/realEstateOptions'

const API_URL = `${API_ROOT}/real-estates`
const LOCATION_API = API_ROOT
const UPLOAD_API_URL = `${API_ROOT}/uploads/images`

interface EditRealEstateForm {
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
    photo: string
}

const initialForm: EditRealEstateForm = {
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
    photo: '',
}

// Chuyển chuỗi rỗng thành null, các giá trị còn lại thành số
function numberOrNull(value: string): number | null {
    if (value.trim() === '') return null

    const number = Number(value)
    return Number.isFinite(number) ? number : null
}

function EditRealEstatePage() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const [originalProperty, setOriginalProperty] =
        useState<RealEstate | null>(null)

    const [form, setForm] = useState<EditRealEstateForm>(initialForm)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    // Danh sách đường dẫn ảnh hiện tại của bài đăng
    const [existingImages, setExistingImages] = useState<string[]>([])
    // Danh sách ảnh mới người dùng chọn từ máy tính
    const [selectedImages, setSelectedImages] = useState<File[]>([])
    const [imagePreviews, setImagePreviews] = useState<string[]>([])

    const [provinces, setProvinces] = useState<Province[]>([])
    const [districts, setDistricts] = useState<District[]>([])
    const [wards, setWards] = useState<Ward[]>([])
    const [streets, setStreets] = useState<Street[]>([])

    const [provinceId, setProvinceId] = useState('')
    const [districtId, setDistrictId] = useState('')
    const [wardId, setWardId] = useState('')
    const [streetId, setStreetId] = useState('')

    // Chỉ HomeSeller được chọn dự án khi đăng/sửa tin.
    const role = sessionStorage.getItem('role')
    const canChooseProject = role === 'HOME_SELLER'

    const [projects, setProjects] = useState<ProjectLookupItem[]>([])
    const [projectId, setProjectId] = useState('')
    const [projectsLoading, setProjectsLoading] = useState(false)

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

    // Tải dự án đã duyệt thuộc tỉnh của tin đang sửa.
    useEffect(() => {
        if (!canChooseProject || !provinceId) {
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
    }, [canChooseProject, provinceId])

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

    const employeeIdValue = sessionStorage.getItem('employeeId')
    const employeeId = employeeIdValue ? Number(employeeIdValue) : null

    // ADMIN/HOME_SELLER được sửa; CUSTOMER chỉ sửa bài do mình tạo.
    const canEdit =
        originalProperty !== null &&
        (role === 'ADMIN' ||
            role === 'HOME_SELLER' ||
            (role === 'CUSTOMER' &&
                employeeId !== null &&
                Number.isFinite(employeeId) &&
                originalProperty.createBy !== null &&
                employeeId === originalProperty.createBy))

    // Tải danh sách tỉnh/thành phố
    useEffect(() => {
        const controller = new AbortController()

        async function loadProvinces() {
            try {
                const response = await fetch(`${LOCATION_API}/provinces`, {
                    signal: controller.signal,
                })

                if (!response.ok) {
                    throw new Error('Không thể tải tỉnh/thành phố.')
                }

                const data: Province[] = await response.json()
                setProvinces(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') return
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Lỗi khi tải tỉnh/thành phố.',
                )
            }
        }

        loadProvinces()
        return () => controller.abort()
    }, [])

    // Tải thông tin bài đăng theo ID
    useEffect(() => {
        const controller = new AbortController()

        async function loadProperty() {
            setLoading(true)
            setError('')

            const token = sessionStorage.getItem('token')

            if (!token) {
                setError('Vui lòng đăng nhập để sửa bài đăng.')
                setLoading(false)
                return
            }

            if (!id || !/^\d+$/.test(id) || Number(id) < 1) {
                setError('ID bài đăng không hợp lệ.')
                setLoading(false)
                return
            }

            try {
                const response = await fetch(`${API_URL}/${id}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    signal: controller.signal,
                })

                if (!response.ok) {
                    if (response.status === 401) {
                        throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
                    }
                    if (response.status === 404) {
                        throw new Error('Không tìm thấy bài đăng này.')
                    }
                    throw new Error(
                        `Không thể tải bài đăng (HTTP ${response.status}).`,
                    )
                }

                const property: RealEstate = await response.json()

                setOriginalProperty(property)

                // Chuyển chuỗi ảnh phân cách bằng dấu phẩy thành danh sách
                const images = (property.photo ?? '')
                    .split(',')
                    .map((url) => url.trim())
                    .filter(Boolean)

                setExistingImages(images)

                setForm({
                    title: property.title ?? '',
                    type: property.type == null ? '' : String(property.type),
                    request:
                        property.request == null ? '' : String(property.request),
                    address: property.address ?? '',
                    price:
                        property.price == null
                            ? ''
                            : String(property.price),
                    priceRent:
                        property.priceRent == null
                            ? ''
                            : String(property.priceRent),
                    acreage:
                        property.acreage == null ? '' : String(property.acreage),
                    bedroom:
                        property.bedroom == null ? '' : String(property.bedroom),
                    bath: property.bath == null ? '' : String(property.bath),
                    description: property.description ?? '',
                    photo: property.photo ?? '',
                })

                setProvinceId(
                    property.provinceId == null ? '' : String(property.provinceId),
                )
                setDistrictId(
                    property.districtId == null ? '' : String(property.districtId),
                )
                setWardId(
                    property.wardsId == null ? '' : String(property.wardsId),
                )
                setStreetId(
                    property.streetId == null ? '' : String(property.streetId),
                )
                setProjectId(
                    property.project?.id != null
                        ? String(property.project.id)
                        : property.projectId != null
                            ? String(property.projectId)
                            : '',
                )
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') return
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Đã xảy ra lỗi khi tải bài đăng.',
                )
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        loadProperty()
        return () => controller.abort()
    }, [id])

    // Tải quận/huyện theo tỉnh đã chọn
    useEffect(() => {
        const controller = new AbortController()

        async function loadDistricts() {
            if (!provinceId) {
                setDistricts([])
                return
            }

            try {
                const response = await fetch(
                    `${LOCATION_API}/districts?provinceId=${provinceId}`,
                    { signal: controller.signal },
                )

                if (!response.ok) throw new Error('Không thể tải quận/huyện.')

                const data: District[] = await response.json()
                setDistricts(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') return
                setError(
                    err instanceof Error ? err.message : 'Lỗi khi tải quận/huyện.',
                )
            }
        }

        loadDistricts()
        return () => controller.abort()
    }, [provinceId])

    // Tải phường/xã và đường theo quận/huyện
    useEffect(() => {
        const controller = new AbortController()

        async function loadWardAndStreet() {
            if (!districtId) {
                setWards([])
                setStreets([])
                return
            }

            try {
                const [wardResponse, streetResponse] = await Promise.all([
                    fetch(`${LOCATION_API}/wards?districtId=${districtId}`, {
                        signal: controller.signal,
                    }),
                    fetch(`${LOCATION_API}/streets?districtId=${districtId}`, {
                        signal: controller.signal,
                    }),
                ])

                if (!wardResponse.ok || !streetResponse.ok) {
                    throw new Error('Không thể tải phường/xã hoặc đường.')
                }

                const wardData: Ward[] = await wardResponse.json()
                const streetData: Street[] = await streetResponse.json()

                setWards(wardData)
                setStreets(streetData)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') return
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Lỗi khi tải phường/xã hoặc đường.',
                )
            }
        }

        loadWardAndStreet()
        return () => controller.abort()
    }, [districtId])

    function handleChange(
        event: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
    ) {
        const { name, value } = event.target

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    // Xóa một ảnh khỏi danh sách ảnh sẽ giữ lại
    function handleRemoveExistingImage(indexToRemove: number) {
        setExistingImages((previous) =>
            previous.filter((_, index) => index !== indexToRemove),
        )
    }

    function handleImageChange(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const files = Array.from(event.target.files ?? [])

        setError('')
        setSuccess('')

        if (files.length === 0) return

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

        const invalidFile = files.find(
            (file) =>
                !allowedTypes.includes(file.type) ||
                file.size > 5 * 1024 * 1024,
        )

        if (invalidFile) {
            setError(
                !allowedTypes.includes(invalidFile.type)
                    ? `File "${invalidFile.name}" không đúng định dạng. Chỉ nhận JPG, PNG hoặc WEBP.`
                    : `File "${invalidFile.name}" vượt quá 5MB.`,
            )
            event.target.value = ''
            return
        }

        setSelectedImages((previous) => [...previous, ...files])
        setImagePreviews((previous) => [
            ...previous,
            ...files.map((file) => URL.createObjectURL(file)),
        ])

        // Cho phép chọn lại cùng một file nếu cần
        event.target.value = ''
    }

    // Gửi thông tin cập nhật và giữ lại các trường không có trên form
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccess('')

        if (!originalProperty || !id) {
            setError('Không có dữ liệu bài đăng để cập nhật.')
            return
        }

        if (!canEdit) {
            setError('Bạn không có quyền sửa bài đăng này.')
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

        const token = sessionStorage.getItem('token')
        if (!token) {
            setError('Vui lòng đăng nhập lại.')
            return
        }


        try {
            setSaving(true)

            // Bước 1: Kiểm tra danh sách ảnh có thay đổi không
            const originalImages = (originalProperty.photo ?? '')
                .split(',')
                .map((url) => url.trim())
                .filter(Boolean)

            const imagesUnchanged =
                selectedImages.length === 0 &&
                existingImages.length === originalImages.length &&
                existingImages.every(
                    (url, index) => url === originalImages[index],
                )

            // Bước 2: Giữ nguyên ảnh cũ nếu người dùng không thay đổi ảnh
            let finalPhoto: string | null = imagesUnchanged
                ? originalProperty.photo
                : existingImages.join(',')

            // Bước 3: Upload từng ảnh mới lên backend
            if (selectedImages.length > 0) {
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
                            message ||
                            `Không thể tải ảnh "${image.name}" lên máy chủ.`,
                        )
                    }

                    const uploadResult: { url: string } =
                        await uploadResponse.json()

                    uploadedUrls.push(uploadResult.url)
                }

                // Ảnh cũ được giữ lại đứng trước ảnh mới
                const allImages = [
                    ...existingImages,
                    ...uploadedUrls,
                ]

                finalPhoto = allImages.length > 0
                    ? allImages.join(',')
                    : null
            } else if (!imagesUnchanged) {
                // Người dùng chỉ xóa ảnh cũ, không thêm ảnh mới
                finalPhoto = existingImages.length > 0
                    ? existingImages.join(',')
                    : null
            }

            // Bước 4: Tạo dữ liệu cập nhật, giữ nguyên các trường khác
            const payload: RealEstate = {
                ...originalProperty,
                title: form.title.trim(),
                type: Number(form.type),
                request: Number(form.request),
                address: form.address.trim(),
                provinceId: numberOrNull(provinceId),
                districtId: numberOrNull(districtId),
                wardsId: numberOrNull(wardId),
                streetId: numberOrNull(streetId),
                price: parseIntegerInput(form.price),
                priceRent: parseIntegerInput(form.priceRent),
                acreage: numberOrNull(form.acreage),
                bedroom: numberOrNull(form.bedroom),
                bath: numberOrNull(form.bath),
                description: form.description.trim() || null,
                photo: finalPhoto,
            }

            // HomeSeller được chọn dự án.
            // CUSTOMER gửi null để backend giữ nguyên dự án hiện có.
            // ADMIN không dùng trang này để đổi dự án, giữ nguyên giá trị cũ.
            if (canChooseProject) {
                payload.project = projectId
                    ? { id: Number(projectId) }
                    : null
            } else if (role !== 'ADMIN') {
                payload.project = null
            }

            // Bước 5: Gửi yêu cầu cập nhật bài đăng
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'PUT',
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
                    throw new Error('Bạn không có quyền sửa bài đăng này.')
                }
                if (response.status === 404) {
                    throw new Error('Không tìm thấy bài đăng cần sửa.')
                }

                throw new Error(
                    message || `Cập nhật thất bại (HTTP ${response.status}).`,
                )
            }

            const updated: RealEstate = await response.json()

            setOriginalProperty(updated)

            const updatedImages = (updated.photo ?? '')
                .split(',')
                .map((url) => url.trim())
                .filter(Boolean)

            setExistingImages(updatedImages)
            setSelectedImages([])
            setImagePreviews([])

            setForm((previous) => ({
                ...previous,
                photo: updated.photo ?? '',
            }))

            setSuccess('Cập nhật bài đăng thành công.')

            // Quay lại trang chi tiết sau khi cập nhật thành công
            navigate(`/properties/${updated.id}`)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi cập nhật bài đăng.',
            )
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <main className="container py-4">
                <p>Đang tải thông tin bài đăng...</p>
            </main>
        )
    }

    if (error && !originalProperty) {
        return (
            <main className="container py-4">
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
                <Link to="/properties" className="btn btn-outline-secondary">
                    Quay lại danh sách
                </Link>
            </main>
        )
    }

    if (!originalProperty) {
        return (
            <main className="container py-4">
                <div className="alert alert-warning">
                    Không có dữ liệu bài đăng.
                </div>
                <Link to="/properties" className="btn btn-outline-secondary">
                    Quay lại danh sách
                </Link>
            </main>
        )
    }

    if (!canEdit) {
        return (
            <main className="container py-4">
                <div className="alert alert-danger" role="alert">
                    Bạn không có quyền sửa bài đăng này.
                </div>
                <Link to="/properties" className="btn btn-outline-secondary">
                    Quay lại danh sách
                </Link>
            </main>
        )
    }

    return (
        <main className="container py-4">
            <div className="mb-4">
                <h1 className="h3 fw-bold">Sửa bài đăng bất động sản</h1>
                <p className="text-secondary">
                    Chỉnh sửa thông tin bài đăng #{originalProperty.id}.
                </p>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <form className="card shadow-sm" onSubmit={handleSubmit}>
                <div className="card-body p-4">
                    <div className="row g-3">
                        <div className="col-12">
                            <label htmlFor="title" className="form-label">
                                Tiêu đề tin đăng
                            </label>
                            <input
                                id="title"
                                name="title"
                                className="form-control"
                                value={form.title}
                                onChange={handleChange}
                                maxLength={2000}
                                required
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="type" className="form-label">
                                Loại bất động sản
                            </label>
                            <SearchableSelect
                                id="type"
                                value={form.type}
                                options={PROPERTY_TYPE_OPTIONS}
                                onChange={(value) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        type: value,
                                    }))
                                }
                                placeholder="-- Chọn loại --"
                                searchPlaceholder="Tìm loại bất động sản..."
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="request" className="form-label">
                                Nhu cầu giao dịch
                            </label>
                            <SearchableSelect
                                id="request"
                                value={form.request}
                                options={REQUEST_OPTIONS}
                                onChange={(value) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        request: value,
                                    }))
                                }
                                placeholder="-- Chọn giao dịch --"
                                searchPlaceholder="Tìm nhu cầu giao dịch..."
                            />
                        </div>

                        <div className="col-12">
                            <label htmlFor="address" className="form-label">
                                Địa chỉ
                            </label>
                            <input
                                id="address"
                                name="address"
                                className="form-control"
                                value={form.address}
                                onChange={handleChange}
                                maxLength={2000}
                                required
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="provinceId" className="form-label">
                                Tỉnh/Thành phố
                            </label>
                            <SearchableSelect
                                id="provinceId"
                                value={provinceId}
                                options={provinceOptions}
                                onChange={(value) => {
                                    setProvinceId(value)
                                    setDistrictId('')
                                    setWardId('')
                                    setStreetId('')
                                    setProjectId('')
                                    setProjects([])
                                }}
                                placeholder="-- Chọn tỉnh/thành phố --"
                                searchPlaceholder="Tìm tỉnh/thành phố..."
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="districtId" className="form-label">
                                Quận/Huyện
                            </label>
                            <SearchableSelect
                                id="districtId"
                                value={districtId}
                                options={districtOptions}
                                onChange={(value) => {
                                    setDistrictId(value)
                                    setWardId('')
                                    setStreetId('')
                                }}
                                placeholder="-- Chọn quận/huyện --"
                                searchPlaceholder="Tìm quận/huyện..."
                                disabled={!provinceId}
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="wardId" className="form-label">
                                Phường/Xã
                            </label>
                            <SearchableSelect
                                id="wardId"
                                value={wardId}
                                options={wardOptions}
                                onChange={setWardId}
                                placeholder="-- Chọn phường/xã --"
                                searchPlaceholder="Tìm phường/xã..."
                                disabled={!districtId}
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="streetId" className="form-label">
                                Đường
                            </label>
                            <SearchableSelect
                                id="streetId"
                                value={streetId}
                                options={streetOptions}
                                onChange={setStreetId}
                                placeholder="-- Chọn đường --"
                                searchPlaceholder="Tìm đường..."
                                disabled={!districtId}
                            />
                        </div>

                        {canChooseProject && (
                            <div className="col-12">
                                <label
                                    htmlFor="projectId"
                                    className="form-label"
                                >
                                    Dự án (không bắt buộc)
                                </label>

                                <SearchableSelect
                                    id="projectId"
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

                                {provinceId &&
                                    !projectsLoading &&
                                    projects.length === 0 && (
                                        <div className="form-text">
                                            Tỉnh này chưa có dự án đã
                                            duyệt.{' '}
                                            <Link to="/account/projects">
                                                Tạo dự án mới
                                            </Link>
                                        </div>
                                    )}
                            </div>
                        )}

                        <div className="col-md-4">
                            <label htmlFor="price" className="form-label">
                                Giá
                            </label>
                            <PriceInput
                                id="price"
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

                        <div className="col-md-4">
                            <label htmlFor="priceRent" className="form-label">
                                Giá thuê
                            </label>
                            <PriceInput
                                id="priceRent"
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
                            <label htmlFor="acreage" className="form-label">
                                Diện tích (m²)
                            </label>
                            <input
                                id="acreage"
                                name="acreage"
                                type="number"
                                min="0"
                                step="0.01"
                                className="form-control"
                                value={form.acreage}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="bedroom" className="form-label">
                                Số phòng ngủ
                            </label>
                            <input
                                id="bedroom"
                                name="bedroom"
                                type="number"
                                min="0"
                                className="form-control"
                                value={form.bedroom}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-6">
                            <label htmlFor="bath" className="form-label">
                                Số phòng tắm
                            </label>
                            <input
                                id="bath"
                                name="bath"
                                type="number"
                                min="0"
                                className="form-control"
                                value={form.bath}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-12">
                            <label htmlFor="description" className="form-label">
                                Mô tả
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                className="form-control"
                                rows={4}
                                maxLength={2000}
                                value={form.description}
                                onChange={handleChange}
                            />
                        </div>


                        <div className="col-12">
                            <label className="form-label">
                                Ảnh bất động sản hiện tại
                            </label>

                            {existingImages.length === 0 ? (
                                <p className="text-secondary">
                                    Bài đăng chưa có ảnh.
                                </p>
                            ) : (
                                <div className="d-flex flex-wrap gap-3">
                                    {existingImages.map((imageUrl, index) => (
                                        <div
                                            key={`${imageUrl}-${index}`}
                                            className="border rounded p-2"
                                            style={{ width: '190px' }}
                                        >
                                            <img
                                                src={
                                                    imageUrl.startsWith('http')
                                                        ? imageUrl
                                                        : `${API_ORIGIN}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
                                                }
                                                alt={`Ảnh hiện tại ${index + 1}`}
                                                className="img-thumbnail w-100"
                                                style={{
                                                    height: '130px',
                                                    objectFit: 'cover',
                                                }}
                                            />

                                            <div className="small text-secondary my-2">
                                                {index === 0
                                                    ? 'Ảnh chính'
                                                    : `Ảnh ${index + 1}`}
                                            </div>

                                            <button
                                                type="button"
                                                className="btn btn-outline-danger btn-sm w-100"
                                                onClick={() =>
                                                    handleRemoveExistingImage(index)
                                                }
                                            >
                                                Xóa ảnh
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="form-text mt-2">
                                Ảnh đầu tiên trong danh sách là ảnh chính.
                                Bạn có thể xóa riêng từng ảnh trước khi lưu.
                            </div>
                        </div>

                        <div className="mt-4">
                            <label htmlFor="newImages" className="form-label">
                                Thêm ảnh mới
                            </label>

                            <input
                                id="newImages"
                                type="file"
                                className="form-control"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={handleImageChange}
                            />

                            <div className="form-text">
                                Có thể chọn nhiều ảnh. Ảnh mới sẽ được thêm sau những ảnh cũ được giữ lại.
                                Mỗi ảnh tối đa 5MB.
                            </div>

                            {imagePreviews.length > 0 && (
                                <div className="mt-3">
                                    <p className="fw-semibold">
                                        Xem trước {imagePreviews.length} ảnh mới
                                    </p>

                                    <div className="d-flex flex-wrap gap-3">
                                        {imagePreviews.map((preview, index) => (
                                            <div key={preview}>
                                                <img
                                                    src={preview}
                                                    alt={`Ảnh mới ${index + 1}`}
                                                    className="img-thumbnail"
                                                    style={{
                                                        width: '180px',
                                                        height: '130px',
                                                        objectFit: 'cover',
                                                    }}
                                                />

                                                <div className="small text-secondary mt-1">
                                                    Ảnh mới {index + 1}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>

                    <div className="d-flex flex-wrap gap-2 mt-4">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>

                        <Link
                            to={`/properties/${originalProperty.id}`}
                            className="btn btn-outline-secondary"
                        >
                            Hủy
                        </Link>
                    </div>
                </div>
            </form>
        </main>
    )
}

export default EditRealEstatePage
