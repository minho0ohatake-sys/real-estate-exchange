import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatDateTime } from '../../utils/walletVipFormat'
import type {
    AdminVipSubscription,
    AdminVipSubscriptionPage,
} from '../../types/adminWalletVip'

const API_URL = `${API_ROOT}/admin/vip-subscriptions`
const PAGE_SIZE = 10

function isSubscriptionActive(subscription: AdminVipSubscription): boolean {
    return subscription.status === 'ACTIVE'
        && new Date(subscription.endAt).getTime() > Date.now()
}

export default function AdminVipSubscriptionsPage() {
    const { show } = useToast()

    const [subscriptions, setSubscriptions] = useState<
        AdminVipSubscription[]
    >([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [cancelTarget, setCancelTarget] =
        useState<AdminVipSubscription | null>(null)
    const [cancelling, setCancelling] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        async function loadSubscriptions() {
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
                            'Không thể tải danh sách VIP đã bán.',
                        ),
                    )
                }

                const data: AdminVipSubscriptionPage =
                    await response.json()

                setSubscriptions(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách VIP đã bán.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        const timer = window.setTimeout(() => {
            void loadSubscriptions()
        }, 0)

        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [currentPage, searchKeyword, refreshKey])

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }

    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    async function handleCancel() {
        if (!cancelTarget) {
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn.')
            return
        }

        try {
            setCancelling(true)

            const response = await fetch(
                `${API_URL}/${cancelTarget.id}/cancel`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Hủy gói VIP thất bại.',
                    ),
                )
            }

            show('success', 'Đã hủy gói VIP.')
            setCancelTarget(null)
            setRefreshKey((value) => value + 1)
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể hủy gói VIP.',
            )
            setCancelTarget(null)
        } finally {
            setCancelling(false)
        }
    }

    const columns: AdminTableColumn<AdminVipSubscription>[] = [
        {
            key: 'id',
            header: 'ID',
            render: (subscription) => subscription.id,
        },
        {
            key: 'fullName',
            header: 'Tài khoản',
            render: (subscription) => (
                <div>
                    <div className="fw-semibold">
                        {subscription.fullName
                            || subscription.username
                            || '—'}
                    </div>
                    <div className="small text-secondary">
                        {subscription.username || '—'}
                    </div>
                </div>
            ),
        },
        {
            key: 'packageName',
            header: 'Gói VIP',
            render: (subscription) =>
                subscription.packageName || '—',
        },
        {
            key: 'startAt',
            header: 'Bắt đầu',
            render: (subscription) =>
                formatDateTime(subscription.startAt),
        },
        {
            key: 'endAt',
            header: 'Hết hạn',
            render: (subscription) =>
                formatDateTime(subscription.endAt),
        },
        {
            key: 'status',
            header: 'Trạng thái',
            render: (subscription) => {
                const active = isSubscriptionActive(subscription)

                return (
                    <span
                        className={`badge ${
                            active
                                ? 'text-bg-success'
                                : subscription.status === 'CANCELLED'
                                    ? 'text-bg-danger'
                                    : 'text-bg-secondary'
                        }`}
                    >
                        {active
                            ? 'Đang hoạt động'
                            : subscription.status === 'CANCELLED'
                                ? 'Đã hủy'
                                : 'Hết hạn'}
                    </span>
                )
            },
        },
        {
            key: 'transactionId',
            header: 'Mã giao dịch',
            render: (subscription) =>
                subscription.transactionId ?? '—',
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (subscription) => (
                <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={!isSubscriptionActive(subscription)}
                    onClick={() => setCancelTarget(subscription)}
                >
                    <i className="bi bi-x-circle me-1" aria-hidden="true" />
                    Hủy VIP
                </button>
            ),
        },
    ]

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title="VIP đã bán"
                description="Theo dõi các gói VIP đã bán và hủy khi cần."
            />

            <AdminSearchBar
                inputId="admin-vip-subscription-keyword"
                label="Tìm kiếm VIP đã bán"
                placeholder="Nhập tên, username hoặc tên gói VIP..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách VIP đã bán
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} gói
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={subscriptions}
                    loading={loading}
                    error={error}
                    emptyMessage="Chưa có gói VIP nào được bán."
                    rowKey={(subscription) => subscription.id}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {cancelTarget && (
                <AdminConfirmDialog
                    title="Hủy gói VIP"
                    message={`Bạn có chắc muốn hủy gói VIP của "${cancelTarget.fullName || cancelTarget.username}"?`}
                    processing={cancelling}
                    onConfirm={() => {
                        void handleCancel()
                    }}
                    onCancel={() => setCancelTarget(null)}
                />
            )}
        </div>
    )
}
