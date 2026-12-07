import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import AdminModal from '../components/common/AdminModal'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'
import {
    formatCurrency,
    formatDateTime,
} from '../../utils/walletVipFormat'
import type {
    AdminWallet,
    AdminWalletPage,
    AdminWalletVipStats,
} from '../../types/adminWalletVip'

const API_URL = `${API_ROOT}/admin/wallets`
const PAGE_SIZE = 10

export default function AdminWalletsPage() {
    const { show } = useToast()

    const [wallets, setWallets] = useState<AdminWallet[]>([])
    const [stats, setStats] = useState<AdminWalletVipStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    const [adjustTarget, setAdjustTarget] =
        useState<AdminWallet | null>(null)
    const [adjustAmount, setAdjustAmount] = useState('')
    const [adjustReason, setAdjustReason] = useState('')
    const [adjustError, setAdjustError] = useState('')
    const [adjusting, setAdjusting] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        async function loadData() {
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

                const [walletResponse, statsResponse] = await Promise.all([
                    fetch(`${API_URL}?${params.toString()}`, {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    }),
                    fetch(`${API_URL}/stats`, {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    }),
                ])

                if (!walletResponse.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            walletResponse,
                            'Không thể tải danh sách ví.',
                        ),
                    )
                }

                const data: AdminWalletPage =
                    await walletResponse.json()

                setWallets(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)

                if (statsResponse.ok) {
                    const statsData: AdminWalletVipStats =
                        await statsResponse.json()
                    setStats(statsData)
                }
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách ví.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        const timer = window.setTimeout(() => {
            void loadData()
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

    function openAdjustModal(wallet: AdminWallet) {
        setAdjustTarget(wallet)
        setAdjustAmount('')
        setAdjustReason('')
        setAdjustError('')
    }

    function closeAdjustModal() {
        if (adjusting) {
            return
        }

        setAdjustTarget(null)
        setAdjustError('')
    }

    async function handleAdjust(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!adjustTarget) {
            return
        }

        const amount = Number(adjustAmount)

        if (!Number.isFinite(amount) || amount === 0) {
            setAdjustError('Số tiền điều chỉnh phải khác 0.')
            return
        }

        if (!adjustReason.trim()) {
            setAdjustError('Vui lòng nhập lý do điều chỉnh.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            setAdjustError('Phiên đăng nhập đã hết hạn.')
            return
        }

        try {
            setAdjusting(true)
            setAdjustError('')

            const response = await fetch(
                `${API_URL}/${adjustTarget.employeeId}/adjust`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        amount,
                        reason: adjustReason.trim(),
                    }),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Điều chỉnh số dư thất bại.',
                    ),
                )
            }

            show('success', 'Đã điều chỉnh số dư ví.')
            setAdjustTarget(null)
            setRefreshKey((value) => value + 1)
            window.dispatchEvent(new Event('wallet-updated'))
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể điều chỉnh số dư.'

            setAdjustError(message)
            show('error', message)
        } finally {
            setAdjusting(false)
        }
    }

    const columns: AdminTableColumn<AdminWallet>[] = [
        {
            key: 'employeeId',
            header: 'ID',
            render: (wallet) => wallet.employeeId,
        },
        {
            key: 'fullName',
            header: 'Tài khoản',
            render: (wallet) => (
                <div>
                    <div className="fw-semibold">
                        {wallet.fullName || wallet.username || '—'}
                    </div>
                    <div className="small text-secondary">
                        {wallet.username || '—'}
                    </div>
                </div>
            ),
        },
        {
            key: 'email',
            header: 'Email',
            render: (wallet) => wallet.email || '—',
        },
        {
            key: 'balance',
            header: 'Số dư',
            className: 'text-end',
            render: (wallet) => (
                <span className="fw-bold">
                    {formatCurrency(wallet.balance)}
                </span>
            ),
        },
        {
            key: 'updatedAt',
            header: 'Cập nhật',
            render: (wallet) => formatDateTime(wallet.updatedAt),
        },
        {
            key: 'actions',
            header: 'Thao tác',
            className: 'text-end text-nowrap',
            render: (wallet) => (
                <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => openAdjustModal(wallet)}
                >
                    <i className="bi bi-cash-coin me-1" aria-hidden="true" />
                    Điều chỉnh
                </button>
            ),
        },
    ]

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title="Ví người dùng"
                description="Theo dõi số dư ví và điều chỉnh thủ công khi cần."
            />

            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-xl-3">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body">
                            <div className="text-secondary small">
                                Tổng số dư ví
                            </div>
                            <div className="h4 fw-bold text-primary mb-0">
                                {formatCurrency(
                                    stats?.totalWalletBalance,
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body">
                            <div className="text-secondary small">
                                Tổng tiền đã nạp
                            </div>
                            <div className="h4 fw-bold text-success mb-0">
                                {formatCurrency(stats?.totalDeposits)}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body">
                            <div className="text-secondary small">
                                Doanh thu VIP
                            </div>
                            <div className="h4 fw-bold text-warning mb-0">
                                {formatCurrency(stats?.totalVipRevenue)}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body">
                            <div className="text-secondary small">
                                VIP đang hoạt động
                            </div>
                            <div className="h4 fw-bold mb-0">
                                {stats?.activeVipCount ?? 0}
                                <span className="small text-secondary fw-normal ms-2">
                                    / {stats?.totalWallets ?? 0} ví
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <AdminSearchBar
                inputId="admin-wallet-keyword"
                label="Tìm kiếm ví"
                placeholder="Nhập tên, username hoặc email..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách ví
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} ví
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={wallets}
                    loading={loading}
                    error={error}
                    emptyMessage="Chưa có ví nào."
                    rowKey={(wallet) => wallet.employeeId}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {adjustTarget && (
                <AdminModal
                    title="Điều chỉnh số dư ví"
                    onClose={closeAdjustModal}
                    closeDisabled={adjusting}
                    footer={
                        <>
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={closeAdjustModal}
                                disabled={adjusting}
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                form="wallet-adjust-form"
                                className="btn btn-primary"
                                disabled={adjusting}
                            >
                                {adjusting && (
                                    <span
                                        className="spinner-border spinner-border-sm me-2"
                                        aria-hidden="true"
                                    />
                                )}
                                Xác nhận
                            </button>
                        </>
                    }
                >
                    <form
                        id="wallet-adjust-form"
                        onSubmit={handleAdjust}
                    >
                        {adjustError && (
                            <div className="alert alert-danger" role="alert">
                                {adjustError}
                            </div>
                        )}

                        <div className="mb-3">
                            <div className="text-secondary small">
                                Tài khoản
                            </div>
                            <div className="fw-semibold">
                                {adjustTarget.fullName
                                    || adjustTarget.username}
                            </div>
                            <div className="small text-secondary">
                                Số dư hiện tại:{' '}
                                {formatCurrency(adjustTarget.balance)}
                            </div>
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="adjust-amount"
                                className="form-label fw-semibold"
                            >
                                Số tiền điều chỉnh (VNĐ){' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="adjust-amount"
                                type="number"
                                step="1000"
                                className="form-control"
                                value={adjustAmount}
                                onChange={(event) =>
                                    setAdjustAmount(event.target.value)
                                }
                                placeholder="Nhập số dương để cộng, số âm để trừ"
                                required
                                disabled={adjusting}
                            />
                            <div className="form-text">
                                Ví dụ: `100000` để cộng 100.000 VNĐ,
                                `-50000` để trừ 50.000 VNĐ.
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="adjust-reason"
                                className="form-label fw-semibold"
                            >
                                Lý do <span className="text-danger">*</span>
                            </label>
                            <textarea
                                id="adjust-reason"
                                className="form-control"
                                rows={3}
                                value={adjustReason}
                                onChange={(event) =>
                                    setAdjustReason(event.target.value)
                                }
                                maxLength={500}
                                required
                                disabled={adjusting}
                            />
                        </div>
                    </form>
                </AdminModal>
            )}
        </div>
    )
}
