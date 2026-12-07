/**
 * Đọc thông điệp lỗi từ response của backend.
 *
 * Backend trả lỗi theo cấu trúc:
 * { "message": "...", "fieldErrors": { ... } }
 *
 * Nếu response không phải JSON (ví dụ lỗi mạng, HTML 500),
 * hàm sẽ trả về thông điệp dự phòng kèm mã HTTP.
 */
export async function getApiErrorMessage(
    response: Response,
    fallback = 'Thao tác thất bại. Vui lòng thử lại.',
): Promise<string> {
    try {
        const data: unknown = await response.json()

        if (data && typeof data === 'object' && 'message' in data) {
            const message = (data as { message?: unknown }).message

            if (typeof message === 'string' && message.trim()) {
                return message
            }
        }
    } catch {
        // Body không phải JSON, bỏ qua để dùng thông điệp dự phòng.
    }

    return `${fallback} (HTTP ${response.status}).`
}
