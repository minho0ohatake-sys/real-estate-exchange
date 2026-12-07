import type { RealEstate } from '../../../types/realEstate'
import {
    formatPrice,
    formatRequest,
    formatPropertyType,
} from '../../adminRealEstateUtils'

// Props nhận dữ liệu và các hàm xử lý từ trang quản trị cha.
interface AdminRealEstatesTableProps {
    properties: RealEstate[]
    loading: boolean
    error: string
    deletingId: number | null
    getPhotoUrls: (photo?: string | null) => string[]
    onViewPhotos: (photos: string[]) => void
    onEdit: (property: RealEstate) => void
    onDelete: (property: RealEstate) => void
    // Hàm mở modal chi tiết do component cha quản lý.
    onViewDetail: (property: RealEstate) => void
    // Cho biết người dùng hiện tại có được xóa tin hay không.
    canDelete: (property: RealEstate) => boolean
    // Chiều sắp xếp hiện tại theo mã bất động sản.
    sortDirection: 'asc' | 'desc'
    // Đổi chiều sắp xếp khi nhấn vào tiêu đề cột "Mã".
    onToggleSort: () => void
}

/** Nhãn trạng thái duyệt. */
function getApprovalStatusLabel(status?: string | null): string {
    if (status === 'APPROVED') return 'Đã duyệt'
    if (status === 'REJECTED') return 'Từ chối'
    if (status === 'PENDING') return 'Chờ duyệt'
    return 'Chưa xác định'
}

/** Màu badge theo trạng thái duyệt. */
function getApprovalStatusClass(status?: string | null): string {
    if (status === 'APPROVED') return 'text-bg-success'
    if (status === 'REJECTED') return 'text-bg-danger'
    if (status === 'PENDING') return 'text-bg-warning'
    return 'text-bg-secondary'
}

// Component chỉ hiển thị bảng; không trực tiếp gọi API.
function AdminRealEstatesTable({
    properties,
    loading,
    error,
    deletingId,
    getPhotoUrls,
    onViewPhotos,
    onEdit,
    onDelete,
    onViewDetail,
    canDelete,
    sortDirection,
    onToggleSort,
}: AdminRealEstatesTableProps) {
    return (
        <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                    <tr>
                        <th
                            className="ps-3"
                            aria-sort={
                                sortDirection === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                            }
                        >
                            <button
                                type="button"
                                className="btn btn-link p-0 text-decoration-none text-dark fw-semibold text-nowrap"
                                onClick={onToggleSort}
                                title={
                                    sortDirection === 'asc'
                                        ? 'Đang xếp mã tăng dần - nhấn để xếp giảm dần'
                                        : 'Đang xếp mã giảm dần - nhấn để xếp tăng dần'
                                }
                            >
                                Mã
                                <i
                                    className={`bi bi-arrow-${sortDirection === 'asc'
                                            ? 'up'
                                            : 'down'
                                        } ms-1 small`}
                                    aria-hidden="true"
                                />
                            </button>
                        </th>
                        <th>Ảnh</th>
                        <th>Số ảnh</th>
                        <th>Tiêu đề</th>
                        <th>Địa chỉ</th>
                        <th>Loại</th>
                        <th>Giao dịch</th>
                        <th className="text-end">Diện tích</th>
                        <th className="text-end">Giá</th>
                        <th className="text-center">Trạng thái</th>
                        <th className="text-center">Thao tác</th>
                    </tr>
                </thead>

                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={11} className="text-center py-5">
                                <div
                                    className="spinner-border text-success"
                                    role="status"
                                >
                                    <span className="visually-hidden">
                                        Đang tải...
                                    </span>
                                </div>
                                <p className="text-secondary mt-2 mb-0">
                                    Đang tải dữ liệu...
                                </p>
                            </td>
                        </tr>
                    ) : !error && properties.length === 0 ? (
                        <tr>
                            <td
                                colSpan={11}
                                className="text-center text-secondary py-5"
                            >
                                Không tìm thấy bất động sản phù hợp.
                            </td>
                        </tr>
                    ) : (
                        properties.map((property) => {
                            // Tách URL ảnh để dùng cho ảnh đại diện và số lượng.
                            const photoUrls = getPhotoUrls(property.photo)

                            return (
                                <tr key={property.id}>
                                    <td className="ps-3">
                                        #{property.id}
                                    </td>

                                    <td>
                                        {photoUrls.length > 0 ? (
                                            <img
                                                src={photoUrls[0]}
                                                alt={property.title || 'Ảnh bất động sản'}
                                                width={76}
                                                height={54}
                                                style={{
                                                    objectFit: 'cover',
                                                    borderRadius: 6,
                                                    cursor: 'pointer',
                                                }}
                                                // Nhấn ảnh để mở danh sách ảnh.
                                                onClick={() => onViewPhotos(photoUrls)}
                                            />
                                        ) : (
                                            <span className="text-secondary small">
                                                Chưa có ảnh
                                            </span>
                                        )}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary"
                                            disabled={photoUrls.length === 0}
                                            onClick={() => onViewPhotos(photoUrls)}
                                        >
                                            <i
                                                className="bi bi-images me-1"
                                                aria-hidden="true"
                                            />
                                            {photoUrls.length} ảnh
                                        </button>
                                    </td>

                                    <td>
                                        <span className="fw-semibold">
                                            {property.title || 'Chưa có tiêu đề'}
                                        </span>
                                    </td>

                                    <td>
                                        <span className="admin-property-address">
                                            {property.address || 'Chưa cập nhật'}
                                        </span>
                                    </td>

                                    <td>{formatPropertyType(property.type)}</td>
                                    <td>{formatRequest(property.request)}</td>

                                    <td className="text-end text-nowrap">
                                        {property.acreage != null
                                            ? `${property.acreage} m²`
                                            : '—'}
                                    </td>

                                    <td className="text-end text-nowrap">
                                        {formatPrice(property.price)}
                                    </td>

                                    <td className="text-center text-nowrap">
                                        <span
                                            className={`badge ${getApprovalStatusClass(property.approvalStatus)}`}
                                            title={property.approvalNote || undefined}
                                        >
                                            {getApprovalStatusLabel(property.approvalStatus)}
                                        </span>
                                    </td>

                                    <td className="text-center text-nowrap">
                                        <div className="d-inline-flex gap-1">
                                            {/* Mở modal chi tiết ngay trong trang Admin */}
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                title="Xem chi tiết"
                                                aria-label={`Xem bất động sản ${property.id}`}
                                                onClick={() => onViewDetail(property)}
                                            >
                                                <i className="bi bi-eye" aria-hidden="true" />
                                            </button>

                                            {/* Nhờ component cha mở modal chỉnh sửa. */}
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-warning"
                                                title="Sửa bất động sản"
                                                aria-label={`Sửa bất động sản ${property.id}`}
                                                onClick={() => onEdit(property)}
                                            >
                                                <i
                                                    className="bi bi-pencil-square"
                                                    aria-hidden="true"
                                                />
                                            </button>

                                            {/* Component cha xử lý xác nhận và gọi API xóa. */}
                                            {canDelete(property) && (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    title="Chuyển vào thùng rác"
                                                    aria-label={`Chuyển bất động sản ${property.id} vào thùng rác`}
                                                    disabled={deletingId !== null}
                                                    onClick={() => onDelete(property)}
                                                >
                                                    {deletingId === property.id ? (
                                                        <span
                                                            className="spinner-border spinner-border-sm"
                                                            role="status"
                                                            aria-label="Đang xóa"
                                                        />
                                                    ) : (
                                                        <i
                                                            className="bi bi-trash3"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )
                        })
                    )}
                </tbody>
            </table>
        </div>
    )
}

export default AdminRealEstatesTable
