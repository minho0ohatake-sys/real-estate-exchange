import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { getApiErrorMessage } from '../utils/apiError'
import {
    formatCurrency,
    formatDateTime,
    getTransactionSign,
    getTransactionTypeLabel,
    getWalletStatusLabel,
} from '../utils/walletVipFormat'
import type {
    DepositOrder,
    VnPayDepositOrder,
    Wallet,
    WalletTransaction,
    WalletTransactionPage,
} from '../types/walletVip'
import './WalletVipPages.css'

const API_BASE_URL = `${API_ROOT}/wallet`
const PAGE_SIZE = 10

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000]

/**
 * Tab Ví tiền: số dư, nạp tiền demo và lịch sử giao dịch.
 */
export default function AccountWalletPage() {
    const token = sessionStorage.getItem('token')

    const [wallet, setWallet] = useState<Wallet | null>(null)
    const [transactions, setTransactions] = useState<WalletTransaction[]>([])
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const [amount, setAmount] = useState('100000')
    // phuong thuc nap tien
    const [paymentMethod, setPaymentMethod] = useState<'MOCK' | 'VNPAY'>(
        'MOCK',
    )
    const [creating, setCreating] = useState(false)
    const [order, setOrder] = useState<DepositOrder | null>(null)
    const [processingOrder, setProcessingOrder] = useState(false)

    const loadData = useCallback(async () => {
        if (!token) {
            return
        }

        try {
            setLoading(true)
            setError('')

            const headers = {
                Authorization: `Bearer ${token}`,
            }

            const [walletResponse, transactionResponse] = await Promise.all([
                fetch(API_BASE_URL, { headers }),
                fetch(
                    `${API_BASE_URL}/transactions?page=${page}&size=${PAGE_SIZE}`,
                    { headers },
                ),
            ])

            if (!walletResponse.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        walletResponse,
                        'Không thể tải thông tin ví.',
                    ),
                )
            }

            if (!transactionResponse.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        transactionResponse,
                        'Không thể tải lịch sử giao dịch.',
                    ),
                )
            }

            const walletData: Wallet = await walletResponse.json()
            const transactionData: WalletTransactionPage =
                await transactionResponse.json()

            setWallet(walletData)
            setTransactions(transactionData.content ?? [])
            setTotalPages(transactionData.totalPages ?? 0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tải dữ liệu ví.',
            )
        } finally {
            setLoading(false)
        }
    }, [page, token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadData()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadData])

    async function handleCreateDeposit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const value = Number(amount)

        if (!Number.isFinite(value) || value < 10000) {
            setError('Số tiền nạp tối thiểu là 10.000 VNĐ.')
            return
        }

        if (value > 50000000) {
            setError('Số tiền nạp tối đa là 50.000.000 VNĐ mỗi lần.')
            return
        }

        if (!token) {
            setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setCreating(true)
            setError('')
            setMessage('')

            if (paymentMethod === 'VNPAY') {
                const response = await fetch(
                    `${API_BASE_URL}/vnpay/deposits`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ amount: value }),
                    },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tạo thanh toán VNPay.',
                        ),
                    )
                }

                const data: VnPayDepositOrder = await response.json()

                if (!data.payUrl) {
                    throw new Error(
                        'Máy chủ không trả về URL thanh toán VNPay.',
                    )
                }

                window.location.href = data.payUrl
                return
            }

            const response = await fetch(`${API_BASE_URL}/deposits`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ amount: value }),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể tạo đơn nạp tiền.',
                    ),
                )
            }

            const data: DepositOrder = await response.json()
            setOrder(data)
            setMessage(data.message)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tạo đơn nạp tiền.',
            )
        } finally {
            setCreating(false)
        }
    }

    async function handleConfirmDeposit() {
        if (!order || !token) {
            return
        }

        try {
            setProcessingOrder(true)
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_BASE_URL}/deposits/${order.orderCode}/confirm`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể xác nhận nạp tiền.',
                    ),
                )
            }

            const data: Wallet = await response.json()
            setWallet(data)
            setOrder(null)
            setMessage(
                `Nạp tiền thành công. Số dư mới: ${formatCurrency(data.balance)}.`,
            )
            window.dispatchEvent(new Event('wallet-updated'))
            await loadData()
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể xác nhận nạp tiền.',
            )
        } finally {
            setProcessingOrder(false)
        }
    }

    async function handleCancelDeposit() {
        if (!order || !token) {
            return
        }

        try {
            setProcessingOrder(true)
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_BASE_URL}/deposits/${order.orderCode}/cancel`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể hủy đơn nạp tiền.',
                    ),
                )
            }

            setOrder(null)
            setMessage('Đã hủy đơn nạp tiền.')
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể hủy đơn nạp tiền.',
            )
        } finally {
            setProcessingOrder(false)
        }
    }

    return (
        <div>
            <div className="account-card mb-4">
                <div className="account-section-header">
                    <h1>Ví tiền của tôi</h1>
                    <p className="text-secondary mb-0">
                        Nạp tiền để mua gói VIP và đăng tin không giới hạn.
                    </p>
                </div>

                <div className="account-section-body">
                    {error && (
                        <div className="alert alert-danger" role="alert">
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className="alert alert-success" role="status">
                            {message}
                        </div>
                    )}

                    {loading ? (
                        <div className="text-center py-4">
                            <div
                                className="spinner-border text-primary"
                                role="status"
                            >
                                <span className="visually-hidden">
                                    Đang tải...
                                </span>
                            </div>
                            <p className="text-secondary mt-3 mb-0">
                                Đang tải dữ liệu ví...
                            </p>
                        </div>
                    ) : (
                        <div className="row g-4 align-items-stretch">
                            <div className="col-lg-5">
                                <div className="wallet-balance-card h-100">
                                    <div className="wallet-balance-label">
                                        Số dư khả dụng
                                    </div>
                                    <div className="wallet-balance-amount">
                                        {formatCurrency(wallet?.balance)}
                                    </div>
                                    <div className="wallet-balance-meta">
                                        Cập nhật:{' '}
                                        {formatDateTime(wallet?.updatedAt)}
                                    </div>

                                    <div className="d-flex flex-wrap gap-2 mt-4">
                                        <Link
                                            to="/account/vip"
                                            className="btn btn-light btn-sm text-primary fw-semibold"
                                        >
                                            <i
                                                className="bi bi-gem me-1"
                                                aria-hidden="true"
                                            />
                                            Mua gói VIP
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            <div className="col-lg-7">
                                {order ? (
                                    <div className="wallet-deposit-order p-3 h-100">
                                        <h2 className="h6 fw-bold">
                                            Xác nhận nạp tiền demo
                                        </h2>
                                        <p className="text-secondary small mb-2">
                                            Đây là thanh toán mô phỏng. Bấm xác
                                            nhận để cộng tiền vào ví.
                                        </p>

                                        <div className="d-flex flex-wrap gap-3 mb-3">
                                            <div>
                                                <div className="text-secondary small">
                                                    Mã đơn
                                                </div>
                                                <div className="fw-semibold">
                                                    {order.orderCode}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-secondary small">
                                                    Số tiền
                                                </div>
                                                <div className="fw-semibold">
                                                    {formatCurrency(
                                                        order.amount,
                                                    )}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-secondary small">
                                                    Trạng thái
                                                </div>
                                                <span className="badge text-bg-warning">
                                                    {getWalletStatusLabel(
                                                        order.status,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="d-flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-success"
                                                disabled={processingOrder}
                                                onClick={() => {
                                                    void handleConfirmDeposit()
                                                }}
                                            >
                                                {processingOrder && (
                                                    <span
                                                        className="spinner-border spinner-border-sm me-2"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                Xác nhận thanh toán
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-outline-danger"
                                                disabled={processingOrder}
                                                onClick={() => {
                                                    void handleCancelDeposit()
                                                }}
                                            >
                                                Hủy đơn
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border rounded-4 p-3 h-100">
                                        <h2 className="h6 fw-bold">
                                            Nạp tiền vào ví
                                        </h2>

                                        <form onSubmit={handleCreateDeposit}>
                                            <div className="mb-3">
                                                <div className="form-label fw-semibold">
                                                    Phương thức nạp
                                                </div>

                                                <div className="d-flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm ${paymentMethod === 'MOCK'
                                                            ? 'btn-primary'
                                                            : 'btn-outline-primary'
                                                            }`}
                                                        onClick={() =>
                                                            setPaymentMethod(
                                                                'MOCK',
                                                            )
                                                        }
                                                        disabled={creating}
                                                    >
                                                        Nạp tiền demo
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm ${paymentMethod === 'VNPAY'
                                                            ? 'btn-primary'
                                                            : 'btn-outline-primary'
                                                            }`}
                                                        onClick={() =>
                                                            setPaymentMethod(
                                                                'VNPAY',
                                                            )
                                                        }
                                                        disabled={creating}
                                                    >
                                                        <i
                                                            className="bi bi-bank me-1"
                                                            aria-hidden="true"
                                                        />
                                                        VNPay sandbox
                                                    </button>
                                                </div>

                                                {paymentMethod === 'VNPAY' && (
                                                    <div className="form-text">
                                                        Bạn sẽ được chuyển đến
                                                        cổng thanh toán VNPay
                                                        sandbox.
                                                    </div>
                                                )}
                                            </div>

                                            <label
                                                htmlFor="deposit-amount"
                                                className="form-label fw-semibold"
                                            >
                                                Số tiền muốn nạp
                                            </label>
                                            <input
                                                id="deposit-amount"
                                                type="number"
                                                min="10000"
                                                max="50000000"
                                                step="1000"
                                                className="form-control"
                                                value={amount}
                                                onChange={(event) =>
                                                    setAmount(event.target.value)
                                                }
                                                disabled={creating}
                                            />

                                            <div className="d-flex flex-wrap gap-2 mt-2">
                                                {PRESET_AMOUNTS.map((value) => (
                                                    <button
                                                        key={value}
                                                        type="button"
                                                        className="btn btn-outline-primary btn-sm wallet-preset-btn"
                                                        onClick={() =>
                                                            setAmount(
                                                                String(value),
                                                            )
                                                        }
                                                        disabled={creating}
                                                    >
                                                        {formatCurrency(value)}
                                                    </button>
                                                ))}
                                            </div>

                                            <div className="form-text mb-3">
                                                Tối thiểu 10.000 VNĐ, tối đa
                                                50.000.000 VNĐ mỗi lần.
                                            </div>

                                            <button
                                                type="submit"
                                                className="btn btn-primary"
                                                disabled={creating}
                                            >
                                                {creating && (
                                                    <span
                                                        className="spinner-border spinner-border-sm me-2"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                {paymentMethod === 'VNPAY'
                                                    ? 'Thanh toán qua VNPay'
                                                    : 'Tạo đơn nạp tiền'}
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="account-card">
                <div className="account-section-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                        <h2>Lịch sử giao dịch</h2>
                        <p className="text-secondary mb-0">
                            Các lần nạp tiền và mua gói VIP.
                        </p>
                    </div>
                </div>

                <div className="account-section-body p-0">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th className="ps-3">Thời gian</th>
                                    <th>Loại</th>
                                    <th className="text-end">Số tiền</th>
                                    <th className="text-end">Số dư sau</th>
                                    <th>Trạng thái</th>
                                    <th className="pe-3">Mã giao dịch</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="text-center text-secondary py-4"
                                        >
                                            Chưa có giao dịch nào.
                                        </td>
                                    </tr>
                                ) : (
                                    transactions.map((transaction) => {
                                        const sign = getTransactionSign(
                                            transaction.type,
                                        )

                                        return (
                                            <tr key={transaction.id}>
                                                <td className="ps-3 text-nowrap">
                                                    {formatDateTime(
                                                        transaction.createdAt,
                                                    )}
                                                </td>
                                                <td>
                                                    {getTransactionTypeLabel(
                                                        transaction.type,
                                                    )}
                                                    {transaction.description && (
                                                        <div className="small text-secondary">
                                                            {
                                                                transaction.description
                                                            }
                                                        </div>
                                                    )}
                                                </td>
                                                <td
                                                    className={`text-end wallet-transaction-amount ${sign === '+'
                                                        ? 'positive'
                                                        : sign === '-'
                                                            ? 'negative'
                                                            : ''
                                                        }`}
                                                >
                                                    {sign}
                                                    {formatCurrency(
                                                        transaction.amount,
                                                    )}
                                                </td>
                                                <td className="text-end text-nowrap">
                                                    {formatCurrency(
                                                        transaction.balanceAfter,
                                                    )}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`badge ${transaction.status
                                                            === 'SUCCESS'
                                                            ? 'text-bg-success'
                                                            : transaction.status
                                                                === 'PENDING'
                                                                ? 'text-bg-warning'
                                                                : 'text-bg-secondary'
                                                            }`}
                                                    >
                                                        {getWalletStatusLabel(
                                                            transaction.status,
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="pe-3 small text-secondary text-nowrap">
                                                    {transaction.referenceCode}
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center align-items-center gap-3 p-3 border-top">
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page === 0}
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                            >
                                ← Trang trước
                            </button>
                            <span className="small text-secondary">
                                Trang {page + 1} / {totalPages}
                            </span>
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page + 1 >= totalPages}
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                            >
                                Trang sau →
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
