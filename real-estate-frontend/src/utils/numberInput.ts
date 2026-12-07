/**
 * Định dạng số nguyên với dấu chấm phân cách hàng nghìn.
 * Ví dụ: 1000000 -> "1.000.000".
 */
export function formatIntegerInput(value: string): string {
    const digits = value.replace(/\D/g, '')

    if (!digits) {
        return ''
    }

    return Number(digits).toLocaleString('vi-VN')
}

/**
 * Chuyển chuỗi chỉ gồm chữ số thành số nguyên.
 * Chuỗi rỗng -> null.
 */
export function parseIntegerInput(value: string): number | null {
    const digits = value.replace(/\D/g, '')

    if (!digits) {
        return null
    }

    const parsed = Number(digits)

    return Number.isFinite(parsed) ? parsed : null
}
