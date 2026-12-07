import { useId } from 'react'

import AdminModal from '../common/AdminModal'
import type { CustomerFormValues } from './customerForm'

interface CustomerFormModalProps {
    /** Chế độ thêm mới hoặc chỉnh sửa. */
    mode: 'create' | 'edit'
    /** Giá trị hiện tại của form. */
    values: CustomerFormValues
    /** Cập nhật form khi người dùng nhập. */
    onChange: (values: CustomerFormValues) => void
    /** Lỗi validate hoặc lỗi API. */
    error: string
    /** Đang gửi dữ liệu lên backend. */
    saving: boolean
    /** Đóng modal. */
    onClose: () => void
    /** Gửi form. */
    onSubmit: () => void
}

/**
 * Modal thêm/sửa khách hàng.
 *
 * Form được đặt trong AdminModal. Nút "Lưu" ở footer liên kết với form
 * thông qua thuộc tính `form` để có thể submit dù nằm ngoài thẻ form.
 */
export default function CustomerFormModal({
    mode,
    values,
    onChange,
    error,
    saving,
    onClose,
    onSubmit,
}: CustomerFormModalProps) {
    const formId = useId()

    /**
     * Cập nhật một trường mà vẫn giữ nguyên các trường còn lại.
     */
    function updateField<K extends keyof CustomerFormValues>(
        field: K,
        value: CustomerFormValues[K],
    ) {
        onChange({
            ...values,
            [field]: value,
        })
    }

    return (
        <AdminModal
            title={mode === 'create' ? 'Thêm khách hàng' : 'Sửa khách hàng'}
            onClose={onClose}
            closeDisabled={saving}
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={onClose}
                        disabled={saving}
                    >
                        Hủy
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        className="btn btn-success"
                        disabled={saving}
                    >
                        {saving && (
                            <span
                                className="spinner-border spinner-border-sm me-2"
                                aria-hidden="true"
                            />
                        )}
                        {mode === 'create' ? 'Thêm khách hàng' : 'Lưu thay đổi'}
                    </button>
                </>
            }
        >
            <form
                id={formId}
                onSubmit={(event) => {
                    event.preventDefault()
                    onSubmit()
                }}
            >
                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="row g-3">
                    <div className="col-12 col-md-6">
                        <label
                            htmlFor="customer-contact-name"
                            className="form-label fw-semibold"
                        >
                            Tên khách hàng
                            <span className="text-danger ms-1">*</span>
                        </label>

                        <input
                            id="customer-contact-name"
                            type="text"
                            className="form-control"
                            value={values.contactName}
                            onChange={(event) =>
                                updateField(
                                    'contactName',
                                    event.target.value,
                                )
                            }
                            maxLength={255}
                            required
                            disabled={saving}
                            placeholder="Ví dụ: Nguyễn Văn An"
                        />
                    </div>

                    <div className="col-12 col-md-6">
                        <label
                            htmlFor="customer-contact-title"
                            className="form-label fw-semibold"
                        >
                            Chức danh
                        </label>

                        <input
                            id="customer-contact-title"
                            type="text"
                            className="form-control"
                            value={values.contactTitle}
                            onChange={(event) =>
                                updateField(
                                    'contactTitle',
                                    event.target.value,
                                )
                            }
                            maxLength={30}
                            disabled={saving}
                            placeholder="Ví dụ: Chủ nhà"
                        />
                    </div>

                    <div className="col-12 col-md-6">
                        <label
                            htmlFor="customer-mobile"
                            className="form-label fw-semibold"
                        >
                            Số điện thoại
                        </label>

                        <input
                            id="customer-mobile"
                            type="tel"
                            className="form-control"
                            value={values.mobile}
                            onChange={(event) =>
                                updateField('mobile', event.target.value)
                            }
                            maxLength={80}
                            disabled={saving}
                            placeholder="Ví dụ: 0901234567"
                        />
                    </div>

                    <div className="col-12 col-md-6">
                        <label
                            htmlFor="customer-email"
                            className="form-label fw-semibold"
                        >
                            Email
                        </label>

                        <input
                            id="customer-email"
                            type="email"
                            className="form-control"
                            value={values.email}
                            onChange={(event) =>
                                updateField('email', event.target.value)
                            }
                            maxLength={24}
                            disabled={saving}
                            placeholder="Ví dụ: an@example.com"
                        />

                        <div className="form-text">
                            Tối đa 24 ký tự theo cấu trúc bảng hiện tại.
                        </div>
                    </div>

                    <div className="col-12">
                        <label
                            htmlFor="customer-address"
                            className="form-label fw-semibold"
                        >
                            Địa chỉ
                        </label>

                        <input
                            id="customer-address"
                            type="text"
                            className="form-control"
                            value={values.address}
                            onChange={(event) =>
                                updateField('address', event.target.value)
                            }
                            maxLength={200}
                            disabled={saving}
                            placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
                        />
                    </div>

                    <div className="col-12">
                        <label
                            htmlFor="customer-note"
                            className="form-label fw-semibold"
                        >
                            Ghi chú
                        </label>

                        <textarea
                            id="customer-note"
                            className="form-control"
                            rows={3}
                            value={values.note}
                            onChange={(event) =>
                                updateField('note', event.target.value)
                            }
                            maxLength={5000}
                            disabled={saving}
                            placeholder="Thông tin thêm về khách hàng..."
                        />
                    </div>
                </div>
            </form>
        </AdminModal>
    )
}
