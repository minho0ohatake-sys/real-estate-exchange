import type { Customer } from '../../../types/customer'

/**
 * Dữ liệu form thêm/sửa khách hàng.
 * Tất cả trường đều là chuỗi để thuận tiện cho input có kiểm soát.
 */
export interface CustomerFormValues {
    contactName: string
    contactTitle: string
    address: string
    mobile: string
    email: string
    note: string
}

/**
 * Payload gửi lên API.
 * Các trường không bắt buộc được chuyển thành null nếu để trống.
 */
export interface CustomerPayload {
    contactName: string
    contactTitle: string | null
    address: string | null
    mobile: string | null
    email: string | null
    note: string | null
}

/** Giá trị mặc định khi mở form thêm mới. */
export const EMPTY_CUSTOMER_FORM: CustomerFormValues = {
    contactName: '',
    contactTitle: '',
    address: '',
    mobile: '',
    email: '',
    note: '',
}

/**
 * Chuyển dữ liệu khách hàng từ API sang form.
 * Các giá trị null được đổi thành chuỗi rỗng để input không bị cảnh báo.
 */
export function customerToForm(customer: Customer): CustomerFormValues {
    return {
        contactName: customer.contactName ?? '',
        contactTitle: customer.contactTitle ?? '',
        address: customer.address ?? '',
        mobile: customer.mobile ?? '',
        email: customer.email ?? '',
        note: customer.note ?? '',
    }
}

/** Chuyển chuỗi về null nếu chỉ chứa khoảng trắng. */
function trimOrNull(value: string): string | null {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
}

/**
 * Chuẩn hóa form thành payload gửi backend.
 */
export function customerFormToPayload(
    form: CustomerFormValues,
): CustomerPayload {
    return {
        contactName: form.contactName.trim(),
        contactTitle: trimOrNull(form.contactTitle),
        address: trimOrNull(form.address),
        mobile: trimOrNull(form.mobile),
        email: trimOrNull(form.email),
        note: trimOrNull(form.note),
    }
}
