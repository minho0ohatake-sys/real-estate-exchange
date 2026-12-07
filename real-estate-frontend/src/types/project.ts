
/**
 * Kiểu dữ liệu đại diện cho một dự án bất động sản.
 * Các trường được khai báo dựa trên model Project ở backend.
 */
export interface Project {
    id: number
    name: string | null

    provinceId: number | null
    districtId: number | null
    wardId: number | null
    streetId: number | null

    address: string | null
    slogan: string | null
    description: string | null

    acreage: number | null
    constructArea: number | null
    numBlock: number | null
    numFloors: string | null
    numApartment: number | null
    apartmentArea: string | null

    investor: number | null
    constructionContractor: number | null
    designUnit: number | null

    utilities: string | null
    regionLink: string | null
    photo: string | null

    latitude: number | null
    longitude: number | null

    // Chủ sở hữu (employeeId). null là dự án có sẵn của hệ thống.
    createdBy: number | null
    updatedAt: string | null

    // PENDING / APPROVED / REJECTED.
    approvalStatus: string | null
    approvalNote: string | null
}

/**
 * Cấu trúc dữ liệu phân trang của Spring Boot.
 */
export interface ProjectResponse {
    content: Project[]
    totalPages: number
    totalElements: number
    number: number
    size: number
    first: boolean
    last: boolean
    empty: boolean
}

/**
 * Thông tin rút gọn của dự án dùng cho ô chọn dự án khi đăng tin.
 */
export interface ProjectLookupItem {
    id: number
    name: string | null
    provinceId: number | null
    districtId: number | null
    wardId: number | null
    streetId: number | null
    address: string | null
}
