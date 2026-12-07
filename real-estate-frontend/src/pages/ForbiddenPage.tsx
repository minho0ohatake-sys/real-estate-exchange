import { Link } from 'react-router-dom'

/**
 * Trang hiển thị khi người dùng đã đăng nhập nhưng không đủ quyền.
 * Ví dụ: tài khoản USER cố truy cập /admin.
 */
export default function ForbiddenPage() {
    return (
        <main className="container py-5">
            <div className="row justify-content-center">
                <div className="col-12 col-md-8 col-lg-6">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4 p-md-5 text-center">
                            <div
                                className="display-4 mb-3"
                                aria-hidden="true"
                            >
                                🔒
                            </div>

                            <h1 className="h3 fw-bold mb-3">
                                Không có quyền truy cập
                            </h1>

                            <p className="text-secondary mb-4">
                                Tài khoản của bạn không được phép truy cập
                                khu vực quản trị. Vui lòng quay về trang chủ
                                hoặc đăng nhập bằng tài khoản quản trị viên.
                            </p>

                            <div className="d-flex flex-wrap justify-content-center gap-2">
                                <Link to="/" className="btn btn-primary">
                                    Về trang chủ
                                </Link>

                                <Link
                                    to="/login"
                                    className="btn btn-outline-secondary"
                                >
                                    Đăng nhập tài khoản khác
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    )
}
