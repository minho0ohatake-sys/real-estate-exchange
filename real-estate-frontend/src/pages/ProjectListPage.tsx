import { API_ORIGIN, API_ROOT } from '../config/api'

import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import SearchableSelect from '../components/SearchableSelect'
import type { Project, ProjectResponse } from '../types/project'

const API_URL = API_ROOT
const PAGE_SIZE = 9

const fallbackImages = [
    '/images/house-1.jpg',
    '/images/house-2.jpg',
    '/images/house-3.jpg',
    '/images/house-4.jpg',
]

interface LookupItem {
    id: number
    name: string | null
}

type LookupResponse<T> = {
    content: T[]
}

// Một số API danh mục trả mảng, một số trả Page của Spring.
function toItems<T>(data: T[] | LookupResponse<T>): T[] {
    return Array.isArray(data) ? data : data.content ?? []
}

function toImageUrl(photo: string | null | undefined, id: number): string {
    const first = photo?.split(',')[0]?.trim()

    if (!first) {
        return fallbackImages[Math.abs(id) % fallbackImages.length]
    }

    if (/^https?:\/\//i.test(first)) {
        return first
    }

    if (first.startsWith('/uploads/')) {
        return `${API_ORIGIN}${first}`
    }

    if (first.startsWith('/')) {
        return first
    }

    return `/images/${first}`
}

/**
 * Trang danh sách dự án công khai.
 * Chỉ hiển thị các dự án đã được duyệt.
 */
export default function ProjectListPage() {
    const [projects, setProjects] = useState<Project[]>([])
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)

    const [keyword, setKeyword] = useState('')
    const [searchKeyword, setSearchKeyword] = useState('')
    const [provinceId, setProvinceId] = useState('')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [provinces, setProvinces] = useState<LookupItem[]>([])
    const [districts, setDistricts] = useState<LookupItem[]>([])
    const [investors, setInvestors] = useState<LookupItem[]>([])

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

    // Tải danh mục địa giới và chủ đầu tư.
    useEffect(() => {
        const controller = new AbortController()

        async function loadLookups() {
            try {
                const [provinceRes, districtRes, investorRes] =
                    await Promise.all([
                        fetch(`${API_URL}/provinces`, {
                            signal: controller.signal,
                        }),
                        fetch(`${API_URL}/districts`, {
                            signal: controller.signal,
                        }),
                        fetch(`${API_URL}/investors`, {
                            signal: controller.signal,
                        }),
                    ])

                if (provinceRes.ok) {
                    setProvinces(toItems(await provinceRes.json()))
                }

                if (districtRes.ok) {
                    setDistricts(toItems(await districtRes.json()))
                }

                if (investorRes.ok) {
                    setInvestors(toItems(await investorRes.json()))
                }
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }
                // Không chặn trang nếu danh mục lỗi.
            }
        }

        void loadLookups()

        return () => controller.abort()
    }, [])

    // Tải danh sách dự án đã duyệt.
    useEffect(() => {
        const controller = new AbortController()

        async function loadProjects() {
            try {
                setLoading(true)
                setError('')

                const params = new URLSearchParams()
                params.set('page', String(page))
                params.set('size', String(PAGE_SIZE))

                if (searchKeyword.trim()) {
                    params.set('keyword', searchKeyword.trim())
                }

                if (provinceId) {
                    params.set('provinceId', provinceId)
                }

                const response = await fetch(
                    `${API_URL}/projects/search?${params.toString()}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error(
                        `Không thể tải danh sách dự án (${response.status}).`,
                    )
                }

                const data: ProjectResponse = await response.json()
                setProjects(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải danh sách dự án.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadProjects()

        return () => controller.abort()
    }, [page, provinceId, searchKeyword])

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setPage(0)
        setSearchKeyword(keyword.trim())
    }

    function handleReset() {
        setKeyword('')
        setSearchKeyword('')
        setProvinceId('')
        setPage(0)
    }

    function changePage(next: number) {
        setPage(next)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
                <div>
                    <h1 className="h3 fw-bold mb-1">Dự án bất động sản</h1>
                    <p className="text-secondary mb-0">
                        Khám phá các dự án đã được duyệt trên hệ thống.
                    </p>
                </div>

                <span className="text-secondary small">
                    {totalElements} dự án
                </span>
            </div>

            <form
                className="card shadow-sm mb-4"
                onSubmit={handleSearch}
            >
                <div className="card-body">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-lg-5">
                            <label
                                htmlFor="project-keyword"
                                className="form-label"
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

                        <div className="col-12 col-lg-4">
                            <label
                                htmlFor="project-province"
                                className="form-label"
                            >
                                Tỉnh/Thành phố
                            </label>
                            <SearchableSelect
                                id="project-province"
                                value={provinceId}
                                options={provinces.map((province) => ({
                                    value: String(province.id),
                                    label: province.name || `Tỉnh #${province.id}`,
                                }))}
                                onChange={(value) => {
                                    setProvinceId(value)
                                    setPage(0)
                                }}
                                placeholder="Tất cả tỉnh/thành phố"
                                searchPlaceholder="Tìm tỉnh/thành phố..."
                            />
                        </div>

                        <div className="col-12 col-lg-3 d-flex gap-2">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                            >
                                Tìm kiếm
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={loading}
                                onClick={handleReset}
                            >
                                Xóa lọc
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Đang tải...</span>
                    </div>
                    <p className="mt-3">Đang tải danh sách dự án...</p>
                </div>
            ) : error ? (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            ) : projects.length === 0 ? (
                <div className="alert alert-info">
                    Không tìm thấy dự án phù hợp.
                </div>
            ) : (
                <>
                    <div className="row g-4">
                        {projects.map((project) => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={project.id}
                            >
                                <article className="card h-100 shadow-sm">
                                    <Link
                                        to={`/projects/${project.id}`}
                                        className="text-decoration-none text-reset"
                                    >
                                        <img
                                            src={toImageUrl(
                                                project.photo,
                                                project.id,
                                            )}
                                            className="card-img-top property-image"
                                            alt={
                                                project.name ||
                                                'Dự án bất động sản'
                                            }
                                            onError={(event) => {
                                                event.currentTarget.onerror =
                                                    null
                                                event.currentTarget.src =
                                                    '/images/real-estate-placeholder.svg'
                                            }}
                                        />

                                        <div className="card-body d-flex flex-column">
                                            <h2 className="h5 card-title">
                                                {project.name ||
                                                    `Dự án #${project.id}`}
                                            </h2>

                                            {project.slogan && (
                                                <p className="text-secondary small mb-2">
                                                    {project.slogan}
                                                </p>
                                            )}

                                            <p className="small mb-3">
                                                <i
                                                    className="bi bi-geo-alt me-1 text-danger"
                                                    aria-hidden="true"
                                                />
                                                {[
                                                    project.address,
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
                                                    .join(', ') ||
                                                    'Chưa cập nhật địa chỉ'}
                                            </p>

                                            <div className="row g-2 small text-secondary mt-auto">
                                                <div className="col-6">
                                                    <div>Chủ đầu tư</div>
                                                    <div className="fw-semibold text-dark text-truncate">
                                                        {(project.investor !=
                                                            null &&
                                                            investorMap.get(
                                                                project.investor,
                                                            )) ||
                                                            '—'}
                                                    </div>
                                                </div>

                                                <div className="col-6 text-end">
                                                    <div>Số căn hộ</div>
                                                    <div className="fw-semibold text-dark">
                                                        {project.numApartment ??
                                                            '—'}
                                                    </div>
                                                </div>

                                                <div className="col-6">
                                                    <div>Diện tích</div>
                                                    <div className="fw-semibold text-dark">
                                                        {project.acreage != null
                                                            ? `${project.acreage.toLocaleString('vi-VN')} m²`
                                                            : '—'}
                                                    </div>
                                                </div>

                                                <div className="col-6 text-end">
                                                    <div>Số tòa</div>
                                                    <div className="fw-semibold text-dark">
                                                        {project.numBlock ?? '—'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>

                                    <div className="card-footer bg-white">
                                        <Link
                                            to={`/projects/${project.id}`}
                                            className="btn btn-outline-primary btn-sm w-100"
                                        >
                                            Xem chi tiết dự án
                                        </Link>
                                    </div>
                                </article>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page === 0}
                                onClick={() => changePage(page - 1)}
                            >
                                ← Trang trước
                            </button>
                            <span className="small text-secondary">
                                Trang {page + 1} / {totalPages}
                            </span>
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                disabled={page + 1 >= totalPages}
                                onClick={() => changePage(page + 1)}
                            >
                                Trang sau →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
