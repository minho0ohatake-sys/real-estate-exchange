import { useRef } from 'react'
import type {
    ChangeEvent,
    ClipboardEvent,
    FormEvent,
} from 'react'

interface DigitsInputProps {
    id?: string
    name?: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    className?: string
    disabled?: boolean
    required?: boolean
    ariaLabel?: string
}

/**
 * Ô nhập số cho phép người dùng tự gõ dấu chấm phân cách.
 *
 * Không tự thêm hoặc tự xóa dấu chấm, không di chuyển con trỏ,
 * nên gõ bình thường không bị nhảy số.
 */
export default function DigitsInput({
    id,
    name,
    value,
    onChange,
    placeholder,
    className = 'form-control',
    disabled = false,
    required = false,
    ariaLabel,
}: DigitsInputProps) {
    const inputRef = useRef<HTMLInputElement>(null)

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        // Giữ chữ số và dấu chấm do người dùng tự gõ.
        onChange(event.target.value.replace(/[^\d.]/g, ''))
    }

    // Một số bộ gõ/autofill chèn cả cụm số trong một lần.
    // Thay thế toàn bộ ô thay vì nối vào số cũ.
    function handleBeforeInput(event: FormEvent<HTMLInputElement>) {
        const data = (event.nativeEvent as InputEvent).data

        if (!data || data.length < 2) {
            return
        }

        const digits = data.replace(/[^\d.]/g, '')

        if (!digits.replace(/\./g, '')) {
            return
        }

        event.preventDefault()
        onChange(digits)

        window.requestAnimationFrame(() => {
            const element = inputRef.current

            if (element) {
                element.setSelectionRange(
                    digits.length,
                    digits.length,
                )
            }
        })
    }

    // Dán giá: thay thế toàn bộ ô, tránh nối vào số cũ.
    function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
        const digits = event.clipboardData
            .getData('text')
            .replace(/[^\d.]/g, '')

        if (!digits.replace(/\./g, '')) {
            return
        }

        event.preventDefault()
        onChange(digits)

        window.requestAnimationFrame(() => {
            const element = inputRef.current

            if (element) {
                element.setSelectionRange(
                    digits.length,
                    digits.length,
                )
            }
        })
    }

    return (
        <input
            ref={inputRef}
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={className}
            placeholder={placeholder}
            value={value}
            onChange={handleChange}
            onBeforeInput={handleBeforeInput}
            onPaste={handlePaste}
            disabled={disabled}
            required={required}
            aria-label={ariaLabel}
        />
    )
}
