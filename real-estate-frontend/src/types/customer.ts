/**
 * Thông tin khách hàng trả về từ API.
 * Tương ứng với entity Customer ở backend.
 */
export interface Customer {
    id: number
    contactName: string | null
    contactTitle: string | null
    address: string | null
    mobile: string | null
    email: string | null
    note: string | null
    createBy: number | null
    updateBy: number | null
    createDate: string | null
    updateDate: string | null

    /**
     * Số bất động sản thuộc khách hàng.
     * Backend tính toán và trả về khi lấy danh sách/chi tiết.
     */
    realEstateCount?: number
}

/**
 * Cấu trúc phân trang của Spring Data.
 */
export interface CustomerResponse {
    content: Customer[]
    totalElements: number
    totalPages: number
    number: number
    size: number
    first: boolean
    last: boolean
    empty: boolean
}
