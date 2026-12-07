import DigitsInput from './DigitsInput'
import { formatIntegerInput } from '../utils/numberInput'

interface PriceInputProps {
    id?: string
    name?: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    className?: string
    disabled?: boolean
    required?: boolean
    ariaLabel?: string
    /** Hiển thị gợi ý khi ô trống. Mặc định bật. */
    showEmptyHint?: boolean
}

/**
 * Ô nhập giá: nhận số thô (có thể tự gõ dấu chấm) và hiển thị
 * dòng xem trước có dấu chấm phân cách bên dưới cho dễ đọc.
 */
export default function PriceInput({
    value,
    showEmptyHint = true,
    ...rest
}: PriceInputProps) {
    const hasDigits = value.replace(/\D/g, '').length > 0

    return (
        <>
            <DigitsInput value={value} {...rest} />

            {hasDigits ? (
                <div className="form-text">
                    Xem trước:{' '}
                    <strong>{formatIntegerInput(value)} VNĐ</strong>
                </div>
            ) : (
                showEmptyHint && (
                    <div className="form-text">
                        Chỉ nhập số. Dấu chấm dùng để phân cách hàng nghìn.
                    </div>
                )
            )}
        </>
    )
}
