
import type { RealEstate } from '../types/realEstate'
import type { CartItem } from '../types/cart'
import { CART_STORAGE_KEY } from '../types/cart'

/**
 * Tạo khóa localStorage riêng cho từng tài khoản.
 * Khách chưa đăng nhập dùng khóa _guest.
 */
function getUserCartStorageKey(): string {
    const employeeId = sessionStorage.getItem('employeeId')

    if (!employeeId) {
        return `${CART_STORAGE_KEY}_guest`
    }

    return `${CART_STORAGE_KEY}_user_${employeeId}`
}

/** Đọc giỏ hàng hiện tại từ localStorage. */
export function getCartItems(): CartItem[] {
    try {
        const stored = localStorage.getItem(getUserCartStorageKey())

        if (!stored) return []

        const parsed: unknown = JSON.parse(stored)

        if (!Array.isArray(parsed)) return []

        return parsed as CartItem[]
    } catch {
        return []
    }
}

/** Lưu giỏ hàng và phát sự kiện để Header cập nhật badge. */
export function saveCartItems(items: CartItem[]): void {
    localStorage.setItem(
        getUserCartStorageKey(),
        JSON.stringify(items),
    )

    // Thông báo cho Header và các component khác cập nhật giỏ hàng
    window.dispatchEvent(new Event('cart-changed'))
}

/**
 * Thêm bất động sản vào giỏ.
 * Trả về false nếu chưa đăng nhập hoặc bất động sản đã có trong giỏ.
 */
export function addToCart(property: RealEstate): boolean {
    // Không cho phép thêm sản phẩm khi chưa đăng nhập
    if (!sessionStorage.getItem('token')) {
        return false
    }

    const items = getCartItems()

    // Không thêm trùng một bất động sản
    if (items.some((item) => item.id === property.id)) {
        return false
    }

    const newItem: CartItem = {
        id: property.id,
        title: property.title ?? 'Bất động sản chưa có tiêu đề',
        address: property.address ?? '',
        price: property.price,
        priceRent: property.priceRent,
        request: property.request,
        photo: property.photo,
        note: '',
    }

    saveCartItems([...items, newItem])

    return true
}

/** Xóa một bất động sản khỏi giỏ. */
export function removeFromCart(id: number): void {
    const items = getCartItems()

    saveCartItems(items.filter((item) => item.id !== id))
}

/** Cập nhật ghi chú của một bất động sản trong giỏ. */
export function updateCartNote(id: number, note: string): void {
    const items = getCartItems()

    saveCartItems(
        items.map((item) =>
            item.id === id ? { ...item, note } : item,
        ),
    )
}

/** Xóa toàn bộ giỏ hàng của tài khoản hiện tại. */
export function clearCart(): void {
    saveCartItems([])
}
