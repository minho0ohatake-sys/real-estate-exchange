import { API_ORIGIN } from '../config/api'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { getApiErrorMessage } from '../utils/apiError'
import './InfoPages.css'

const API_BASE_URL = API_ORIGIN

const SUBJECTS = [
    'Tư vấn mua bất động sản',
    'Tư vấn thuê bất động sản',
    'Hỗ trợ đăng tin',
    'Hỗ trợ tài khoản',
    'Góp ý / Báo lỗi',
    'Nội dung khác',
]

const CONTACT_INFO = [
    {
        icon: 'bi-geo-alt',
        title: 'Địa chỉ văn phòng',
        content:
            'Tòa nhà 496/1, Bùi Thị Điệt, Cu Chi, TP. Hồ Chí Minh',
    },
    {
        icon: 'bi-telephone',
        title: 'Hotline',
        content: '1900 1234',
        href: 'tel:19001234',
    },
    {
        icon: 'bi-envelope',
        title: 'Email',
        content: 'minho0orin@gmail.com',
        href: 'mailto:minho0orin@gmail.com',
    },
    {
        icon: 'bi-clock',
        title: 'Giờ làm việc',
        content: 'Thứ 2 – Thứ 7: 08:00 – 18:00',
    },
]

const FAQS = [
    {
        question: 'Tôi cần làm gì để đăng tin bất động sản?',
        answer:
            'Bạn cần đăng nhập, vào mục “Đăng tin ngay”, điền thông tin bất động sản, tải ảnh và gửi tin. Tin sẽ ở trạng thái chờ duyệt cho đến khi quản trị viên kiểm tra.',
    },
    {
        question: 'Vì sao tin đăng của tôi chưa hiển thị công khai?',
        answer:
            'Tin mới hoặc tin vừa chỉnh sửa sẽ ở trạng thái chờ duyệt. Khi quản trị viên duyệt, tin sẽ hiển thị công khai và bạn nhận thông báo trên chuông.',
    },
    {
        question: 'Tin bị từ chối thì có đăng lại được không?',
        answer:
            'Có. Bạn mở tin trong mục “Bài đăng của tôi”, xem lý do từ chối, chỉnh sửa thông tin và gửi duyệt lại.',
    },
    {
        question: 'Tôi muốn lưu lại bất động sản đang quan tâm thì làm thế nào?',
        answer:
            'Bạn thêm bất động sản vào giỏ hàng, nhập “Ghi chú quan tâm” và bấm lưu. Ghi chú sẽ được gửi đến quản trị viên để hỗ trợ bạn tốt hơn.',
    },
]

const EMPTY_FORM = {
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
}

function ContactPage() {
    const [form, setForm] = useState({ ...EMPTY_FORM })
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [submitting, setSubmitting] = useState(false)

    function updateField(field: keyof typeof EMPTY_FORM, value: string) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
        setError('')
        setSuccess('')
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!form.fullName.trim()) {
            setError('Vui lòng nhập họ và tên.')
            return
        }

        if (!form.email.trim()) {
            setError('Vui lòng nhập email liên hệ.')
            return
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError('Email không đúng định dạng.')
            return
        }

        if (!form.subject) {
            setError('Vui lòng chọn chủ đề liên hệ.')
            return
        }

        if (!form.message.trim()) {
            setError('Vui lòng nhập nội dung cần liên hệ.')
            return
        }

        try {
            setSubmitting(true)
            setError('')
            setSuccess('')

            const response = await fetch(`${API_BASE_URL}/api/contact`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim() || null,
                    subject: form.subject,
                    message: form.message.trim(),
                }),
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể gửi liên hệ.',
                    ),
                )
            }

            setSuccess(
                'Cảm ơn bạn đã liên hệ. Bộ phận hỗ trợ sẽ phản hồi qua email hoặc số điện thoại trong thời gian sớm nhất.',
            )
            setForm({ ...EMPTY_FORM })
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể gửi liên hệ.',
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <main>
            {/* Hero */}
            <section className="info-hero">
                <div className="container py-lg-3">
                    <span className="info-hero-badge mb-3">
                        <i className="bi bi-chat-dots" aria-hidden="true" />
                        Liên hệ
                    </span>

                    <h1 className="display-5 mb-3">
                        Chúng tôi luôn sẵn sàng hỗ trợ bạn
                    </h1>

                    <p className="lead mb-0">
                        Gửi câu hỏi, góp ý hoặc yêu cầu hỗ trợ. Đội ngũ
                        Real Estate Exchange sẽ phản hồi trong thời gian sớm nhất.
                    </p>
                </div>
            </section>

            {/* Thông tin liên hệ */}
            <section className="container py-5">
                <div className="row g-4">
                    {CONTACT_INFO.map((item) => (
                        <div className="col-sm-6 col-lg-3" key={item.title}>
                            <div className="contact-info-card">
                                <div className="info-icon-box mb-3">
                                    <i
                                        className={`bi ${item.icon}`}
                                        aria-hidden="true"
                                    />
                                </div>

                                <h2 className="h6 fw-bold">
                                    {item.title}
                                </h2>

                                <p className="text-secondary small mb-0">
                                    {item.href ? (
                                        <a href={item.href}>
                                            {item.content}
                                        </a>
                                    ) : (
                                        item.content
                                    )}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Form + bản đồ */}
            <section className="container pb-5">
                <div className="row g-4 g-lg-5">
                    <div className="col-lg-7">
                        <div className="contact-form-card card">
                            <div className="card-body p-4 p-lg-5">
                                <h2 className="h4 fw-bold mb-1">
                                    Gửi tin nhắn cho chúng tôi
                                </h2>

                                <p className="text-secondary mb-4">
                                    Điền thông tin bên dưới, chúng tôi sẽ
                                    liên hệ lại với bạn.
                                </p>

                                {error && (
                                    <div
                                        className="alert alert-danger"
                                        role="alert"
                                    >
                                        {error}
                                    </div>
                                )}

                                {success && (
                                    <div
                                        className="alert alert-success"
                                        role="status"
                                    >
                                        {success}
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} noValidate>
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label
                                                htmlFor="contact-full-name"
                                                className="form-label fw-semibold"
                                            >
                                                Họ và tên{' '}
                                                <span className="text-danger">
                                                    *
                                                </span>
                                            </label>

                                            <input
                                                id="contact-full-name"
                                                type="text"
                                                className="form-control"
                                                value={form.fullName}
                                                onChange={(event) =>
                                                    updateField(
                                                        'fullName',
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={100}
                                                placeholder="Nguyễn Văn A"
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label
                                                htmlFor="contact-email"
                                                className="form-label fw-semibold"
                                            >
                                                Email{' '}
                                                <span className="text-danger">
                                                    *
                                                </span>
                                            </label>

                                            <input
                                                id="contact-email"
                                                type="email"
                                                className="form-control"
                                                value={form.email}
                                                onChange={(event) =>
                                                    updateField(
                                                        'email',
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={200}
                                                placeholder="email@example.com"
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label
                                                htmlFor="contact-phone"
                                                className="form-label fw-semibold"
                                            >
                                                Số điện thoại
                                            </label>

                                            <input
                                                id="contact-phone"
                                                type="tel"
                                                className="form-control"
                                                value={form.phone}
                                                onChange={(event) =>
                                                    updateField(
                                                        'phone',
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={20}
                                                placeholder="0901 234 567"
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label
                                                htmlFor="contact-subject"
                                                className="form-label fw-semibold"
                                            >
                                                Chủ đề{' '}
                                                <span className="text-danger">
                                                    *
                                                </span>
                                            </label>

                                            <select
                                                id="contact-subject"
                                                className="form-select"
                                                value={form.subject}
                                                onChange={(event) =>
                                                    updateField(
                                                        'subject',
                                                        event.target.value,
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    -- Chọn chủ đề --
                                                </option>

                                                {SUBJECTS.map((subject) => (
                                                    <option
                                                        key={subject}
                                                        value={subject}
                                                    >
                                                        {subject}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-12">
                                            <label
                                                htmlFor="contact-message"
                                                className="form-label fw-semibold"
                                            >
                                                Nội dung{' '}
                                                <span className="text-danger">
                                                    *
                                                </span>
                                            </label>

                                            <textarea
                                                id="contact-message"
                                                className="form-control"
                                                rows={5}
                                                value={form.message}
                                                onChange={(event) =>
                                                    updateField(
                                                        'message',
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={2000}
                                                placeholder="Nhập nội dung cần liên hệ..."
                                                required
                                            />

                                            <div className="form-text">
                                                Tối đa 2000 ký tự.
                                            </div>
                                        </div>

                                        <div className="col-12">
                                            <button
                                                type="submit"
                                                className="btn btn-primary px-4"
                                                disabled={submitting}
                                            >
                                                {submitting ? (
                                                    <span
                                                        className="spinner-border spinner-border-sm me-2"
                                                        aria-hidden="true"
                                                    />
                                                ) : (
                                                    <i
                                                        className="bi bi-send me-2"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                {submitting
                                                    ? 'Đang gửi...'
                                                    : 'Gửi liên hệ'}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>

                    <div className="col-lg-5">
                        <div className="contact-map-card mb-4">
                            <div>
                                <span className="contact-map-pin mb-3">
                                    <i
                                        className="bi bi-geo-alt-fill"
                                        aria-hidden="true"
                                    />
                                </span>

                                <h2 className="h5 fw-bold">
                                    Văn phòng Real Estate Exchange
                                </h2>

                                <p className="text-secondary mb-0">
                                    Tòa nhà 496/1, Bùi Thị Điệt, Cu Chi, TP. Hồ Chí Minh
                                </p>
                            </div>

                            <a
                                href="https://www.google.com/maps/place/496+B%C3%B9i+Th%E1%BB%8B+%C4%90i%E1%BB%87t,+Nhu%E1%BA%ADn+%C4%90%E1%BB%A9c,+H%E1%BB%93+Ch%C3%AD+Minh,+Vi%E1%BB%87t+Nam"
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline-primary mt-4 align-self-start"
                            >
                                <i
                                    className="bi bi-map me-2"
                                    aria-hidden="true"
                                />
                                Mở bản đồ
                            </a>
                        </div>

                        <div className="card border-0 bg-light rounded-4">
                            <div className="card-body p-4">
                                <h2 className="h6 fw-bold mb-3">
                                    Kênh hỗ trợ khác
                                </h2>

                                <ul className="list-unstyled mb-0">
                                    <li className="d-flex gap-2 mb-2">
                                        <i
                                            className="bi bi-clock-history text-primary"
                                            aria-hidden="true"
                                        />
                                        <span className="text-secondary small">
                                            Phản hồi trong vòng 24 giờ làm việc.
                                        </span>
                                    </li>

                                    <li className="d-flex gap-2 mb-2">
                                        <i
                                            className="bi bi-shield-check text-primary"
                                            aria-hidden="true"
                                        />
                                        <span className="text-secondary small">
                                            Thông tin liên hệ được bảo mật.
                                        </span>
                                    </li>

                                    <li className="d-flex gap-2">
                                        <i
                                            className="bi bi-headset text-primary"
                                            aria-hidden="true"
                                        />
                                        <span className="text-secondary small">
                                            Hỗ trợ trực tuyến qua hotline.
                                        </span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Câu hỏi thường gặp */}
            <section className="bg-light py-5">
                <div className="container">
                    <div className="row justify-content-center">
                        <div className="col-lg-9">
                            <div className="text-center mb-4">
                                <h2 className="fw-bold">
                                    Câu hỏi thường gặp
                                </h2>
                                <p className="text-secondary mb-0">
                                    Một số thắc mắc phổ biến khi sử dụng nền tảng.
                                </p>
                            </div>

                            <div className="contact-faq">
                                {FAQS.map((faq) => (
                                    <details key={faq.question}>
                                        <summary>
                                            <span>{faq.question}</span>
                                            <i
                                                className="bi bi-chevron-down"
                                                aria-hidden="true"
                                            />
                                        </summary>

                                        <div className="contact-faq-answer">
                                            {faq.answer}
                                        </div>
                                    </details>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="info-cta">
                <div className="container text-center">
                    <h2 className="fw-bold mb-2">
                        Bạn cần tìm bất động sản?
                    </h2>

                    <p className="text-white-50 mb-4">
                        Khám phá danh sách tin đăng đã được kiểm duyệt.
                    </p>

                    <Link
                        to="/properties"
                        className="btn btn-light text-primary fw-semibold px-4"
                    >
                        Xem bất động sản
                    </Link>
                </div>
            </section>
        </main>
    )
}

export default ContactPage
