
import type { SyntheticEvent } from 'react'
import type { RealEstate } from '../../../types/realEstate'
import SearchableSelect from '../../../components/SearchableSelect'
import PriceInput from '../../../components/PriceInput'
import type { ProjectLookupItem } from '../../../types/project'
import {
    PROPERTY_TYPE_OPTIONS,
    REQUEST_OPTIONS,
} from '../../../constants/realEstateOptions'

// Dữ liệu form chỉnh sửa được quản lý ở component cha.
export interface AdminRealEstateEditForm {
    title: string
    type: string
    request: string
    address: string
    price: string
    priceRent: string
    acreage: string
    bedroom: string
    bath: string
    description: string
    projectId: string
}

// Các thông tin và hàm xử lý được truyền từ component cha xuống.
interface AdminRealEstateEditModalProps {
    property: RealEstate
    form: AdminRealEstateEditForm
    existingImages: string[]
    selectedImages: File[]
    error: string
    saving: boolean
    projects: ProjectLookupItem[]
    projectsLoading: boolean
    onProjectChange: (value: string) => void
    getPhotoUrls: (photo?: string | null) => string[]
    onFormChange: (form: AdminRealEstateEditForm) => void
    onRemoveExistingImage: (index: number) => void
    onSelectImages: (event: SyntheticEvent<HTMLInputElement>) => void
    onRemoveSelectedImage: (index: number) => void
    onClose: () => void
    onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
}

/**
 * Hiển thị modal chỉnh sửa bất động sản.
 * Component cha cung cấp dữ liệu, trạng thái và các hàm xử lý.
 */
function AdminRealEstateEditModal({
    property,
    form,
    existingImages,
    selectedImages,
    error,
    saving,
    projects,
    projectsLoading,
    onProjectChange,
    getPhotoUrls,
    onFormChange,
    onRemoveExistingImage,
    onSelectImages,
    onRemoveSelectedImage,
    onClose,
    onSubmit,
}: AdminRealEstateEditModalProps) {
    // Cập nhật một trường trong form nhưng giữ nguyên các trường còn lại.
    function updateField(
        field: keyof AdminRealEstateEditForm,
        value: string,
    ) {
        onFormChange({
            ...form,
            [field]: value,
        })
    }

    // Chặn đóng modal khi đang lưu dữ liệu.
    function handleOverlayClick() {
        if (!saving) onClose()
    }

    return (
        <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-property-title"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2000,
                overflowY: 'auto',
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
            }}
            onClick={handleOverlayClick}
        >
            <div
                className="modal-dialog modal-lg admin-edit-dialog"
                style={{
                    width: 'min(900px, calc(100vw - 32px))',
                    maxWidth: '900px',
                    margin: '16px auto',
                    transform: 'none',
                }}
                onClick={(event) => event.stopPropagation()}
            >
                <div
                    className="modal-content"
                    style={{
                        height: 'calc(100dvh - 32px)',
                        maxHeight: 'calc(100dvh - 32px)',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                    }}
                >
                    <form
                        onSubmit={onSubmit}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: 1,
                            minHeight: 0,
                            overflow: 'hidden',
                        }}
                    >
                        {/* Tiêu đề và nút đóng modal */}
                        <div
                            className="modal-header"
                            style={{
                                flex: '0 0 auto',
                                backgroundColor: '#fff',
                                zIndex: 2,
                                borderBottom: '1px solid #dee2e6',
                            }}
                        >
                            <h5
                                className="modal-title"
                                id="edit-property-title"
                            >
                                <i
                                    className="bi bi-pencil-square me-2"
                                    aria-hidden="true"
                                />
                                Sửa bất động sản #{property.id}
                            </h5>

                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Đóng"
                                disabled={saving}
                                onClick={onClose}
                            />
                        </div>

                        {/* Nội dung form có thể cuộn khi màn hình thấp */}
                        <div
                            className="modal-body"
                            style={{ overflowY: 'auto', minHeight: 0 }}
                        >
                            {error && (
                                <div className="alert alert-danger" role="alert">
                                    {error}
                                </div>
                            )}

                            <div className="row g-3">
                                {/* Tiêu đề tin đăng */}
                                <div className="col-12">
                                    <label className="form-label">Tiêu đề *</label>
                                    <input
                                        className="form-control"
                                        value={form.title}
                                        required
                                        onChange={(event) =>
                                            updateField('title', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Địa chỉ bất động sản */}
                                <div className="col-12">
                                    <label className="form-label">Địa chỉ *</label>
                                    <input
                                        className="form-control"
                                        value={form.address}
                                        required
                                        onChange={(event) =>
                                            updateField('address', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Dự án liên kết */}
                                <div className="col-12">
                                    <label className="form-label">
                                        Dự án (không bắt buộc)
                                    </label>
                                    <SearchableSelect
                                        value={form.projectId}
                                        options={[
                                            {
                                                value: '',
                                                label: '-- Không chọn dự án --',
                                            },
                                            ...projects.map((item) => ({
                                                value: String(item.id),
                                                label:
                                                    item.name ||
                                                    `Dự án #${item.id}`,
                                            })),
                                        ]}
                                        onChange={onProjectChange}
                                        placeholder={
                                            projectsLoading
                                                ? 'Đang tải dự án...'
                                                : '-- Chọn dự án --'
                                        }
                                        searchPlaceholder="Tìm dự án..."
                                        disabled={saving || projectsLoading}
                                    />

                                    {!projectsLoading &&
                                        projects.length === 0 && (
                                            <div className="form-text">
                                                Tỉnh này chưa có dự án đã
                                                duyệt.
                                            </div>
                                        )}
                                </div>

                                {/* Chọn loại bất động sản */}
                                <div className="col-md-6">
                                    <label className="form-label">
                                        Loại bất động sản *
                                    </label>
                                    <SearchableSelect
                                        value={form.type}
                                        options={PROPERTY_TYPE_OPTIONS}
                                        onChange={(value) =>
                                            updateField('type', value)
                                        }
                                        placeholder="-- Chọn loại bất động sản --"
                                        searchPlaceholder="Tìm loại bất động sản..."
                                    />
                                </div>

                                {/* Chọn nhu cầu giao dịch */}
                                <div className="col-md-6">
                                    <label className="form-label">
                                        Nhu cầu giao dịch *
                                    </label>
                                    <SearchableSelect
                                        value={form.request}
                                        options={REQUEST_OPTIONS}
                                        onChange={(value) =>
                                            updateField('request', value)
                                        }
                                        placeholder="-- Chọn nhu cầu giao dịch --"
                                        searchPlaceholder="Tìm nhu cầu giao dịch..."
                                    />
                                </div>

                                {/* Giá bán */}
                                <div className="col-md-6">
                                    <label className="form-label">Giá bán</label>
                                    <PriceInput
                                        placeholder="Ví dụ: 1.000.000.000"
                                        value={form.price}
                                        onChange={(price) =>
                                            updateField('price', price)
                                        }
                                    />
                                </div>

                                {/* Giá thuê */}
                                <div className="col-md-6">
                                    <label className="form-label">Giá thuê</label>
                                    <PriceInput
                                        placeholder="Ví dụ: 10.000.000"
                                        value={form.priceRent}
                                        onChange={(priceRent) =>
                                            updateField('priceRent', priceRent)
                                        }
                                    />
                                </div>

                                {/* Diện tích */}
                                <div className="col-md-4">
                                    <label className="form-label">Diện tích (m²)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        className="form-control"
                                        value={form.acreage}
                                        onChange={(event) =>
                                            updateField('acreage', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Số phòng ngủ */}
                                <div className="col-md-4">
                                    <label className="form-label">Phòng ngủ</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="form-control"
                                        value={form.bedroom}
                                        onChange={(event) =>
                                            updateField('bedroom', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Số phòng tắm */}
                                <div className="col-md-4">
                                    <label className="form-label">Phòng tắm</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="form-control"
                                        value={form.bath}
                                        onChange={(event) =>
                                            updateField('bath', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Mô tả chi tiết */}
                                <div className="col-12">
                                    <label className="form-label">Mô tả</label>
                                    <textarea
                                        className="form-control"
                                        rows={4}
                                        value={form.description}
                                        onChange={(event) =>
                                            updateField('description', event.target.value)
                                        }
                                    />
                                </div>

                                {/* Quản lý ảnh cũ */}
                                <div className="col-12">
                                    <label className="form-label fw-semibold">
                                        Ảnh bất động sản
                                    </label>

                                    {existingImages.length > 0 ? (
                                        <div className="row g-3 mb-3">
                                            {existingImages.map((photo, index) => (
                                                <div
                                                    className="col-6 col-md-4 col-lg-3"
                                                    key={`${photo}-${index}`}
                                                >
                                                    <img
                                                        src={getPhotoUrls(photo)[0]}
                                                        alt={`Ảnh hiện tại ${index + 1}`}
                                                        className="img-fluid w-100"
                                                        style={{
                                                            height: 130,
                                                            objectFit: 'cover',
                                                            borderRadius: 8,
                                                        }}
                                                    />

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger w-100 mt-2"
                                                        disabled={saving}
                                                        onClick={() =>
                                                            onRemoveExistingImage(index)
                                                        }
                                                    >
                                                        <i
                                                            className="bi bi-trash me-1"
                                                            aria-hidden="true"
                                                        />
                                                        Bỏ ảnh này
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-secondary small">
                                            Chưa có ảnh cũ được chọn giữ lại.
                                        </p>
                                    )}

                                    {/* Cho phép chọn nhiều ảnh mới */}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="form-control"
                                        disabled={saving}
                                        onChange={onSelectImages}
                                    />

                                    <div className="form-text">
                                        Ảnh cũ được giữ lại trừ khi bạn bấm “Bỏ ảnh này”.
                                        Các ảnh mới sẽ được tải lên khi lưu thay đổi.
                                    </div>

                                    {/* Xem trước các file ảnh mới đã chọn */}
                                    {selectedImages.length > 0 && (
                                        <div className="mt-3">
                                            <p className="fw-semibold mb-2">
                                                Ảnh mới đã chọn: {selectedImages.length}
                                            </p>

                                            <div className="row g-3">
                                                {selectedImages.map((file, index) => (
                                                    <div
                                                        className="col-6 col-md-4 col-lg-3"
                                                        key={`${file.name}-${file.size}-${index}`}
                                                    >
                                                        <img
                                                            src={URL.createObjectURL(file)}
                                                            alt={`Ảnh mới ${index + 1}`}
                                                            className="img-fluid w-100"
                                                            style={{
                                                                height: 130,
                                                                objectFit: 'cover',
                                                                borderRadius: 8,
                                                            }}
                                                        />

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-secondary w-100 mt-2"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                onRemoveSelectedImage(index)
                                                            }
                                                        >
                                                            Bỏ ảnh mới
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Nút hủy và lưu được giữ cố định cuối modal */}
                        <div
                            className="modal-footer"
                            style={{
                                flex: '0 0 auto',
                                backgroundColor: '#fff',
                                borderTop: '1px solid #dee2e6',
                                zIndex: 2,
                            }}
                        >
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={saving}
                                onClick={onClose}
                            >
                                Hủy
                            </button>

                            <button
                                type="submit"
                                className="btn btn-success"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-check-lg me-2" />
                                        Lưu thay đổi
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default AdminRealEstateEditModal
