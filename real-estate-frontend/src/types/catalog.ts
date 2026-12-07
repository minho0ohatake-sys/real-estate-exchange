/**
 * Các kiểu dữ liệu cho nhóm danh mục quản trị.
 * Investor, ConstructionContractor và DesignUnit có cùng cấu trúc.
 */
export interface Organization {
    id: number
    name: string
    description: string | null
    projects: string | null
    address: number | null
    phone: string | null
    phone2: string | null
    fax: string | null
    email: string | null
    website: string | null
    note: string | null
}

export type Investor = Organization
export type ConstructionContractor = Organization
export type DesignUnit = Organization

/** Tiện ích của dự án. */
export interface Utility {
    id: number
    name: string
    description: string | null
    photo: string | null
}

/** Liên kết vùng của dự án. */
export interface RegionLink {
    id: number
    name: string
    description: string | null
    photo: string | null
    address: string | null
    lat: number | null
    lng: number | null
}

/**
 * Cấu trúc phân trang Spring Data trả về cho các API danh mục.
 */
export interface CatalogPageResponse<T> {
    content: T[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

/** Mặt bằng điển hình của dự án. */
export interface MasterLayout {
    id: number
    name: string
    description: string | null
    projectId: number
    acreage: number | null
    apartmentList: string | null
    photo: string | null
    dateCreate: string | null
    dateUpdate: string | null
}

/** Bản đồ địa chỉ với tọa độ. */
export interface AddressMap {
    id: number
    address: string
    lat: number
    lng: number
}

/** Tọa độ địa lý. */
export interface Location {
    id: number
    latitude: number
    longitude: number
}

