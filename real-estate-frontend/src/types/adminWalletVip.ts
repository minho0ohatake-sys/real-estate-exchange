/**
 * Kiểu dữ liệu cho khu vực Admin quản lý Ví – VIP.
 */
export interface AdminVipPackage {
    id: number
    code: string
    name: string
    durationDays: number
    price: number
    description: string | null
    isActive: boolean
    sortOrder: number
}

export interface AdminVipPackagePage {
    content: AdminVipPackage[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

export interface AdminWallet {
    employeeId: number
    username: string | null
    fullName: string | null
    email: string | null
    balance: number
    updatedAt: string
}

export interface AdminWalletPage {
    content: AdminWallet[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

export interface AdminWalletTransaction {
    id: number
    employeeId: number
    username: string | null
    fullName: string | null
    type: string
    amount: number
    balanceBefore: number
    balanceAfter: number
    status: string
    referenceCode: string
    description: string | null
    createdAt: string
}

export interface AdminWalletTransactionPage {
    content: AdminWalletTransaction[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

export interface AdminVipSubscription {
    id: number
    employeeId: number
    username: string | null
    fullName: string | null
    packageId: number
    packageName: string | null
    startAt: string
    endAt: string
    status: string
    transactionId: number | null
    createdAt: string
}

export interface AdminVipSubscriptionPage {
    content: AdminVipSubscription[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

export interface AdminWalletVipStats {
    totalWalletBalance: number
    totalDeposits: number
    totalVipRevenue: number
    activeVipCount: number
    totalWallets: number
    totalPackages: number
}
