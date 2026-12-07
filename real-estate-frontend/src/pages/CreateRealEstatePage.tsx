import { API_ORIGIN, API_ROOT } from '../config/api'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type {
    Province,
    District,
    Ward,
    Street,
} from '../types/realEstate'
import SearchableSelect from '../components/SearchableSelect'
import PriceInput from '../components/PriceInput'
import { getApiErrorMessage } from '../utils/apiError'
import { parseIntegerInput } from '../utils/numberInput'
import type { PostQuota } from '../types/walletVip'
import type { ProjectLookupItem } from '../types/project'
import '../account/WalletVipPages.css'
import {
    PROPERTY_TYPE_OPTIONS,
    REQUEST_OPTIONS,
} from '../constants/realEstateOptions'

const API_URL = `${API_ROOT}/real-estates`

const UPLOAD_API_URL = `${API_ROOT}/uploads/images`
const QUOTA_API_URL = `${API_ROOT}/real-estates/post-quota`

interface CreateRealEstateForm {
    title: string
    type: string
    request: string
    address: string
    provinceId: string
    price: string
    priceRent: string
    acreage: string
    bedroom: string
    bath: string
    description: string
    photo: string
}

const initialForm: CreateRealEstateForm = {
    title: '',
    type: '',
    request: '',
    address: '',
    provinceId: '',
    price: '',
    priceRent: '',
    acreage: '',
    bedroom: '',
    bath: '',
    description: '',
    photo: '',
}

function CreateRealEstatePage() {
    const navigate = useNavigate()
    const role = sessionStorage.getItem('role')
    const canChooseProject = role === 'HOME_SELLER'
    const [form, setForm] = useState(initialForm)

    // File ảnh người dùng chọn từ máy tính
    const [selectedImages, setSelectedImages] = useState<File[]>([])

    // Đường dẫn xem trước ảnh trước khi tải lên backend
    const [imagePreviews, setImagePreviews] = useState<string[]>([])

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [quota, setQuota] = useState<PostQuota | null>(null)
    // Danh sách tỉnh/thành phố, quận/huyện, phường/xã và đường lấy từ API
    const [provinces, setProvinces] = useState<Province[]>([])
    const [districts, setDistricts] = useState<District[]>([])
    const [wards, setWards] = useState<Ward[]>([])
    const [streets, setStreets] = useState<Street[]>([])

    // Lưu ID địa chỉ mà người dùng đang chọn trên form
    const [provinceId, setProvinceId] = useState('')
    const [districtId, setDistrictId] = useState('')
    const [wardId, setWardId] = useState('')
    const [streetId, setStreetId] = useState('')

    // Dự án đã duyệt thuộc tỉnh đang chọn (chỉ HomeSeller được dùng).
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

    // Tải dự án đã duyệt của tỉnh/thành đang chọn.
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

    // Chọn dự án: tự điền địa giới nhưng vẫn cho phép sửa.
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
    // Tải quota đăng tin của tài khoản hiện tại.
    const loadQuota = useCallback(async () => {
        const token = sessionStorage.getItem('token')

        if (!token) {
            return
        }

        try {
            const response = await fetch(QUOTA_API_URL, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                return
            }

            const data: PostQuota = await response.json()
            setQuota(data)
        } catch {
            // Không chặn trang nếu API quota lỗi.
        }
    }, [])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadQuota()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadQuota])

    // Tải danh sách tỉnh/thành phố khi trang đăng tin được mở
    useEffect(() => {
        fetch(`${API_ROOT}/provinces`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Không thể tải tỉnh/thành phố.')
                }
                return response.json()
            })
            .then((data: Province[]) => setProvinces(data))
            .catch((err: Error) => setError(err.message))
    }, [])
    // Tải danh sách quận/huyện theo tỉnh/thành phố đang chọn
    useEffect(() => {
        if (!provinceId) {
            return
        }

        fetch(`${API_ORIGIN}/api/districts?provinceId=${provinceId}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Không thể tải quận/huyện.')
                }
                return response.json()
            })
            .then((data: District[]) => setDistricts(data))
            .catch((err: Error) => setError(err.message))
    }, [provinceId])
    // Tải danh sách phường/xã và đường theo quận/huyện đang chọn
    useEffect(() => {
        if (!districtId) {
            return
        }

        Promise.all([
            fetch(`${API_ORIGIN}/api/wards?districtId=${districtId}`),
            fetch(`${API_ORIGIN}/api/streets?districtId=${districtId}`),
        ])
            .then(async ([wardResponse, streetResponse]) => {
                if (!wardResponse.ok || !streetResponse.ok) {
                    throw new Error('Không thể tải phường/xã hoặc đường.')
                }

                const wardData: Ward[] = await wardResponse.json()
                const streetData: Street[] = await streetResponse.json()

                setWards(wardData)
                setStreets(streetData)
            })
            .catch((err: Error) => setError(err.message))
    }, [districtId])

    // Giải phóng URL xem trước khi ảnh thay đổi hoặc component bị hủy
    useEffect(() => {
        return () => {
            imagePreviews.forEach((url) => URL.revokeObjectURL(url))
        }
    }, [imagePreviews])

    // Xử lý chọn ảnh và kiểm tra file trước khi upload
    function handleImageChange(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const files = Array.from(event.target.files ?? [])

        setError('')
        setSuccess('')

        if (files.length === 0) {
            setSelectedImages([])
            setImagePreviews([])
            return
        }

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
            setSelectedImages([])
            setImagePreviews([])
            return
        }

        setSelectedImages(files)
        setImagePreviews(files.map((file) => URL.createObjectURL(file)))
    }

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
    // Xử lý gửi form đăng tin bất động sản lên backend
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccess('')

        const token = sessionStorage.getItem('token')

        if (!token) {
            setError('Bạn cần đăng nhập trước khi đăng tin.')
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

            // Đường dẫn ảnh sẽ được lưu vào trường photo
            let photoUrl = form.photo.trim() || null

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

                // Lưu nhiều đường dẫn trong trường photo hiện có.
                photoUrl = uploadedUrls.join(',')
            }

            const payload = {
                title: form.title.trim(),
                type: Number(form.type),
                request: Number(form.request),
                address: form.address.trim(),

                provinceId: provinceId ? Number(provinceId) : null,
                districtId: districtId ? Number(districtId) : null,
                wardsId: wardId ? Number(wardId) : null,
                streetId: streetId ? Number(streetId) : null,

                // Chỉ HomeSeller được chọn dự án; backend kiểm tra lại.
                project: projectId ? { id: Number(projectId) } : null,

                price: parseIntegerInput(form.price),
                priceRent: parseIntegerInput(form.priceRent),
                acreage: form.acreage ? Number(form.acreage) : null,
                bedroom: form.bedroom ? Number(form.bedroom) : null,
                bath: form.bath ? Number(form.bath) : null,
                description: form.description.trim() || null,
                photo: photoUrl,
            }

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        `Không thể đăng tin (HTTP ${response.status}).`,
                    ),
                )
            }

            const created = await response.json()

            setSuccess(`Đăng tin thành công! Mã tin: ${created.id}`)
            setForm(initialForm)
            setSelectedImages([])
            setImagePreviews([])
            void loadQuota()

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi đăng tin.',
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="container-fluid property-create-page py-4">
            <div className="property-create-content mx-auto">
                <div className="mb-4">
                    <h1 className="h3 fw-bold">Đăng tin bất động sản</h1>
                    <p className="text-secondary">
                        Điền thông tin để tạo tin đăng mới.
                    </p>
                </div>

                {quota && (
                    <div className="quota-card mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div className="d-flex align-items-start gap-2">
                            <i
                                className={`bi ${
                                    quota.unlimited
                                        ? 'bi-gem text-warning'
                                        : 'bi-calendar-check text-primary'
                                } fs-5`}
                                aria-hidden="true"
                            />
                            <div>
                                <div className="fw-semibold">
                                    {quota.unlimited
                                        ? 'Đăng tin không giới hạn'
                                        : `Hôm nay còn ${quota.remaining ?? 0}/2 lượt đăng tin`}
                                </div>
                                <div className="small text-secondary">
                                    {quota.message}
                                </div>
                            </div>
                        </div>

                        {!quota.unlimited && (
                            <Link
                                to="/account/vip"
                                className="btn btn-warning btn-sm fw-semibold"
                            >
                                <i
                                    className="bi bi-gem me-1"
                                    aria-hidden="true"
                                />
                                Nâng cấp VIP
                            </Link>
                        )}
                    </div>
                )}

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                        {error.includes('VIP') && (
                            <div className="mt-2">
                                <Link
                                    to="/account/vip"
                                    className="alert-link"
                                >
                                    Mua gói VIP để đăng không giới hạn
                                </Link>
                            </div>
                        )}
                    </div>
                )}

                {success && (
                    <div className="alert alert-success" role="alert">
                        {success}
                        <div className="mt-2">
                            <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => navigate('/properties')}
                            >
                                Xem danh sách bất động sản
                            </button>
                        </div>
                    </div>
                )}

                <form
                    className="card shadow-sm"
                    onSubmit={handleSubmit}
                >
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
                                    placeholder="-- Chọn loại bất động sản --"
                                    searchPlaceholder="Tìm loại bất động sản..."
                                />
                                <div className="form-text">
                                    Tạm hiển thị mã vì chưa xác minh đầy đủ ý nghĩa
                                    các mã loại trong dữ liệu.
                                </div>
                            </div>

                            <div className="col-md-6">
                                <label htmlFor="request" className="form-label">
                                    Mã giao dịch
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
                                    placeholder="-- Chọn nhu cầu giao dịch --"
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
                                        // Cập nhật tỉnh/thành phố được chọn
                                        setProvinceId(value)
                                        // Xóa các lựa chọn cấp dưới
                                        setDistrictId('')
                                        setWardId('')
                                        setStreetId('')
                                        // Xóa dữ liệu quận/huyện, phường/xã và đường cũ
                                        setDistricts([])
                                        setWards([])
                                        setStreets([])
                                        // Dự án phải thuộc tỉnh mới chọn.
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
                                        // Xóa phường/xã và đường của quận cũ.
                                        setWards([])
                                        setStreets([])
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

                                    {projectId && (
                                        <div className="form-text">
                                            Địa giới đã được điền theo dự án,
                                            bạn vẫn có thể chỉnh lại.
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

                            <div className="col-md-4">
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

                            <div className="col-md-4">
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
                                <label
                                    htmlFor="description"
                                    className="form-label"
                                >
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
                                <label htmlFor="photoFile" className="form-label">
                                    Ảnh bất động sản
                                </label>

                                <input
                                    id="photoFile"
                                    type="file"
                                    className="form-control"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={handleImageChange}
                                />

                                <div className="form-text">
                                    Có thể chọn nhiều ảnh cùng lúc bằng cách giữ Ctrl khi chọn.
                                    Mỗi ảnh tối đa 5MB, định dạng JPG, PNG hoặc WEBP.
                                </div>

                                {imagePreviews.length > 0 && (
                                    <div className="mt-3">
                                        <p className="fw-semibold">
                                            Xem trước {imagePreviews.length} ảnh
                                        </p>

                                        <div className="d-flex flex-wrap gap-3">
                                            {imagePreviews.map((preview, index) => (
                                                <div key={preview}>
                                                    <img
                                                        src={preview}
                                                        alt={`Ảnh bất động sản ${index + 1}`}
                                                        className="img-thumbnail"
                                                        style={{
                                                            width: '180px',
                                                            height: '130px',
                                                            objectFit: 'cover',
                                                        }}
                                                    />
                                                    <div className="small text-secondary mt-1">
                                                        Ảnh {index + 1}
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
                                disabled={
                                    loading
                                    || (quota != null
                                        && !quota.unlimited
                                        && (quota.remaining ?? 0) <= 0)
                                }
                            >
                                {loading ? 'Đang đăng tin...' : 'Đăng tin'}
                            </button>

                            <Link
                                to="/properties"
                                className="btn btn-outline-secondary"
                            >
                                Hủy
                            </Link>
                        </div>
                    </div>
                </form>
            </div>
        </main>
    )
}

export default CreateRealEstatePage
