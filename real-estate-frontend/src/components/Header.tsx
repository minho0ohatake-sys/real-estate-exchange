import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCartItems } from '../utils/cartStorage'
import NotificationBell from './NotificationBell'
import UserMenu from './UserMenu'
import WalletBadge from './WalletBadge'

/**
 * Header của khu vực người dùng.
 *
 * Hiển thị:
 * - Logo và menu điều hướng.
 * - Trạng thái đăng nhập (username, vai trò ADMIN).
 * - Số lượng bất động sản trong giỏ hàng.
 *
 * Component lắng nghe sự kiện `auth-changed` và `cart-changed`
 * để đồng bộ khi đăng nhập/đăng xuất hoặc thay đổi giỏ hàng.
 */
function Header() {
    const [username, setUsername] = useState(
        () => sessionStorage.getItem('username') || '',
    )

    const [cartCount, setCartCount] = useState(
        () => getCartItems().length,
    )
    // Quản lý trạng thái mở/đóng menu trên màn hình nhỏ.
    const [menuOpen, setMenuOpen] = useState(false)


    // Đồng bộ trạng thái đăng nhập và giỏ hàng theo tài khoản hiện tại
    useEffect(() => {
        function syncLoginState() {
            setUsername(sessionStorage.getItem('username') || '')
            // Đọc lại giỏ hàng sau khi đăng nhập hoặc đăng xuất
            setCartCount(getCartItems().length)
        }

        window.addEventListener('auth-changed', syncLoginState)

        return () => {
            window.removeEventListener('auth-changed', syncLoginState)
        }
    }, [])


    // Đồng bộ số lượng bất động sản trong giỏ hàng
    useEffect(() => {
        function syncCartCount() {
            setCartCount(getCartItems().length)
        }

        window.addEventListener('cart-changed', syncCartCount)

        return () => {
            window.removeEventListener('cart-changed', syncCartCount)
        }
    }, [])

    return (
        <nav className="navbar navbar-expand-xl navbar-dark bg-primary shadow-sm py-2">
            <div className="container-fluid px-3 px-xl-4">
                {/* Logo và tên thương hiệu */}
                <Link
                    className="navbar-brand fw-bold d-flex align-items-center gap-2 me-xl-3"
                    to="/"
                >
                    <span
                        className="bg-white text-primary rounded-3 d-inline-flex align-items-center justify-content-center"
                        style={{
                            width: '36px',
                            height: '36px',
                            fontSize: '21px',
                            flexShrink: 0,
                        }}
                    >
                        🏠
                    </span>

                    <span>
                        Real Estate
                        <span className="d-block small fw-normal opacity-75">
                            Exchange
                        </span>
                    </span>
                </Link>

                {/* Nút menu trên điện thoại */}
                <button
                    className="navbar-toggler"
                    type="button"
                    aria-controls="mainNavbar"
                    aria-expanded={menuOpen}
                    aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                    onClick={() => setMenuOpen((previous) => !previous)}
                >
                    <span className="navbar-toggler-icon" />
                </button>

                <div
                    className={`navbar-collapse ${menuOpen ? 'd-block' : 'd-none'
                        } d-xl-block`}
                    id="mainNavbar"
                >
                    <ul className="navbar-nav ms-xl-auto align-items-xl-center gap-xl-1 py-2 py-xl-0">
                        <li className="nav-item">
                            <Link className="nav-link px-xl-2 text-nowrap" to="/"
                                onClick={() => setMenuOpen(false)}>
                                🏠 Trang chủ
                            </Link>
                        </li>

                        <li className="nav-item">
                            <Link className="nav-link px-xl-2 text-nowrap" to="/properties"
                                onClick={() => setMenuOpen(false)}>
                                🏢 Bất động sản
                            </Link>
                        </li>

                        <li className="nav-item">
                            <Link className="nav-link px-xl-2 text-nowrap" to="/projects"
                                onClick={() => setMenuOpen(false)}>
                                🏙️ Dự án
                            </Link>
                        </li>

                        <li className="nav-item">
                            <Link className="nav-link px-xl-2 text-nowrap" to="/about"
                                onClick={() => setMenuOpen(false)}>
                                ℹ️ Giới thiệu
                            </Link>
                        </li>

                        <li className="nav-item">
                            <Link className="nav-link px-xl-2 text-nowrap" to="/contact"
                                onClick={() => setMenuOpen(false)}>
                                ✉️ Liên hệ
                            </Link>
                        </li>

                        <li className="nav-item" onClick={() => setMenuOpen(false)}>
                            <Link
                                className="nav-link d-flex align-items-center gap-1 text-nowrap"
                                to={sessionStorage.getItem('token') ? '/account/cart' : '/login'}
                                state={
                                    sessionStorage.getItem('token')
                                        ? undefined
                                        : { from: '/account/cart' }
                                }
                            >
                                🛒 Giỏ hàng
                                <span className="badge rounded-pill bg-warning text-dark">
                                    {cartCount}
                                </span>
                            </Link>
                        </li>

                        {username ? (
                            <>
                                <li className="nav-item d-flex align-items-center">
                                    <WalletBadge />
                                </li>

                                <li className="nav-item d-flex align-items-center">
                                    <NotificationBell variant="user" />
                                </li>

                                <li className="nav-item">
                                    <Link
                                        className="btn btn-sm fw-bold rounded-pill px-3 shadow-sm text-nowrap"
                                        style={{
                                            backgroundColor: '#ffc107',
                                            color: '#212529',
                                            border: '1px solid #ffca2c',
                                        }}
                                        to="/properties/create"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        ✚ Đăng tin ngay
                                    </Link>
                                </li>

                                <li className="nav-item d-flex align-items-center">
                                    <UserMenu />
                                </li>
                            </>
                        ) : (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link px-xl-2 text-nowrap" to="/login"
                                        onClick={() => setMenuOpen(false)}>
                                        🔑 Đăng nhập
                                    </Link>
                                </li>

                                <li className="nav-item">
                                    <Link
                                        className="btn btn-light text-primary fw-semibold rounded-pill px-3"
                                        to="/register"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        ✨ Đăng ký
                                    </Link>
                                </li>
                            </>
                        )}
                    </ul>
                </div>
            </div>
        </nav>
    )
}

export default Header