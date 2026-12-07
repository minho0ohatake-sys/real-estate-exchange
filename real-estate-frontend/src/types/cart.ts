/**
 * Một bất động sản được lưu trong giỏ hàng.
 * Giỏ hàng chỉ lưu cục bộ ở localStorage, không đồng bộ lên server.
 */
export interface CartItem {
    id: number
    title: string
    address: string
    price: number | null
    priceRent: number | null
    request: number | null
    photo: string | null
    note: string
}

/**
 * Tiền tố khóa localStorage.
 * Khóa thực tế được ghép thêm employeeId để mỗi tài khoản có giỏ riêng.
 */
export const CART_STORAGE_KEY = 'real_estate_cart'
