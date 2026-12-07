
import type { MouseEvent } from 'react'

// Danh sách ảnh và trạng thái đóng modal được truyền từ component cha.
interface AdminRealEstatePhotosModalProps {
    photos: string[]
    onClose: () => void
}

/**
 * Modal hiển thị toàn bộ ảnh của một bất động sản.
 * Component cha chịu trách nhiệm chọn ảnh và điều khiển việc mở/đóng modal.
 */
function AdminRealEstatePhotosModal({
    photos,
    onClose,
}: AdminRealEstatePhotosModalProps) {
    // Ngăn sự kiện nhấn bên trong modal lan ra lớp nền bên ngoài.
    function handleContentClick(event: MouseEvent<HTMLDivElement>) {
        event.stopPropagation()
    }

    return (
        <div
            className="modal d-block"
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={onClose}
        >
            <div
                className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable"
                role="document"
                onClick={handleContentClick}
            >
                <div className="modal-content">
                    {/* Tiêu đề modal và nút đóng */}
                    <div className="modal-header">
                        <h5 className="modal-title">
                            <i
                                className="bi bi-images me-2"
                                aria-hidden="true"
                            />
                            Danh sách ảnh ({photos.length})
                        </h5>

                        <button
                            type="button"
                            className="btn-close"
                            aria-label="Đóng"
                            onClick={onClose}
                        />
                    </div>

                    {/* Hiển thị ảnh theo dạng lưới, hỗ trợ cuộn khi có nhiều ảnh */}
                    <div
                        className="modal-body"
                        style={{
                            flex: '1 1 auto',
                            minHeight: 0,
                            overflowY: 'auto',
                            overscrollBehavior: 'contain',
                        }}
                    >
                        <div className="row g-3">
                            {photos.map((photo, index) => (
                                <div
                                    className="col-6 col-md-4 col-lg-3"
                                    key={`${photo}-${index}`}
                                >
                                    {/* Nhấn ảnh để mở ảnh kích thước đầy đủ ở tab mới */}
                                    <a
                                        href={photo}
                                        target="_blank"
                                        rel="noreferrer"
                                        title="Mở ảnh kích thước đầy đủ"
                                    >
                                        <img
                                            src={photo}
                                            alt={`Ảnh bất động sản ${index + 1}`}
                                            className="img-fluid w-100"
                                            style={{
                                                height: 180,
                                                objectFit: 'cover',
                                                borderRadius: 8,
                                            }}
                                        />
                                    </a>

                                    <div className="text-center small text-secondary mt-1">
                                        Ảnh {index + 1}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Nút đóng ở cuối modal */}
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

export default AdminRealEstatePhotosModal
