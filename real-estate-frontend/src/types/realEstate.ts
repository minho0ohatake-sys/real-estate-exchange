
export interface RealEstate {
    id: number
    title: string | null
    type: number | null
    request: number | null

    // Địa chỉ và liên kết dữ liệu
    address: string
    provinceId: number | null
    districtId: number | null
    wardsId: number | null
    streetId: number | null
    projectId: number | null
    projectName: string | null
    project: {
        id: number
        name?: string | null
        provinceId?: number | null
        districtId?: number | null
    } | null
    customerId: number | null

    // Giá và diện tích
    price: number | null
    priceMin: number | null
    priceTime: number | null
    priceRent: number | null
    returnRate: number | null
    acreage: number | null
    wallArea: number | null

    // Đặc điểm bất động sản
    direction: number | null
    totalFloors: number | null
    numberFloors: number | null
    bedroom: number | null
    bath: number | null
    balcony: number | null

    // Thông tin căn hộ
    apartCode: string | null
    apartLoca: number | null
    apartType: number | null
    furnitureType: number | null
    landscapeView: string | null

    // Pháp lý và mô tả
    legalDoc: number | null
    description: string | null
    structure: string | null
    shape: string | null

    // Kích thước và đường đi
    widthY: number | null
    longX: number | null
    streetHouse: number | null
    distance2facade: number | null
    adjacentFacadeNum: number | null
    adjacentRoad: string | null
    alleyMinWidth: number | null
    adjacentAlleyMinWidth: number | null
    factor: number | null

    // Thông tin bổ sung
    fsbo: number | null
    viewNum: number | null
    createBy: number | null
    updateBy: number | null
    dateCreate: string | null

    // Các trường xây dựng theo model Java
    dtsxD: number | null
    clcl: number | null
    ctxdPrice: number | null
    ctxdValue: number | null

    // Tọa độ
    lat: number | null
    lng: number | null

    // Danh sách ảnh hoặc tên file ảnh
    photo: string | null

    approvalStatus?: string
    approvalNote?: string | null
}

export interface RealEstateResponse {
    content: RealEstate[]
    totalElements: number
    totalPages: number
    pageNumber: number
    pageSize: number
}

// Thông tin tỉnh/thành phố
export interface Province {
    id: number
    name: string
    code?: string
}

// Thông tin quận/huyện
export interface District {
    id: number
    name: string
    prefix?: string
    provinceId?: number
}

// Thông tin phường/xã
export interface Ward {
    id: number
    name: string
    prefix?: string
    provinceId?: number
    districtId?: number
}

// Thông tin đường
export interface Street {
    id: number
    name: string
    prefix?: string
    provinceId?: number
    districtId?: number
}

// Thông tin liên hệ của người tạo tin bất động sản.
export interface RealEstateContact {
    realEstateId: number
    title: string
    fullName: string
    email: string
}
