import { API_ROOT } from '../config/api'

import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { LoginRequest, LoginResponse } from '../types/auth'
import { useToast } from '../components/toast/useToast'
import { getApiErrorMessage } from '../utils/apiError'

const API_URL = `${API_ROOT}/auth/login`

/**
 * Trang đăng nhập.
 *
 * Sau khi đăng nhập thành công:
 * - Lưu JWT và thông tin người dùng vào sessionStorage.
 * - Phát sự kiện `auth-changed` để Header cập nhật.
 * - Quay lại URL bị chặn trước đó hoặc về trang mặc định theo vai trò.
 */
function LoginPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const toast = useToast()

    // URL người dùng muốn quay lại sau khi đăng nhập.
    // RequireAuth/RequireAdmin truyền giá trị này qua location.state.
    const stateFrom = (location.state as { from?: string } | null)?.from

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    /** Gửi thông tin đăng nhập và lưu phiên làm việc. */
    async function handleSubmit(
        event: SyntheticEvent<HTMLFormElement>
    ) {
        event.preventDefault()
        setError('')

        if (!username.trim() || !password) {
            setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.')
            return
        }

        try {
            setLoading(true)

            const requestData: LoginRequest = {
                username: username.trim(),
                password,
            }

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData),
            })

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.')
                }

                throw new Error(
                    await getApiErrorMessage(
                        response,
                        `Đăng nhập thất bại (HTTP ${response.status}).`,
                    ),
                )
            }

            const data: LoginResponse = await response.json()

            if (!data.token || !data.username || !data.role) {
                throw new Error('Dữ liệu đăng nhập từ máy chủ không hợp lệ.')
            }

            // Lưu thông tin phiên đăng nhập để sử dụng ở bước tiếp theo.
            sessionStorage.setItem('token', data.token)
            sessionStorage.setItem('employeeId', String(data.employeeId))
            sessionStorage.setItem('username', data.username)
            sessionStorage.setItem('role', data.role)

            window.dispatchEvent(new Event('auth-changed'))

            // ADMIN và HOME_SELLER vào dashboard, CUSTOMER về danh sách bất động sản.
            // Nếu trước đó bị chặn ở một URL cụ thể thì quay lại URL đó.
            const fallbackPath =
                data.role === 'ADMIN' || data.role === 'HOME_SELLER'
                    ? '/admin'
                    : '/properties'

            toast.success('Đăng nhập thành công.')

            navigate(stateFrom || fallbackPath, { replace: true })
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể kết nối đến máy chủ.',
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="container py-5">
            <div className="row justify-content-center">
                <div className="col-12 col-md-8 col-lg-5">
                    <div className="card border-0 shadow">
                        <div className="card-body p-4 p-md-5">
                            <div className="text-center mb-4">
                                <h1 className="h3 fw-bold">Đăng nhập</h1>
                                <p className="text-secondary mb-0">
                                    Đăng nhập vào Real Estate Exchange
                                </p>
                            </div>

                            {error && (
                                <div className="alert alert-danger" role="alert">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label htmlFor="username" className="form-label">
                                        Tên đăng nhập
                                    </label>
                                    <input
                                        id="username"
                                        type="text"
                                        className="form-control form-control-lg"
                                        value={username}
                                        onChange={(event) => setUsername(event.target.value)}
                                        autoComplete="username"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-4">
                                    <label htmlFor="password" className="form-label">
                                        Mật khẩu
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        className="form-control form-control-lg"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        autoComplete="current-password"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg w-100"
                                    disabled={loading}
                                >
                                    {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                                </button>
                            </form>

                            <div className="text-center mt-4">
                                <Link to="/" className="text-decoration-none">
                                    ← Quay lại trang chủ
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    )
}

export default LoginPage
