import { API_ORIGIN } from '../config/api'

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CartItem } from '../types/cart'
import {
    getCartItems,
    saveCartItems,
    removeFromCart,
    clearCart,
} from '../utils/cartStorage'
import { getApiErrorMessage } from '../utils/apiError'

const API_BASE_URL = API_ORIGIN

interface RealEstateContact {
    realEstateId: number
    title: string
    fullName: string
    email: string
}

/** Chuyển đường dẫn ảnh tương đối thành URL đầy đủ. */
function getImageUrl(photo: string | null): string {
    const firstImage = photo?.split(',')[0]?.trim()

    if (!firstImage) {
        return '/placeholder-property.png'
    }

    if (firstImage.startsWith('http')) {
        return firstImage
    }

    return `${API_BASE_URL}${firstImage.startsWith('/') ? '' : '/'}${firstImage}`
}

/** Định dạng giá theo kiểu Việt Nam. */
function formatPrice(price: number | null): string {
    if (price === null || price === undefined) {
        return 'Liên hệ'
    }

    return `${price.toLocaleString('vi-VN')} VNĐ`
}

/**
 * Trang giỏ hàng.
 *
 * Giỏ hàng lưu cục bộ theo tài khoản. Trang hỗ trợ:
 * - Xem/xóa từng bất động sản.
 * - Ghi chú cho từng tin.
 * - Xem thông tin liên hệ người đăng.
 * - Xóa toàn bộ giỏ.
 */
interface CartPageProps {
    embedded?: boolean
}

export default function CartPage({ embedded = false }: CartPageProps) {
    const [items, setItems] = useState<CartItem[]>(() => getCartItems())
    const [message, setMessage] = useState('')
    const [savingNoteId, setSavingNoteId] = useState<number | null>(null)

    // Lưu thông tin liên hệ theo ID bất động sản.
    const [contacts, setContacts] = useState<
        Record<number, RealEstateContact>
    >({})

    const [contactLoadingId, setContactLoadingId] = useState<number | null>(null)

    const [contactErrors, setContactErrors] = useState<Record<number, string>>({})

    useEffect(() => {
        function handleCartChanged() {
            setItems(getCartItems())
        }

        window.addEventListener('cart-changed', handleCartChanged)

        return () => {
            window.removeEventListener('cart-changed', handleCartChanged)
        }
    }, [])

    /** Tải thông tin liên hệ của người đăng tin. */
    async function handleShowContact(id: number) {
        setContactLoadingId(id)

        setContactErrors((previous) => ({
            ...previous,
            [id]: '',
        }))

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/real-estates/${id}/contact`,
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.detail ||
                    'Không thể lấy thông tin liên hệ.',
                )
            }

            setContacts((previous) => ({
                ...previous,
                [id]: data as RealEstateContact,
            }))
        } catch (error) {
            setContactErrors((previous) => ({
                ...previous,
                [id]:
                    error instanceof Error
                        ? error.message
                        : 'Đã xảy ra lỗi khi lấy thông tin liên hệ.',
            }))
        } finally {
            setContactLoadingId(null)
        }
    }

    /** Xóa một bất động sản khỏi giỏ. */
    function handleRemove(id: number) {
        removeFromCart(id)
        setMessage('Đã xóa bất động sản khỏi giỏ hàng.')
    }

    /** Cập nhật ghi chú của một bất động sản. */
    function handleNoteChange(id: number, note: string) {
        const updatedItems = items.map((item) =>
            item.id === id ? { ...item, note } : item,
        )

        setItems(updatedItems)
        saveCartItems(updatedItems)
    }

    /**
     * Gửi ghi chú quan tâm lên backend để quản trị viên nhìn thấy
     * trong chuông thông báo.
     */
    async function handleSaveNote(item: CartItem) {
        const token = sessionStorage.getItem('token')

        if (!token) {
            setMessage('Vui lòng đăng nhập để gửi ghi chú quan tâm.')
            return
        }

        const noteText = (item.note ?? '').trim()

        if (!noteText) {
            setMessage('Vui lòng nhập nội dung ghi chú quan tâm.')
            return
        }

        try {
            setSavingNoteId(item.id)
            setMessage('')

            const response = await fetch(
                `${API_BASE_URL}/api/interests/${item.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ note: noteText }),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể gửi ghi chú quan tâm.',
                    ),
                )
            }

            setMessage(
                'Đã gửi ghi chú quan tâm đến quản trị viên.',
            )
            window.dispatchEvent(new Event('notifications-updated'))
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : 'Không thể gửi ghi chú quan tâm.',
            )
        } finally {
            setSavingNoteId(null)
        }
    }

    /** Xóa toàn bộ giỏ hàng sau khi người dùng xác nhận. */
    function handleClearCart() {
        if (items.length === 0) return

        const confirmed = window.confirm(
            'Bạn có chắc muốn xóa toàn bộ bất động sản trong giỏ hàng?',
        )

        if (!confirmed) return

        clearCart()
        setMessage('Đã xóa toàn bộ giỏ hàng.')
    }

    return (
        <div className={embedded ? '' : 'container py-4'}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>Giỏ hàng bất động sản</h2>

                <Link to="/properties" className="btn btn-outline-primary">
                    Tiếp tục khám phá
                </Link>
            </div>

            {message && (
                <div className="alert alert-success" role="status">
                    {message}
                </div>
            )}

            {items.length === 0 ? (
                <div className="text-center py-5 border rounded">
                    <h5>Giỏ hàng đang trống</h5>

                    <p className="text-secondary">
                        Hãy thêm bất động sản bạn quan tâm vào giỏ hàng.
                    </p>

                    <Link to="/properties" className="btn btn-primary">
                        Xem bất động sản
                    </Link>
                </div>
            ) : (
                <>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <span>
                            Có {items.length} bất động sản trong giỏ hàng
                        </span>

                        <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={handleClearCart}
                        >
                            Xóa toàn bộ
                        </button>
                    </div>

                    <div className="row g-3">
                        {items.map((item) => (
                            <div className="col-12" key={item.id}>
                                <div className="card">
                                    <div className="row g-0">
                                        <div className="col-md-4">
                                            <img
                                                src={getImageUrl(item.photo)}
                                                alt={item.title}
                                                className="img-fluid rounded-start w-100"
                                                style={{
                                                    height: '220px',
                                                    objectFit: 'cover',
                                                }}
                                            />
                                        </div>

                                        <div className="col-md-8">
                                            <div className="card-body">
                                                <h5 className="card-title">
                                                    {item.title}
                                                </h5>

                                                <p className="text-secondary">
                                                    {item.address || 'Chưa có địa chỉ'}
                                                </p>

                                                <p className="fw-bold text-primary">
                                                    {formatPrice(
                                                        item.request === 3
                                                            ? item.priceRent
                                                            : item.price,
                                                    )}
                                                </p>

                                                <label
                                                    htmlFor={`note-${item.id}`}
                                                    className="form-label"
                                                >
                                                    Ghi chú quan tâm
                                                </label>

                                                <textarea
                                                    id={`note-${item.id}`}
                                                    className="form-control mb-3"
                                                    rows={2}
                                                    value={item.note}
                                                    placeholder="Ví dụ: Muốn xem nhà vào cuối tuần..."
                                                    onChange={(event) =>
                                                        handleNoteChange(
                                                            item.id,
                                                            event.target.value,
                                                        )
                                                    }
                                                />

                                                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-success btn-sm"
                                                        disabled={
                                                            savingNoteId === item.id
                                                            || !(item.note ?? '').trim()
                                                        }
                                                        onClick={() =>
                                                            void handleSaveNote(
                                                                item,
                                                            )
                                                        }
                                                    >
                                                        {savingNoteId === item.id
                                                            ? 'Đang gửi...'
                                                            : 'Lưu ghi chú quan tâm'}
                                                    </button>

                                                    <span className="text-secondary small">
                                                        Ghi chú sẽ được gửi đến quản trị viên.
                                                    </span>
                                                </div>

                                                {/* Liên hệ với người đăng tin */}
                                                <div className="mb-3">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-primary btn-sm"
                                                        disabled={contactLoadingId === item.id}
                                                        onClick={() => handleShowContact(item.id)}
                                                    >
                                                        {contactLoadingId === item.id
                                                            ? 'Đang tải...'
                                                            : '✉️ Liên hệ người đăng'}
                                                    </button>

                                                    {contactErrors[item.id] && (
                                                        <div
                                                            className="alert alert-warning py-2 mt-2 mb-0"
                                                            role="alert"
                                                        >
                                                            {contactErrors[item.id]}
                                                        </div>
                                                    )}

                                                    {contacts[item.id] && (
                                                        <div className="border rounded p-3 mt-2">
                                                            <p className="mb-1">
                                                                <strong>Người đăng:</strong>{' '}
                                                                {contacts[item.id].fullName || 'Chưa cập nhật'}
                                                            </p>

                                                            <p className="mb-2 text-break">
                                                                <strong>Email:</strong>{' '}
                                                                {contacts[item.id].email}
                                                            </p>

                                                            <a
                                                                className="btn btn-success btn-sm"
                                                                href={`mailto:${contacts[item.id].email}?subject=${encodeURIComponent(
                                                                    `Quan tâm bất động sản: ${contacts[item.id].title}`,
                                                                )}`}
                                                            >
                                                                Gửi email
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="d-flex gap-2 flex-wrap">
                                                    <Link
                                                        to={`/properties/${item.id}`}
                                                        className="btn btn-outline-primary btn-sm"
                                                    >
                                                        Xem chi tiết
                                                    </Link>

                                                    <Link
                                                        to={`/properties/${item.id}/edit`}
                                                        className="btn btn-outline-secondary btn-sm"
                                                    >
                                                        Sửa tin
                                                    </Link>

                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger btn-sm"
                                                        onClick={() =>
                                                            handleRemove(item.id)
                                                        }
                                                    >
                                                        Xóa khỏi giỏ
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
