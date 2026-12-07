import { Outlet } from 'react-router-dom'

import Header from './Header'
import Footer from './Footer'

/**
 * Layout chung cho các trang người dùng.
 *
 * Cấu trúc:
 * - Header cố định phía trên.
 * - Nội dung route con thông qua Outlet.
 * - Footer nằm dưới cùng.
 *
 * Dùng flex column + min-vh-100 để footer luôn ở cuối trang
 * kể cả khi nội dung ngắn.
 */
function MainLayout() {
    return (
        <div className="d-flex flex-column min-vh-100">
            <Header />

            <div className="flex-grow-1">
                <Outlet />
            </div>

            <Footer />
        </div>
    )
}

export default MainLayout
