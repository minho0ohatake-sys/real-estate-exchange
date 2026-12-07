import { API_ORIGIN, API_ROOT } from '../../../config/api'

import { useEffect, useState } from 'react'
import type { RealEstate } from '../../../types/realEstate'
import {
    formatPrice,
    formatRequest,
    formatPropertyType,
} from '../../adminRealEstateUtils'

// Các dữ liệu cần thiết để hiển thị modal chi tiết.
interface AdminRealEstateDetailModalProps {
    property: RealEstate
    getPhotoUrls: (photo?: string | null) => string[]
    onClose: () => void
}

// Hiển thị thông tin đầy đủ của một bất động sản trong trang Admin.
function AdminRealEstateDetailModal({
    property,
    getPhotoUrls,
    onClose,
}: AdminRealEstateDetailModalProps) {
    // Chuyển chuỗi ảnh thành danh sách URL để hiển thị.
    const photos = getPhotoUrls(property.photo)

    // Lưu tên tỉnh/thành phố, quận/huyện và phường/xã.
    const [provinceName, setProvinceName] = useState('')
    const [districtName, setDistrictName] = useState('')
    const [wardName, setWardName] = useState('')

    // Tra cứu tên địa chỉ từ các API có sẵn.
    useEffect(() => {
        let cancelled = false

        async function loadAddressNames() {
            try {
                const [provinceResponse, districtResponse, wardResponse] =
                    await Promise.all([
                        fetch(`${API_ROOT}/provinces`),
                        fetch(
                            `${API_ORIGIN}/api/districts?provinceId=${property.provinceId}`,
                        ),
                        fetch(
                            `${API_ORIGIN}/api/wards?districtId=${property.districtId}`,
                        ),
                    ])

                if (
                    !provinceResponse.ok ||
                    !districtResponse.ok ||
                    !wardResponse.ok
                ) {
                    throw new Error('Không thể tải thông tin địa chỉ.')
                }

                const provinces: { id: number; name: string }[] =
                    await provinceResponse.json()
                const districts: { id: number; name: string }[] =
                    await districtResponse.json()
                const wards: { id: number; name: string }[] =
                    await wardResponse.json()

                if (cancelled) return

                setProvinceName(
                    provinces.find(
                        (item) => item.id === Number(property.provinceId),
                    )?.name ?? '',
                )

                setDistrictName(
                    districts.find(
                        (item) => item.id === Number(property.districtId),
                    )?.name ?? '',
                )

                setWardName(
                    wards.find(
                        (item) => item.id === Number(property.wardsId),
                    )?.name ?? '',
                )
            } catch {
                // Không chặn việc xem chi tiết nếu API địa chỉ lỗi.
                // Các tên địa chỉ sẽ để trống và hiển thị dấu gạch ngang.
            }
        }

        void loadAddressNames()

        return () => {
            cancelled = true
        }
    }, [property.provinceId, property.districtId, property.wardsId])

    // Hàm hiển thị thông tin có giá trị hoặc dấu gạch ngang.
    function displayValue(value: string | number | null | undefined) {
        return value != null && value !== '' ? String(value) : '—'
    }

    return (
        <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-property-title"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2100,
                overflowY: 'auto',
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
            }}
            // Nhấn lớp nền bên ngoài để đóng modal.
            onClick={onClose}
        >
            <div
                className="modal-dialog modal-xl"
                style={{ maxWidth: 1100 }}
                onClick={(event) => event.stopPropagation()}
            >
                <div className="modal-content">
                    {/* Tiêu đề và nút đóng */}
                    <div className="modal-header">
                        <h5
                            className="modal-title fw-bold"
                            id="detail-property-title"
                        >
                            <i
                                className="bi bi-house-door me-2"
                                aria-hidden="true"
                            />
                            Chi tiết bất động sản #{property.id}
                        </h5>

                        <button
                            type="button"
                            className="btn-close"
                            aria-label="Đóng"
                            onClick={onClose}
                        />
                    </div>

                    {/* Nội dung chi tiết có thể cuộn */}
                    <div className="modal-body">
                        {/* Danh sách ảnh bất động sản */}
                        <h6 className="fw-bold mb-3">Hình ảnh</h6>

                        {photos.length > 0 ? (
                            <div className="row g-3 mb-4">
                                {photos.map((photo, index) => (
                                    <div
                                        className="col-6 col-md-4 col-lg-3"
                                        key={`${photo}-${index}`}
                                    >
                                        <img
                                            src={photo}
                                            alt={`Ảnh bất động sản ${index + 1}`}
                                            className="img-fluid w-100 rounded"
                                            style={{
                                                height: 160,
                                                objectFit: 'cover',
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-secondary">
                                Bất động sản chưa có hình ảnh.
                            </p>
                        )}

                        {/* Tiêu đề và mô tả */}
                        <h4 className="fw-bold">
                            {property.title || 'Chưa có tiêu đề'}
                        </h4>

                        <p className="text-secondary">
                            <i
                                className="bi bi-geo-alt me-2"
                                aria-hidden="true"
                            />
                            {property.address || 'Chưa cập nhật địa chỉ'}
                        </p>

                        <hr />

                        {/* Thông tin giao dịch và giá */}
                        <h6 className="fw-bold mb-3">Thông tin giao dịch</h6>

                        <div className="row g-3 mb-4">
                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Mã bất động sản
                                </div>
                                <div className="fw-semibold">
                                    #{property.id}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Loại bất động sản
                                </div>
                                <div className="fw-semibold">
                                    {formatPropertyType(property.type)}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Nhu cầu giao dịch
                                </div>
                                <div className="fw-semibold">
                                    {formatRequest(property.request)}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Giá bán
                                </div>
                                <div className="fw-semibold text-success">
                                    {formatPrice(property.price)}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Giá thuê
                                </div>
                                <div className="fw-semibold">
                                    {property.priceRent != null
                                        ? formatPrice(property.priceRent)
                                        : '—'}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Diện tích
                                </div>
                                <div className="fw-semibold">
                                    {property.acreage != null
                                        ? `${property.acreage} m²`
                                        : '—'}
                                </div>
                            </div>
                        </div>

                        {/* Thông tin chi tiết khác */}
                        <h6 className="fw-bold mb-3">
                            Đặc điểm bất động sản
                        </h6>

                        <div className="row g-3 mb-4">
                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Phòng ngủ
                                </div>
                                <div>{displayValue(property.bedroom)}</div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Phòng tắm
                                </div>
                                <div>{displayValue(property.bath)}</div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Số tầng
                                </div>
                                <div>{displayValue(property.totalFloors)}</div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Hướng
                                </div>
                                <div>{displayValue(property.direction)}</div>
                            </div>


                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">Tỉnh/thành phố</div>
                                <div>{provinceName || 'Chưa có thông tin'}</div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">Quận/huyện</div>
                                <div>{districtName || 'Chưa có thông tin'}</div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">Phường/xã</div>
                                <div>{wardName || 'Chưa có thông tin'}</div>
                            </div>


                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Dự án
                                </div>
                                <div>
                                    {property.project?.name ||
                                        (property.projectId != null
                                            ? `Dự án #${property.projectId}`
                                            : 'Chưa chọn dự án')}
                                </div>
                            </div>

                            <div className="col-6 col-md-4">
                                <div className="text-secondary small">
                                    Ngày tạo
                                </div>
                                <div>{displayValue(property.dateCreate)}</div>
                            </div>
                        </div>

                        {/* Mô tả đầy đủ của tin đăng */}
                        <h6 className="fw-bold mb-3">Mô tả</h6>
                        <div
                            className="border rounded p-3"
                            style={{ whiteSpace: 'pre-wrap' }}
                        >
                            {property.description || 'Chưa có mô tả.'}
                        </div>
                    </div>

                    {/* Nút đóng modal */}
                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AdminRealEstateDetailModal
