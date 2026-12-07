
/**
 * Thông tin hồ sơ cá nhân trả về từ backend.
 */
export interface Profile {
    employeeID: number
    username: string
    role: 'CUSTOMER' | 'HOME_SELLER' | 'ADMIN'
    firstName: string
    lastName: string
    email: string | null
    homePhone: string | null
    address: string | null
    city: string | null
    region: string | null
    postalCode: string | null
    country: string | null
    photo: string | null
    notes: string | null
    activated: string | null
}

/** Dữ liệu được phép cập nhật trong hồ sơ. */
export interface ProfileUpdatePayload {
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

/** Dữ liệu đổi mật khẩu. */
export interface ChangePasswordPayload {
    currentPassword: string
    newPassword: string
}
