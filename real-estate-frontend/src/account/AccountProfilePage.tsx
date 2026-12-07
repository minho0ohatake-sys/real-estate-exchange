import { API_ROOT } from '../config/api'

import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

import { getApiErrorMessage } from '../utils/apiError'
import {
    getProfileImageUrl,
    getProfileInitials,
} from '../utils/profileImage'
import type {
    Profile,
    ProfileUpdatePayload,
} from '../types/profile'

const API_URL = `${API_ROOT}/profile`
const UPLOAD_URL = `${API_ROOT}/uploads/images`

interface ProfileForm {
    firstName: string
    lastName: string
    email: string
    homePhone: string
    address: string
    city: string
    region: string
    postalCode: string
    country: string
    photo: string
    notes: string
}

const EMPTY_FORM: ProfileForm = {
    firstName: '',
    lastName: '',
    email: '',
    homePhone: '',
    address: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    photo: '',
    notes: '',
}

function getRoleLabel(role: string | null): string {
    if (role === 'ADMIN') {
        return 'Quản trị viên'
    }

    if (role === 'HOME_SELLER') {
        return 'HomeSeller'
    }

    return 'Khách hàng'
}

function toForm(profile: Profile): ProfileForm {
    return {
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        email: profile.email || '',
        homePhone: profile.homePhone || '',
        address: profile.address || '',
        city: profile.city || '',
        region: profile.region || '',
        postalCode: profile.postalCode || '',
        country: profile.country || '',
        photo: profile.photo || '',
        notes: profile.notes || '',
    }
}

/**
 * Tab hồ sơ cá nhân: ảnh đại diện và thông tin liên hệ.
 */
export default function AccountProfilePage() {
    const token = sessionStorage.getItem('token')

    const [profile, setProfile] = useState<Profile | null>(null)
    const [form, setForm] = useState<ProfileForm>({ ...EMPTY_FORM })
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [uploadingAvatar, setUploadingAvatar] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    useEffect(() => {
        if (!token) {
            return
        }

        const controller = new AbortController()

        async function loadProfile() {
            try {
                setLoading(true)
                setError('')

                const response = await fetch(API_URL, {
                    signal: controller.signal,
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải hồ sơ cá nhân.',
                        ),
                    )
                }

                const data: Profile = await response.json()
                setProfile(data)
                setForm(toForm(data))
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải hồ sơ cá nhân.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        const timer = window.setTimeout(() => {
            void loadProfile()
        }, 0)

        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [token])

    function updateField(field: keyof ProfileForm, value: string) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
        setError('')
        setMessage('')
    }

    async function handleAvatarChange(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0]

        if (!file || !token) {
            return
        }

        if (!file.type.startsWith('image/')) {
            setError('Vui lòng chọn file ảnh JPEG, PNG hoặc WEBP.')
            event.target.value = ''
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Ảnh đại diện không được vượt quá 5MB.')
            event.target.value = ''
            return
        }

        try {
            setUploadingAvatar(true)
            setError('')
            setMessage('')

            const data = new FormData()
            data.append('file', file)

            const response = await fetch(UPLOAD_URL, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: data,
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể tải ảnh đại diện lên.',
                    ),
                )
            }

            const result: { url?: string } = await response.json()

            if (!result.url) {
                throw new Error('Máy chủ không trả về đường dẫn ảnh.')
            }

            updateField('photo', result.url)
            setMessage(
                'Ảnh đã được tải lên. Bấm "Lưu thay đổi" để cập nhật hồ sơ.',
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tải ảnh đại diện lên.',
            )
        } finally {
            setUploadingAvatar(false)
            event.target.value = ''
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!form.firstName.trim() || !form.lastName.trim()) {
            setError('Vui lòng nhập họ và tên.')
            return
        }

        if (
            form.email.trim()
            && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ) {
            setError('Email không đúng định dạng.')
            return
        }

        if (!token) {
            setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        const payload: ProfileUpdatePayload = {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim(),
            homePhone: form.homePhone.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            region: form.region.trim(),
            postalCode: form.postalCode.trim(),
            country: form.country.trim(),
            photo: form.photo.trim(),
            notes: form.notes.trim(),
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
                body: JSON.stringify(payload),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Cập nhật hồ sơ thất bại.',
                    ),
                )
            }

            const data: Profile = await response.json()
            setProfile(data)
            setForm(toForm(data))
            setMessage('Đã cập nhật hồ sơ cá nhân.')
            window.dispatchEvent(new Event('profile-updated'))
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể cập nhật hồ sơ.',
            )
        } finally {
            setSaving(false)
        }
    }

    const imageUrl = getProfileImageUrl(form.photo)
    const initials = getProfileInitials(
        form.firstName,
        form.lastName,
        profile?.username,
    )

    return (
        <div className="account-card">
            <div className="account-section-header">
                <h1>Hồ sơ của tôi</h1>
                <p className="text-secondary mb-0">
                    Cập nhật ảnh đại diện và thông tin liên hệ của bạn.
                </p>
            </div>

            <div className="account-section-body">
                {loading ? (
                    <div className="text-center py-5">
                        <div
                            className="spinner-border text-primary"
                            role="status"
                        >
                            <span className="visually-hidden">
                                Đang tải...
                            </span>
                        </div>
                        <p className="text-secondary mt-3 mb-0">
                            Đang tải hồ sơ...
                        </p>
                    </div>
                ) : (
                    <>
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        {message && (
                            <div
                                className="alert alert-success"
                                role="status"
                            >
                                {message}
                            </div>
                        )}

                        <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-3 mb-4">
                            <span className="profile-avatar">
                                {imageUrl ? (
                                    <img
                                        src={imageUrl}
                                        alt="Ảnh đại diện"
                                    />
                                ) : (
                                    <span>{initials}</span>
                                )}
                            </span>

                            <div>
                                <label
                                    htmlFor="profile-avatar-input"
                                    className={`btn btn-outline-primary btn-sm ${
                                        uploadingAvatar ? 'disabled' : ''
                                    }`}
                                >
                                    {uploadingAvatar ? (
                                        <span
                                            className="spinner-border spinner-border-sm me-2"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <i
                                            className="bi bi-camera me-2"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {uploadingAvatar
                                        ? 'Đang tải ảnh...'
                                        : 'Đổi ảnh đại diện'}
                                </label>

                                <input
                                    id="profile-avatar-input"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="d-none"
                                    onChange={(event) => {
                                        void handleAvatarChange(event)
                                    }}
                                    disabled={uploadingAvatar || saving}
                                />

                                <div className="form-text">
                                    JPEG, PNG hoặc WEBP, tối đa 5MB.
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label
                                        htmlFor="profile-last-name"
                                        className="form-label fw-semibold"
                                    >
                                        Họ{' '}
                                        <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        id="profile-last-name"
                                        className="form-control"
                                        value={form.lastName}
                                        onChange={(event) =>
                                            updateField(
                                                'lastName',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={20}
                                        required
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="profile-first-name"
                                        className="form-label fw-semibold"
                                    >
                                        Tên{' '}
                                        <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        id="profile-first-name"
                                        className="form-control"
                                        value={form.firstName}
                                        onChange={(event) =>
                                            updateField(
                                                'firstName',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={10}
                                        required
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label fw-semibold">
                                        Tên đăng nhập
                                    </label>
                                    <div className="profile-readonly-value">
                                        {profile?.username || '—'}
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label fw-semibold">
                                        Vai trò
                                    </label>
                                    <div className="profile-readonly-value">
                                        {getRoleLabel(
                                            profile?.role
                                            || sessionStorage.getItem(
                                                'role',
                                            ),
                                        )}
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="profile-email"
                                        className="form-label fw-semibold"
                                    >
                                        Email
                                    </label>
                                    <input
                                        id="profile-email"
                                        type="email"
                                        className="form-control"
                                        value={form.email}
                                        onChange={(event) =>
                                            updateField(
                                                'email',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={255}
                                        placeholder="email@example.com"
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="profile-phone"
                                        className="form-label fw-semibold"
                                    >
                                        Số điện thoại
                                    </label>
                                    <input
                                        id="profile-phone"
                                        type="tel"
                                        className="form-control"
                                        value={form.homePhone}
                                        onChange={(event) =>
                                            updateField(
                                                'homePhone',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={24}
                                        placeholder="0901 234 567"
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-12">
                                    <label
                                        htmlFor="profile-address"
                                        className="form-label fw-semibold"
                                    >
                                        Địa chỉ
                                    </label>
                                    <input
                                        id="profile-address"
                                        className="form-control"
                                        value={form.address}
                                        onChange={(event) =>
                                            updateField(
                                                'address',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={60}
                                        placeholder="Số nhà, đường, phường/xã..."
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6 col-lg-3">
                                    <label
                                        htmlFor="profile-city"
                                        className="form-label fw-semibold"
                                    >
                                        Thành phố
                                    </label>
                                    <input
                                        id="profile-city"
                                        className="form-control"
                                        value={form.city}
                                        onChange={(event) =>
                                            updateField(
                                                'city',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={15}
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6 col-lg-3">
                                    <label
                                        htmlFor="profile-region"
                                        className="form-label fw-semibold"
                                    >
                                        Tỉnh/quận
                                    </label>
                                    <input
                                        id="profile-region"
                                        className="form-control"
                                        value={form.region}
                                        onChange={(event) =>
                                            updateField(
                                                'region',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={15}
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6 col-lg-3">
                                    <label
                                        htmlFor="profile-postal-code"
                                        className="form-label fw-semibold"
                                    >
                                        Mã bưu chính
                                    </label>
                                    <input
                                        id="profile-postal-code"
                                        className="form-control"
                                        value={form.postalCode}
                                        onChange={(event) =>
                                            updateField(
                                                'postalCode',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={10}
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-md-6 col-lg-3">
                                    <label
                                        htmlFor="profile-country"
                                        className="form-label fw-semibold"
                                    >
                                        Quốc gia
                                    </label>
                                    <input
                                        id="profile-country"
                                        className="form-control"
                                        value={form.country}
                                        onChange={(event) =>
                                            updateField(
                                                'country',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={15}
                                        placeholder="Việt Nam"
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-12">
                                    <label
                                        htmlFor="profile-notes"
                                        className="form-label fw-semibold"
                                    >
                                        Giới thiệu
                                    </label>
                                    <textarea
                                        id="profile-notes"
                                        className="form-control"
                                        rows={3}
                                        value={form.notes}
                                        onChange={(event) =>
                                            updateField(
                                                'notes',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={5000}
                                        placeholder="Chia sẻ đôi điều về bạn..."
                                        disabled={saving}
                                    />
                                </div>

                                <div className="col-12 d-flex flex-wrap gap-2">
                                    <button
                                        type="submit"
                                        className="btn btn-primary px-4"
                                        disabled={saving || uploadingAvatar}
                                    >
                                        {saving && (
                                            <span
                                                className="spinner-border spinner-border-sm me-2"
                                                aria-hidden="true"
                                            />
                                        )}
                                        Lưu thay đổi
                                    </button>
                                </div>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    )
}
