import { API_ORIGIN, API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type {
    RealEstate,
    RealEstateResponse,
} from '../types/realEstate'

const API_URL = `${API_ROOT}/real-estates`

interface TrashPageProps {
    embedded?: boolean
}

function TrashPage({ embedded = false }: TrashPageProps) {
    const navigate = useNavigate()

    // Dữ liệu thùng rác và trạng thái tải/phân trang.
    const [properties, setProperties] = useState<RealEstate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [processingId, setProcessingId] = useState<number | null>(null)

    const token = sessionStorage.getItem('token')
    const role = sessionStorage.getItem('role') || ''

    useEffect(() => {
        if (!token) {
            navigate('/login', {
                replace: true,
                state: {
                    from: embedded ? '/account/trash' : '/trash',
                },
            })
        }
    }, [token, navigate, embedded])

    /**
     * Tải danh sách tin đã xóa mềm.
     * Backend tự phân biệt USER (chỉ tin của mình) và ADMIN (toàn bộ).
     */
    const fetchTrash = useCallback(async () => {
        if (!token) return

        try {
            setLoading(true)
            setError('')

            const response = await fetch(
                `${API_URL}/trash?page=${page}&size=9`,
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
                throw new Error('Tài khoản không có quyền xem thùng rác.')
            }

            if (!response.ok) {
                throw new Error(
                    `Không thể tải thùng rác (HTTP ${response.status}).`,
                )
            }

            const data: RealEstateResponse = await response.json()

            setProperties(data.content ?? [])
            setTotalPages(data.totalPages ?? 0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi tải thùng rác.',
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
            void fetchTrash()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [token, fetchTrash])

    /** Chuyển đường dẫn ảnh tương đối thành URL hiển thị được. */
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

    /** Định dạng giá theo kiểu Việt Nam. */
    function formatPrice(price: number | null) {
        if (price == null) return 'Liên hệ'

        return `${new Intl.NumberFormat('vi-VN').format(price)} VNĐ`
    }

    /** Khôi phục tin khỏi thùng rác sau khi người dùng xác nhận. */
    async function handleRestore(property: RealEstate) {
        const confirmed = window.confirm(
            `Bạn muốn khôi phục tin "${property.title || `#${property.id}`}"?`,
        )

        if (!confirmed || !token) return

        try {
            setProcessingId(property.id)
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_URL}/${property.id}/restore`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    response.status === 403
                        ? 'Bạn không có quyền khôi phục tin này.'
                        : `Không thể khôi phục tin (HTTP ${response.status}).`,
                )
            }

            setMessage('Đã khôi phục tin thành công.')

            if (properties.length === 1 && page > 0) {
                setPage((currentPage) => currentPage - 1)
            } else {
                await fetchTrash()
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi khôi phục tin.',
            )
        } finally {
            setProcessingId(null)
        }
    }

    /**
     * Xóa vĩnh viễn tin. Chỉ ADMIN được thực hiện.
     * Thao tác này không thể hoàn tác.
     */
    async function handlePermanentDelete(property: RealEstate) {
        if (role !== 'ADMIN' || !token) return

        const confirmed = window.confirm(
            `CẢNH BÁO: Xóa vĩnh viễn tin "${property.title || `#${property.id}`}"?\n\nThao tác này không thể hoàn tác.`,
        )

        if (!confirmed) return

        try {
            setProcessingId(property.id)
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_URL}/${property.id}/permanent`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    response.status === 403
                        ? 'Chỉ ADMIN mới được xóa vĩnh viễn.'
                        : `Không thể xóa vĩnh viễn (HTTP ${response.status}).`,
                )
            }

            setMessage('Đã xóa vĩnh viễn tin.')

            if (properties.length === 1 && page > 0) {
                setPage((currentPage) => currentPage - 1)
            } else {
                await fetchTrash()
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi xóa vĩnh viễn.',
            )
        } finally {
            setProcessingId(null)
        }
    }

    const Wrapper = embedded ? 'div' : 'main'
    const wrapperClassName = embedded ? '' : 'container py-4 py-lg-5'

    return (
        <Wrapper className={wrapperClassName}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="h2 fw-bold mb-2">🗑️ Thùng rác</h1>
                    <p className="text-secondary mb-0">
                        Quản lý các tin bất động sản đã xóa mềm.
                        Tin trong thùng rác vẫn có thể được khôi phục.
                    </p>
                </div>

                <Link
                    to={embedded ? '/account/listings' : '/my-listings'}
                    className="btn btn-outline-primary rounded-pill px-4"
                >
                    ← Bài đăng của tôi
                </Link>
            </div>

            {message && (
                <div className="alert alert-success" role="status">
                    {message}
                </div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={() => void fetchTrash()}
                    >
                        Thử lại
                    </button>
                </div>
            )}

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Đang tải...</span>
                    </div>
                    <p className="text-secondary mt-3">
                        Đang tải thùng rác...
                    </p>
                </div>
            ) : properties.length === 0 && !error ? (
                <div className="text-center bg-light rounded-4 p-5">
                    <div className="display-4 mb-3">🧹</div>
                    <h2 className="h4 fw-bold">Thùng rác đang trống</h2>
                    <p className="text-secondary mb-0">
                        Các tin bạn xóa mềm sẽ xuất hiện tại đây.
                    </p>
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

                                        <p className="text-primary fw-bold">
                                            {formatPrice(property.price)}
                                        </p>

                                        <p className="small text-secondary mb-0">
                                            ID tin: {property.id}
                                        </p>

                                        <span className="badge bg-secondary mt-2">
                                            Đã xóa mềm
                                        </span>
                                    </div>

                                    <div className="card-footer bg-white border-0 d-flex flex-wrap gap-2 pb-3">
                                        <button
                                            type="button"
                                            className="btn btn-success btn-sm flex-fill"
                                            disabled={processingId === property.id}
                                            onClick={() =>
                                                void handleRestore(property)
                                            }
                                        >
                                            {processingId === property.id
                                                ? 'Đang xử lý...'
                                                : '↩ Khôi phục'}
                                        </button>

                                        {role === 'ADMIN' && (
                                            <button
                                                type="button"
                                                className="btn btn-outline-danger btn-sm flex-fill"
                                                disabled={processingId === property.id}
                                                onClick={() =>
                                                    void handlePermanentDelete(property)
                                                }
                                            >
                                                Xóa vĩnh viễn
                                            </button>
                                        )}
                                    </div>
                                </article>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <nav
                            className="d-flex justify-content-center align-items-center gap-3 mt-4"
                            aria-label="Phân trang thùng rác"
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

export default TrashPage