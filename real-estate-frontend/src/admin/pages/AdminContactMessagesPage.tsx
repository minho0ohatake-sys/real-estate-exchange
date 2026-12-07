import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminModal from '../components/common/AdminModal'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'
import type { CatalogPageResponse } from '../../types/catalog'

const API_URL = `${API_ROOT}/admin/contact-messages`
const PAGE_SIZE = 10

interface ContactMessage {
    id: number
    fullName: string
    email: string
    phone: string | null
    subject: string
    message: string
    isRead: boolean
    createdAt: string
}

/** Định dạng ngày giờ cho bảng và modal chi tiết. */
function formatDateTime(value: string): string {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return '—'
    }

    return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })
}

/**
 * Trang quản trị tin nhắn liên hệ.
 *
 * ADMIN xem thông tin người gửi, nội dung, đánh dấu đã đọc,
 * gửi email phản hồi hoặc xóa tin nhắn.
 */
export default function AdminContactMessagesPage() {
    const { show } = useToast()

    const [messages, setMessages] = useState<ContactMessage[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')

    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [unreadCount, setUnreadCount] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [selectedMessage, setSelectedMessage] =
        useState<ContactMessage | null>(null)
    const [deleteTarget, setDeleteTarget] =
        useState<ContactMessage | null>(null)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        async function loadMessages() {
            try {
                setLoading(true)
                setError('')

                const token = sessionStorage.getItem('token')
                const params = new URLSearchParams({
                    page: String(currentPage),
                    size: String(PAGE_SIZE),
                })

                if (searchKeyword.trim()) {
                    params.set('keyword', searchKeyword.trim())
                }

                const response = await fetch(
                    `${API_URL}?${params.toString()}`,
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
                            'Không thể tải danh sách tin nhắn liên hệ.',
                        ),
                    )
                }

                const data: CatalogPageResponse<ContactMessage> =
                    await response.json()

                setMessages(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)

                const countResponse = await fetch(
                    `${API_URL}/unread-count`,
                    {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    },
                )

                if (countResponse.ok) {
                    const countData: { unreadCount?: number } =
                        await countResponse.json()
                    setUnreadCount(countData.unreadCount ?? 0)
                }
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách tin nhắn liên hệ.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadMessages()

        return () => controller.abort()
    }, [currentPage, searchKeyword, refreshKey])

    /** Áp dụng từ khóa tìm kiếm. */
    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }

    /** Xóa bộ lọc tìm kiếm. */
    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    /** Đánh dấu một tin nhắn là đã đọc. */
    async function markRead(message: ContactMessage) {
        if (message.isRead) {
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            return
        }

        try {
            const response = await fetch(
                `${API_URL}/${message.id}/read`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error('Không thể đánh dấu đã đọc.')
            }

            setMessages((previous) =>
                previous.map((item) =>
                    item.id === message.id
                        ? { ...item, isRead: true }
                        : item,
                ),
            )

            setSelectedMessage((previous) =>
                previous && previous.id === message.id
                    ? { ...previous, isRead: true }
                    : previous,
            )

            setUnreadCount((previous) => Math.max(0, previous - 1))
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể đánh dấu đã đọc.',
            )
        }
    }

    /** Mở modal chi tiết và tự đánh dấu đã đọc. */
    function openDetail(message: ContactMessage) {
        setSelectedMessage(message)

        if (!message.isRead) {
            void markRead(message)
        }
    }

    /** Xóa tin nhắn sau khi ADMIN xác nhận. */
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
                        'Xóa tin nhắn liên hệ thất bại.',
                    ),
                )
            }

            show('success', 'Đã xóa tin nhắn liên hệ.')

            if (
                selectedMessage
                && selectedMessage.id === deleteTarget.id
            ) {
                setSelectedMessage(null)
            }

            setDeleteTarget(null)

            if (messages.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa tin nhắn liên hệ.',
            )
            setDeleteTarget(null)
        } finally {
            setDeleting(false)
        }
    }

    const columns: AdminTableColumn<ContactMessage>[] = [
        {
            key: 'id',
            header: 'ID',
            render: (message) => message.id,
        },
        {
            key: 'fullName',
            header: 'Người gửi',
            render: (message) => (
                <div>
                    <div className="fw-semibold">
                        {message.fullName}
                    </div>
                    <div className="small text-secondary">
                        {message.email}
                    </div>
                </div>
            ),
        },
        {
            key: 'phone',
            header: 'Điện thoại',
            render: (message) => message.phone || '—',
        },
        {
            key: 'subject',
            header: 'Chủ đề',
            render: (message) => message.subject,
        },
        {
            key: 'createdAt',
            header: 'Ngày gửi',
            render: (message) => formatDateTime(message.createdAt),
        },
        {
            key: 'isRead',
            header: 'Trạng thái',
            render: (message) => (
                <span
                    className={`badge ${
                        message.isRead
                            ? 'text-bg-success'
                            : 'text-bg-warning'
                    }`}
                >
                    {message.isRead ? 'Đã đọc' : 'Chưa đọc'}
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (message) => (
                <div className="d-flex justify-content-end gap-1">
                    <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        title="Xem chi tiết"
                        onClick={() => openDetail(message)}
                    >
                        <i className="bi bi-eye" aria-hidden="true" />
                        <span className="ms-1">Xem</span>
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        title="Xóa tin nhắn"
                        onClick={() => setDeleteTarget(message)}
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
                title="Tin nhắn liên hệ"
                description="Xem thông tin khách gửi từ trang Liên hệ và phản hồi qua email hoặc điện thoại."
                extra={
                    <span className="badge text-bg-warning fs-6">
                        Chưa đọc: {unreadCount}
                    </span>
                }
            />

            <AdminSearchBar
                inputId="contact-message-keyword"
                label="Tìm kiếm tin nhắn"
                placeholder="Nhập tên, email, số điện thoại, chủ đề hoặc nội dung..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách tin nhắn
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} tin nhắn
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={messages}
                    loading={loading}
                    error={error}
                    emptyMessage="Chưa có tin nhắn liên hệ nào."
                    rowKey={(message) => message.id}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {selectedMessage && (
                <AdminModal
                    title="Chi tiết tin nhắn liên hệ"
                    onClose={() => setSelectedMessage(null)}
                    footer={
                        <>
                            {selectedMessage.phone && (
                                <a
                                    href={`tel:${selectedMessage.phone}`}
                                    className="btn btn-outline-primary"
                                >
                                    <i
                                        className="bi bi-telephone me-2"
                                        aria-hidden="true"
                                    />
                                    Gọi điện
                                </a>
                            )}

                            <a
                                href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                                    `Phản hồi liên hệ: ${selectedMessage.subject}`,
                                )}`}
                                className="btn btn-success"
                            >
                                <i
                                    className="bi bi-envelope me-2"
                                    aria-hidden="true"
                                />
                                Gửi email
                            </a>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setSelectedMessage(null)}
                            >
                                Đóng
                            </button>
                        </>
                    }
                >
                    <div className="row g-3">
                        <div className="col-md-6">
                            <div className="text-secondary small">
                                Người gửi
                            </div>
                            <div className="fw-semibold">
                                {selectedMessage.fullName}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <div className="text-secondary small">
                                Ngày gửi
                            </div>
                            <div className="fw-semibold">
                                {formatDateTime(selectedMessage.createdAt)}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <div className="text-secondary small">
                                Email
                            </div>
                            <a
                                href={`mailto:${selectedMessage.email}`}
                                className="fw-semibold"
                            >
                                {selectedMessage.email}
                            </a>
                        </div>

                        <div className="col-md-6">
                            <div className="text-secondary small">
                                Số điện thoại
                            </div>
                            <div className="fw-semibold">
                                {selectedMessage.phone || 'Chưa cung cấp'}
                            </div>
                        </div>

                        <div className="col-12">
                            <div className="text-secondary small">
                                Chủ đề
                            </div>
                            <div className="fw-semibold">
                                {selectedMessage.subject}
                            </div>
                        </div>

                        <div className="col-12">
                            <div className="text-secondary small mb-2">
                                Nội dung
                            </div>

                            <div
                                className="border rounded bg-light p-3"
                                style={{ whiteSpace: 'pre-wrap' }}
                            >
                                {selectedMessage.message}
                            </div>
                        </div>
                    </div>
                </AdminModal>
            )}

            {deleteTarget && (
                <AdminConfirmDialog
                    title="Xóa tin nhắn liên hệ"
                    message={`Bạn có chắc muốn xóa tin nhắn của "${deleteTarget.fullName}"? Thao tác này không thể hoàn tác.`}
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
