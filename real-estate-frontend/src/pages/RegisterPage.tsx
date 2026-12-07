import { API_ROOT } from '../config/api'

import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const API_URL = `${API_ROOT}/auth/register`

/**
 * Chuyển phản hồi lỗi của backend thành thông báo dễ hiểu.
 * Backend có thể trả JSON với `message`, `detail` hoặc `error`.
 */
function getRegisterErrorMessage(
    status: number,
    responseText: string,
): string {
    try {
        const errorData: { message?: string; detail?: string; error?: string } =
            JSON.parse(responseText)

        if (errorData.detail) {
            return errorData.detail
        }

        if (errorData.message) {
            return errorData.message
        }

        if (status === 409) {
            return 'Username hoặc email đã được sử dụng.'
        }

        return errorData.error || `Đăng ký thất bại (HTTP ${status}).`
    } catch {
        return responseText || `Đăng ký thất bại (HTTP ${status}).`
    }
}

function RegisterPage() {
    const navigate = useNavigate()

    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function handleSubmit(
        event: SyntheticEvent<HTMLFormElement>
    ) {
        event.preventDefault()
        setError('')

        // Kiểm tra các trường bắt buộc trước khi gửi API.
        if (
            !firstName.trim() ||
            !lastName.trim() ||
            !username.trim() ||
            !email.trim() ||
            !password ||
            !confirmPassword
        ) {
            setError('Vui lòng nhập đầy đủ thông tin.')
            return
        }

        // Kiểm tra độ dài theo ràng buộc của bảng employees.
        if (firstName.trim().length > 10) {
            setError('Họ không được vượt quá 10 ký tự.')
            return
        }

        if (lastName.trim().length > 20) {
            setError('Tên không được vượt quá 20 ký tự.')
            return
        }

        if (username.trim().length > 50) {
            setError('Tên đăng nhập không được vượt quá 50 ký tự.')
            return
        }

        if (password.length < 8) {
            setError('Mật khẩu phải có ít nhất 8 ký tự.')
            return
        }

        if (password !== confirmPassword) {
            setError('Mật khẩu xác nhận không khớp.')
            return
        }

        try {
            setLoading(true)

            // Gửi thông tin đăng ký lên backend.
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    username: username.trim(),
                    email: email.trim(),
                    password,
                }),
            })

            const responseText = await response.text()

            if (!response.ok) {
                throw new Error(
                    getRegisterErrorMessage(response.status, responseText),
                )
            }

            // Chuyển về trang đăng nhập và điền sẵn username.
            navigate('/login', {
                replace: true,
                state: {
                    message: responseText || 'Đăng ký thành công. Vui lòng đăng nhập.',
                    username: username.trim(),
                },
            })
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
                <div className="col-12 col-md-8 col-lg-6">
                    <div className="card border-0 shadow">
                        <div className="card-body p-4 p-md-5">
                            <div className="text-center mb-4">
                                <h1 className="h3 fw-bold">Đăng ký tài khoản</h1>
                                <p className="text-secondary mb-0">
                                    Tạo tài khoản Real Estate Exchange
                                </p>
                            </div>

                            {error && (
                                <div className="alert alert-danger" role="alert">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label htmlFor="firstName" className="form-label">
                                        Họ
                                    </label>
                                    <input
                                        id="firstName"
                                        type="text"
                                        className="form-control"
                                        value={firstName}
                                        onChange={(event) => setFirstName(event.target.value)}
                                        maxLength={10}
                                        autoComplete="given-name"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-3">
                                    <label htmlFor="lastName" className="form-label">
                                        Tên
                                    </label>
                                    <input
                                        id="lastName"
                                        type="text"
                                        className="form-control"
                                        value={lastName}
                                        onChange={(event) => setLastName(event.target.value)}
                                        maxLength={20}
                                        autoComplete="family-name"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-3">
                                    <label htmlFor="username" className="form-label">
                                        Tên đăng nhập
                                    </label>
                                    <input
                                        id="username"
                                        type="text"
                                        className="form-control"
                                        value={username}
                                        onChange={(event) => setUsername(event.target.value)}
                                        maxLength={50}
                                        autoComplete="username"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-3">
                                    <label htmlFor="email" className="form-label">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        className="form-control"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        autoComplete="email"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-3">
                                    <label htmlFor="password" className="form-label">
                                        Mật khẩu
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        className="form-control"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        minLength={8}
                                        autoComplete="new-password"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="mb-4">
                                    <label htmlFor="confirmPassword" className="form-label">
                                        Xác nhận mật khẩu
                                    </label>
                                    <input
                                        id="confirmPassword"
                                        type="password"
                                        className="form-control"
                                        value={confirmPassword}
                                        onChange={(event) => setConfirmPassword(event.target.value)}
                                        minLength={8}
                                        autoComplete="new-password"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg w-100"
                                    disabled={loading}
                                >
                                    {loading ? 'Đang đăng ký...' : 'Đăng ký'}
                                </button>
                            </form>

                            <p className="text-center mt-4 mb-0">
                                Đã có tài khoản?{' '}
                                <Link to="/login">Đăng nhập</Link>
                            </p>

                            <div className="text-center mt-3">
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

export default RegisterPage