import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'

import {
    getProfileImageUrl,
    getProfileInitials,
} from '../utils/profileImage'
import type { Profile } from '../types/profile'
import './AccountLayout.css'

const API_URL = `${API_ROOT}/profile`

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
 * Layout trang tài khoản: sidebar hồ sơ + nội dung từng tab.
 */
export default function AccountLayout() {
    const token = sessionStorage.getItem('token')
    const username = sessionStorage.getItem('username') || ''
    const role = sessionStorage.getItem('role')

    const [profile, setProfile] = useState<Profile | null>(null)

    const loadProfile = useCallback(async () => {
        if (!token) {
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

            setProfile(await response.json())
        } catch {
            // Giữ thông tin mặc định từ session nếu API lỗi.
        }
    }, [token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadProfile()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadProfile])

    useEffect(() => {
        function handleUpdated() {
            void loadProfile()
        }

        window.addEventListener('profile-updated', handleUpdated)
        window.addEventListener('auth-changed', handleUpdated)

        return () => {
            window.removeEventListener('profile-updated', handleUpdated)
            window.removeEventListener('auth-changed', handleUpdated)
        }
    }, [loadProfile])

    const fullName = profile
        ? `${profile.lastName || ''} ${profile.firstName || ''}`.trim()
        : username
    const displayName = fullName || username || 'Tài khoản'
    const imageUrl = getProfileImageUrl(profile?.photo)
    const initials = getProfileInitials(
        profile?.firstName,
        profile?.lastName,
        username,
    )
    const displayRole = profile?.role || role

    return (
        <main className="container py-4 py-lg-5">
            <div className="account-layout">
                <aside className="account-sidebar">
                    <div className="account-user-card">
                        <span className="account-avatar">
                            {imageUrl ? (
                                <img src={imageUrl} alt={displayName} />
                            ) : (
                                <span>{initials}</span>
                            )}
                        </span>

                        <div className="account-user-info">
                            <div className="account-user-name">
                                {displayName}
                            </div>
                            <div className="account-user-role">
                                {getRoleLabel(displayRole)}
                            </div>
                        </div>
                    </div>

                    <nav className="account-nav">
                        <NavLink
                            to="/account/profile"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i
                                className="bi bi-person-circle"
                                aria-hidden="true"
                            />
                            Hồ sơ
                        </NavLink>

                        <NavLink
                            to="/account/security"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i
                                className="bi bi-shield-lock"
                                aria-hidden="true"
                            />
                            Bảo mật
                        </NavLink>

                        <NavLink
                            to="/account/wallet"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className="bi bi-wallet2" aria-hidden="true" />
                            Ví tiền
                        </NavLink>

                        <NavLink
                            to="/account/vip"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className="bi bi-gem" aria-hidden="true" />
                            Gói VIP
                        </NavLink>

                        {role === 'HOME_SELLER' && (
                            <NavLink
                                to="/account/projects"
                                className={({ isActive }) =>
                                    `account-nav-link ${isActive ? 'active' : ''}`
                                }
                            >
                                <i
                                    className="bi bi-buildings"
                                    aria-hidden="true"
                                />
                                Dự án của tôi
                            </NavLink>
                        )}

                        <div className="account-nav-divider" />

                        <NavLink
                            to="/account/listings"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i
                                className="bi bi-card-list"
                                aria-hidden="true"
                            />
                            Bài đăng của tôi
                        </NavLink>

                        <NavLink
                            to="/account/cart"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className="bi bi-cart3" aria-hidden="true" />
                            Giỏ hàng
                        </NavLink>

                        <NavLink
                            to="/account/trash"
                            className={({ isActive }) =>
                                `account-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className="bi bi-trash" aria-hidden="true" />
                            Thùng rác
                        </NavLink>

                        <Link
                            to="/properties/create"
                            className="account-nav-link"
                        >
                            <i
                                className="bi bi-plus-circle"
                                aria-hidden="true"
                            />
                            Đăng tin
                        </Link>
                    </nav>
                </aside>

                <section className="account-content">
                    <Outlet />
                </section>
            </div>
        </main>
    )
}
