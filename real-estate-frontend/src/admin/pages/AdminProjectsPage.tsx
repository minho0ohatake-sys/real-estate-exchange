import { API_ROOT } from '../../config/api'

import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Project, ProjectResponse } from '../../types/project'
import ProjectDetailModal from '../components/ProjectModal/ProjectDetailModal'
import ProjectFormModal from '../../components/project/ProjectFormModal'
import AdminPageHeader from '../components/common/AdminPageHeader'
import AdminSearchBar from '../components/common/AdminSearchBar'
import AdminPagination from '../components/common/AdminPagination'
import AdminConfirmDialog from '../components/common/AdminConfirmDialog'
import { useToast } from '../../components/toast/useToast'
import { getApiErrorMessage } from '../../utils/apiError'

const API_URL = `${API_ROOT}/projects`
const ADMIN_API_URL = `${API_ROOT}/admin/projects`
const PAGE_SIZE = 10
//LookupItem dùng chung cho tỉnh, chủ đầu tư, 
// nhà thầu và đơn vị thiết kế. DistrictLookup bổ sung 
// mã tỉnh của quận/huyện
type LookupItem = {
    id: number
    name: string
}
// Bổ sung provinceId để xác định tỉnh/thành của quận/huyện.
type DistrictLookup = LookupItem & {
    provinceId: number | null
}
// Kiểu dữ liệu phản hồi phân trang của API danh mục.
type LookupResponse<T> = {
    content: T[]
    totalElements: number
    totalPages: number
}

// Chấp nhận cả API trả về mảng trực tiếp và API trả về dữ liệu phân trang.
type LookupData<T> = T[] | LookupResponse<T>

function AdminProjectsPage() {
    // Hàm show có identity ổn định, dùng an toàn trong dependency của useEffect.
    const { show } = useToast()

    // Lưu danh sách dự án, nội dung tìm kiếm và trạng thái phân trang.
    const [projects, setProjects] = useState<Project[]>([])
    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [approvingId, setApprovingId] = useState<number | null>(null)
    const [rejectingProject, setRejectingProject] =
        useState<Project | null>(null)
    const [rejectReason, setRejectReason] = useState('')
    const [rejecting, setRejecting] = useState(false)
    const [currentPage, setCurrentPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    // Lưu dự án đang được chọn để xem chi tiết.
    // Nếu null thì modal chi tiết sẽ không hiển thị.
    const [selectedProject, setSelectedProject] =
        useState<Project | null>(null)

    // Điều khiển modal thêm/sửa dự án.
    const [showFormModal, setShowFormModal] = useState(false)
    const [editingProject, setEditingProject] = useState<Project | null>(null)

    // Dự án đang chờ xác nhận xóa.
    const [deletingProject, setDeletingProject] = useState<Project | null>(null)
    const [deleting, setDeleting] = useState(false)

    // Tăng giá trị để buộc tải lại danh sách sau khi thêm/sửa/xóa.
    const [refreshKey, setRefreshKey] = useState(0)
    // Lưu dữ liệu danh mục từ API để chuyển ID thành tên khi hiển thị.
    const [provinces, setProvinces] = useState<LookupItem[]>([])
    const [districts, setDistricts] = useState<DistrictLookup[]>([])
    const [investors, setInvestors] = useState<LookupItem[]>([])
    const [contractors, setContractors] = useState<LookupItem[]>([])
    const [designUnits, setDesignUnits] = useState<LookupItem[]>([])

    // Tạo bảng tra cứu ID → tên để hiển thị thông tin dễ đọc hơn.
    // useMemo chỉ tạo lại các Map khi danh sách danh mục thay đổi.
    // Map tra cứu tên tỉnh/thành theo ID.
    const provinceMap = useMemo(
        () => new Map(provinces.map((item) => [item.id, item.name])),
        [provinces],
    )

    const districtMap = useMemo(
        () => new Map(districts.map((item) => [item.id, item.name])),
        [districts],
    )

    const investorMap = useMemo(
        () => new Map(investors.map((item) => [item.id, item.name])),
        [investors],
    )

    const contractorMap = useMemo(
        () => new Map(contractors.map((item) => [item.id, item.name])),
        [contractors],
    )

    const designUnitMap = useMemo(
        () => new Map(designUnits.map((item) => [item.id, item.name])),
        [designUnits],
    )

    // Trả về tên tương ứng với ID.
    // Nếu ID rỗng thì hiển thị dấu gạch; nếu không tìm thấy thì giữ lại ID để đối chiếu.
    function getLookupName(
        lookupMap: Map<number, string>,
        id: number | null,
    ): string {
        if (id === null) {
            return '—'
        }

        return lookupMap.get(id) ?? `Không tìm thấy (#${id})`
    }


    // Tải danh sách dự án theo từ khóa tìm kiếm và trang hiện tại.
    useEffect(() => {
        // Cho phép hủy request khi từ khóa hoặc trang thay đổi.
        const controller = new AbortController()

        async function fetchLookups() {
            try {
                // Gọi đồng thời các API danh mục để tiết kiệm thời gian chờ.
                const endpoints = [
                    `${API_ROOT}/provinces`,
                    `${API_ROOT}/districts`,
                    `${API_ROOT}/investors`,
                    `${API_ROOT}/construction-contractors`,
                    `${API_ROOT}/design-units`,
                ]

                // Gửi các request và chờ tất cả phản hồi.
                const responses = await Promise.all(
                    endpoints.map((url) =>
                        fetch(url, { signal: controller.signal }),
                    ),
                )

                // Báo lỗi nếu có API trả về trạng thái HTTP không thành công.
                const failedResponse = responses.find(
                    (response) => !response.ok,
                )

                if (failedResponse) {
                    throw new Error(
                        `Không thể tải danh mục (HTTP ${failedResponse.status}).`,
                    )
                }

                // Đọc dữ liệu JSON từ cả 5 API danh mục.
                const [
                    provinceResponse,
                    districtResponse,
                    investorResponse,
                    contractorResponse,
                    designUnitResponse,
                ] = await Promise.all([
                    responses[0].json() as Promise<LookupData<LookupItem>>,
                    responses[1].json() as Promise<LookupData<DistrictLookup>>,
                    responses[2].json() as Promise<LookupData<LookupItem>>,
                    responses[3].json() as Promise<LookupData<LookupItem>>,
                    responses[4].json() as Promise<LookupData<LookupItem>>,
                ])

                // Chuẩn hóa phản hồi: nếu là mảng thì dùng trực tiếp,
                // nếu là đối tượng phân trang thì lấy danh sách trong content.
                function getLookupItems<T>(data: LookupData<T>): T[] {
                    return Array.isArray(data) ? data : data.content ?? []
                }

                // Cập nhật các danh mục vào state để tạo Map tra cứu tên.
                setProvinces(getLookupItems(provinceResponse))
                setDistricts(getLookupItems(districtResponse))
                setInvestors(getLookupItems(investorResponse))
                setContractors(getLookupItems(contractorResponse))
                setDesignUnits(getLookupItems(designUnitResponse))
            } catch (err) {
                // Bỏ qua lỗi do request bị hủy khi component không còn sử dụng.
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                // Báo cho người dùng biết danh mục không tải được.
                // Trang vẫn hiển thị dự án với ID thay vì tên danh mục.
                show('error', 'Không thể tải danh mục dự án. Vui lòng thử lại.')
            }
        }

        void fetchLookups()

        // Hủy các request còn dang dở khi component bị gỡ khỏi giao diện.
        return () => controller.abort()
    }, [show])
    useEffect(() => {
        const controller = new AbortController()

        async function fetchProjects() {
            try {
                // Bật trạng thái tải và xóa thông báo lỗi cũ trước khi gọi API.
                setLoading(true)
                setError('')
                // Tạo tham số phân trang gửi lên backend.
                const params = new URLSearchParams()
                params.set('page', String(currentPage))
                params.set('size', String(PAGE_SIZE))
                // Chỉ gửi từ khóa nếu người dùng đã nhập nội dung tìm kiếm.
                if (searchKeyword.trim()) {
                    params.set('keyword', searchKeyword.trim())
                }

                if (statusFilter) {
                    params.set('status', statusFilter)
                }

                const token = sessionStorage.getItem('token')

                const response = await fetch(
                    `${ADMIN_API_URL}?${params.toString()}`,
                    {
                        signal: controller.signal,
                        headers: token
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                    },
                )
                // Kiểm tra phản hồi HTTP trước khi đọc dữ liệu dự án.
                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            'Không thể tải danh sách dự án.',
                        ),
                    )
                }
                // Chuyển phản hồi JSON thành dữ liệu phân trang theo kiểu ProjectResponse.
                const data: ProjectResponse = await response.json()
                // Cập nhật danh sách dự án và thông tin phân trang lên giao diện.
                setProjects(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
                // Bỏ qua lỗi khi request bị hủy; các lỗi khác sẽ được hiển thị cho người dùng.
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Đã xảy ra lỗi khi tải danh sách dự án.',
                )
                // Tắt trạng thái tải sau khi request kết thúc, trừ trường hợp đã bị hủy.
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void fetchProjects()

        return () => controller.abort()
    }, [currentPage, searchKeyword, statusFilter, refreshKey])
    // Duyệt dự án đang chờ.
    async function handleApprove(project: Project) {
        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn.')
            return
        }

        try {
            setApprovingId(project.id)

            const response = await fetch(
                `${ADMIN_API_URL}/${project.id}/approve`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Duyệt dự án thất bại.',
                    ),
                )
            }

            show(
                'success',
                `Đã duyệt dự án "${project.name || `#${project.id}`}".`,
            )
            setRefreshKey((value) => value + 1)
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể duyệt dự án.',
            )
        } finally {
            setApprovingId(null)
        }
    }

    // Từ chối dự án kèm lý do.
    async function handleReject() {
        if (!rejectingProject) {
            return
        }

        if (!rejectReason.trim()) {
            show('error', 'Vui lòng nhập lý do từ chối.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn.')
            return
        }

        try {
            setRejecting(true)

            const response = await fetch(
                `${ADMIN_API_URL}/${rejectingProject.id}/reject`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ reason: rejectReason.trim() }),
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Từ chối dự án thất bại.',
                    ),
                )
            }

            show(
                'success',
                `Đã từ chối dự án "${
                    rejectingProject.name || `#${rejectingProject.id}`
                }".`,
            )
            setRejectingProject(null)
            setRejectReason('')
            setRefreshKey((value) => value + 1)
        } catch (err) {
            show(
                'error',
                err instanceof Error
                    ? err.message
                    : 'Không thể từ chối dự án.',
            )
        } finally {
            setRejecting(false)
        }
    }

    // Xử lý khi người dùng gửi biểu mẫu tìm kiếm.
    function handleSearch(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault()
        setCurrentPage(0)
        setSearchKeyword(keyword.trim())
        setRefreshKey((value) => value + 1)
    }
    // Xóa từ khóa tìm kiếm và hiển thị lại danh sách ban đầu.
    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setStatusFilter('')
        setCurrentPage(0)
        setRefreshKey((value) => value + 1)
    }

    // Mở modal thêm dự án mới.
    function openCreateModal() {
        setEditingProject(null)
        setShowFormModal(true)
    }

    // Mở modal chỉnh sửa dự án đang chọn.
    function openEditModal(project: Project) {
        setEditingProject(project)
        setShowFormModal(true)
    }

    // Đóng modal thêm/sửa và xóa dự án đang chỉnh sửa.
    function closeFormModal() {
        setShowFormModal(false)
        setEditingProject(null)
    }

    /**
     * Xóa dự án sau khi người dùng xác nhận.
     * Backend trả 409 nếu dự án còn bất động sản hoặc mặt bằng liên kết.
     */
    async function handleDelete() {
        if (!deletingProject) {
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            show('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setDeleting(true)

            const response = await fetch(
                `${API_URL}/${deletingProject.id}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Xóa dự án thất bại.',
                    ),
                )
            }

            show(
                'success',
                `Đã xóa dự án "${deletingProject.name || `#${deletingProject.id}`}".`,
            )

            setDeletingProject(null)

            if (projects.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa dự án.'

            show('error', message)
            setDeletingProject(null)
        } finally {
            setDeleting(false)
        }
    }

    return (
        <div className="container-fluid px-0">
            <AdminPageHeader
                title="Quản lý dự án"
                description="Tra cứu, thêm, sửa và xóa các dự án bất động sản trong hệ thống."
                actionLabel="Thêm dự án"
                onAction={openCreateModal}
            />

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            <AdminSearchBar
                inputId="project-keyword"
                label="Tìm kiếm dự án"
                placeholder="Nhập tên hoặc địa chỉ dự án..."
                value={keyword}
                onChange={setKeyword}
                onSubmit={handleSearch}
                onReset={handleResetSearch}
                loading={loading}
            />

            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <span className="text-secondary small fw-semibold">
                    Trạng thái:
                </span>

                {[
                    { value: '', label: 'Tất cả' },
                    { value: 'PENDING', label: 'Chờ duyệt' },
                    { value: 'APPROVED', label: 'Đã duyệt' },
                    { value: 'REJECTED', label: 'Từ chối' },
                ].map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        className={`btn btn-sm ${
                            statusFilter === item.value
                                ? 'btn-primary'
                                : 'btn-outline-primary'
                        }`}
                        onClick={() => {
                            setStatusFilter(item.value)
                            setCurrentPage(0)
                            setRefreshKey((value) => value + 1)
                        }}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách dự án
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} dự án
                    </span>
                </div>


                <div className="table-responsive">
                    <table
                        className="table table-hover table-bordered align-middle mb-0 project-table"
                        style={{ minWidth: 1600, fontSize: '12px' }}
                    >
                        <thead className="table-success">
                            <tr>
                                <th>Thao tác</th>
                                <th>ID</th>
                                <th>Tên dự án</th>
                                <th>Trạng thái</th>
                                <th>Tỉnh/Thành</th>
                                <th>Quận/Huyện</th>
                                <th>Khẩu hiệu</th>
                                <th>Diện tích dự án</th>
                                <th>Diện tích xây dựng</th>
                                <th>Số tòa</th>
                                <th>Số tầng</th>
                                <th>Số căn hộ</th>
                                <th>Diện tích căn hộ</th>
                                <th>Chủ đầu tư</th>
                                <th>Nhà thầu xây dựng</th>
                                <th>Đơn vị thiết kế</th>
                                <th>Vĩ độ</th>
                                <th>Kinh độ</th>
                                <th>Hình ảnh</th>
                                <th>Mô tả</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={20} className="text-center py-4">
                                        Đang tải dữ liệu...
                                    </td>
                                </tr>
                            ) : projects.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={20}
                                        className="text-center text-secondary py-4"
                                    >
                                        Không tìm thấy dự án nào.
                                    </td>
                                </tr>
                            ) : (
                                projects.map((project) => (
                                    <tr key={project.id}>
                                        <td className="project-actions-cell">
                                            <div className="d-flex gap-1">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-primary btn-sm"
                                                    title="Xem chi tiết dự án"
                                                    onClick={() => setSelectedProject(project)}
                                                >
                                                    <i className="bi bi-eye" aria-hidden="true" />
                                                    <span className="ms-1">Xem</span>
                                                </button>

                                                {project.approvalStatus ===
                                                    'PENDING' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="btn btn-success btn-sm"
                                                            title="Duyệt dự án"
                                                            disabled={
                                                                approvingId ===
                                                                project.id
                                                            }
                                                            onClick={() => {
                                                                void handleApprove(
                                                                    project,
                                                                )
                                                            }}
                                                        >
                                                            <i
                                                                className="bi bi-check-lg"
                                                                aria-hidden="true"
                                                            />
                                                            <span className="ms-1">
                                                                Duyệt
                                                            </span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-danger btn-sm"
                                                            title="Từ chối dự án"
                                                            onClick={() => {
                                                                setRejectingProject(
                                                                    project,
                                                                )
                                                                setRejectReason(
                                                                    '',
                                                                )
                                                            }}
                                                        >
                                                            <i
                                                                className="bi bi-x-lg"
                                                                aria-hidden="true"
                                                            />
                                                            <span className="ms-1">
                                                                Từ chối
                                                            </span>
                                                        </button>
                                                    </>
                                                )}

                                                <button
                                                    type="button"
                                                    className="btn btn-outline-success btn-sm"
                                                    title="Sửa dự án"
                                                    onClick={() => openEditModal(project)}
                                                >
                                                    <i className="bi bi-pencil-square" aria-hidden="true" />
                                                    <span className="ms-1">Sửa</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger btn-sm"
                                                    title="Xóa dự án"
                                                    onClick={() => setDeletingProject(project)}
                                                >
                                                    <i className="bi bi-trash" aria-hidden="true" />
                                                    <span className="ms-1">Xóa</span>
                                                </button>
                                            </div>
                                        </td>
                                        <td>{project.id}</td>
                                        <td className="fw-semibold">
                                            {project.name || '—'}
                                        </td>
                                        <td>
                                            <span
                                                className={`badge ${
                                                    project.approvalStatus ===
                                                    'APPROVED'
                                                        ? 'text-bg-success'
                                                        : project.approvalStatus ===
                                                            'REJECTED'
                                                            ? 'text-bg-danger'
                                                            : 'text-bg-warning'
                                                }`}
                                            >
                                                {project.approvalStatus ===
                                                'APPROVED'
                                                    ? 'Đã duyệt'
                                                    : project.approvalStatus ===
                                                        'REJECTED'
                                                        ? 'Từ chối'
                                                        : 'Chờ duyệt'}
                                            </span>

                                            {project.approvalStatus ===
                                                'REJECTED' &&
                                                project.approvalNote && (
                                                    <div
                                                        className="small text-danger mt-1"
                                                        style={{
                                                            maxWidth: 160,
                                                        }}
                                                    >
                                                        {project.approvalNote}
                                                    </div>
                                                )}
                                        </td>
                                        {/* Hiển thị tên tỉnh/thành thay vì mã tỉnh */}
                                        <td>{getLookupName(provinceMap, project.provinceId)}</td>

                                        {/* Hiển thị tên quận/huyện thay vì mã quận/huyện */}
                                        <td>{getLookupName(districtMap, project.districtId)}</td>
                                        <td>{project.slogan || '—'}</td>
                                        <td>{project.acreage ?? '—'}</td>
                                        <td>{project.constructArea ?? '—'}</td>
                                        <td>{project.numBlock ?? '—'}</td>
                                        <td>{project.numFloors || '—'}</td>
                                        <td>{project.numApartment ?? '—'}</td>
                                        <td>{project.apartmentArea || '—'}</td>
                                        {/* Hiển thị tên chủ đầu tư */}
                                        <td>{getLookupName(investorMap, project.investor)}</td>

                                        {/* Hiển thị tên nhà thầu xây dựng */}
                                        <td>{getLookupName(contractorMap, project.constructionContractor)}</td>

                                        {/* Hiển thị tên đơn vị thiết kế */}
                                        <td>{getLookupName(designUnitMap, project.designUnit)}</td>
                                        <td>{project.latitude ?? '—'}</td>
                                        <td>{project.longitude ?? '—'}</td>
                                        <td>
                                            {project.photo
                                                ? project.photo.split(',').filter(Boolean).length
                                                : 0}
                                        </td>
                                        <td>
                                            <div
                                                style={{
                                                    maxWidth: 180,
                                                    maxHeight: 80,
                                                    overflow: 'auto',
                                                    whiteSpace: 'pre-wrap',
                                                }}
                                            >
                                                {project.description || '—'}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>


                <AdminPagination
                    page={currentPage}
                    totalPages={totalPages}
                    loading={loading}
                    onChange={setCurrentPage}
                />
            </div>

            {/* Chỉ hiển thị modal khi Admin đã chọn một dự án. */}
            {selectedProject && (
                <ProjectDetailModal
                    project={selectedProject}
                    provinceName={getLookupName(
                        provinceMap,
                        selectedProject.provinceId,
                    )}
                    districtName={getLookupName(
                        districtMap,
                        selectedProject.districtId,
                    )}
                    investorName={getLookupName(
                        investorMap,
                        selectedProject.investor,
                    )}
                    contractorName={getLookupName(
                        contractorMap,
                        selectedProject.constructionContractor,
                    )}
                    designUnitName={getLookupName(
                        designUnitMap,
                        selectedProject.designUnit,
                    )}
                    onClose={() => setSelectedProject(null)}
                />
            )}

            {/* Modal thêm/sửa dự án */}
            {showFormModal && (
                <ProjectFormModal
                    project={editingProject ?? undefined}
                    onClose={closeFormModal}
                    onSaved={(savedProject) => {
                        show(
                            'success',
                            editingProject
                                ? `Đã cập nhật dự án "${savedProject.name || `#${savedProject.id}`}".`
                                : `Đã thêm dự án "${savedProject.name || `#${savedProject.id}`}".`,
                        )

                        // Dự án mới được sắp xếp theo ID tăng dần ở backend,
                        // nên quay về trang đầu sau khi thêm.
                        if (!editingProject) {
                            setCurrentPage(0)
                        }

                        setRefreshKey((value) => value + 1)
                    }}
                />
            )}

            {/* Modal từ chối dự án */}
            {rejectingProject && (
                <div
                    className="modal d-block"
                    role="dialog"
                    aria-modal="true"
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 2100,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    }}
                >
                    <div
                        className="modal-dialog modal-dialog-centered"
                        style={{ maxWidth: 480 }}
                    >
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Từ chối dự án "
                                    {rejectingProject.name ||
                                        `#${rejectingProject.id}`}
                                    "
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    aria-label="Đóng"
                                    disabled={rejecting}
                                    onClick={() =>
                                        setRejectingProject(null)
                                    }
                                />
                            </div>

                            <div className="modal-body">
                                <label
                                    htmlFor="project-reject-reason"
                                    className="form-label fw-semibold"
                                >
                                    Lý do từ chối *
                                </label>
                                <textarea
                                    id="project-reject-reason"
                                    className="form-control"
                                    rows={3}
                                    value={rejectReason}
                                    onChange={(event) =>
                                        setRejectReason(event.target.value)
                                    }
                                    placeholder="Ví dụ: Thiếu thông tin chủ đầu tư..."
                                    disabled={rejecting}
                                />
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    disabled={rejecting}
                                    onClick={() =>
                                        setRejectingProject(null)
                                    }
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    disabled={rejecting}
                                    onClick={() => {
                                        void handleReject()
                                    }}
                                >
                                    {rejecting && (
                                        <span className="spinner-border spinner-border-sm me-2" />
                                    )}
                                    Từ chối
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Hộp thoại xác nhận xóa dự án */}
            {deletingProject && (
                <AdminConfirmDialog
                    title="Xóa dự án"
                    message={`Bạn có chắc muốn xóa dự án "${
                        deletingProject.name || `#${deletingProject.id}`
                    }"? Thao tác này không thể hoàn tác.`}
                    processing={deleting}
                    onConfirm={() => {
                        void handleDelete()
                    }}
                    onCancel={() => setDeletingProject(null)}
                />
            )}
        </div>
    )
}

export default AdminProjectsPage
