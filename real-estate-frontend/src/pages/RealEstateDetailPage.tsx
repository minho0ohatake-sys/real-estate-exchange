import { API_ORIGIN, API_ROOT } from '../config/api'

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { addToCart } from '../utils/cartStorage'
import { useToast } from '../components/toast/useToast'
import { PROPERTY_TYPE_OPTIONS } from '../constants/realEstateOptions'
import type {
    RealEstate,
    Province,
    District,
    Ward,
    Street,
} from '../types/realEstate'

const API_URL = `${API_ROOT}/real-estates`
const ADDRESS_API_URL = API_ROOT

const fallbackImages = [
    '/images/house-1.jpg',
    '/images/house-2.jpg',
    '/images/house-3.jpg',
    '/images/house-4.jpg',
]

/** Chuyển mã loại BĐS thành tên hiển thị. */
function getPropertyTypeLabel(type: number | null): string {
    if (type == null) {
        return 'Chưa cập nhật'
    }

    const option = PROPERTY_TYPE_OPTIONS.find(
        (item) => Number(item.value) === type,
    )

    return option?.label ?? `Khác (${type})`
}


function RealEstateDetailPage() {
    const { id } = useParams<{ id: string }>()
    const [searchParams] = useSearchParams()

    // Điều hướng sau khi xóa bài đăng thành công
    const navigate = useNavigate()
    const toast = useToast()

    // Lấy thông tin tài khoản đang đăng nhập
    const role = sessionStorage.getItem('role')
    const employeeIdValue = sessionStorage.getItem('employeeId')
    const employeeId = employeeIdValue ? Number(employeeIdValue) : null

    // Thông báo kết quả khi thêm bất động sản vào giỏ hàng
    const [cartMessage, setCartMessage] = useState('')

    // Lưu thông tin liên hệ lấy từ backend.
    const [contact, setContact] = useState<{
        realEstateId: number
        title: string
        fullName: string
        email: string
    } | null>(null)

    const [contactLoading, setContactLoading] = useState(false)
    const [contactError, setContactError] = useState('')

    // Lấy email của người tạo tin khi người xem muốn liên hệ.
    async function handleShowContact() {
        if (!property) return

        setContactLoading(true)
        setContactError('')
        setContact(null)

        try {
            const response = await fetch(
                `${API_URL}/${property.id}/contact`,
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || data.detail ||
                    'Không thể lấy thông tin liên hệ.',
                )
            }

            setContact(data)
        } catch (err) {
            setContactError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi lấy thông tin liên hệ.',
            )
        } finally {
            setContactLoading(false)
        }
    }

    // ADMIN/HOME_SELLER được sửa; CUSTOMER chỉ sửa tin của mình.
    function canEditProperty(property: RealEstate) {
        if (role === 'ADMIN' || role === 'HOME_SELLER') {
            return true
        }

        return (
            role === 'CUSTOMER' &&
            employeeId !== null &&
            Number.isFinite(employeeId) &&
            property.createBy != null &&
            employeeId === property.createBy
        )
    }

    // Chỉ ADMIN hoặc người tạo tin mới được xóa.
    function canDeleteProperty(property: RealEstate) {
        if (role === 'ADMIN') {
            return true
        }

        return (
            (role === 'CUSTOMER' || role === 'HOME_SELLER') &&
            employeeId !== null &&
            Number.isFinite(employeeId) &&
            property.createBy != null &&
            employeeId === property.createBy
        )
    }

    // Thêm bất động sản vào giỏ hàng
    function handleAddToCart() {
        if (!property) return

        const added = addToCart(property)

        setCartMessage(
            added
                ? 'Đã thêm bất động sản vào giỏ hàng.'
                : 'Bất động sản này đã có trong giỏ hàng.',
        )
    }

    // Xóa bài đăng sau khi người dùng xác nhận
    async function handleDeleteProperty() {
        if (!property) return

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa bài "${property.title || `#${property.id}`}" không?`,
        )

        if (!confirmed) return

        // Kiểm tra token trước khi gọi API
        const token = sessionStorage.getItem('token')

        if (!token) {
            toast.info('Vui lòng đăng nhập để thực hiện thao tác này.')
            return
        }

        try {
            const response = await fetch(`${API_URL}/${property.id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
                }

                if (response.status === 403) {
                    throw new Error('Bạn không có quyền xóa bài đăng này.')
                }

                throw new Error(`Xóa bài thất bại (HTTP ${response.status}).`)
            }

            toast.success('Xóa bài đăng thành công.')

            // Xóa thành công mới quay về danh sách
            navigate(backUrl)
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi xóa bài đăng.',
            )
        }
    }

    const [property, setProperty] = useState<RealEstate | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Danh sách địa giới để chuyển ID thành tên hiển thị
    const [provinces, setProvinces] = useState<Province[]>([])
    const [districts, setDistricts] = useState<District[]>([])
    const [wards, setWards] = useState<Ward[]>([])
    const [streets, setStreets] = useState<Street[]>([])

    // Tra tên địa giới theo ID và ghép thành địa chỉ đầy đủ
    const fullAddress = [
        property?.streetId != null
            ? streets.find((item) => item.id === property.streetId)?.name
            : null,
        property?.wardsId != null
            ? wards.find((item) => item.id === property.wardsId)?.name
            : null,
        property?.districtId != null
            ? districts.find((item) => item.id === property.districtId)?.name
            : null,
        property?.provinceId != null
            ? provinces.find((item) => item.id === property.provinceId)?.name
            : null,
    ]
        .filter((item): item is string => Boolean(item))
        .join(', ')

    // Giữ địa chỉ cũ nếu chưa tìm được tên địa giới
    const displayAddress = [property?.address, fullAddress]
        .filter((item): item is string => Boolean(item?.trim()))
        .filter((item, index, array) => array.indexOf(item) === index)
        .join(', ')

    // Lấy danh sách tỉnh/thành phố
    useEffect(() => {
        async function fetchProvinces() {
            try {
                const response = await fetch(`${ADDRESS_API_URL}/provinces`)

                if (!response.ok) {
                    throw new Error('Không thể tải danh sách tỉnh/thành phố')
                }

                const data: Province[] = await response.json()
                setProvinces(data)
            } catch {
                // Không chặn trang nếu API địa giới gặp lỗi.
                // Địa chỉ vẫn hiển thị từ dữ liệu gốc của bất động sản.
            }
        }

        fetchProvinces()
    }, [])

    // Lấy quận/huyện theo tỉnh của bất động sản
    const detailProvinceId = property?.provinceId ?? null

    useEffect(() => {
        if (detailProvinceId == null) return

        async function fetchDistricts() {
            try {
                const response = await fetch(
                    `${ADDRESS_API_URL}/districts?provinceId=${detailProvinceId}`,
                )

                if (!response.ok) {
                    throw new Error('Không thể tải danh sách quận/huyện')
                }

                const data: District[] = await response.json()
                setDistricts(data)
            } catch {
                // Giữ địa chỉ cũ nếu không tải được quận/huyện.
            }
        }

        fetchDistricts()
    }, [detailProvinceId])

    // Lấy phường/xã và đường theo quận/huyện của bất động sản
    const detailDistrictId = property?.districtId ?? null

    useEffect(() => {
        if (detailDistrictId == null) return

        async function fetchWardAndStreet() {
            try {
                const [wardResponse, streetResponse] = await Promise.all([
                    fetch(
                        `${ADDRESS_API_URL}/wards?districtId=${detailDistrictId}`,
                    ),
                    fetch(
                        `${ADDRESS_API_URL}/streets?districtId=${detailDistrictId}`,
                    ),
                ])

                if (!wardResponse.ok || !streetResponse.ok) {
                    throw new Error('Không thể tải phường/xã hoặc đường')
                }

                const [wardData, streetData] = await Promise.all([
                    wardResponse.json(),
                    streetResponse.json(),
                ])

                setWards(wardData as Ward[])
                setStreets(streetData as Street[])
            } catch {
                // Giữ địa chỉ cũ nếu không tải được phường/xã hoặc đường.
            }
        }

        fetchWardAndStreet()
    }, [detailDistrictId])

    const [selectedImage, setSelectedImage] = useState('') //luu duong dan anh ng dung dang xem

    useEffect(() => {
        const controller = new AbortController()

        async function fetchDetail() {
            try {
                setLoading(true)
                setError('')
                setProperty(null)

                if (!id || !/^\d+$/.test(id)) {
                    throw new Error('Mã bất động sản không hợp lệ.')
                }

                const response = await fetch(`${API_URL}/${id}`, {
                    signal: controller.signal,
                })

                if (response.status === 404) {
                    throw new Error('Không tìm thấy bất động sản này.')
                }

                if (!response.ok) {
                    throw new Error(
                        `Không thể tải thông tin (HTTP ${response.status}).`,
                    )
                }

                const data: RealEstate = await response.json()
                setSelectedImage('')
                setProperty(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Đã xảy ra lỗi khi tải chi tiết bất động sản.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        fetchDetail()

        return () => controller.abort()
    }, [id])

    const backUrl = searchParams.toString()
        ? `/properties?${searchParams.toString()}`
        : '/properties'

    if (loading) {
        return (
            <main className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Đang tải...</span>
                </div>
                <p className="mt-3">Đang tải chi tiết bất động sản...</p>
            </main>
        )
    }

    if (error || !property) {
        return (
            <main className="container py-5">
                <div className="alert alert-danger" role="alert">
                    {error || 'Không tìm thấy bất động sản.'}
                </div>
                <Link to={backUrl} className="btn btn-primary">
                    Quay lại danh sách
                </Link>
            </main>
        )
    }


    // Ảnh đại diện: ưu tiên URL ảnh hợp lệ, nếu không có thì dùng ảnh dự phòng.
    // Ưu tiên ảnh được lưu trong database.
    // Hỗ trợ nhiều đường dẫn ảnh phân tách bằng dấu phẩy.

    const propertyImages = (property.photo ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => {
            // URL đầy đủ thì giữ nguyên
            if (/^https?:\/\//i.test(item)) {
                return item
            }

            // Ảnh upload từ backend: /uploads/...
            if (item.startsWith('/uploads/')) {
                return `${API_ORIGIN}${item}`
            }

            // Các đường dẫn tương đối khác
            if (item.startsWith('/')) {
                return item
            }

            // Tên file nằm trong public/images
            return `/images/${item}`
        })

    // Chỉ dùng ảnh dự phòng nếu database chưa có ảnh.
    const galleryImages =
        propertyImages.length > 0 ? propertyImages : fallbackImages

    const mainImage = galleryImages.includes(selectedImage)
        ? selectedImage
        : galleryImages[0]

    // Không suy đoán đơn vị giá khi chưa xác minh dữ liệu backend.
    const displayPrice =
        property.price != null && property.price > 0
            ? `${property.price.toLocaleString('vi-VN')} (VND)`
            : 'Liên hệ để xác nhận giá'

    const formatDate = (value: string | null) => {
        if (!value) return 'Chưa cập nhật'

        const date = new Date(value)

        if (Number.isNaN(date.getTime())) {
            return 'Chưa cập nhật'
        }

        return date.toLocaleDateString('vi-VN')
    }

    const formatNumber = (value: number | null | undefined) =>
        value == null ? 'Chưa cập nhật' : value.toLocaleString('vi-VN')


    return (
        <main className="container py-4">

            <div className="mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <Link
                        to={backUrl}
                        className="btn btn-outline-primary rounded-pill px-3"
                    >
                        ← Quay lại danh sách
                    </Link>

                    <span className="badge text-bg-light border rounded-pill px-3 py-2">
                        Mã bất động sản: #{property.id}
                    </span>
                </div>

                <h1 className="h3 fw-bold mb-2">
                    {property.title || `Bất động sản #${property.id}`}
                </h1>

                <p className="text-secondary mb-0">
                    <span className="me-2">📍</span>
                    {displayAddress || 'Chưa cập nhật địa chỉ'}
                </p>
            </div>


            <div className="row g-4">
                <div className="col-12 col-lg-8">
                    <img
                        src={mainImage}
                        alt={property.title || 'Bất động sản'}
                        className="img-fluid rounded shadow-sm w-100"
                        style={{
                            height: 'clamp(260px, 45vw, 520px)',
                            objectFit: 'cover',
                            backgroundColor: '#f1f3f5',
                        }}
                        onError={(event) => {
                            event.currentTarget.onerror = null
                            event.currentTarget.src =
                                '/images/real-estate-placeholder.svg'
                        }}
                    />


                    <div className="row g-3 mt-2">
                        {galleryImages.map((image, index) => (
                            <div className="col-6 col-md-3" key={`${image}-${index}`}>
                                <button
                                    type="button"
                                    className={`btn p-1 w-100 ${mainImage === image
                                        ? 'border border-primary border-2'
                                        : 'border border-light'
                                        }`}
                                    onClick={() => setSelectedImage(image)}
                                    aria-label={`Xem ảnh ${index + 1}`}
                                    aria-pressed={mainImage === image}
                                >
                                    <img
                                        src={image}
                                        alt={`Ảnh bất động sản ${index + 1}`}
                                        className="img-fluid rounded w-100"
                                        style={{
                                            height: '110px',
                                            objectFit: 'cover',
                                        }}
                                        onError={(event) => {
                                            event.currentTarget.onerror = null
                                            event.currentTarget.src =
                                                '/images/real-estate-placeholder.svg'
                                        }}
                                    />
                                </button>
                            </div>
                        ))}
                    </div>

                    {propertyImages.length === 0 && (
                        <p className="text-secondary small mt-2 mb-0">
                            Ảnh minh họa — bất động sản chưa có ảnh riêng.
                        </p>
                    )}


                    <section className="card mt-4">
                        <div className="card-body">
                            <h2 className="h5 fw-bold mb-4">Thông tin chi tiết</h2>

                            <div className="row g-3">
                                <div className="col-12 col-md-6">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Địa chỉ</div>
                                        <div className="fw-semibold">
                                            {displayAddress || 'Chưa cập nhật địa chỉ'}
                                        </div>
                                    </div>
                                </div>

                                {property.project?.id != null && (
                                    <div className="col-12 col-md-6">
                                        <div className="border rounded p-3 h-100">
                                            <div className="text-secondary small">
                                                Dự án
                                            </div>
                                            <div className="fw-semibold">
                                                <Link
                                                    to={`/projects/${property.project.id}`}
                                                >
                                                    {property.project.name ||
                                                        `Dự án #${property.project.id}`}
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="col-12 col-md-6">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Diện tích</div>
                                        <div className="fw-semibold">
                                            {property.acreage != null
                                                ? `${formatNumber(property.acreage)} m²`
                                                : 'Chưa cập nhật'}
                                        </div>
                                    </div>
                                </div>

                                <div className="col-6 col-md-3">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Phòng ngủ</div>
                                        <div className="fw-semibold">{formatNumber(property.bedroom)}</div>
                                    </div>
                                </div>

                                <div className="col-6 col-md-3">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Phòng tắm</div>
                                        <div className="fw-semibold">{formatNumber(property.bath)}</div>
                                    </div>
                                </div>

                                <div className="col-6 col-md-3">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Loại bất động sản</div>
                                        <div className="fw-semibold">
                                            {getPropertyTypeLabel(property.type)}
                                        </div>
                                    </div>
                                </div>

                                <div className="col-6 col-md-3">
                                    <div className="border rounded p-3 h-100">
                                        <div className="text-secondary small">Mã hướng</div>
                                        <div className="fw-semibold">{formatNumber(property.direction)}</div>
                                    </div>
                                </div>
                            </div>

                            <hr className="my-4" />

                            <h3 className="h6 fw-bold">Mô tả bất động sản</h3>
                            <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                                {property.description?.trim() ||
                                    'Chưa có mô tả cho bất động sản này.'}
                            </p>
                        </div>

                    </section>
                </div>

                <div className="col-12 col-lg-4">
                    <section className="card shadow-sm">
                        <div className="card-body">
                            <h2 className="h5 fw-bold">Thông tin giá</h2>

                            <p className="fs-4 fw-bold text-primary">
                                {displayPrice}
                            </p>

                            <hr />

                            <p>
                                <strong>Địa chỉ:</strong>
                                <br />
                                {displayAddress || 'Chưa cập nhật địa chỉ'}
                            </p>

                            <p>
                                <strong>Diện tích:</strong>{' '}
                                {property.acreage ?? 'Chưa cập nhật'}
                                {property.acreage != null ? ' m²' : ''}
                            </p>

                            <p>
                                <strong>Loại bất động sản:</strong>{' '}
                                {getPropertyTypeLabel(property.type)}
                            </p>

                            <p className="mb-0">
                                <strong>Ngày đăng:</strong>{' '}
                                {formatDate(property.dateCreate)}
                            </p>
                            <hr />

                            {/* Liên hệ với người tạo tin */}
                            <div className="mb-3">
                                <h3 className="h6 fw-bold mb-3">
                                    Thông tin người đăng
                                </h3>

                                <button
                                    type="button"
                                    className="btn btn-outline-primary w-100"
                                    onClick={handleShowContact}
                                    disabled={contactLoading}
                                >
                                    {contactLoading
                                        ? 'Đang lấy thông tin...'
                                        : '✉️ Liên hệ qua email'}
                                </button>

                                {contactError && (
                                    <div
                                        className="alert alert-warning py-2 mt-3 mb-0"
                                        role="alert"
                                    >
                                        {contactError}
                                    </div>
                                )}

                                {contact && (
                                    <div className="border rounded p-3 mt-3">
                                        <p className="mb-1">
                                            <strong>Người đăng:</strong>{' '}
                                            {contact.fullName || 'Chưa cập nhật'}
                                        </p>

                                        <p className="mb-3 text-break">
                                            <strong>Email:</strong>{' '}
                                            {contact.email}
                                        </p>

                                        <a
                                            className="btn btn-success w-100"
                                            href={`mailto:${contact.email}?subject=${encodeURIComponent(
                                                `Quan tâm bất động sản: ${contact.title}`,
                                            )}`}
                                        >
                                            Gửi email
                                        </a>
                                    </div>
                                )}
                            </div>

                            <hr />

                            {/* Thông báo kết quả thêm vào giỏ hàng */}
                            {cartMessage && (
                                <div className="alert alert-info py-2" role="status">
                                    {cartMessage}
                                    <div className="mt-2">
                                        <Link to="/account/cart" className="alert-link">
                                            Xem giỏ hàng
                                        </Link>
                                    </div>
                                </div>
                            )}

                            {/* Nút thêm vào giỏ hàng dành cho người xem tin */}
                            {sessionStorage.getItem('token') && (
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleAddToCart}
                                >
                                    🛒 Thêm vào giỏ hàng
                                </button>
                            )}
                            {/* Chỉ người có quyền mới thấy nút sửa và xóa */}
                            {(canEditProperty(property)
                                || canDeleteProperty(property)) && (
                                <div className="d-flex gap-2">
                                    {canEditProperty(property) && (
                                        <Link
                                            to={`/properties/${property.id}/edit`}
                                            className="btn btn-outline-primary flex-fill"
                                        >
                                            ✏️ Sửa tin
                                        </Link>
                                    )}

                                    {canDeleteProperty(property) && (
                                        <button
                                            type="button"
                                            className="btn btn-outline-danger flex-fill"
                                            onClick={handleDeleteProperty}
                                        >
                                            🗑️ Xóa tin
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </main>
    )
}

export default RealEstateDetailPage
