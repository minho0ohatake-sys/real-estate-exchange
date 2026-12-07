import { API_ROOT } from '../config/api'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import ProjectFormModal from '../components/project/ProjectFormModal'
import { getApiErrorMessage } from '../utils/apiError'
import type {
    Project,
    ProjectResponse,
} from '../types/project'
import './WalletVipPages.css'

const API_URL = `${API_ROOT}/projects`
const PAGE_SIZE = 10

interface LookupItem {
    id: number
    name: string
}

interface DistrictLookup extends LookupItem {
    provinceId: number | null
}

/**
 * Trang "Dự án của tôi" dành cho HomeSeller.
 *
 * - Chỉ hiển thị dự án do chính tài khoản hiện tại tạo.
 * - Dự án mới hoặc sau khi sửa sẽ chuyển sang PENDING chờ Admin duyệt.
 */
export default function AccountProjectsPage() {
    const token = sessionStorage.getItem('token')

    const [projects, setProjects] = useState<Project[]>([])
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const [showFormModal, setShowFormModal] = useState(false)
    const [editingProject, setEditingProject] = useState<Project | null>(null)

    const [refreshKey, setRefreshKey] = useState(0)

    const [provinces, setProvinces] = useState<LookupItem[]>([])
    const [districts, setDistricts] = useState<DistrictLookup[]>([])

    const provinceMap = useMemo(
        () => new Map(provinces.map((item) => [item.id, item.name])),
        [provinces],
    )

    const districtMap = useMemo(
        () => new Map(districts.map((item) => [item.id, item.name])),
        [districts],
    )

    const loadLookups = useCallback(async () => {
        try {
            const [provinceResponse, districtResponse] = await Promise.all([
                fetch(`${API_ROOT}/provinces`),
                fetch(`${API_ROOT}/districts`),
            ])

            if (!provinceResponse.ok || !districtResponse.ok) {
                return
            }

            setProvinces(await provinceResponse.json())
            setDistricts(await districtResponse.json())
        } catch {
            // Không chặn trang nếu danh mục địa giới lỗi.
        }
    }, [])

    const loadProjects = useCallback(async () => {
        if (!token) {
            return
        }

        try {
            setLoading(true)
            setError('')

            const params = new URLSearchParams()
            params.set('page', String(page))
            params.set('size', String(PAGE_SIZE))

            if (searchKeyword.trim()) {
                params.set('keyword', searchKeyword.trim())
            }

            if (statusFilter) {
                params.set('status', statusFilter)
            }

            const response = await fetch(
                `${API_URL}/my?${params.toString()}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            )

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Không thể tải danh sách dự án.',
                    ),
                )
            }

            const data: ProjectResponse = await response.json()

            setProjects(data.content ?? [])
            setTotalPages(data.totalPages ?? 0)
            setTotalElements(data.totalElements ?? 0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể tải danh sách dự án.',
            )
        } finally {
            setLoading(false)
        }
    }, [page, searchKeyword, statusFilter, token])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadLookups()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadLookups])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadProjects()
        }, 0)

        return () => window.clearTimeout(timer)
    }, [loadProjects, refreshKey])

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setPage(0)
        setSearchKeyword(keyword.trim())
    }

    function handleResetSearch() {
        setKeyword('')
        setSearchKeyword('')
        setStatusFilter('')
        setPage(0)
    }

    function openCreateModal() {
        setEditingProject(null)
        setShowFormModal(true)
    }

    function openEditModal(project: Project) {
        setEditingProject(project)
        setShowFormModal(true)
    }

    function closeFormModal() {
        setShowFormModal(false)
        setEditingProject(null)
    }

    async function handleDelete(project: Project) {
        if (!token) {
            return
        }

        if (
            !window.confirm(
                `Bạn có chắc muốn xóa dự án "${
                    project.name || `#${project.id}`
                }"?`,
            )
        ) {
            return
        }

        try {
            setError('')
            setMessage('')

            const response = await fetch(
                `${API_URL}/${project.id}`,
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
                        'Không thể xóa dự án.',
                    ),
                )
            }

            setMessage(
                `Đã xóa dự án "${
                    project.name || `#${project.id}`
                }".`,
            )

            if (projects.length === 1 && page > 0) {
                setPage((current) => current - 1)
            } else {
                setRefreshKey((value) => value + 1)
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Không thể xóa dự án.',
            )
        }
    }

    return (
        <div>
            <div className="account-card mb-4">
                <div className="account-section-header d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div>
                        <h1>Dự án của tôi</h1>
                        <p className="text-secondary mb-0">
                            Tạo dự án để gắn vào tin đăng bất động sản.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={openCreateModal}
                    >
                        <i className="bi bi-plus-circle me-2" aria-hidden="true" />
                        Thêm dự án
                    </button>
                </div>

                <div className="account-section-body">
                    <div className="alert alert-info" role="status">
                        <i className="bi bi-info-circle me-2" aria-hidden="true" />
                        Dự án mới tạo hoặc sau khi chỉnh sửa cần được Admin
                        duyệt trước khi chọn khi đăng tin.
                    </div>

                    {error && (
                        <div className="alert alert-danger" role="alert">
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className="alert alert-success" role="status">
                            {message}
                        </div>
                    )}

                    <form
                        className="row g-2 align-items-end mb-3"
                        onSubmit={handleSearch}
                    >
                        <div className="col-md-5">
                            <label
                                htmlFor="project-keyword"
                                className="form-label fw-semibold"
                            >
                                Tìm kiếm
                            </label>
                            <input
                                id="project-keyword"
                                className="form-control"
                                placeholder="Tên hoặc địa chỉ dự án..."
                                value={keyword}
                                onChange={(event) =>
                                    setKeyword(event.target.value)
                                }
                            />
                        </div>

                        <div className="col-md-3">
                            <label
                                htmlFor="project-status"
                                className="form-label fw-semibold"
                            >
                                Trạng thái
                            </label>
                            <select
                                id="project-status"
                                className="form-select"
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value)
                                    setPage(0)
                                }}
                            >
                                <option value="">Tất cả</option>
                                <option value="PENDING">Chờ duyệt</option>
                                <option value="APPROVED">Đã duyệt</option>
                                <option value="REJECTED">Từ chối</option>
                            </select>
                        </div>

                        <div className="col-md-4 d-flex gap-2">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                            >
                                Tìm
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={loading}
                                onClick={handleResetSearch}
                            >
                                Xóa lọc
                            </button>
                        </div>
                    </form>

                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th className="ps-3">ID</th>
                                    <th>Tên dự án</th>
                                    <th>Địa chỉ</th>
                                    <th>Tỉnh/Quận</th>
                                    <th className="text-end">Số căn hộ</th>
                                    <th>Trạng thái</th>
                                    <th className="pe-3">Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="text-center py-4"
                                        >
                                            Đang tải dự án...
                                        </td>
                                    </tr>
                                ) : projects.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="text-center text-secondary py-4"
                                        >
                                            Bạn chưa có dự án nào.
                                        </td>
                                    </tr>
                                ) : (
                                    projects.map((project) => (
                                        <tr key={project.id}>
                                            <td className="ps-3">{project.id}</td>
                                            <td className="fw-semibold">
                                                <Link
                                                    to={`/projects/${project.id}`}
                                                    className="text-decoration-none"
                                                >
                                                    {project.name || '—'}
                                                </Link>
                                            </td>
                                            <td>{project.address || '—'}</td>
                                            <td>
                                                {[
                                                    project.districtId != null
                                                        ? districtMap.get(
                                                              project.districtId,
                                                          )
                                                        : null,
                                                    project.provinceId != null
                                                        ? provinceMap.get(
                                                              project.provinceId,
                                                          )
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ') || '—'}
                                            </td>
                                            <td className="text-end">
                                                {project.numApartment ?? '—'}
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
                                                        <div className="small text-danger mt-1">
                                                            {project.approvalNote}
                                                        </div>
                                                    )}
                                            </td>
                                            <td className="pe-3">
                                                <div className="d-flex flex-wrap gap-1">
                                                    <Link
                                                        to={`/projects/${project.id}`}
                                                        className="btn btn-outline-primary btn-sm"
                                                    >
                                                        Xem
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-success btn-sm"
                                                        onClick={() =>
                                                            openEditModal(project)
                                                        }
                                                    >
                                                        Sửa
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger btn-sm"
                                                        onClick={() => {
                                                            void handleDelete(
                                                                project,
                                                            )
                                                        }}
                                                    >
                                                        Xóa
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page === 0 || loading}
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                            >
                                ← Trang trước
                            </button>
                            <span className="small text-secondary">
                                Trang {page + 1} / {totalPages}
                            </span>
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page + 1 >= totalPages || loading}
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                            >
                                Trang sau →
                            </button>
                        </div>
                    )}

                    <p className="small text-secondary mt-3 mb-0">
                        Tổng số: {totalElements} dự án.
                    </p>
                </div>
            </div>

            <div className="account-card">
                <div className="account-section-body d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span className="text-secondary small">
                        Sau khi có dự án đã duyệt, bạn có thể chọn dự án khi
                        đăng tin bất động sản.
                    </span>
                    <Link
                        to="/properties/create"
                        className="btn btn-outline-primary btn-sm"
                    >
                        <i
                            className="bi bi-plus-circle me-1"
                            aria-hidden="true"
                        />
                        Đăng tin bất động sản
                    </Link>
                </div>
            </div>

            {showFormModal && (
                <ProjectFormModal
                    project={editingProject ?? undefined}
                    onClose={closeFormModal}
                    onSaved={(savedProject) => {
                        setMessage(
                            editingProject
                                ? `Đã cập nhật dự án "${
                                      savedProject.name ||
                                      `#${savedProject.id}`
                                  }". Dự án sẽ chờ Admin duyệt lại.`
                                : `Đã tạo dự án "${
                                      savedProject.name ||
                                      `#${savedProject.id}`
                                  }". Vui lòng chờ Admin duyệt.`,
                        )

                        setPage(0)
                        setRefreshKey((value) => value + 1)
                    }}
                />
            )}
        </div>
    )
}
