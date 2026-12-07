import { API_ORIGIN, API_ROOT } from '../../config/api'

import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'
import type { RealEstate, RealEstateResponse } from '../../types/realEstate'
import type { ProjectLookupItem } from '../../types/project'
import { parseIntegerInput } from '../../utils/numberInput'
// Component hiển thị bảng quản lý bất động sản.
import AdminRealEstatesTable from '../components/RealEstateModal/AdminRealEstatesTable'

import AdminRealEstatePhotosModal from '../components/RealEstateModal/AdminRealEstatePhotosModal'
import AdminRealEstateEditModal, {
    type AdminRealEstateEditForm,
} from '../components/RealEstateModal/AdminRealEstateEditModal'
import AdminRealEstateDetailModal from '../components/RealEstateModal/AdminRealEstateDetailModal'
import AdminRealEstateCreateModal from '../components/RealEstateModal/AdminRealEstateCreateModal'

const API_URL = `${API_ROOT}/real-estates`
const ADMIN_API_URL = `${API_ROOT}/admin/real-estates`
const PAGE_SIZE = 10


function AdminRealEstatesPage() {
    const role = sessionStorage.getItem('role')
    const employeeIdValue = sessionStorage.getItem('employeeId')
    const employeeId = employeeIdValue ? Number(employeeIdValue) : null

    const [properties, setProperties] = useState<RealEstate[]>([])
    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [searchStatus, setSearchStatus] = useState('')
    const [currentPage, setCurrentPage] = useState(0)
    // Chiều sắp xếp danh sách theo mã bất động sản (id).
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedPhotos, setSelectedPhotos] = useState<string[]>([])
    const [showPhotos, setShowPhotos] = useState(false)
    // Bất động sản đang được chọn để xem chi tiết.
    const [detailProperty, setDetailProperty] = useState<RealEstate | null>(null)

    // Bất động sản đang được Admin chọn để chỉnh sửa.
    const [editingProperty, setEditingProperty] =
        useState<RealEstate | null>(null)

    // Điều khiển việc mở hoặc đóng modal chỉnh sửa.
    const [showEditModal, setShowEditModal] = useState(false)
    // Điều khiển việc mở hoặc đóng modal thêm bất động sản.
    const [showCreateModal, setShowCreateModal] = useState(false)

    // Trạng thái gửi dữ liệu cập nhật lên backend.
    const [savingEdit, setSavingEdit] = useState(false)

    // Lưu thông báo lỗi riêng của form chỉnh sửa.
    const [editError, setEditError] = useState('')

    // Lưu dữ liệu form chỉnh sửa theo kiểu dùng chung với component modal.
    const [editForm, setEditForm] = useState<AdminRealEstateEditForm>({
        title: '',
        type: '',
        request: '',
        address: '',
        price: '',
        priceRent: '',
        acreage: '',
        bedroom: '',
        bath: '',
        description: '',
        projectId: '',
    })

    // Danh sách dự án đã duyệt thuộc tỉnh của tin đang sửa.
    const [editProjects, setEditProjects] = useState<ProjectLookupItem[]>([])
    const [editProjectsLoading, setEditProjectsLoading] = useState(false)

    // Đường dẫn các ảnh cũ mà Admin muốn giữ lại.
    const [existingImages, setExistingImages] = useState<string[]>([])

    // Các file ảnh mới được chọn từ máy tính.
    const [selectedImages, setSelectedImages] = useState<File[]>([])

    // ID của tin đang được xóa, dùng để khóa nút trong lúc chờ API.
    const [deletingId, setDeletingId] = useState<number | null>(null)

    // Thông báo kết quả thao tác cho Admin.
    const [message, setMessage] = useState('')

    // Thay đổi giá trị này để yêu cầu tải lại danh sách.
    const [refreshKey, setRefreshKey] = useState(0)
    // Chuyển chuỗi đường dẫn ảnh trong database thành danh sách URL.
    // Trường photo có thể chứa nhiều đường dẫn, được phân tách bằng dấu phẩy.
    const getPhotoUrls = (photo?: string | null): string[] => {
        // Nếu bất động sản chưa có ảnh, trả về danh sách rỗng.
        if (!photo) return []

        return photo
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            // Giữ nguyên URL đầy đủ; bổ sung địa chỉ backend cho đường dẫn tương đối.
            .map((item) =>
                item.startsWith('http://') || item.startsWith('https://')
                    ? item
                    : `${API_ORIGIN}${item.startsWith('/') ? '' : '/'}${item}`
            )
    }
    // Tải danh sách bất động sản từ backend khi đổi trang hoặc từ khóa tìm kiếm.
    useEffect(() => {
        const controller = new AbortController()

        async function fetchProperties() {
            try {
                setLoading(true)
                setError('')
                // Tạo tham số phân trang và từ khóa để gửi đến API.
                const params = new URLSearchParams()
                params.set('page', String(currentPage))
                params.set('size', String(PAGE_SIZE))
                // Sắp xếp theo mã bất động sản ở phía backend
                // để đúng thứ tự trên toàn bộ dữ liệu, không chỉ trang hiện tại.
                params.set('sortDirection', sortDirection)

                if (searchKeyword.trim()) {
                    params.set('keyword', searchKeyword.trim())
                }

                if (searchStatus) {
                    params.set('status', searchStatus)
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

                if (!response.ok) {
                    throw new Error(
                        `Không thể tải danh sách (HTTP ${response.status}).`,
                    )
                }

                const data: RealEstateResponse = await response.json()
                // Cập nhật danh sách và thông tin phân trang từ phản hồi của backend.
                setProperties(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Đã xảy ra lỗi khi tải bất động sản.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void fetchProperties()
        // Hủy request cũ khi component bị tháo hoặc tham số tìm kiếm thay đổi.
        return () => controller.abort()
    }, [currentPage, searchKeyword, searchStatus, refreshKey, sortDirection])
    // Xử lý sự kiện gửi form tìm kiếm.
    function handleSearch(event: SyntheticEvent<HTMLFormElement>) {
        // Ngăn trình duyệt tải lại toàn bộ trang.
        event.preventDefault()

        // Khi tìm kiếm mới, quay về trang đầu tiên.
        setCurrentPage(0)

        // Cập nhật từ khóa và trạng thái dùng để gọi API.
        setSearchKeyword(keyword.trim())
        setSearchStatus(statusFilter)
    }

    // Đổi chiều sắp xếp theo mã và quay về trang đầu tiên.
    function handleToggleSort() {
        setSortDirection((previous) =>
            previous === 'asc' ? 'desc' : 'asc',
        )
        setCurrentPage(0)
    }

    // HOME_SELLER chỉ được xóa tin do mình tạo; ADMIN xóa mọi tin.
    function canDeleteProperty(property: RealEstate) {
        if (role === 'ADMIN') {
            return true
        }

        return role === 'HOME_SELLER'
            && employeeId !== null
            && property.createBy === employeeId
    }

    // Mở modal và điền dữ liệu hiện tại của bất động sản vào form.
    function handleOpenEdit(property: RealEstate) {
        setEditingProperty(property)
        // Nạp các ảnh hiện có từ trường photo, phân tách bằng dấu phẩy.
        setExistingImages(
            (property.photo ?? '')
                .split(',')
                .map((url) => url.trim())
                .filter(Boolean),
        )

        // Xóa danh sách file mới của lần chỉnh sửa trước.
        setSelectedImages([])

        setEditForm({
            title: property.title ?? '',
            type: property.type != null ? String(property.type) : '',
            request: property.request != null ? String(property.request) : '',
            address: property.address ?? '',
            price:
                property.price != null ? String(property.price) : '',
            priceRent:
                property.priceRent != null
                    ? String(property.priceRent)
                    : '',
            acreage: property.acreage != null
                ? String(property.acreage)
                : '',
            bedroom: property.bedroom != null
                ? String(property.bedroom)
                : '',
            bath: property.bath != null ? String(property.bath) : '',
            description: property.description ?? '',
            projectId:
                property.project?.id != null
                    ? String(property.project.id)
                    : property.projectId != null
                        ? String(property.projectId)
                        : '',
        })

        // Tải các dự án đã duyệt thuộc tỉnh của tin đang sửa.
        void loadEditProjects(property.provinceId)

        // Xóa lỗi cũ mỗi khi mở form.
        setEditError('')
        setShowEditModal(true)
    }

    // Tải danh sách dự án đã duyệt theo tỉnh/thành của tin đăng.
    async function loadEditProjects(provinceId: number | null) {
        if (provinceId == null) {
            setEditProjects([])
            return
        }

        try {
            setEditProjectsLoading(true)

            const response = await fetch(
                `${API_ORIGIN}/api/projects/lookup?provinceId=${provinceId}`,
            )

            if (!response.ok) {
                setEditProjects([])
                return
            }

            const data: ProjectLookupItem[] = await response.json()
            setEditProjects(data)
        } catch {
            setEditProjects([])
        } finally {
            setEditProjectsLoading(false)
        }
    }

    // Nhận nhiều ảnh được Admin chọn từ máy tính.
    function handleSelectImages(
        event: SyntheticEvent<HTMLInputElement>,
    ) {
        const files = Array.from(event.currentTarget.files ?? [])

        // Chỉ chấp nhận file ảnh.
        const invalidFile = files.find(
            (file) => !file.type.startsWith('image/'),
        )

        if (invalidFile) {
            setEditError('Vui lòng chỉ chọn các file hình ảnh.')
            event.currentTarget.value = ''
            return
        }

        // Thêm file mới vào danh sách hiện tại.
        setSelectedImages((previous) => [...previous, ...files])

        // Xóa thông báo lỗi cũ khi chọn ảnh hợp lệ.
        setEditError('')

        // Cho phép chọn lại cùng một file nếu cần.
        event.currentTarget.value = ''
    }

    // Chuyển chuỗi nhập từ form thành số hoặc null nếu để trống.
    function numberOrNull(value: string): number | null {
        if (value.trim() === '') return null

        const parsed = Number(value)
        return Number.isFinite(parsed) ? parsed : null
    }

    // Lưu thông tin chỉnh sửa ngay trong giao diện Admin.
    async function handleSaveEdit(
        event: SyntheticEvent<HTMLFormElement>,
    ) {
        // Ngăn form tải lại trang.
        event.preventDefault()

        if (!editingProperty) return

        // Kiểm tra các trường bắt buộc.
        if (!editForm.title.trim() || !editForm.address.trim()) {
            setEditError('Vui lòng nhập tiêu đề và địa chỉ.')
            return
        }

        if (!editForm.type || !editForm.request) {
            setEditError('Vui lòng chọn loại bất động sản và mã giao dịch.')
            return
        }

        const token = sessionStorage.getItem('token')

        if (!token) {
            setEditError('Vui lòng đăng nhập lại.')
            return
        }

        try {
            setSavingEdit(true)
            setEditError('')
            setError('')
            setMessage('')
            // Giữ lại ảnh cũ và upload các ảnh mới lên backend.
            const uploadedUrls: string[] = []

            for (const image of selectedImages) {
                const imageData = new FormData()

                // Backend hiện tại nhận file qua tham số tên "file".
                imageData.append('file', image)

                const uploadResponse = await fetch(
                    `${API_ROOT}/uploads/images`,
                    {
                        method: 'POST',
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        body: imageData,
                    },
                )

                if (!uploadResponse.ok) {
                    const message = await uploadResponse.text()
                    throw new Error(
                        message || `Không thể tải ảnh ${image.name} lên máy chủ.`,
                    )
                }

                const uploadResult: { url: string } =
                    await uploadResponse.json()

                uploadedUrls.push(uploadResult.url)
            }

            // Giữ ảnh cũ theo thứ tự, sau đó nối các ảnh mới.
            const allImages = [...existingImages, ...uploadedUrls]

            const finalPhoto =
                allImages.length > 0 ? allImages.join(',') : null
            // Giữ lại các trường không xuất hiện trên modal.
            // Ảnh cũ cũng được giữ nguyên trong bước này.
            const payload: RealEstate = {
                ...editingProperty,
                title: editForm.title.trim(),
                type: Number(editForm.type),
                request: Number(editForm.request),
                address: editForm.address.trim(),
                price: parseIntegerInput(editForm.price),
                priceRent: parseIntegerInput(editForm.priceRent),
                acreage: numberOrNull(editForm.acreage),
                bedroom: numberOrNull(editForm.bedroom),
                bath: numberOrNull(editForm.bath),
                description: editForm.description.trim() || null,
                photo: finalPhoto,
                project: editForm.projectId
                    ? { id: Number(editForm.projectId) }
                    : null,
            }

            // Gửi yêu cầu PUT tới backend.
            const response = await fetch(
                `${API_URL}/${editingProperty.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(payload),
                },
            )

            if (!response.ok) {
                const responseText = await response.text()

                if (response.status === 401) {
                    throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
                }

                if (response.status === 403) {
                    throw new Error('Bạn không có quyền sửa bất động sản này.')
                }

                if (response.status === 404) {
                    throw new Error('Không tìm thấy bất động sản cần sửa.')
                }

                throw new Error(
                    responseText || `Cập nhật thất bại (HTTP ${response.status}).`,
                )
            }

            // Đóng modal và tải lại dữ liệu từ backend.
            setShowEditModal(false)
            setEditingProperty(null)
            setMessage(`Đã cập nhật bất động sản #${editingProperty.id}.`)
            setRefreshKey((value) => value + 1)
        } catch (err) {
            setEditError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi cập nhật bất động sản.',
            )
        } finally {
            setSavingEdit(false)
        }
    }

    // Xóa bất động sản sau khi Admin xác nhận.
    async function handleDelete(property: RealEstate) {
        // Xác nhận xóa mềm: tin sẽ được chuyển vào thùng rác.
        const confirmed = window.confirm(
            `Bạn có chắc muốn chuyển bất động sản #${property.id}${property.title ? ` - ${property.title}` : ''} vào thùng rác không? Bạn có thể khôi phục tin sau này.`,
        )

        if (!confirmed) return

        // Lấy JWT để backend xác thực người thực hiện thao tác.
        const token = sessionStorage.getItem('token')

        if (!token) {
            setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            return
        }

        try {
            setDeletingId(property.id)
            setError('')
            setMessage('')

            // Gọi API DELETE của backend.
            const response = await fetch(`${API_URL}/${property.id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                }

                if (response.status === 403) {
                    throw new Error('Bạn không có quyền xóa tin này.')
                }

                if (response.status === 409) {
                    throw new Error('Không thể xóa vì dữ liệu khác đang tham chiếu tin đăng này.')
                }

                throw new Error(`Xóa bất động sản thất bại (HTTP ${response.status}).`)
            }

            setMessage(`Đã chuyển bất động sản #${property.id} vào thùng rác.`)
            window.dispatchEvent(new Event('trash-updated'))

            // Nếu vừa xóa tin cuối cùng của trang, quay về trang trước.
            if (properties.length === 1 && currentPage > 0) {
                setCurrentPage((page) => page - 1)
            } else {
                // Tải lại danh sách và cập nhật tổng số bản ghi.
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa bất động sản.',
            )
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="container-fluid px-0">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-2">
                        Quản lý bất động sản
                    </h1>
                    <p className="text-secondary mb-0">
                        Tra cứu và quản lý các tin đăng trong hệ thống.
                    </p>
                </div>
                {/* Hiển thị kết quả thao tác của Admin */}
                {message && (
                    <div className="alert alert-success" role="status">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}
                <button
                    type="button"
                    className="btn btn-success"
                    onClick={() => {
                        setMessage('')
                        setError('')
                        setShowCreateModal(true)
                    }}
                >
                    <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                    Thêm bất động sản
                </button>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <form
                        onSubmit={handleSearch}
                        className="row g-3 align-items-end"
                    >
                        <div className="col-12 col-md-6 col-lg-5">
                            <label
                                htmlFor="admin-property-keyword"
                                className="form-label fw-semibold"
                            >
                                Tìm kiếm bất động sản
                            </label>

                            <input
                                id="admin-property-keyword"
                                type="search"
                                className="form-control"
                                placeholder="Nhập tiêu đề hoặc địa chỉ..."
                                value={keyword}
                                onChange={(event) =>
                                    setKeyword(event.target.value)
                                }
                            />
                        </div>

                        <div className="col-12 col-md-3 col-lg-3">
                            <label
                                htmlFor="admin-property-status"
                                className="form-label fw-semibold"
                            >
                                Trạng thái duyệt
                            </label>

                            <select
                                id="admin-property-status"
                                className="form-select"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(event.target.value)
                                }
                            >
                                <option value="">Tất cả trạng thái</option>
                                <option value="PENDING">Chờ duyệt</option>
                                <option value="APPROVED">Đã duyệt</option>
                                <option value="REJECTED">Từ chối</option>
                            </select>
                        </div>

                        <div className="col-12 col-md-3 col-lg-4 d-flex gap-2">
                            <button
                                type="submit"
                                className="btn btn-success flex-grow-1"
                                disabled={loading}
                            >
                                <i className="bi bi-search me-2" aria-hidden="true" />
                                Tìm kiếm
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => {
                                    setKeyword('')
                                    setSearchKeyword('')
                                    setStatusFilter('')
                                    setSearchStatus('')
                                    setCurrentPage(0)
                                }}
                            >
                                Xóa lọc
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h2 className="h6 fw-bold mb-0">
                        Danh sách tin đăng
                    </h2>
                    <span className="text-secondary small">
                        Tổng số: {totalElements} bất động sản
                    </span>
                </div>

                {error && (
                    <div className="alert alert-danger m-3" role="alert">
                        {error}
                    </div>
                )}

                {/* Bảng danh sách được tách thành component riêng */}
                <AdminRealEstatesTable
                    properties={properties}
                    loading={loading}
                    error={error}
                    deletingId={deletingId}
                    sortDirection={sortDirection}
                    onToggleSort={handleToggleSort}
                    getPhotoUrls={getPhotoUrls}
                    onViewPhotos={(photos) => {
                        // Lưu danh sách ảnh để modal hiển thị.
                        setSelectedPhotos(photos)
                        setShowPhotos(true)
                    }}
                    canDelete={canDeleteProperty}
                    onEdit={handleOpenEdit}
                    onDelete={(property) => {
                        // Giữ nguyên logic xác nhận và gọi API xóa.
                        void handleDelete(property)
                    }}
                    onViewDetail={(property) => setDetailProperty(property)}
                />

                {/* Modal tạo bất động sản ngay trong trang quản trị */}
                {showCreateModal && (
                    <AdminRealEstateCreateModal
                        onClose={() => setShowCreateModal(false)}
                        onCreated={(id) => {
                            setShowCreateModal(false)
                            setMessage(`Đã thêm bất động sản #${id} thành công.`)
                            setError('')
                            setCurrentPage(0)
                            setRefreshKey((value) => value + 1)
                        }}
                    />
                )}
                {/* Modal xem toàn bộ ảnh của bất động sản được chọn */}
                {showPhotos && (
                    <AdminRealEstatePhotosModal
                        photos={selectedPhotos}
                        onClose={() => setShowPhotos(false)}
                    />
                )}

                {/* Hiển thị modal chi tiết của bất động sản được chọn */}
                {detailProperty && (
                    <AdminRealEstateDetailModal
                        property={detailProperty}
                        getPhotoUrls={getPhotoUrls}
                        onClose={() => setDetailProperty(null)}
                    />
                )}
                {/* Modal chỉnh sửa bất động sản được tách thành component riêng */}
                {showEditModal && editingProperty && (
                    <AdminRealEstateEditModal
                        property={editingProperty}
                        form={editForm}
                        projects={editProjects}
                        projectsLoading={editProjectsLoading}
                        onProjectChange={(value) =>
                            setEditForm((previous) => ({
                                ...previous,
                                projectId: value,
                            }))
                        }
                        existingImages={existingImages}
                        selectedImages={selectedImages}
                        error={editError}
                        saving={savingEdit}
                        getPhotoUrls={getPhotoUrls}
                        onFormChange={setEditForm}
                        onRemoveExistingImage={(index) => {
                            // Bỏ ảnh cũ khỏi danh sách sẽ lưu, không xóa file trên máy chủ.
                            setExistingImages((previous) =>
                                previous.filter((_, photoIndex) => photoIndex !== index),
                            )
                        }}
                        onSelectImages={handleSelectImages}
                        onRemoveSelectedImage={(index) => {
                            // Bỏ file ảnh mới khỏi danh sách trước khi upload.
                            setSelectedImages((previous) =>
                                previous.filter((_, fileIndex) => fileIndex !== index),
                            )
                        }}
                        onClose={() => setShowEditModal(false)}
                        onSubmit={handleSaveEdit}
                    />
                )}
                <div className="card-footer bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <span className="small text-secondary">
                        Trang {totalPages === 0 ? 0 : currentPage + 1}
                        {' / '}
                        {totalPages}
                    </span>

                    <div className="d-flex gap-2">
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            disabled={loading || currentPage <= 0}
                            onClick={() =>
                                setCurrentPage((page) => page - 1)
                            }
                        >
                            <i className="bi bi-chevron-left me-1" aria-hidden="true" />
                            Trước
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            disabled={
                                loading ||
                                totalPages === 0 ||
                                currentPage >= totalPages - 1
                            }
                            onClick={() =>
                                setCurrentPage((page) => page + 1)
                            }
                        >
                            Sau
                            <i className="bi bi-chevron-right ms-1" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AdminRealEstatesPage
