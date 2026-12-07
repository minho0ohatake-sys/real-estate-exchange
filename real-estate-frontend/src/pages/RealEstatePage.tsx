import { API_ORIGIN, API_ROOT } from '../config/api'

import { useEffect, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import type { SubmitEvent } from 'react'
import type {
    RealEstate,
    RealEstateResponse,
    Province,
} from '../types/realEstate'
import { addToCart } from '../utils/cartStorage'
import { useToast } from '../components/toast/useToast'
import SearchableSelect from '../components/SearchableSelect'
import PriceInput from '../components/PriceInput'
import { parseIntegerInput } from '../utils/numberInput'
import {
    PROPERTY_TYPE_OPTIONS,
    REQUEST_OPTIONS,
} from '../constants/realEstateOptions'

const API_URL = `${API_ROOT}/real-estates`

const fallbackImages = [
    '/images/house-1.jpg',
    '/images/house-2.jpg',
    '/images/house-3.jpg',
    '/images/house-4.jpg',
]



function RealEstatePage() {

    const navigate = useNavigate()
    const toast = useToast()

    // Lấy thông tin người dùng đang đăng nhập
    const role = sessionStorage.getItem('role')
    const employeeIdValue = sessionStorage.getItem('employeeId')
    const employeeId = employeeIdValue
        ? Number(employeeIdValue)
        : null

    // ADMIN/HOME_SELLER được sửa; CUSTOMER chỉ sửa tin của mình.
    function canEditProperty(property: RealEstate) {
        if (role === 'ADMIN' || role === 'HOME_SELLER') {
            return true
        }

        return (
            role === 'CUSTOMER' &&
            employeeId !== null &&
            Number.isFinite(employeeId) &&
            property.createBy !== null &&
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
            property.createBy !== null &&
            employeeId === property.createBy
        )
    }

    const [properties, setProperties] = useState<RealEstate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [totalPages, setTotalPages] = useState(0)
    const [cartMessage, setCartMessage] = useState('')

    const [searchParams, setSearchParams] = useSearchParams()
    const queryString = searchParams.toString()

    const currentPage = Math.max(
        0,
        Number(searchParams.get('page') || 0) || 0,
    )

    // Dữ liệu của form tìm kiếm
    const [keyword, setKeyword] = useState('')
    const [type, setType] = useState('')
    const [request, setRequest] = useState('')
    const [minPrice, setMinPrice] = useState('')
    const [maxPrice, setMaxPrice] = useState('')
    const [provinceId, setProvinceId] = useState('')
    const [minAcreage, setMinAcreage] = useState('')
    const [maxAcreage, setMaxAcreage] = useState('')

    // Danh sách tỉnh/thành phố lấy từ API
    const [provinces, setProvinces] = useState<Province[]>([])
    // Tải danh sách tỉnh/thành phố khi mở trang
    useEffect(() => {
        fetch(`${API_ROOT}/provinces`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Không thể tải danh sách tỉnh/thành phố.')
                }
                return response.json()
            })
            .then((data: Province[]) => setProvinces(data))
            .catch((err: Error) => setError(err.message))
    }, [])

    // Đồng bộ form với URL, kể cả khi tải lại trang.
    // Trì hoãn một nhịp để tránh gọi setState đồng bộ trong effect.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            setKeyword(searchParams.get('keyword') || '')
            setType(searchParams.get('type') || '')
            setRequest(searchParams.get('request') || '')
            setMinPrice(searchParams.get('minPrice') || '')
            setMaxPrice(searchParams.get('maxPrice') || '')
            setProvinceId(searchParams.get('provinceId') || '')
            setMinAcreage(searchParams.get('minAcreage') || '')
            setMaxAcreage(searchParams.get('maxAcreage') || '')
        }, 0)

        return () => window.clearTimeout(timer)
    }, [queryString, searchParams])

    // Lấy danh sách từ API tìm kiếm của backend
    useEffect(() => {
        const controller = new AbortController()

        async function fetchProperties() {
            try {
                setLoading(true)
                setError('')

                const params = new URLSearchParams(queryString)
                params.set('page', String(currentPage))
                params.set('size', '9')

                const response = await fetch(
                    `${API_URL}/search?${params.toString()}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        `Không thể tải dữ liệu (HTTP ${response.status})`,
                    )
                }

                const data: RealEstateResponse = await response.json()

                setProperties(data.content)
                setTotalPages(data.totalPages)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Đã xảy ra lỗi khi tải bất động sản.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        fetchProperties()

        return () => controller.abort()
    }, [queryString, currentPage])

    function handleSearch(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        const params = new URLSearchParams()

        const minPriceValue = parseIntegerInput(minPrice)
        const maxPriceValue = parseIntegerInput(maxPrice)

        const filters: Record<string, string> = {
            keyword: keyword.trim(),
            type,
            request,
            minPrice:
                minPriceValue != null ? String(minPriceValue) : '',
            maxPrice:
                maxPriceValue != null ? String(maxPriceValue) : '',
            provinceId,
            minAcreage,
            maxAcreage,
        }

        Object.entries(filters).forEach(([key, value]) => {
            if (value.trim() !== '') {
                params.set(key, value.trim())
            }
        })

        // Bắt đầu từ trang đầu tiên sau khi tìm kiếm
        setSearchParams(params)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    function clearFilters() {
        setKeyword('')
        setType('')
        setRequest('')
        setMinPrice('')
        setMaxPrice('')
        setProvinceId('')
        setMinAcreage('')
        setMaxAcreage('')
        setSearchParams({})
    }

    function changePage(page: number) {
        const params = new URLSearchParams(searchParams)

        if (page === 0) {
            params.delete('page')
        } else {
            params.set('page', String(page))
        }

        setSearchParams(params)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    function formatPrice(property: RealEstate) {
        const price =
            property.request === 3 || property.request === 4
                ? property.priceRent
                : property.price

        if (price == null || price <= 0) {
            return 'Liên hệ để xác nhận giá'
        }

        return `${price.toLocaleString('vi-VN')} (VND)`
    }
    // Thêm bất động sản vào giỏ và thông báo kết quả
    function handleAddToCart(property: RealEstate) {
        if (!sessionStorage.getItem('token')) {
            navigate('/login', {
                state: { from: '/account/cart' },
            })
            return
        }

        const added = addToCart(property)

        if (added) {
            setCartMessage(`Đã thêm "${property.title}" vào giỏ hàng.`)
        } else {
            setCartMessage('Bất động sản này đã có trong giỏ hàng.')
        }

        window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    // Xóa bài đăng sau khi người dùng xác nhận
    async function handleDeleteProperty(property: RealEstate) {
        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa bài "${property.title || `#${property.id}`}" không?`,
        )

        if (!confirmed) {
            return
        }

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

            // Cập nhật giao diện sau khi backend xác nhận xóa thành công
            setProperties((current) =>
                current.filter((item) => item.id !== property.id),
            )

            toast.success('Xóa bài đăng thành công.')
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa bài đăng.',
            )
        }
    }

    return (
        <main className="container py-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
                <div>
                    <h1 className="h3 fw-bold">Danh sách bất động sản</h1>
                    <p className="text-secondary mb-0">
                        Khám phá các tin đăng từ hệ thống Real Estate Exchange.
                    </p>
                </div>

                <Link to="/" className="btn btn-outline-primary mt-2">
                    Về trang chủ
                </Link>
            </div>

            <form
                onSubmit={handleSearch}
                className="card shadow-sm mb-4"
            >
                <div className="card-body">
                    <h2 className="h5 fw-bold mb-3">
                        Tìm kiếm bất động sản
                    </h2>

                    <div className="row g-3">
                        <div className="col-12 col-md-6 col-lg-4">
                            <label htmlFor="keyword" className="form-label">
                                Từ khóa
                            </label>
                            <input
                                id="keyword"
                                className="form-control"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder="Nhập tên hoặc địa chỉ"
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-4">
                            <label htmlFor="type" className="form-label">
                                Loại bất động sản
                            </label>
                            <SearchableSelect
                                id="type"
                                value={type}
                                options={PROPERTY_TYPE_OPTIONS}
                                onChange={setType}
                                placeholder="Tất cả loại"
                                searchPlaceholder="Tìm loại bất động sản..."
                            />
                        </div>

                        <div className="col-md-4">
                            <label htmlFor="request" className="form-label">
                                Nhu cầu giao dịch
                            </label>

                            <SearchableSelect
                                id="request"
                                value={request}
                                options={REQUEST_OPTIONS}
                                onChange={setRequest}
                                placeholder="Tất cả giao dịch"
                                searchPlaceholder="Tìm nhu cầu giao dịch..."
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-4">
                            <label htmlFor="provinceId" className="form-label">
                                Tỉnh/Thành phố
                            </label>

                            <SearchableSelect
                                id="provinceId"
                                value={provinceId}
                                options={provinces.map((province) => ({
                                    value: String(province.id),
                                    label: province.name,
                                }))}
                                onChange={setProvinceId}
                                placeholder="Tất cả tỉnh/thành phố"
                                searchPlaceholder="Tìm tỉnh/thành phố..."
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-3">
                            <label htmlFor="minPrice" className="form-label">
                                Giá tối thiểu
                            </label>
                            <PriceInput
                                id="minPrice"
                                value={minPrice}
                                onChange={setMinPrice}
                                placeholder="Không giới hạn"
                                showEmptyHint={false}
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-3">
                            <label htmlFor="maxPrice" className="form-label">
                                Giá tối đa
                            </label>
                            <PriceInput
                                id="maxPrice"
                                value={maxPrice}
                                onChange={setMaxPrice}
                                placeholder="Không giới hạn"
                                showEmptyHint={false}
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-3">
                            <label htmlFor="minAcreage" className="form-label">
                                Diện tích từ (m²)
                            </label>
                            <input
                                id="minAcreage"
                                type="number"
                                min="0"
                                step="0.01"
                                className="form-control"
                                value={minAcreage}
                                onChange={(e) => setMinAcreage(e.target.value)}
                                placeholder="Diện tích tối thiểu"
                            />
                        </div>

                        <div className="col-12 col-md-6 col-lg-3">
                            <label htmlFor="maxAcreage" className="form-label">
                                Diện tích đến (m²)
                            </label>
                            <input
                                id="maxAcreage"
                                type="number"
                                min="0"
                                step="0.01"
                                className="form-control"
                                value={maxAcreage}
                                onChange={(e) => setMaxAcreage(e.target.value)}
                                placeholder="Diện tích tối đa"
                            />
                        </div>
                    </div>

                    <div className="d-flex flex-wrap gap-2 mt-3">
                        <button type="submit" className="btn btn-primary">
                            Tìm kiếm
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={clearFilters}
                        >
                            Xóa bộ lọc
                        </button>
                    </div>
                </div>
            </form>

            {loading && (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Đang tải...</span>
                    </div>
                    <p className="mt-3">Đang tải danh sách bất động sản...</p>
                </div>
            )}

            {!loading && error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                    <p className="mb-0 mt-2">
                        Hãy kiểm tra Backend tại localhost:8080 và kết nối API.
                    </p>
                </div>
            )}

            {!loading && !error && (
                <>
                    <p className="text-secondary">
                        Trang {totalPages === 0 ? 0 : currentPage + 1}
                        {' / '}
                        {totalPages}
                    </p>
                    {/* Thông báo kết quả thêm bất động sản vào giỏ hàng */}
                    {cartMessage && (
                        <div className="alert alert-success" role="status">
                            {cartMessage}
                        </div>
                    )}
                    {properties.length === 0 ? (
                        <div className="alert alert-info">
                            Không tìm thấy bất động sản phù hợp.
                        </div>
                    ) : (
                        <div className="row g-4">
                            {properties.map((property) => (
                                // Hiển thị từng thẻ bất động sản trong danh sách
                                <div className="col-md-6 col-lg-4" key={property.id}>

                                    <article className="card h-100 shadow-sm">
                                        <Link
                                            to={`/properties/${property.id}?${searchParams.toString()}`}
                                            className="text-decoration-none text-reset"
                                        >

                                            <img
                                                src={(() => {
                                                    const photo = property.photo?.split(',')[0].trim()

                                                    if (!photo) {
                                                        return fallbackImages[
                                                            Math.abs(Number(property.id) || 0) % fallbackImages.length
                                                        ]
                                                    }

                                                    // Ảnh có URL đầy đủ: giữ nguyên
                                                    if (/^https?:\/\//i.test(photo)) {
                                                        return photo
                                                    }

                                                    // Ảnh upload trên backend
                                                    if (photo.startsWith('/uploads/')) {
                                                        return `${API_ORIGIN}${photo}`
                                                    }

                                                    // Ảnh nằm trong public của frontend
                                                    if (photo.startsWith('/')) {
                                                        return photo
                                                    }

                                                    // Giá trị chỉ là tên file ảnh
                                                    return `/images/${photo}`
                                                })()}
                                                className="card-img-top property-image"
                                                alt={property.title || 'Bất động sản'}
                                                onError={(event) => {
                                                    event.currentTarget.onerror = null
                                                    event.currentTarget.src =
                                                        '/images/real-estate-placeholder.svg'
                                                }}
                                            />


                                            <div className="card-body d-flex flex-column">
                                                <h2 className="h5 card-title">
                                                    {property.title || `Bất động sản #${property.id}`}
                                                </h2>

                                                <p className="text-secondary small">
                                                    {property.address || 'Chưa cập nhật địa chỉ'}
                                                </p>

                                                <p className="fw-bold text-primary mb-2">
                                                    {formatPrice(property)}
                                                </p>

                                                <p className="mb-3">
                                                    Diện tích: {property.acreage ?? 'Chưa cập nhật'}
                                                    {property.acreage != null ? ' m²' : ''}
                                                </p>

                                                <p className="text-secondary small mb-0">
                                                    {property.bedroom ?? '—'} phòng ngủ
                                                    {' · '}
                                                    {property.bath ?? '—'} phòng tắm
                                                </p>
                                            </div>
                                        </Link>

                                        <div className="card-footer bg-white">
                                            {sessionStorage.getItem('token') && (
                                                <button
                                                    type="button"
                                                    className="btn btn-primary btn-sm w-100"
                                                    onClick={() => handleAddToCart(property)}
                                                >
                                                    🛒 Thêm vào giỏ hàng
                                                </button>
                                            )}
                                        </div>

                                        {(canEditProperty(property)
                                            || canDeleteProperty(property)) && (
                                            <div className="card-footer bg-white d-flex gap-2">
                                                {canEditProperty(property) && (
                                                    <Link
                                                        to={`/properties/${property.id}/edit`}
                                                        className="btn btn-outline-primary btn-sm"
                                                    >
                                                        Sửa
                                                    </Link>
                                                )}

                                                {canDeleteProperty(property) && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger btn-sm"
                                                        onClick={() => handleDeleteProperty(property)}
                                                    >
                                                        Xóa
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </article>

                                </div>

                            ))}
                        </div>
                    )}

                    {totalPages > 1 && (
                        <nav
                            className="mt-4"
                            aria-label="Phân trang bất động sản"
                        >
                            <ul className="pagination justify-content-center flex-wrap">
                                <li
                                    className={`page-item ${currentPage === 0 ? 'disabled' : ''
                                        }`}
                                >
                                    <button
                                        className="page-link"
                                        disabled={currentPage === 0}
                                        onClick={() => changePage(currentPage - 1)}
                                    >
                                        Trước
                                    </button>
                                </li>

                                <li className="page-item active">
                                    <span className="page-link">
                                        {currentPage + 1} / {totalPages}
                                    </span>
                                </li>

                                <li
                                    className={`page-item ${currentPage >= totalPages - 1
                                        ? 'disabled'
                                        : ''
                                        }`}
                                >
                                    <button
                                        className="page-link"
                                        disabled={currentPage >= totalPages - 1}
                                        onClick={() => changePage(currentPage + 1)}
                                    >
                                        Sau
                                    </button>
                                </li>
                            </ul>
                        </nav>
                    )}
                </>
            )}
        </main>
    )
}

export default RealEstatePage
