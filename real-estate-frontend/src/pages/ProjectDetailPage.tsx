import { API_ORIGIN, API_ROOT } from '../config/api'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { RealEstate, RealEstateResponse } from '../types/realEstate'
import type { Project } from '../types/project'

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

function toItems<T>(data: T[] | LookupResponse<T>): T[] {
    return Array.isArray(data) ? data : data.content ?? []
}

function formatPrice(property: RealEstate): string {
    const price =
        property.request === 3 || property.request === 4
            ? property.priceRent
            : property.price

    if (price == null || price <= 0) {
        return 'Liên hệ để xác nhận giá'
    }

    return `${price.toLocaleString('vi-VN')} VND`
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
 * Trang chi tiết dự án: thông tin dự án và các tin đăng thuộc dự án.
 */
export default function ProjectDetailPage() {
    const { id } = useParams<{ id: string }>()
    const projectId = Number(id)

    const [project, setProject] = useState<Project | null>(null)
    const [listings, setListings] = useState<RealEstate[]>([])
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [totalElements, setTotalElements] = useState(0)

    const [loading, setLoading] = useState(true)
    const [listingsLoading, setListingsLoading] = useState(true)
    const [error, setError] = useState('')

    const [provinces, setProvinces] = useState<LookupItem[]>([])
    const [districts, setDistricts] = useState<LookupItem[]>([])
    const [investors, setInvestors] = useState<LookupItem[]>([])
    const [utilities, setUtilities] = useState<LookupItem[]>([])
    const [regionLinks, setRegionLinks] = useState<LookupItem[]>([])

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

    const utilityMap = useMemo(
        () => new Map(utilities.map((item) => [item.id, item.name])),
        [utilities],
    )

    const regionLinkMap = useMemo(
        () => new Map(regionLinks.map((item) => [item.id, item.name])),
        [regionLinks],
    )

    const utilityNames = useMemo(
        () =>
            (project?.utilities ?? '')
                .split(',')
                .map((value) => Number(value.trim()))
                .filter((value) => Number.isFinite(value))
                .map(
                    (value) =>
                        utilityMap.get(value) ?? `Tiện ích #${value}`,
                ),
        [project?.utilities, utilityMap],
    )

    const regionLinkNames = useMemo(
        () =>
            (project?.regionLink ?? '')
                .split(',')
                .map((value) => Number(value.trim()))
                .filter((value) => Number.isFinite(value))
                .map(
                    (value) =>
                        regionLinkMap.get(value) ??
                        `Liên kết vùng #${value}`,
                ),
        [project?.regionLink, regionLinkMap],
    )

    // Tải thông tin dự án.
    useEffect(() => {
        if (!Number.isFinite(projectId) || projectId < 0) {
            const timer = window.setTimeout(() => {
                setError('Mã dự án không hợp lệ.')
                setLoading(false)
            }, 0)

            return () => window.clearTimeout(timer)
        }

        const controller = new AbortController()

        async function loadProject() {
            try {
                setLoading(true)
                setError('')

                const response = await fetch(
                    `${API_URL}/projects/${projectId}`,
                    { signal: controller.signal },
                )

                if (response.status === 404) {
                    throw new Error(
                        'Không tìm thấy dự án hoặc dự án chưa được duyệt.',
                    )
                }

                if (!response.ok) {
                    throw new Error(`Không thể tải dự án (${response.status}).`)
                }

                const data: Project = await response.json()
                setProject(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải thông tin dự án.',
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadProject()

        return () => controller.abort()
    }, [projectId])

    // Tải danh sách tin đăng thuộc dự án.
    useEffect(() => {
        if (!Number.isFinite(projectId) || projectId < 0) {
            return
        }

        const controller = new AbortController()

        async function loadListings() {
            try {
                setListingsLoading(true)

                const params = new URLSearchParams()
                params.set('page', String(page))
                params.set('size', String(PAGE_SIZE))

                const response = await fetch(
                    `${API_URL}/projects/${projectId}/real-estates?${params.toString()}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error('Không thể tải tin đăng của dự án.')
                }

                const data: RealEstateResponse = await response.json()
                setListings(data.content ?? [])
                setTotalPages(data.totalPages ?? 0)
                setTotalElements(data.totalElements ?? 0)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setListings([])
            } finally {
                if (!controller.signal.aborted) {
                    setListingsLoading(false)
                }
            }
        }

        void loadListings()

        return () => controller.abort()
    }, [page, projectId])

    // Tải danh mục để hiển thị tên thay vì mã.
    useEffect(() => {
        const controller = new AbortController()

        async function loadLookups() {
            try {
                const [provinceRes, investorRes, utilityRes, regionRes] =
                    await Promise.all([
                        fetch(`${API_URL}/provinces`, {
                            signal: controller.signal,
                        }),
                        fetch(`${API_URL}/investors`, {
                            signal: controller.signal,
                        }),
                        fetch(`${API_URL}/utilities?page=0&size=100`, {
                            signal: controller.signal,
                        }),
                        fetch(`${API_URL}/region-links?page=0&size=100`, {
                            signal: controller.signal,
                        }),
                    ])

                if (provinceRes.ok) {
                    setProvinces(toItems(await provinceRes.json()))
                }

                if (investorRes.ok) {
                    setInvestors(toItems(await investorRes.json()))
                }

                if (utilityRes.ok) {
                    setUtilities(
                        toItems(await utilityRes.json()),
                    )
                }

                if (regionRes.ok) {
                    setRegionLinks(
                        toItems(await regionRes.json()),
                    )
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

    // Tải quận/huyện theo tỉnh của dự án.
    useEffect(() => {
        if (!project?.provinceId) {
            const timer = window.setTimeout(() => {
                setDistricts([])
            }, 0)

            return () => window.clearTimeout(timer)
        }

        const controller = new AbortController()

        async function loadDistricts() {
            try {
                const response = await fetch(
                    `${API_URL}/districts?provinceId=${project?.provinceId}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    return
                }

                setDistricts(toItems(await response.json()))
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setDistricts([])
            }
        }

        void loadDistricts()

        return () => controller.abort()
    }, [project?.provinceId])

    const goToPage = useCallback((next: number) => {
        setPage(next)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }, [])

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Đang tải...</span>
                </div>
                <p className="mt-3">Đang tải thông tin dự án...</p>
            </div>
        )
    }

    if (error || !project) {
        return (
            <div className="container py-5">
                <div className="alert alert-warning" role="alert">
                    {error || 'Không tìm thấy dự án.'}
                </div>

                <Link to="/properties" className="btn btn-primary">
                    ← Về danh sách bất động sản
                </Link>
            </div>
        )
    }

    const provinceName = project.provinceId
        ? provinceMap.get(project.provinceId)
        : null
    const districtName = project.districtId
        ? districtMap.get(project.districtId)
        : null
    const investorName = project.investor
        ? investorMap.get(project.investor)
        : null
    const cover = toImageUrl(project.photo, project.id)

    return (
        <div className="container py-4">
            <nav aria-label="breadcrumb">
                <ol className="breadcrumb">
                    <li className="breadcrumb-item">
                        <Link to="/">Trang chủ</Link>
                    </li>
                    <li className="breadcrumb-item">
                        <Link to="/properties">Bất động sản</Link>
                    </li>
                    <li className="breadcrumb-item active" aria-current="page">
                        {project.name || `Dự án #${project.id}`}
                    </li>
                </ol>
            </nav>

            <section className="card shadow-sm mb-4">
                <div className="row g-0">
                    <div className="col-12 col-lg-5">
                        <img
                            src={cover}
                            alt={project.name || 'Dự án'}
                            className="img-fluid w-100 h-100"
                            style={{
                                objectFit: 'cover',
                                minHeight: 260,
                                maxHeight: 420,
                                borderTopLeftRadius: 8,
                                borderBottomLeftRadius: 8,
                            }}
                            onError={(event) => {
                                event.currentTarget.onerror = null
                                event.currentTarget.src =
                                    '/images/real-estate-placeholder.svg'
                            }}
                        />
                    </div>

                    <div className="col-12 col-lg-7">
                        <div className="card-body">
                            <h1 className="h3 fw-bold mb-2">
                                {project.name || `Dự án #${project.id}`}
                            </h1>

                            {project.slogan && (
                                <p className="text-secondary mb-3">
                                    {project.slogan}
                                </p>
                            )}

                            <p className="mb-3">
                                <i
                                    className="bi bi-geo-alt me-2 text-danger"
                                    aria-hidden="true"
                                />
                                {[project.address, districtName, provinceName]
                                    .filter(Boolean)
                                    .join(', ') || 'Chưa cập nhật địa chỉ'}
                            </p>

                            <div className="row g-3">
                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Chủ đầu tư
                                    </div>
                                    <div className="fw-semibold">
                                        {investorName || '—'}
                                    </div>
                                </div>

                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Diện tích dự án
                                    </div>
                                    <div className="fw-semibold">
                                        {project.acreage != null
                                            ? `${project.acreage.toLocaleString('vi-VN')} m²`
                                            : '—'}
                                    </div>
                                </div>

                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Diện tích xây dựng
                                    </div>
                                    <div className="fw-semibold">
                                        {project.constructArea != null
                                            ? `${project.constructArea.toLocaleString('vi-VN')} m²`
                                            : '—'}
                                    </div>
                                </div>

                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Số tòa
                                    </div>
                                    <div className="fw-semibold">
                                        {project.numBlock ?? '—'}
                                    </div>
                                </div>

                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Số tầng
                                    </div>
                                    <div className="fw-semibold">
                                        {project.numFloors || '—'}
                                    </div>
                                </div>

                                <div className="col-6 col-md-4">
                                    <div className="text-secondary small">
                                        Số căn hộ
                                    </div>
                                    <div className="fw-semibold">
                                        {project.numApartment ?? '—'}
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex flex-wrap gap-2 mt-4">
                                <a
                                    href="#project-listings"
                                    className="btn btn-primary"
                                >
                                    <i
                                        className="bi bi-buildings me-2"
                                        aria-hidden="true"
                                    />
                                    Xem tin đăng của dự án
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {(project.description || utilityNames.length > 0
                || regionLinkNames.length > 0) && (
                <section className="card mb-4">
                    <div className="card-body">
                        <h2 className="h5 fw-bold mb-3">
                            Giới thiệu dự án
                        </h2>

                        {project.description && (
                            <p
                                className="mb-3"
                                style={{ whiteSpace: 'pre-line' }}
                            >
                                {project.description}
                            </p>
                        )}

                        {utilityNames.length > 0 && (
                            <div className="mb-3">
                                <div className="fw-semibold mb-2">
                                    Tiện ích
                                </div>
                                <div className="d-flex flex-wrap gap-2">
                                    {utilityNames.map((name) => (
                                        <span
                                            key={name}
                                            className="badge text-bg-light border"
                                        >
                                            {name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {regionLinkNames.length > 0 && (
                            <div>
                                <div className="fw-semibold mb-2">
                                    Liên kết vùng
                                </div>
                                <div className="d-flex flex-wrap gap-2">
                                    {regionLinkNames.map((name) => (
                                        <span
                                            key={name}
                                            className="badge text-bg-light border"
                                        >
                                            {name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            <section id="project-listings">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h2 className="h5 fw-bold mb-0">
                        Tin đăng thuộc dự án
                    </h2>
                    <span className="text-secondary small">
                        {totalElements} tin đăng
                    </span>
                </div>

                {listingsLoading ? (
                    <div className="text-center py-4">
                        <div
                            className="spinner-border text-primary"
                            role="status"
                        >
                            <span className="visually-hidden">
                                Đang tải...
                            </span>
                        </div>
                    </div>
                ) : listings.length === 0 ? (
                    <div className="alert alert-info">
                        Dự án chưa có tin đăng nào đã được duyệt.
                    </div>
                ) : (
                    <div className="row g-4">
                        {listings.map((property) => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={property.id}
                            >
                                <article className="card h-100 shadow-sm">
                                    <Link
                                        to={`/properties/${property.id}`}
                                        className="text-decoration-none text-reset"
                                    >
                                        <img
                                            src={toImageUrl(
                                                property.photo,
                                                property.id,
                                            )}
                                            className="card-img-top property-image"
                                            alt={
                                                property.title ||
                                                'Bất động sản'
                                            }
                                            onError={(event) => {
                                                event.currentTarget.onerror =
                                                    null
                                                event.currentTarget.src =
                                                    '/images/real-estate-placeholder.svg'
                                            }}
                                        />

                                        <div className="card-body d-flex flex-column">
                                            <h3 className="h5 card-title">
                                                {property.title ||
                                                    `Bất động sản #${property.id}`}
                                            </h3>

                                            <p className="text-secondary small">
                                                {property.address ||
                                                    'Chưa cập nhật địa chỉ'}
                                            </p>

                                            <p className="fw-bold text-primary mb-2">
                                                {formatPrice(property)}
                                            </p>

                                            <p className="mb-2">
                                                Diện tích:{' '}
                                                {property.acreage != null
                                                    ? `${property.acreage} m²`
                                                    : 'Chưa cập nhật'}
                                            </p>

                                            <p className="text-secondary small mb-0">
                                                {property.bedroom ?? '—'} phòng
                                                ngủ · {property.bath ?? '—'}{' '}
                                                phòng tắm
                                            </p>
                                        </div>
                                    </Link>
                                </article>
                            </div>
                        ))}
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                        <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            disabled={page === 0}
                            onClick={() => goToPage(page - 1)}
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
                            onClick={() => goToPage(page + 1)}
                        >
                            Trang sau →
                        </button>
                    </div>
                )}
            </section>
        </div>
    )
}
