import { API_ROOT } from '../config/api'

import { useState } from 'react'
import type { FormEvent } from 'react'

import { getApiErrorMessage } from '../utils/apiError'

const API_URL = `${API_ROOT}/profile/password`

/**
 * Tab bảo mật: đổi mật khẩu của chính người dùng.
 */
export default function AccountSecurityPage() {
    const token = sessionStorage.getItem('token')

    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!currentPassword) {
            setError('Vui lòng nhập mật khẩu hiện tại.')
            return
        }

        if (newPassword.length < 8) {
            setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
            return
        }

        if (newPassword !== confirmPassword) {
            setError('Mật khẩu xác nhận không khớp.')
            return
        }

        if (newPassword === currentPassword) {
            setError('Mật khẩu mới phải khác mật khẩu hiện tại.')
            return
        }

        if (!token) {
            setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setSaving(true)
            setError('')
            setMessage('')

            const response = await fetch(API_URL, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                }),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Đổi mật khẩu thất bại.',
                    ),
                )
            }

            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setMessage('Đã đổi mật khẩu thành công.')
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể đổi mật khẩu.',
            )
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="account-card">
            <div className="account-section-header">
                <h1>Bảo mật tài khoản</h1>
                <p className="text-secondary mb-0">
                    Đổi mật khẩu đăng nhập của bạn.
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

                <form onSubmit={handleSubmit} className="row g-3">
                    <div className="col-12">
                        <label
                            htmlFor="current-password"
                            className="form-label fw-semibold"
                        >
                            Mật khẩu hiện tại{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <input
                            id="current-password"
                            type="password"
                            className="form-control"
                            value={currentPassword}
                            onChange={(event) =>
                                setCurrentPassword(event.target.value)
                            }
                            autoComplete="current-password"
                            required
                            disabled={saving}
                        />
                    </div>

                    <div className="col-md-6">
                        <label
                            htmlFor="new-password"
                            className="form-label fw-semibold"
                        >
                            Mật khẩu mới{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <input
                            id="new-password"
                            type="password"
                            className="form-control"
                            value={newPassword}
                            onChange={(event) =>
                                setNewPassword(event.target.value)
                            }
                            minLength={8}
                            autoComplete="new-password"
                            required
                            disabled={saving}
                        />
                        <div className="form-text">
                            Tối thiểu 8 ký tự.
                        </div>
                    </div>

                    <div className="col-md-6">
                        <label
                            htmlFor="confirm-password"
                            className="form-label fw-semibold"
                        >
                            Nhập lại mật khẩu mới{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <input
                            id="confirm-password"
                            type="password"
                            className="form-control"
                            value={confirmPassword}
                            onChange={(event) =>
                                setConfirmPassword(event.target.value)
                            }
                            minLength={8}
                            autoComplete="new-password"
                            required
                            disabled={saving}
                        />
                    </div>

                    <div className="col-12">
                        <button
                            type="submit"
                            className="btn btn-primary px-4"
                            disabled={saving}
                        >
                            {saving && (
                                <span
                                    className="spinner-border spinner-border-sm me-2"
                                    aria-hidden="true"
                                />
                            )}
                            Đổi mật khẩu
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
