import { API_ORIGIN, API_ROOT } from './config/api'

import './App.css';
import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SearchableSelect from './components/SearchableSelect'
import { PROPERTY_TYPE_OPTIONS } from './constants/realEstateOptions'
import type { RealEstate, RealEstateResponse } from './types/realEstate'

const LATEST_API_URL = `${API_ROOT}/real-estates/latest`

const fallbackImages = [
  '/images/house-1.jpg',
  '/images/house-2.jpg',
  '/images/house-3.jpg',
  '/images/house-4.jpg',
]

/** Lấy URL ảnh đại diện của tin đăng. */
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

/** Giá hiển thị: tin thuê dùng giá thuê, còn lại dùng giá bán. */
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

function App() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState('')

  const [latest, setLatest] = useState<RealEstate[]>([])
  const [loadingLatest, setLoadingLatest] = useState(true)

  // Tải các tin đăng mới nhất đã duyệt cho trang chủ.
  useEffect(() => {
    const controller = new AbortController()

    async function loadLatest() {
      try {
        setLoadingLatest(true)

        const response = await fetch(
          `${LATEST_API_URL}?limit=6`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          return
        }

        const data: RealEstateResponse | RealEstate[] =
          await response.json()

        setLatest(Array.isArray(data) ? data : data.content ?? [])
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return
        }

        setLatest([])
      } finally {
        if (!controller.signal.aborted) {
          setLoadingLatest(false)
        }
      }
    }

    void loadLatest()

    return () => controller.abort()
  }, [])

  function handleSearch(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()

    const params = new URLSearchParams()

    if (keyword.trim()) {
      params.set('keyword', keyword.trim())
    }

    if (type) {
      params.set('type', type)
    }

    const query = params.toString()

    navigate(query ? `/properties?${query}` : '/properties')
  }

  return (
    <>
      {/* Banner chính */}
      <header className="home-hero">
        <div className="container py-5">
          <div className="row align-items-center py-lg-5">
            <div className="col-lg-8">
              <span className="badge text-bg-warning mb-3">
                Nền tảng bất động sản
              </span>

              <h1 className="display-5 fw-bold mb-3">
                Tìm ngôi nhà phù hợp với bạn
              </h1>

              <p className="lead mb-4">
                Khám phá thông tin nhà đất, căn hộ và dự án bất động sản
                trên một nền tảng duy nhất.
              </p>

              <form
                className="search-panel bg-white rounded-3 shadow p-3 p-md-4"
                onSubmit={handleSearch}
              >
                <div className="row g-3">
                  <div className="col-md-7">
                    <label htmlFor="keyword" className="form-label fw-semibold">
                      Từ khóa
                    </label>

                    <input
                      id="keyword"
                      type="text"
                      className="form-control form-control-lg"
                      placeholder="Nhập tên hoặc địa chỉ bất động sản"
                      value={keyword}
                      onChange={(event) => setKeyword(event.target.value)}
                    />
                  </div>

                  <div className="col-md-5">
                    <label htmlFor="type" className="form-label fw-semibold">
                      Loại bất động sản
                    </label>

                    <SearchableSelect
                      id="type"
                      className="form-control-lg"
                      value={type}
                      options={PROPERTY_TYPE_OPTIONS}
                      onChange={setType}
                      placeholder="Tất cả loại bất động sản"
                      searchPlaceholder="Tìm loại bất động sản..."
                    />
                  </div>

                  <div className="col-12">
                    <button
                      className="btn btn-primary btn-lg w-100"
                      type="submit"
                    >
                      Tìm kiếm bất động sản
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Bất động sản mới nhất */}
        <section className="container py-5">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <h2 className="fw-bold mb-1">Bất động sản mới nhất</h2>
              <p className="text-secondary mb-0">
                Những tin đăng vừa được cập nhật trên hệ thống.
              </p>
            </div>

            <Link
              to="/properties"
              className="btn btn-outline-primary"
            >
              Xem tất cả →
            </Link>
          </div>

          {loadingLatest ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Đang tải...</span>
              </div>
              <p className="text-secondary mt-3 mb-0">
                Đang tải bất động sản mới nhất...
              </p>
            </div>
          ) : latest.length === 0 ? (
            <div className="alert alert-info">
              Chưa có tin đăng nào đã được duyệt.
            </div>
          ) : (
            <div className="row g-4">
              {latest.map((property) => (
                <div className="col-md-6 col-lg-4" key={property.id}>
                  <article className="card h-100 shadow-sm">
                    <Link
                      to={`/properties/${property.id}`}
                      className="text-decoration-none text-reset"
                    >
                      <img
                        src={toImageUrl(property.photo, property.id)}
                        className="card-img-top property-image"
                        alt={property.title || 'Bất động sản'}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.onerror = null
                          event.currentTarget.src =
                            '/images/real-estate-placeholder.svg'
                        }}
                      />

                      <div className="card-body d-flex flex-column">
                        <h3 className="h5 card-title">
                          {property.title ||
                            `Bất động sản #${property.id}`}
                        </h3>

                        <p className="text-secondary small mb-2">
                          {property.address || 'Chưa cập nhật địa chỉ'}
                        </p>

                        <p className="fw-bold text-primary mb-2">
                          {formatPrice(property)}
                        </p>

                        <p className="small mb-0">
                          Diện tích:{' '}
                          {property.acreage != null
                            ? `${property.acreage} m²`
                            : 'Chưa cập nhật'}
                          {' · '}
                          {property.bedroom ?? '—'} phòng ngủ
                          {' · '}
                          {property.bath ?? '—'} phòng tắm
                        </p>
                      </div>
                    </Link>
                  </article>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Các danh mục bất động sản */}
        <section className="container py-5">
          <div className="text-center mb-4">
            <h2 className="fw-bold">Khám phá bất động sản</h2>
            <p className="text-secondary">
              Tìm kiếm thông tin phù hợp với nhu cầu của bạn.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-md-4">
              <div className="card home-category-card h-100 border-0 shadow-sm">
                <Link to="/properties?request=0">
                  <img
                    src="/images/house-sale.jpeg"
                    className="home-category-image"
                    alt="Nhà đất bán"
                    loading="lazy"
                  />
                </Link>
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">
                    <Link
                      to="/properties?request=0"
                      className="text-decoration-none text-reset"
                    >
                      Nhà đất bán
                    </Link>
                  </h3>
                  <p className="text-secondary mb-3">
                    Khám phá các tin đăng mua bán nhà đất.
                  </p>
                  <Link
                    to="/properties?request=0"
                    className="btn btn-outline-primary"
                  >
                    Khám phá ngay
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="card home-category-card h-100 border-0 shadow-sm">
                <Link to="/properties?request=3">
                  <img
                    src="/images/house-rent.jpeg"
                    className="home-category-image"
                    alt="Căn hộ cho thuê"
                    loading="lazy"
                  />
                </Link>
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">
                    <Link
                      to="/properties?request=3"
                      className="text-decoration-none text-reset"
                    >
                      Bất động sản cho thuê
                    </Link>
                  </h3>
                  <p className="text-secondary mb-3">
                    Tìm nhà ở và mặt bằng phù hợp nhu cầu.
                  </p>
                  <Link
                    to="/properties?request=3"
                    className="btn btn-outline-primary"
                  >
                    Khám phá ngay
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="card home-category-card h-100 border-0 shadow-sm">
                <Link to="/projects">
                  <img
                    src="/images/real-estate-project.jpeg"
                    className="home-category-image"
                    alt="Dự án bất động sản"
                    loading="lazy"
                  />
                </Link>
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">
                    <Link
                      to="/projects"
                      className="text-decoration-none text-reset"
                    >
                      Dự án bất động sản
                    </Link>
                  </h3>
                  <p className="text-secondary mb-3">
                    Tìm hiểu các dự án và thông tin liên quan.
                  </p>
                  <Link
                    to="/projects"
                    className="btn btn-outline-primary"
                  >
                    Khám phá ngay
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

export default App
