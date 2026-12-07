
import { Link } from 'react-router-dom'

function Footer() {
    return (
        <footer className="bg-dark text-white py-4 mt-auto">
            <div className="container">
                <div className="row g-4">
                    {/* Giới thiệu ngắn về nền tảng. */}
                    <div className="col-md-6">
                        <h2 className="h5 fw-bold">
                            Real Estate Exchange
                        </h2>

                        <p className="text-white-50 mb-0">
                            Nền tảng tìm kiếm và giao dịch bất động sản.
                            Giúp người dùng tiếp cận thông tin nhà đất,
                            căn hộ và các dự án bất động sản.
                        </p>
                    </div>

                    {/* Liên kết nhanh tới các trang chính. */}
                    <div className="col-md-3">
                        <h3 className="h6 fw-bold">Liên kết</h3>

                        <ul className="list-unstyled mb-0">
                            <li className="mb-2">
                                <Link to="/" className="text-white-50 text-decoration-none">
                                    Trang chủ
                                </Link>
                            </li>

                            <li className="mb-2">
                                <Link
                                    to="/properties"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Bất động sản
                                </Link>
                            </li>

                            <li className="mb-2">
                                <Link
                                    to="/about"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Giới thiệu
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/contact"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Liên hệ
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Thông tin công nghệ / dự án. */}
                    <div className="col-md-3">
                        <h3 className="h6 fw-bold">Thông tin</h3>

                        <p className="text-white-50 small mb-0">
                            Dự án Real Estate Exchange
                            <br />
                            React + TypeScript
                            <br />
                            Spring Boot + MySQL
                        </p>
                    </div>
                </div>

                <hr className="border-secondary my-4" />

                <p className="text-center text-white-50 small mb-0">
                    © {new Date().getFullYear()} Real Estate Exchange.
                    Bảo lưu mọi quyền.
                </p>
            </div>
        </footer>
    )
}

export default Footer
