/**
 * Các kiểu dữ liệu cho Ví tiền, giao dịch, gói VIP và quota đăng tin.
 */
export interface Wallet {
    employeeId: number
    balance: number
    updatedAt: string
}

export interface WalletTransaction {
    id: number
    type: string
    amount: number
    balanceBefore: number
    balanceAfter: number
    status: string
    referenceCode: string
    description: string | null
    createdAt: string
}

export interface WalletTransactionPage {
    content: WalletTransaction[]
    totalElements: number
    totalPages: number
    number: number
    size: number
}

export interface DepositOrder {
    id: number
    orderCode: string
    amount: number
    provider: string
    status: string
    createdAt: string
    message: string
}

export interface VipPackage {
    id: number
    code: string
    name: string
    durationDays: number
    price: number
    description: string | null
    sortOrder: number
}

export interface VipStatus {
    active: boolean
    packageId: number | null
    packageName: string | null
    startAt: string | null
    endAt: string | null
    remainingDays: number | null
    message: string
}

export interface VipPurchaseResponse {
    subscriptionId: number
    packageId: number
    packageName: string
    startAt: string
    endAt: string
    walletBalance: number
    transactionId: number
    message: string
}

export interface PostQuota {
    limit: number | null
    used: number
    remaining: number | null
    unlimited: boolean
    vipExpiresAt: string | null
    message: string
}

export interface VnPayDepositOrder {
    orderCode: string
    amount: number
    status: string
    payUrl: string
    createdAt: string
    message: string
}
