/**
 * Các khóa lưu phiên đăng nhập trong sessionStorage.
 * Dùng chung để tránh gõ sai tên khóa ở nhiều nơi.
 */
const AUTH_KEYS = ['token', 'employeeId', 'username', 'role'] as const

/**
 * Lấy JWT hiện tại.
 * Trả về null nếu người dùng chưa đăng nhập.
 */
export function getSessionToken(): string | null {
    return sessionStorage.getItem('token')
}

/**
 * Lấy vai trò hiện tại: 'ADMIN', 'HOME_SELLER' hoặc 'CUSTOMER'.
 */
export function getSessionRole(): string | null {
    return sessionStorage.getItem('role')
}

/**
 * Giải mã phần payload của JWT để kiểm tra thời hạn.
 *
 * Lưu ý: đây chỉ là kiểm tra phía client nhằm cải thiện trải nghiệm.
 * Backend vẫn là nơi xác thực chữ ký và quyền thực sự.
 */
export function isTokenExpired(token: string): boolean {
    try {
        const payloadPart = token.split('.')[1]

        if (!payloadPart) {
            return true
        }

        // JWT dùng base64url, cần chuyển sang base64 chuẩn trước khi atob.
        const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
        const paddingLength = (4 - (base64.length % 4)) % 4
        const padded = base64.padEnd(base64.length + paddingLength, '=')

        const payload = JSON.parse(atob(padded)) as { exp?: number }

        if (typeof payload.exp !== 'number') {
            return true
        }

        // exp tính bằng giây, Date.now() tính bằng mili giây.
        return payload.exp * 1000 <= Date.now()
    } catch {
        // Token sai định dạng hoặc không giải mã được.
        return true
    }
}

/**
 * Xóa toàn bộ thông tin phiên đăng nhập.
 * Phát sự kiện để Header và các component khác cập nhật giao diện.
 */
export function clearAuthSession(): void {
    AUTH_KEYS.forEach((key) => sessionStorage.removeItem(key))
    window.dispatchEvent(new Event('auth-changed'))
}
