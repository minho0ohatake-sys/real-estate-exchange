import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { clearAuthSession } from '../utils/authSession'
import {
    getProfileImageUrl,
    getProfileInitials,
} from '../utils/profileImage'
import type { Profile } from '../types/profile'
import './UserMenu.css'

const API_URL = `${API_ROOT}/profile`

/** Nhãn tiếng Việt cho vai trò. */
function getRoleLabel(role: string | null): string {
    if (role === 'ADMIN') {
        return 'Quản trị viên'
    }

    if (role === 'HOME_SELLER') {
        return 'HomeSeller'
    }

    return 'Khách hàng'
}

/**
 * Menu tài khoản trên Header người dùng.
 * Gom các mục cá nhân vào một dropdown để header gọn hơn.
 */
export default function UserMenu() {
    const navigate = useNavigate()
    const token = sessionStorage.getItem('token')
    const username = sessionStorage.getItem('username') || ''
    const role = sessionStorage.getItem('role')

    const [open, setOpen] = useState(false)
    const [profile, setProfile] = useState<Profile | null>(null)
    const wrapperRef = useRef<HTMLDivElement>(null)

    const loadProfile = useCallback(async () => {
        if (!token) {
            setProfile(null)
            return
        }

        try {
            const response = await fetch(API_URL, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                return
            }

            const data: Profile = await response.json()
            setProfile(data)
        } catch {
            // Giữ tên/avatar cũ nếu không tải được hồ sơ.
        }
    }, [token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadProfile()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadProfile])

    useEffect(() => {
        function handleProfileUpdated() {
            void loadProfile()
        }

        window.addEventListener('profile-updated', handleProfileUpdated)
        window.addEventListener('auth-changed', handleProfileUpdated)

        return () => {
            window.removeEventListener(
                'profile-updated',
                handleProfileUpdated,
            )
            window.removeEventListener(
                'auth-changed',
                handleProfileUpdated,
            )
        }
    }, [loadProfile])

    useEffect(() => {
        if (!open) {
            return
        }

        function handlePointerDown(event: MouseEvent) {
            if (
                wrapperRef.current
                && !wrapperRef.current.contains(event.target as Node)
            ) {
                setOpen(false)
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('mousedown', handlePointerDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [open])

    const fullName = profile
        ? `${profile.lastName || ''} ${profile.firstName || ''}`.trim()
        : username
    const displayName = fullName || username || 'Tài khoản'
    const displayRole = profile?.role || role
    const imageUrl = getProfileImageUrl(profile?.photo)
    const initials = getProfileInitials(
        profile?.firstName,
        profile?.lastName,
        username,
    )
    const isStaff = displayRole === 'ADMIN' || displayRole === 'HOME_SELLER'

    function handleLogout() {
        clearAuthSession()
        setOpen(false)
        navigate('/', { replace: true })
    }

    return (
        <div className="user-menu" ref={wrapperRef}>
            <button
                type="button"
                className="user-menu-trigger"
                onClick={() => setOpen((previous) => !previous)}
                aria-haspopup="menu"
                aria-expanded={open}
                title="Tài khoản của tôi"
            >
                <span className="user-menu-avatar">
                    {imageUrl ? (
                        <img src={imageUrl} alt={displayName} />
                    ) : (
                        <span>{initials}</span>
                    )}
                </span>

                <span className="user-menu-name d-none d-xxl-inline">
                    {displayName}
                </span>

                <i
                    className={`bi bi-chevron-${open ? 'up' : 'down'} user-menu-caret`}
                    aria-hidden="true"
                />
            </button>

            {open && (
                <div className="user-menu-panel" role="menu">
                    <div className="user-menu-header">
                        <span className="user-menu-avatar user-menu-avatar-lg">
                            {imageUrl ? (
                                <img src={imageUrl} alt={displayName} />
                            ) : (
                                <span>{initials}</span>
                            )}
                        </span>

                        <div className="user-menu-info">
                            <div className="user-menu-fullname">
                                {displayName}
                            </div>
                            <div className="user-menu-role">
                                {getRoleLabel(displayRole)}
                            </div>
                        </div>
                    </div>

                    <div className="user-menu-links">
                        <Link
                            to="/account/profile"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i className="bi bi-person" aria-hidden="true" />
                            Hồ sơ của tôi
                        </Link>

                        <Link
                            to="/account/wallet"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i className="bi bi-wallet2" aria-hidden="true" />
                            Ví tiền
                        </Link>

                        <Link
                            to="/account/vip"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i className="bi bi-gem" aria-hidden="true" />
                            Gói VIP
                        </Link>

                        <Link
                            to="/account/listings"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i
                                className="bi bi-card-list"
                                aria-hidden="true"
                            />
                            Bài đăng của tôi
                        </Link>

                        <Link
                            to="/account/cart"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i className="bi bi-cart3" aria-hidden="true" />
                            Giỏ hàng
                        </Link>

                        <Link
                            to="/account/trash"
                            className="user-menu-link"
                            onClick={() => setOpen(false)}
                        >
                            <i className="bi bi-trash" aria-hidden="true" />
                            Thùng rác
                        </Link>

                        {isStaff && (
                            <Link
                                to="/admin"
                                className="user-menu-link"
                                onClick={() => setOpen(false)}
                            >
                                <i
                                    className="bi bi-shield-lock"
                                    aria-hidden="true"
                                />
                                Quản trị
                            </Link>
                        )}
                    </div>

                    <button
                        type="button"
                        className="user-menu-logout"
                        onClick={handleLogout}
                    >
                        <i
                            className="bi bi-box-arrow-right"
                            aria-hidden="true"
                        />
                        Đăng xuất
                    </button>
                </div>
            )}
        </div>
    )
}
