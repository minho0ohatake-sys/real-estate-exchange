import { API_ROOT } from '../../../config/api'

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import AdminModal from '../common/AdminModal'
import type { Customer } from '../../../types/customer'
import type {
    RealEstate,
    RealEstateResponse,
} from '../../../types/realEstate'
import { getApiErrorMessage } from '../../../utils/apiError'

const CUSTOMER_API_URL = `${API_ROOT}/customers`

interface CustomerDetailModalProps {
    /** Khách hàng cần xem chi tiết. */
    customer: Customer
    /** Đóng modal. */
    onClose: () => void
}

/** Hiển thị giá theo định dạng Việt Nam. */
function formatPrice(value: number | null): string {
    if (value == null || value === 0) {
        return 'Thỏa thuận'
    }

    return `${new Intl.NumberFormat('vi-VN').format(value)} đ`
}

/** Hiển thị ngày theo định dạng ngắn gọn. */
function formatDate(value: string | null): string {
    if (!value) {
        return '—'
    }

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return value
    }

    return date.toLocaleDateString('vi-VN')
}

/** Nhãn trạng thái duyệt tin. */
function getApprovalLabel(status?: string): string {
    switch (status) {
        case 'APPROVED':
            return 'Đã duyệt'
        case 'REJECTED':
            return 'Từ chối'
        case 'PENDING':
            return 'Chờ duyệt'
        default:
            return 'Chưa xác định'
    }
}

/** Màu badge theo trạng thái duyệt. */
function getApprovalClass(status?: string): string {
    switch (status) {
        case 'APPROVED':
            return 'text-bg-success'
        case 'REJECTED':
            return 'text-bg-danger'
        case 'PENDING':
            return 'text-bg-warning'
        default:
            return 'text-bg-secondary'
    }
}

/**
 * Modal xem chi tiết khách hàng và các bất động sản thuộc khách hàng đó.
 *
 * Dữ liệu bất động sản được tải riêng khi mở modal, không tải sẵn
 * trong danh sách khách hàng để tránh request thừa.
 */
export default function CustomerDetailModal({
    customer,
    onClose,
}: CustomerDetailModalProps) {
    const [items, setItems] = useState<RealEstate[]>([])
    const [totalElements, setTotalElements] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function fetchRealEstates() {
            try {
                setLoading(true)
                setError('')

                const token = sessionStorage.getItem('token')

                const response = await fetch(
                    `${CUSTOMER_API_URL}/${customer.id}/real-estates?page=0&size=5`,
                    {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    },
                )

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải bất động sản của khách hàng.',
                        ),
                    )
                }

                const data: RealEstateResponse = await response.json()

                setItems(data.content ?? [])
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải bất động sản của khách hàng.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void fetchRealEstates()

        return () => controller.abort()
    }, [customer.id])

    return (
        <AdminModal
            title="Chi tiết khách hàng"
            size="lg"
            onClose={onClose}
        >
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                    <h3 className="h5 fw-bold mb-1">
                        {customer.contactName || `Khách hàng #${customer.id}`}
                    </h3>
                    <p className="text-secondary mb-0">
                        {customer.contactTitle || 'Chưa cập nhật chức danh'}
                    </p>
                </div>

                <span className="badge text-bg-primary fs-6">
                    {customer.realEstateCount ?? totalElements} bất động sản
                </span>
            </div>

            <dl className="row mb-4">
                <dt className="col-sm-3">Mã khách hàng</dt>
                <dd className="col-sm-9">{customer.id}</dd>

                <dt className="col-sm-3">Điện thoại</dt>
                <dd className="col-sm-9">{customer.mobile || '—'}</dd>

                <dt className="col-sm-3">Email</dt>
                <dd className="col-sm-9">{customer.email || '—'}</dd>

                <dt className="col-sm-3">Địa chỉ</dt>
                <dd className="col-sm-9">{customer.address || '—'}</dd>

                <dt className="col-sm-3">Ngày tạo</dt>
                <dd className="col-sm-9">
                    {formatDate(customer.createDate)}
                </dd>

                <dt className="col-sm-3">Ghi chú</dt>
                <dd
                    className="col-sm-9 mb-0"
                    style={{ whiteSpace: 'pre-wrap' }}
                >
                    {customer.note || '—'}
                </dd>
            </dl>

            <h4 className="h6 fw-bold mb-3">
                Bất động sản của khách hàng
            </h4>

            {loading ? (
                <div className="text-center text-secondary py-4">
                    <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                    />
                    Đang tải bất động sản...
                </div>
            ) : error ? (
                <div className="alert alert-danger mb-0" role="alert">
                    {error}
                </div>
            ) : items.length === 0 ? (
                <div className="alert alert-light border mb-0">
                    Khách hàng chưa có bất động sản nào.
                </div>
            ) : (
                <>
                    <div className="table-responsive">
                        <table className="table table-sm align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th scope="col">ID</th>
                                    <th scope="col">Tiêu đề</th>
                                    <th scope="col">Giá</th>
                                    <th scope="col">Trạng thái</th>
                                    <th scope="col" />
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.id}</td>
                                        <td>
                                            <div
                                                style={{
                                                    maxWidth: 280,
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                }}
                                                title={
                                                    item.title ??
                                                    item.address
                                                }
                                            >
                                                {item.title ||
                                                    item.address ||
                                                    '—'}
                                            </div>
                                        </td>
                                        <td>{formatPrice(item.price)}</td>
                                        <td>
                                            <span
                                                className={`badge ${getApprovalClass(item.approvalStatus)}`}
                                            >
                                                {getApprovalLabel(
                                                    item.approvalStatus,
                                                )}
                                            </span>
                                        </td>
                                        <td className="text-end">
                                            <Link
                                                to={`/properties/${item.id}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-outline-primary btn-sm"
                                            >
                                                Xem
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalElements > items.length && (
                        <p className="text-secondary small mt-2 mb-0">
                            Đang hiển thị {items.length}/{totalElements} bất
                            động sản mới nhất.
                        </p>
                    )}
                </>
            )}
        </AdminModal>
    )
}
