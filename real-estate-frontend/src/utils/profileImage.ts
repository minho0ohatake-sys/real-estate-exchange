import { API_ORIGIN } from '../config/api'

const API_BASE_URL = API_ORIGIN

/**
 * Chuyển đường dẫn ảnh đại diện thành URL đầy đủ.
 */
export function getProfileImageUrl(
    photo: string | null | undefined,
): string | null {
    if (!photo) {
        return null
    }

    if (/^https?:\/\//i.test(photo)) {
        return photo
    }

    if (photo.startsWith('/uploads/')) {
        return `${API_BASE_URL}${photo}`
    }

    // Một số tài khoản cũ lưu tên file không còn tồn tại (ví dụ emp2.jpg).
    // Trả null để giao diện dùng ảnh chữ cái thay vì gọi URL 404.
    if (photo.startsWith('uploads/')) {
        return `${API_BASE_URL}/${photo}`
    }

    if (photo.startsWith('/')) {
        return photo
    }

    return null
}

/** Tạo chữ viết tắt khi chưa có ảnh đại diện. */
export function getProfileInitials(
    firstName: string | null | undefined,
    lastName: string | null | undefined,
    username: string | null | undefined,
): string {
    const first = (firstName || '').trim()
    const last = (lastName || '').trim()

    if (first || last) {
        return `${last.charAt(0)}${first.charAt(0)}`.toUpperCase()
    }

    return (username || 'U').charAt(0).toUpperCase()
}
