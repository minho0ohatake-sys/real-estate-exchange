import { API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminTable from '../components/common/AdminTable'
import type { AdminTableColumn } from '../components/common/AdminTable'
import AdminPagination from '../components/common/AdminPagination'
import { getApiErrorMessage } from '../../utils/apiError'
import {
    formatCurrency,
    formatDateTime,
    getTransactionTypeLabel,
    getWalletStatusLabel,
} from '../../utils/walletVipFormat'
import type {
    AdminWalletTransaction,
    AdminWalletTransactionPage,
} from '../../types/adminWalletVip'

const API_URL = `${API_ROOT}/admin/wallet-transactions`
const PAGE_SIZE = 10

function getAmountText(transaction: AdminWalletTransaction): string {
    if (transaction.type === 'DEPOSIT'
        || transaction.type === 'REFUND') {
        return `+${formatCurrency(transaction.amount)}`
    }

    if (transaction.type === 'VIP_PURCHASE') {
        return `-${formatCurrency(transaction.amount)}`
    }

    return formatCurrency(transaction.amount)
}

export default function AdminWalletTransactionsPage() {
    const [transactions, setTransactions] = useState<
        AdminWalletTransaction[]
    >([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        async function loadTransactions() {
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
                            'Không thể tải lịch sử giao dịch.',
                        ),
                    )
                }

                const data: AdminWalletTransactionPage =
                    await response.json()

                setTransactions(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải lịch sử giao dịch.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        const timer = window.setTimeout(() => {
            void loadTransactions()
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

    const columns: AdminTableColumn<AdminWalletTransaction>[] = [
        {
            key: 'createdAt',
            header: 'Thời gian',
            render: (transaction) =>
                formatDateTime(transaction.createdAt),
        },
        {
            key: 'fullName',
            header: 'Tài khoản',
            render: (transaction) => (
                <div>
                    <div className="fw-semibold">
                        {transaction.fullName
                            || transaction.username
                            || '—'}
                    </div>
                    <div className="small text-secondary">
                        {transaction.username || '—'}
                    </div>
                </div>
            ),
        },
        {
            key: 'type',
            header: 'Loại',
            render: (transaction) => (
                <div>
                    <div>
                        {getTransactionTypeLabel(transaction.type)}
                    </div>
                    {transaction.description && (
                        <div className="small text-secondary">
                            {transaction.description}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'amount',
            header: 'Số tiền',
            className: 'text-end',
            render: (transaction) => (
                <span
                    className={`fw-bold ${
                        transaction.type === 'DEPOSIT'
                        || transaction.type === 'REFUND'
                            ? 'text-success'
                            : transaction.type === 'VIP_PURCHASE'
                                ? 'text-danger'
                                : ''
                    }`}
                >
                    {getAmountText(transaction)}
                </span>
            ),
        },
        {
            key: 'balanceBefore',
            header: 'Trước',
            className: 'text-end',
            render: (transaction) =>
                formatCurrency(transaction.balanceBefore),
        },
        {
            key: 'balanceAfter',
            header: 'Sau',
            className: 'text-end',
            render: (transaction) =>
                formatCurrency(transaction.balanceAfter),
        },
        {
            key: 'status',
            header: 'Trạng thái',
            render: (transaction) => (
                <span
                    className={`badge ${
                        transaction.status === 'SUCCESS'
                            ? 'text-bg-success'
                            : transaction.status === 'PENDING'
                                ? 'text-bg-warning'
                                : 'text-bg-secondary'
                    }`}
                >
                    {getWalletStatusLabel(transaction.status)}
                </span>
            ),
        },
        {
            key: 'referenceCode',
            header: 'Mã giao dịch',
            render: (transaction) => (
                <span className="small text-secondary">
                    {transaction.referenceCode}
                </span>
            ),
        },
    ]

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title="Giao dịch ví"
                description="Theo dõi toàn bộ giao dịch nạp tiền, mua VIP và điều chỉnh số dư."
            />

            <AdminSearchBar
                inputId="admin-wallet-transaction-keyword"
                label="Tìm kiếm giao dịch"
                placeholder="Nhập tên, username, mã giao dịch hoặc mô tả..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách giao dịch
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} giao dịch
                    </span>
                </div>

                <AdminTable
                    columns={columns}
                    rows={transactions}
                    loading={loading}
                    error={error}
                    emptyMessage="Chưa có giao dịch nào."
                    rowKey={(transaction) => transaction.id}
                />

                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>
        </div>
    )
}
