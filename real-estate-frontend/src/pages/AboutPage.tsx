import { Link } from 'react-router-dom'

import './InfoPages.css'

const stats = [
    { value: '63', label: 'Tỉnh/thành phố có tin đăng' },
    { value: '100%', label: 'Tin đăng được kiểm duyệt' },
    { value: '24/7', label: 'Hỗ trợ người dùng trực tuyến' },
    { value: 'Miễn phí', label: 'Đăng tin và tìm kiếm' },
]

const values = [
    {
        icon: 'bi-bullseye',
        title: 'Sứ mệnh',
        description:
            'Giúp việc tìm mua, thuê và đăng bán bất động sản trở nên đơn giản, minh bạch và nhanh chóng hơn.',
    },
    {
        icon: 'bi-eye',
        title: 'Tầm nhìn',
        description:
            'Trở thành nền tảng kết nối bất động sản đáng tin cậy, nơi mọi người đều có thể tiếp cận thông tin nhà đất chính xác.',
    },
    {
        icon: 'bi-shield-check',
        title: 'Giá trị cốt lõi',
        description:
            'Minh bạch thông tin, tôn trọng người dùng, kiểm duyệt chặt chẽ và không ngừng cải thiện trải nghiệm.',
    },
]

const features = [
    {
        icon: 'bi-patch-check',
        title: 'Tin đăng được kiểm duyệt',
        description:
            'Mỗi tin đăng đều được đội ngũ quản trị kiểm tra trước khi hiển thị công khai.',
    },
    {
        icon: 'bi-search',
        title: 'Tìm kiếm thông minh',
        description:
            'Lọc theo loại bất động sản, nhu cầu, tỉnh/thành, khoảng giá và diện tích.',
    },
    {
        icon: 'bi-chat-dots',
        title: 'Kết nối nhanh chóng',
        description:
            'Người mua và người bán có thể liên hệ trực tiếp, lưu tin quan tâm và ghi chú nhu cầu.',
    },
    {
        icon: 'bi-shield-lock',
        title: 'Bảo mật tài khoản',
        description:
            'Đăng nhập bằng JWT, phân quyền rõ ràng giữa người dùng và quản trị viên.',
    },
]

const steps = [
    {
        title: 'Đăng tin',
        description:
            'Người dùng tạo tin đăng với hình ảnh, giá, diện tích và địa chỉ chi tiết.',
    },
    {
        title: 'Kiểm duyệt',
        description:
            'Quản trị viên kiểm tra thông tin và duyệt hoặc từ chối kèm lý do cụ thể.',
    },
    {
        title: 'Kết nối',
        description:
            'Tin đã duyệt hiển thị công khai để người mua, người thuê tìm thấy.',
    },
    {
        title: 'Giao dịch',
        description:
            'Hai bên liên hệ trực tiếp, trao đổi thông tin và tiến tới giao dịch.',
    },
]

function AboutPage() {
    return (
        <main>
            {/* Hero */}
            <section className="info-hero">
                <div className="container py-lg-4">
                    <span className="info-hero-badge mb-3">
                        <i className="bi bi-buildings" aria-hidden="true" />
                        Về Real Estate Exchange
                    </span>

                    <h1 className="display-5 mb-3">
                        Kết nối người mua, người thuê và người bán
                        bất động sản
                    </h1>

                    <p className="lead mb-4">
                        Chúng tôi xây dựng một nền tảng thông tin bất động sản
                        rõ ràng, dễ sử dụng và đáng tin cậy, giúp mọi người
                        tìm được nơi phù hợp với nhu cầu của mình.
                    </p>

                    <div className="d-flex flex-wrap gap-2">
                        <Link
                            to="/properties"
                            className="btn btn-light btn-lg text-primary fw-semibold"
                        >
                            Khám phá bất động sản
                        </Link>

                        <Link
                            to="/contact"
                            className="btn btn-outline-light btn-lg"
                        >
                            Liên hệ với chúng tôi
                        </Link>
                    </div>
                </div>
            </section>

            {/* Số liệu nổi bật */}
            <section className="container py-5">
                <div className="row g-3 g-lg-4">
                    {stats.map((stat) => (
                        <div className="col-6 col-lg-3" key={stat.label}>
                            <div className="info-stat-card">
                                <div className="info-stat-value">
                                    {stat.value}
                                </div>
                                <div className="info-stat-label">
                                    {stat.label}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Câu chuyện */}
            <section className="container pb-5">
                <div className="row align-items-center g-4 g-lg-5">
                    <div className="col-lg-7">
                        <span className="badge text-bg-primary mb-3">
                            Câu chuyện của chúng tôi
                        </span>

                        <h2 className="h1 fw-bold mb-3">
                            Một nền tảng, nhiều nhu cầu
                        </h2>

                        <p className="text-secondary mb-3">
                            Real Estate Exchange ra đời với mong muốn giải quyết
                            khó khăn khi tìm kiếm thông tin nhà đất: tin đăng
                            phân tán, thiếu kiểm chứng và khó so sánh.
                        </p>

                        <p className="text-secondary mb-3">
                            Chúng tôi tập trung vào ba điều: thông tin rõ ràng,
                            trải nghiệm đơn giản và kết nối nhanh. Người đăng
                            tin có thể quản lý bài đăng, theo dõi trạng thái
                            duyệt và nhận thông báo ngay khi tin được xử lý.
                        </p>

                        <p className="text-secondary mb-4">
                            Với người tìm nhà, nền tảng cung cấp bộ lọc linh
                            hoạt, thông tin liên hệ của người đăng và giỏ hàng
                            để lưu lại những bất động sản đang quan tâm.
                        </p>

                        <div className="d-flex flex-wrap gap-2">
                            <Link
                                to="/properties"
                                className="btn btn-primary"
                            >
                                Xem tin đăng
                            </Link>

                            <Link
                                to="/register"
                                className="btn btn-outline-primary"
                            >
                                Tạo tài khoản
                            </Link>
                        </div>
                    </div>

                    <div className="col-lg-5">
                        <div className="card border-0 shadow-sm rounded-4">
                            <div className="card-body p-4 p-lg-5">
                                <h3 className="h5 fw-bold mb-3">
                                    Chúng tôi mang lại gì?
                                </h3>

                                <ul className="list-unstyled mb-0">
                                    {[
                                        'Tin đăng có kiểm duyệt trước khi công khai',
                                        'Tìm kiếm theo nhiều tiêu chí',
                                        'Quản lý tin đăng và thùng rác cá nhân',
                                        'Thông báo khi tin được duyệt hoặc bị từ chối',
                                        'Ghi chú quan tâm và liên hệ người đăng',
                                    ].map((item) => (
                                        <li
                                            className="d-flex gap-2 mb-3"
                                            key={item}
                                        >
                                            <i
                                                className="bi bi-check-circle-fill text-success mt-1"
                                                aria-hidden="true"
                                            />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Sứ mệnh - Tầm nhìn - Giá trị */}
            <section className="bg-light py-5">
                <div className="container">
                    <div className="text-center mb-4">
                        <h2 className="fw-bold">Điều chúng tôi theo đuổi</h2>
                        <p className="text-secondary mb-0">
                            Ba nền tảng định hướng mọi hoạt động của nền tảng.
                        </p>
                    </div>

                    <div className="row g-4">
                        {values.map((value) => (
                            <div className="col-md-4" key={value.title}>
                                <div className="info-value-card card">
                                    <div className="card-body p-4">
                                        <div className="info-icon-box mb-3">
                                            <i
                                                className={`bi ${value.icon}`}
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <h3 className="h5 fw-bold">
                                            {value.title}
                                        </h3>

                                        <p className="text-secondary mb-0">
                                            {value.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Vì sao chọn chúng tôi */}
            <section className="container py-5">
                <div className="text-center mb-4">
                    <h2 className="fw-bold">Vì sao chọn chúng tôi?</h2>
                    <p className="text-secondary mb-0">
                        Những tính năng giúp việc tìm và đăng tin dễ dàng hơn.
                    </p>
                </div>

                <div className="row g-4">
                    {features.map((feature) => (
                        <div className="col-md-6 col-lg-3" key={feature.title}>
                            <div className="info-value-card card">
                                <div className="card-body p-4">
                                    <div className="info-icon-box mb-3">
                                        <i
                                            className={`bi ${feature.icon}`}
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <h3 className="h6 fw-bold">
                                        {feature.title}
                                    </h3>

                                    <p className="text-secondary small mb-0">
                                        {feature.description}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Quy trình */}
            <section className="bg-light py-5">
                <div className="container">
                    <div className="text-center mb-4">
                        <h2 className="fw-bold">Quy trình hoạt động</h2>
                        <p className="text-secondary mb-0">
                            Từ lúc đăng tin đến khi kết nối giao dịch.
                        </p>
                    </div>

                    <div className="row g-4">
                        {steps.map((step, index) => (
                            <div className="col-md-6 col-lg-3" key={step.title}>
                                <div className="card border-0 shadow-sm h-100 rounded-4">
                                    <div className="card-body p-4">
                                        <div className="info-step-number mb-3">
                                            {index + 1}
                                        </div>

                                        <h3 className="h6 fw-bold">
                                            {step.title}
                                        </h3>

                                        <p className="text-secondary small mb-0">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="info-cta">
                <div className="container text-center">
                    <h2 className="fw-bold mb-2">
                        Bạn đã sẵn sàng tìm nơi phù hợp?
                    </h2>

                    <p className="text-white-50 mb-4">
                        Khám phá hàng nghìn tin đăng hoặc liên hệ để được hỗ trợ.
                    </p>

                    <div className="d-flex flex-wrap justify-content-center gap-2">
                        <Link
                            to="/properties"
                            className="btn btn-light text-primary fw-semibold px-4"
                        >
                            Xem bất động sản
                        </Link>

                        <Link
                            to="/contact"
                            className="btn btn-outline-light px-4"
                        >
                            Liên hệ
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    )
}

export default AboutPage
