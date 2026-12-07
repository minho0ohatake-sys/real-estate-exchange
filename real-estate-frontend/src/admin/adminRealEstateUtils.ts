/**
 * Định dạng giá bất động sản theo quy ước hiển thị số của Việt Nam.
 * Nếu giá chưa có hoặc bằng 0 thì hiển thị "Thỏa thuận".
 */
export function formatPrice(price: number | null | undefined) {
    if (price == null || price === 0) return 'Thỏa thuận'

    return new Intl.NumberFormat('vi-VN', {
        maximumFractionDigits: 2,
    }).format(price)
}
/**
 * Chuyển mã nhu cầu giao dịch thành nội dung tiếng Việt.
 * Các mã được giữ nguyên theo quy ước của dự án.
 */
export function formatRequest(request: number | null | undefined) {
    const requestNames: Record<number, string> = {
        0: 'Cần bán',
        2: 'Cần mua',
        3: 'Cho thuê',
        4: 'Cần thuê',
    }

    if (request == null) return 'Chưa xác định'

    return requestNames[request] ?? `Mã giao dịch ${request}`
}
/**
 * Chuyển mã loại bất động sản thành tên loại dễ đọc.
 */
export function formatPropertyType(type: number | null | undefined) {
    const typeNames: Record<number, string> = {
        0: 'Đất',
        1: 'Nhà ở',
        2: 'Căn hộ / Chung cư',
        3: 'Văn phòng',
        4: 'Mặt bằng kinh doanh',
        5: 'Phòng trọ',
    }

    if (type == null) return 'Chưa xác định'

    return typeNames[type] ?? `Loại ${type}`
}
