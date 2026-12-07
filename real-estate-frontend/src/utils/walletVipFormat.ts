/** Định dạng tiền Việt Nam. */
export function formatCurrency(
    value: number | null | undefined,
): string {
    if (value == null) {
        return '—'
    }

    return `${new Intl.NumberFormat('vi-VN').format(value)} VNĐ`
}

/** Định dạng ngày giờ ngắn gọn. */
export function formatDateTime(
    value: string | null | undefined,
): string {
    if (!value) {
        return '—'
    }

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return value
    }

    return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })
}

/** Nhãn tiếng Việt cho loại giao dịch ví. */
export function getTransactionTypeLabel(type: string): string {
    if (type === 'DEPOSIT') {
        return 'Nạp tiền'
    }

    if (type === 'VIP_PURCHASE') {
        return 'Mua gói VIP'
    }

    if (type === 'ADMIN_ADJUST') {
        return 'Admin điều chỉnh'
    }

    if (type === 'REFUND') {
        return 'Hoàn tiền'
    }

    return type
}

/** Dấu hiển thị trước số tiền giao dịch. */
export function getTransactionSign(type: string): string {
    if (type === 'DEPOSIT' || type === 'REFUND') {
        return '+'
    }

    if (type === 'VIP_PURCHASE') {
        return '-'
    }

    return ''
}

/** Nhãn tiếng Việt cho trạng thái giao dịch/đơn nạp. */
export function getWalletStatusLabel(status: string): string {
    if (status === 'SUCCESS') {
        return 'Thành công'
    }

    if (status === 'PENDING') {
        return 'Chờ xử lý'
    }

    if (status === 'FAILED') {
        return 'Thất bại'
    }

    if (status === 'CANCELLED') {
        return 'Đã hủy'
    }

    return status
}
