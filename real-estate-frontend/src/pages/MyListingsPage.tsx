import { API_ORIGIN, API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type {
    RealEstate,
    RealEstateResponse,
} from '../types/realEstate'

const API_URL = `${API_ROOT}/real-estates`

interface MyListingsPageProps {
    embedded?: boolean
}

function MyListingsPage({ embedded = false }: MyListingsPageProps) {
    const navigate = useNavigate()

    const [properties, setProperties] = useState<RealEstate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const token = sessionStorage.getItem('token')

    // Nếu chưa đăng nhập, chuyển đến trang đăng nhập.
    useEffect(() => {
        if (!token) {
            navigate('/login', {
                replace: true,
                state: {
                    from: embedded
                        ? '/account/listings'
                        : '/my-listings',
                },
            })
        }
    }, [token, navigate, embedded])

    // Lấy danh sách bài đăng của tài khoản hiện tại.
    const fetchMyListings = useCallback(async () => {
        if (!token) return

        try {
            setLoading(true)
            setError('')

            const response = await fetch(
                `${API_URL}/my?page=${page}&size=9`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (response.status === 401) {
                throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
            }

            if (response.status === 403) {
                throw new Error('Tài khoản không có quyền xem bài đăng.')
            }

            if (!response.ok) {
                throw new Error(
                    `Không thể tải bài đăng (HTTP ${response.status}).`,
                )
            }

            const data: RealEstateResponse = await response.json()

            setProperties(data.content ?? [])
            setTotalPages(data.totalPages ?? 0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi tải bài đăng.',
            )
        } finally {
            setLoading(false)
        }
    }, [page, token])

    useEffect(() => {
        if (!token) {
            return
        }

        // Trì hoãn một nhịp để tránh gọi setState đồng bộ trong effect.
        const timer = window.setTimeout(() => {
            void fetchMyListings()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [token, fetchMyListings])

    // Chuyển đường dẫn ảnh thành URL hiển thị được trên frontend.
    function getImageUrl(photo: string | null) {
        const firstPhoto = photo?.split(',')[0]?.trim()

        if (!firstPhoto) {
            return '/images/real-estate-placeholder.svg'
        }

        if (/^https?:\/\//i.test(firstPhoto)) {
            return firstPhoto
        }

        if (firstPhoto.startsWith('/uploads/')) {
            return `${API_ORIGIN}${firstPhoto}`
        }

        if (firstPhoto.startsWith('/')) {
            return firstPhoto
        }

        return `/images/${firstPhoto}`
    }

    // Hiển thị giá theo định dạng tiền Việt Nam.
    function formatPrice(price: number | null) {
        if (price == null) {
            return 'Liên hệ'
        }

        return `${new Intl.NumberFormat('vi-VN').format(price)} VNĐ`
    }

    // Xóa bài đăng; backend sẽ kiểm tra quyền trước khi xóa.
    async function handleDelete(property: RealEstate) {
        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa bài đăng "${property.title || `#${property.id}`}" không?`,
        )

        if (!confirmed || !token) return

        try {
            setDeletingId(property.id)
            setError('')

            const response = await fetch(`${API_URL}/${property.id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.status === 401) {
                throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
            }

            if (response.status === 403) {
                throw new Error('Bạn không có quyền xóa bài đăng này.')
            }

            if (!response.ok) {
                throw new Error(
                    `Không thể xóa bài đăng (HTTP ${response.status}).`,
                )
            }

            // Nếu xóa bài cuối cùng của trang, quay về trang trước.
            if (properties.length === 1 && page > 0) {
                setPage((currentPage) => currentPage - 1)
            } else {
                await fetchMyListings()
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi xóa bài đăng.',
            )
        } finally {
            setDeletingId(null)
        }
    }

    function getApprovalStatus(status?: string) {
        switch (status?.toUpperCase()) {
            case 'PENDING':
                return {
                    label: 'Chờ duyệt',
                    className: 'bg-warning text-dark',
                }
            case 'APPROVED':
                return {
                    label: 'Đã duyệt',
                    className: 'bg-success text-white',
                }
            case 'REJECTED':
                return {
                    label: 'Bị từ chối',
                    className: 'bg-danger text-white',
                }
            default:
                return {
                    label: 'Chưa xác định',
                    className: 'bg-secondary text-white',
                }
        }
    }

    const Wrapper = embedded ? 'div' : 'main'
    const wrapperClassName = embedded ? '' : 'container py-4 py-lg-5'

    return (
        <Wrapper className={wrapperClassName}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="h2 fw-bold mb-2">
                        📋 Bài đăng của tôi
                    </h1>
                    <p className="text-secondary mb-0">
                        Quản lý, chỉnh sửa và xóa các tin bất động sản
                        do bạn đăng.
                    </p>
                </div>

                <Link
                    to="/properties/create"
                    className="btn btn-primary rounded-pill px-4"
                >
                    + Đăng tin mới
                </Link>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                    {error.includes('đăng nhập lại') && (
                        <div className="mt-2">
                            <Link to="/login">Đăng nhập lại</Link>
                        </div>
                    )}
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={() => void fetchMyListings()}
                    >
                        Thử lại
                    </button>
                </div>
            )}

            {loading ? (
                <div className="text-center py-5">
                    <div
                        className="spinner-border text-primary"
                        role="status"
                    >
                        <span className="visually-hidden">Đang tải...</span>
                    </div>
                    <p className="text-secondary mt-3">
                        Đang tải bài đăng của bạn...
                    </p>
                </div>
            ) : properties.length === 0 && !error ? (
                <div className="text-center bg-light rounded-4 p-5">
                    <div className="display-4 mb-3">🏡</div>
                    <h2 className="h4 fw-bold">
                        Bạn chưa có bài đăng nào
                    </h2>
                    <p className="text-secondary">
                        Hãy đăng tin bất động sản đầu tiên của bạn.
                    </p>
                    <Link
                        to="/properties/create"
                        className="btn btn-primary rounded-pill px-4"
                    >
                        Đăng tin ngay
                    </Link>
                </div>
            ) : (
                <>
                    <div className="row g-4">
                        {properties.map((property) => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={property.id}
                            >
                                <article className="card h-100 shadow-sm border-0">
                                    <Link
                                        to={`/properties/${property.id}`}
                                        className="text-decoration-none text-reset"
                                    >
                                        <img
                                            src={getImageUrl(property.photo)}
                                            className="card-img-top"
                                            alt={property.title || 'Bất động sản'}
                                            style={{
                                                height: '220px',
                                                objectFit: 'cover',
                                            }}
                                            onError={(event) => {
                                                event.currentTarget.onerror = null
                                                event.currentTarget.src =
                                                    '/images/real-estate-placeholder.svg'
                                            }}
                                        />

                                        <div className="card-body">
                                            <h2 className="h5 fw-bold">
                                                {property.title ||
                                                    `Bất động sản #${property.id}`}
                                            </h2>

                                            <p className="text-secondary small">
                                                📍 {property.address ||
                                                    'Chưa cập nhật địa chỉ'}
                                            </p>

                                            <p className="text-primary fw-bold mb-2">
                                                {formatPrice(property.price)}
                                            </p>
                                            <div className="mb-2">
                                                <span
                                                    className={`badge ${getApprovalStatus(property.approvalStatus).className}`}
                                                >
                                                    {getApprovalStatus(property.approvalStatus).label}
                                                </span>
                                            </div>

                                            {property.approvalStatus?.toUpperCase() === 'REJECTED' &&
                                                property.approvalNote && (
                                                    <div className="alert alert-danger py-2 small mb-2">
                                                        <strong>Lý do từ chối:</strong>{' '}
                                                        {property.approvalNote}
                                                    </div>
                                                )}

                                            <p className="small mb-0">
                                                Diện tích:{' '}
                                                {property.acreage ?? 'Chưa cập nhật'}
                                                {property.acreage != null
                                                    ? ' m²'
                                                    : ''}
                                            </p>
                                        </div>

                                    </Link>

                                    <div className="card-footer bg-white border-0 d-flex gap-2 pb-3">
                                        <Link
                                            to={`/properties/${property.id}/edit`}
                                            className="btn btn-outline-primary btn-sm flex-fill"
                                        >
                                            ✏️ Chỉnh sửa
                                        </Link>

                                        <button
                                            type="button"
                                            className="btn btn-outline-danger btn-sm flex-fill"
                                            disabled={deletingId === property.id}
                                            onClick={() =>
                                                void handleDelete(property)
                                            }
                                        >
                                            {deletingId === property.id
                                                ? 'Đang xóa...'
                                                : '🗑️ Xóa'}
                                        </button>
                                    </div>
                                </article>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <nav
                            className="d-flex justify-content-center align-items-center gap-3 mt-4"
                            aria-label="Phân trang bài đăng"
                        >
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                disabled={page === 0}
                                onClick={() =>
                                    setPage((currentPage) => currentPage - 1)
                                }
                            >
                                ← Trang trước
                            </button>

                            <span>
                                Trang {page + 1} / {totalPages}
                            </span>

                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                disabled={page + 1 >= totalPages}
                                onClick={() =>
                                    setPage((currentPage) => currentPage + 1)
                                }
                            >
                                Trang sau →
                            </button>
                        </nav>
                    )}
                </>
            )}
        </Wrapper>
    )
}

export default MyListingsPage
