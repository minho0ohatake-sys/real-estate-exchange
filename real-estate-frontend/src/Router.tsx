import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import App from './App'
import RealEstatePage from './pages/RealEstatePage'
import RealEstateDetailPage from './pages/RealEstateDetailPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import ProjectListPage from './pages/ProjectListPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import EditRealEstatePage from './pages/EditRealEstatePage'
import CreateRealEstatePage from './pages/CreateRealEstatePage'
import CartPage from './pages/CartPage'
import MyListingsPage from './pages/MyListingsPage'
import TrashPage from './pages/TrashPage'
import ForbiddenPage from './pages/ForbiddenPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import AccountLayout from './account/AccountLayout'
import AccountProfilePage from './account/AccountProfilePage'
import AccountSecurityPage from './account/AccountSecurityPage'
import AccountWalletPage from './account/AccountWalletPage'
import AccountWalletVnpayResultPage from './account/AccountWalletVnpayResultPage'
import AccountVipPage from './account/AccountVipPage'
import AccountProjectsPage from './account/AccountProjectsPage'
import MainLayout from './components/MainLayout'
import RequireAuth from './components/RequireAuth'
import RequireAdmin from './components/RequireAdmin'

import AdminPage from './admin/pages/AdminPage'
import AdminLayout from './admin/components/AdminLayout'
import AdminRealEstatesPage from './admin/pages/AdminRealEstatesPage'
import AdminApprovalsPage from './admin/pages/AdminApprovalsPage'
import AdminTrashPage from './admin/pages/AdminTrashPage'
import AdminProjectsPage from './admin/pages/AdminProjectsPage'
import AdminCustomersPage from './admin/pages/AdminCustomersPage'
import AdminContactMessagesPage from './admin/pages/AdminContactMessagesPage'
import AdminEmployeesPage from './admin/pages/AdminEmployeesPage'
import AdminMasterLayoutsPage from './admin/pages/AdminMasterLayoutsPage'
import AdminGeographyPage from './admin/pages/AdminGeographyPage'
import AdminVipPackagesPage from './admin/pages/AdminVipPackagesPage'
import AdminWalletsPage from './admin/pages/AdminWalletsPage'
import AdminWalletTransactionsPage from './admin/pages/AdminWalletTransactionsPage'
import AdminVipSubscriptionsPage from './admin/pages/AdminVipSubscriptionsPage'
import AdminEntityPage from './admin/components/common/AdminEntityPage'
import {
    addressMapConfig,
    contractorConfig,
    designUnitConfig,
    investorConfig,
    locationConfig,
    regionLinkConfig,
    utilityConfig,
} from './admin/config/catalogEntities'

function Router() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Các trang dành cho người dùng */}
                <Route element={<MainLayout />}>
                    {/* --- Trang công khai, không cần đăng nhập --- */}
                    <Route path="/" element={<App />} />

                    <Route
                        path="/properties"
                        element={<RealEstatePage />}
                    />

                    <Route
                        path="/properties/:id"
                        element={<RealEstateDetailPage />}
                    />

                    <Route
                        path="/projects"
                        element={<ProjectListPage />}
                    />

                    <Route
                        path="/projects/:id"
                        element={<ProjectDetailPage />}
                    />

                    <Route path="/login" element={<LoginPage />} />

                    <Route path="/register" element={<RegisterPage />} />

                    <Route path="/about" element={<AboutPage />} />

                    <Route path="/contact" element={<ContactPage />} />

                    {/* Trang báo không đủ quyền (ví dụ USER vào /admin) */}
                    <Route path="/403" element={<ForbiddenPage />} />

                    {/* --- Trang yêu cầu đăng nhập --- */}
                    {/*
                      RequireAuth kiểm tra token và chuyển hướng tới /login
                      nếu khách chưa đăng nhập hoặc phiên đã hết hạn.
                    */}
                    <Route element={<RequireAuth />}>
                        <Route path="/account" element={<AccountLayout />}>
                            <Route
                                index
                                element={<Navigate to="profile" replace />}
                            />
                            <Route
                                path="profile"
                                element={<AccountProfilePage />}
                            />
                            <Route
                                path="security"
                                element={<AccountSecurityPage />}
                            />
                            <Route
                                path="wallet"
                                element={<AccountWalletPage />}
                            />
                            <Route
                                path="wallet/vnpay-result"
                                element={
                                    <AccountWalletVnpayResultPage />
                                }
                            />
                            <Route
                                path="vip"
                                element={<AccountVipPage />}
                            />

                            {/* Chỉ HomeSeller (và Admin) được quản lý dự án. */}
                            <Route element={<RequireAdmin />}>
                                <Route
                                    path="projects"
                                    element={<AccountProjectsPage />}
                                />
                            </Route>

                            <Route
                                path="listings"
                                element={<MyListingsPage embedded />}
                            />
                            <Route
                                path="cart"
                                element={<CartPage embedded />}
                            />
                            <Route
                                path="trash"
                                element={<TrashPage embedded />}
                            />
                        </Route>

                        <Route
                            path="/properties/create"
                            element={<CreateRealEstatePage />}
                        />

                        <Route
                            path="/properties/:id/edit"
                            element={<EditRealEstatePage />}
                        />

                        <Route
                            path="/my-listings"
                            element={<MyListingsPage />}
                        />

                        <Route path="/trash" element={<TrashPage />} />

                        <Route path="/cart" element={<CartPage />} />
                    </Route>
                </Route>

                {/* --- Khu vực quản trị: ADMIN và HOME_SELLER --- */}
                {/*
                  RequireAdmin cho phép ADMIN và HOME_SELLER vào khu vực
                  nghiệp vụ. Các route quản trị hệ thống được bọc thêm
                  RequireAdmin adminOnly để chỉ ADMIN truy cập.
                */}
                <Route element={<RequireAdmin />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminPage />} />

                        <Route
                            path="customers"
                            element={<AdminCustomersPage />}
                        />

                        <Route
                            path="real-estates"
                            element={<AdminRealEstatesPage />}
                        />

                        <Route
                            path="approvals"
                            element={<AdminApprovalsPage />}
                        />

                        <Route
                            path="trash"
                            element={<AdminTrashPage />}
                        />

                        {/* Các trang chỉ ADMIN được phép truy cập */}
                        <Route element={<RequireAdmin adminOnly />}>
                            <Route
                                path="projects"
                                element={<AdminProjectsPage />}
                            />

                            <Route
                                path="contact-messages"
                                element={<AdminContactMessagesPage />}
                            />

                            <Route
                                path="employees"
                                element={<AdminEmployeesPage />}
                            />

                            <Route
                                path="vip-packages"
                                element={<AdminVipPackagesPage />}
                            />

                            <Route
                                path="wallets"
                                element={<AdminWalletsPage />}
                            />

                            <Route
                                path="wallet-transactions"
                                element={
                                    <AdminWalletTransactionsPage />
                                }
                            />

                            <Route
                                path="vip-subscriptions"
                                element={
                                    <AdminVipSubscriptionsPage />
                                }
                            />

                            <Route
                                path="master-layouts"
                                element={<AdminMasterLayoutsPage />}
                            />

                            {/* Bốn bảng địa giới hành chính */}
                            <Route
                                path="geography/provinces"
                                element={
                                    <AdminGeographyPage level="province" />
                                }
                            />

                            <Route
                                path="geography/districts"
                                element={
                                    <AdminGeographyPage level="district" />
                                }
                            />

                            <Route
                                path="geography/wards"
                                element={
                                    <AdminGeographyPage level="ward" />
                                }
                            />

                            <Route
                                path="geography/streets"
                                element={
                                    <AdminGeographyPage level="street" />
                                }
                            />

                            <Route
                                path="address-maps"
                                element={
                                    <AdminEntityPage
                                        config={addressMapConfig}
                                    />
                                }
                            />

                            <Route
                                path="locations"
                                element={
                                    <AdminEntityPage
                                        config={locationConfig}
                                    />
                                }
                            />

                            <Route
                                path="investors"
                                element={
                                    <AdminEntityPage
                                        config={investorConfig}
                                    />
                                }
                            />

                            <Route
                                path="contractors"
                                element={
                                    <AdminEntityPage
                                        config={contractorConfig}
                                    />
                                }
                            />

                            <Route
                                path="design-units"
                                element={
                                    <AdminEntityPage
                                        config={designUnitConfig}
                                    />
                                }
                            />

                            <Route
                                path="utilities"
                                element={
                                    <AdminEntityPage
                                        config={utilityConfig}
                                    />
                                }
                            />

                            <Route
                                path="region-links"
                                element={
                                    <AdminEntityPage
                                        config={regionLinkConfig}
                                    />
                                }
                            />
                        </Route>
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    )
}

export default Router
