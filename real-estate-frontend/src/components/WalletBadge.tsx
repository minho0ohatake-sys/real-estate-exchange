import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { VipStatus, Wallet } from '../types/walletVip'
import './WalletBadge.css'

const API_BASE_URL = API_ROOT

/** Hiển thị số dư ví và badge VIP trên Header. */
export default function WalletBadge() {
    const token = sessionStorage.getItem('token')

    const [wallet, setWallet] = useState<Wallet | null>(null)
    const [vip, setVip] = useState<VipStatus | null>(null)

    const load = useCallback(async () => {
        if (!token) {
            setWallet(null)
            setVip(null)
            return
        }

        try {
            const headers = {
                Authorization: `Bearer ${token}`,
            }

            const [walletResponse, vipResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/wallet`, { headers }),
                fetch(`${API_BASE_URL}/vip/my`, { headers }),
            ])

            if (walletResponse.ok) {
                setWallet(await walletResponse.json())
            }

            if (vipResponse.ok) {
                setVip(await vipResponse.json())
            }
        } catch {
            // Không làm gián đoạn Header nếu API lỗi.
        }
    }, [token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void load()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [load])

    useEffect(() => {
        function handleUpdated() {
            void load()
        }

        window.addEventListener('wallet-updated', handleUpdated)
        window.addEventListener('vip-updated', handleUpdated)
        window.addEventListener('auth-changed', handleUpdated)

        return () => {
            window.removeEventListener('wallet-updated', handleUpdated)
            window.removeEventListener('vip-updated', handleUpdated)
            window.removeEventListener('auth-changed', handleUpdated)
        }
    }, [load])

    if (!token) {
        return null
    }

    const balanceText = wallet
        ? `${new Intl.NumberFormat('vi-VN').format(wallet.balance)}đ`
        : 'Ví'

    return (
        <Link
            to="/account/wallet"
            className="wallet-badge"
            title={`Số dư ví: ${balanceText}`}
        >
            <i className="bi bi-wallet2" aria-hidden="true" />
            <span className="wallet-badge-text">{balanceText}</span>

            {vip?.active && (
                <span className="wallet-vip-badge">VIP</span>
            )}
        </Link>
    )
}
