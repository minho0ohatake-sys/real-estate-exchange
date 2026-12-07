import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getApiErrorMessage } from '../utils/apiError'
import {
    formatCurrency,
    formatDateTime,
} from '../utils/walletVipFormat'
import type {
    VipPackage,
    VipPurchaseResponse,
    VipStatus,
    Wallet,
} from '../types/walletVip'
import './WalletVipPages.css'

const API_BASE_URL = API_ROOT

/**
 * Tab Gói VIP: danh sách gói, trạng thái VIP và mua/gia hạn.
 */
export default function AccountVipPage() {
    const token = sessionStorage.getItem('token')

    const [packages, setPackages] = useState<VipPackage[]>([])
    const [vip, setVip] = useState<VipStatus | null>(null)
    const [wallet, setWallet] = useState<Wallet | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [buyingId, setBuyingId] = useState<number | null>(null)

    const loadData = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const packageResponse = await fetch(
                `${API_BASE_URL}/vip/packages`,
            )

            if (!packageResponse.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        packageResponse,
                        'Không thể tải danh sách gói VIP.',
                    ),
                )
            }

            const packageData: VipPackage[] =
                await packageResponse.json()
            setPackages(packageData)

            if (!token) {
                return
            }

            const headers = {
                Authorization: `Bearer ${token}`,
            }

            const [vipResponse, walletResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/vip/my`, { headers }),
                fetch(`${API_BASE_URL}/wallet`, { headers }),
            ])

            if (vipResponse.ok) {
                setVip(await vipResponse.json())
            }

            if (walletResponse.ok) {
                setWallet(await walletResponse.json())
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tải dữ liệu gói VIP.',
            )
        } finally {
            setLoading(false)
        }
    }, [token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadData()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadData])

    async function handlePurchase(vipPackage: VipPackage) {
        if (!token) {
            setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const confirmed = window.confirm(
            `Mua gói "${vipPackage.name}" với giá ${formatCurrency(
                vipPackage.price,
            )}?`,
        )

        if (!confirmed) {
            return
        }

        try {
            setBuyingId(vipPackage.id)
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_BASE_URL}/vip/packages/${vipPackage.id}/purchase`,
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
                        'Không thể mua gói VIP.',
                    ),
                )
            }

            const data: VipPurchaseResponse = await response.json()

            setWallet((previous) =>
                previous
                    ? { ...previous, balance: data.walletBalance }
                    : previous,
            )
            setMessage(
                `${data.message} Hết hạn: ${formatDateTime(data.endAt)}.`,
            )
            window.dispatchEvent(new Event('wallet-updated'))
            window.dispatchEvent(new Event('vip-updated'))
            await loadData()
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể mua gói VIP.',
            )
        } finally {
            setBuyingId(null)
        }
    }

    return (
        <div>
            <div className="account-card mb-4">
                <div className="account-section-header">
                    <h1>Gói VIP</h1>
                    <p className="text-secondary mb-0">
                        Đăng tin không giới hạn và sử dụng các quyền lợi VIP.
                    </p>
                </div>

                <div className="account-section-body">
                    {error && (
                        <div className="alert alert-danger" role="alert">
                            {error}
                            {error.includes('Số dư') && (
                                <div className="mt-2">
                                    <Link
                                        to="/account/wallet"
                                        className="alert-link"
                                    >
                                        Nạp thêm tiền vào ví
                                    </Link>
                                </div>
                            )}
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
                                Đang tải gói VIP...
                            </p>
                        </div>
                    ) : (
                        <>
                            <div
                                className={`card mb-4 ${
                                    vip?.active
                                        ? 'vip-current-card'
                                        : 'border rounded-4'
                                }`}
                            >
                                <div className="card-body p-4">
                                    <div className="d-flex flex-wrap align-items-center gap-3">
                                        <div className="vip-gem">
                                            <i
                                                className="bi bi-gem"
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <div className="flex-grow-1">
                                            <h2 className="h5 fw-bold mb-1">
                                                {vip?.active
                                                    ? vip.packageName
                                                    : 'Bạn chưa có gói VIP'}
                                            </h2>

                                            {vip?.active ? (
                                                <>
                                                    <p className="text-secondary mb-1">
                                                        Có hiệu lực đến{' '}
                                                        {formatDateTime(
                                                            vip.endAt,
                                                        )}
                                                        {vip.remainingDays
                                                            != null
                                                            && ` · còn ${vip.remainingDays} ngày`}
                                                    </p>
                                                    <span className="vip-active-badge">
                                                        Đang hoạt động
                                                    </span>
                                                </>
                                            ) : (
                                                <p className="text-secondary mb-0">
                                                    Mua gói VIP để đăng tin
                                                    không giới hạn.
                                                </p>
                                            )}
                                        </div>

                                        <div className="text-end">
                                            <div className="text-secondary small">
                                                Số dư ví
                                            </div>
                                            <div className="fw-bold">
                                                {formatCurrency(
                                                    wallet?.balance,
                                                )}
                                            </div>
                                            <Link
                                                to="/account/wallet"
                                                className="small"
                                            >
                                                Nạp tiền
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="row g-4">
                                {packages.map((vipPackage) => {
                                    const notEnough =
                                        wallet != null
                                        && wallet.balance
                                            < vipPackage.price

                                    return (
                                        <div
                                            className="col-md-6 col-xl-3"
                                            key={vipPackage.id}
                                        >
                                            <div className="vip-package-card p-4 d-flex flex-column">
                                                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                                    <h2 className="h6 fw-bold mb-0">
                                                        {vipPackage.name}
                                                    </h2>
                                                    <i
                                                        className="bi bi-gem text-warning"
                                                        aria-hidden="true"
                                                    />
                                                </div>

                                                <div className="vip-package-duration mb-2">
                                                    {vipPackage.durationDays}{' '}
                                                    ngày
                                                </div>

                                                <div className="vip-package-price mb-3">
                                                    {formatCurrency(
                                                        vipPackage.price,
                                                    )}
                                                </div>

                                                <p className="text-secondary small flex-grow-1">
                                                    {vipPackage.description
                                                        || 'Đăng tin không giới hạn.'}
                                                </p>

                                                <button
                                                    type="button"
                                                    className="btn btn-primary w-100"
                                                    disabled={
                                                        buyingId
                                                            === vipPackage.id
                                                        || notEnough
                                                    }
                                                    onClick={() => {
                                                        void handlePurchase(
                                                            vipPackage,
                                                        )
                                                    }}
                                                >
                                                    {buyingId
                                                        === vipPackage.id && (
                                                        <span
                                                            className="spinner-border spinner-border-sm me-2"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    {notEnough
                                                        ? 'Số dư không đủ'
                                                        : vip?.active
                                                            ? 'Gia hạn'
                                                            : 'Mua ngay'}
                                                </button>

                                                {notEnough && (
                                                    <Link
                                                        to="/account/wallet"
                                                        className="small text-center mt-2"
                                                    >
                                                        Nạp thêm tiền
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
