/**
 * Dữ liệu nhân viên trả về từ API.
 * Backend dùng DTO EmployeeResponse để không trả password ra ngoài.
 *
 * Lưu ý: khóa chính có tên `employeeID`, không phải `id`.
 */
export interface Employee {
    employeeID: number
    lastName: string
    firstName: string
    title: string | null
    titleOfCourtesy: string | null
    birthDate: string | null
    hireDate: string | null
    address: string | null
    city: string | null
    region: string | null
    postalCode: string | null
    country: string | null
    homePhone: string | null
    extension: string | null
    photo: string | null
    notes: string | null
    reportsTo: number | null
    username: string | null
    email: string | null
    activated: string | null
    profile: string | null
    userLevel: number | null
}

/** Cấu trúc phân trang nhân viên. */
export interface EmployeePageResponse {
    content: Employee[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}
