/**
 * Dữ liệu gửi lên API đăng nhập.
 */
export interface LoginRequest {
    username: string
    password: string
}

/**
 * Dữ liệu API đăng nhập trả về.
 * Token được lưu trong sessionStorage và gửi kèm header Authorization.
 */
export interface LoginResponse {
    employeeId: number
    username: string
    role: 'CUSTOMER' | 'HOME_SELLER' | 'ADMIN'
    message: string
    token: string
}
