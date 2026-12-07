import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

/**
 * Trang kết quả sau khi VNPay chuyển hướng về backend.
 */
export default function AccountWalletVnpayResultPage() {
    const [searchParams] = useSearchParams()

    const orderCode = searchParams.get('orderCode') || ''
    const status = searchParams.get('status') || ''
    const message =
        searchParams.get('message')
        || 'Không có thông tin kết quả thanh toán.'
    const success = status === 'SUCCESS'

    useEffect(() => {
        // Cập nhật badge ví sau khi VNPay xử lý xong.
        window.dispatchEvent(new Event('wallet-updated'))
    }, [])

    return (
        <div className="account-card">
            <div className="account-section-header">
                <h1>Kết quả nạp tiền VNPay</h1>
                <p className="text-secondary mb-0">
                    Kết quả thanh toán từ cổng VNPay sandbox.
                </p>
            </div>

            <div className="account-section-body">
                <div
                    className={`alert ${
                        success ? 'alert-success' : 'alert-warning'
                    }`}
                    role="status"
                >
                    <div className="d-flex align-items-start gap-3">
                        <i
                            className={`bi ${
                                success
                                    ? 'bi-check-circle-fill'
                                    : 'bi-exclamation-triangle-fill'
                            } fs-3`}
                            aria-hidden="true"
                        />

                        <div>
                            <h2 className="h5 fw-bold mb-1">
                                {success
                                    ? 'Nạp tiền thành công'
                                    : 'Thanh toán chưa hoàn tất'}
                            </h2>

                            <p className="mb-2">{message}</p>

                            {orderCode && (
                                <p className="small mb-0">
                                    Mã đơn: <strong>{orderCode}</strong>
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="d-flex flex-wrap gap-2 mt-4">
                    <Link
                        to="/account/wallet"
                        className="btn btn-primary"
                    >
                        <i className="bi bi-wallet2 me-2" aria-hidden="true" />
                        Về trang ví tiền
                    </Link>

                    {/* Trang ví sẽ tự cập nhật số dư khi được mở. */}
                </div>
            </div>
        </div>
    )
}
