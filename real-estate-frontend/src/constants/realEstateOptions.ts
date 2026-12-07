import type { SearchableSelectOption } from '../components/SearchableSelect'

/**
 * Danh sách loại bất động sản dùng chung cho các form tìm kiếm/đăng tin.
 * Value là chuỗi để khớp với giá trị của input và state.
 */
export const PROPERTY_TYPE_OPTIONS: SearchableSelectOption[] = [
    { value: '0', label: 'Đất' },
    { value: '1', label: 'Nhà ở' },
    { value: '2', label: 'Căn hộ / Chung cư' },
    { value: '3', label: 'Văn phòng' },
    { value: '4', label: 'Mặt bằng kinh doanh' },
    { value: '5', label: 'Phòng trọ' },
]

/**
 * Danh sách nhu cầu giao dịch.
 * Mã 1 là dữ liệu legacy và đã được chuẩn hóa về 3 ở database.
 */
export const REQUEST_OPTIONS: SearchableSelectOption[] = [
    { value: '0', label: 'Cần bán' },
    { value: '2', label: 'Cần mua' },
    { value: '3', label: 'Cho thuê' },
    { value: '4', label: 'Cần thuê' },
]
