import { API_ORIGIN } from '../../../config/api'

import { useEffect, useState } from 'react'
import type { Project } from '../../../types/project'

// Các thông tin cần thiết để hiển thị modal chi tiết dự án.
interface ProjectDetailModalProps {
    project: Project
    provinceName: string
    districtName: string
    investorName: string
    contractorName: string
    designUnitName: string
    onClose: () => void
}

// Xem đầy đủ thông tin và hình ảnh của một dự án.
function ProjectDetailModal({
    project,
    provinceName,
    districtName,
    investorName,
    contractorName,
    designUnitName,
    onClose,
}: ProjectDetailModalProps) {

    // Lưu tên tiện ích và liên kết vùng sau khi tra cứu API.
    const [utilitiesNames, setUtilitiesNames] = useState('Đang tải...')
    const [regionLinkNames, setRegionLinkNames] = useState('Đang tải...')

    // Chuyển danh sách ID thành danh sách tên thông qua API.
    useEffect(() => {
        let cancelled = false

        async function loadNames(
            value: string | null,
            endpoint: string,
        ): Promise<string> {
            if (!value?.trim()) {
                return '—'
            }

            // Tách chuỗi ID, ví dụ "1,2" thành [1, 2].
            const ids = [...new Set(
                value.split(',')
                    .map((item) => item.trim())
                    .filter(Boolean),
            )]

            const names = await Promise.all(
                ids.map(async (id) => {
                    // Nếu dữ liệu không phải ID số thì giữ nguyên.
                    if (!/^\d+$/.test(id)) {
                        return id
                    }

                    try {
                        const response = await fetch(
                            `${API_ORIGIN}/api/${endpoint}/${id}`,
                        )

                        if (!response.ok) {
                            return `#${id}`
                        }

                        const data: { id: number; name: string } =
                            await response.json()

                        return data.name || `#${id}`
                    } catch {
                        return `#${id}`
                    }
                }),
            )

            return names.join(', ')
        }

        async function fetchLookupNames() {
            const [utilities, regionLinks] = await Promise.all([
                loadNames(project.utilities, 'utilities'),
                loadNames(project.regionLink, 'region-links'),
            ])

            if (!cancelled) {
                setUtilitiesNames(utilities)
                setRegionLinkNames(regionLinks)
            }
        }

        void fetchLookupNames()

        return () => {
            cancelled = true
        }
    }, [project.utilities, project.regionLink])

    // Chuyển chuỗi ảnh phân cách bằng dấu phẩy thành danh sách URL.
    const photos = (project.photo ?? '')
        .split(',')
        .map((photo) => photo.trim())
        .filter(Boolean)
        .map((photo) =>
            photo.startsWith('http://') ||
                photo.startsWith('https://')
                ? photo
                : `${API_ORIGIN}${photo.startsWith('/') ? '' : '/'
                }${photo}`,
        )

    // Hiển thị dấu gạch ngang nếu thông tin chưa được nhập.
    function displayValue(
        value: string | number | null | undefined,
    ): string {
        return value != null && value !== ''
            ? String(value)
            : '—'
    }

    // Nhóm thông tin thành từng mục để dễ đọc và đối chiếu.
    const sections = [
        {
            title: 'Thông tin cơ bản',
            fields: [
                ['Mã dự án', `#${project.id}`],
                ['Tên dự án', displayValue(project.name)],
                ['Khẩu hiệu', displayValue(project.slogan)],
                ['Địa chỉ', displayValue(project.address)],
                ['Tỉnh/Thành phố', provinceName || '—'],
                ['Quận/Huyện', districtName || '—'],
            ],
        },
        {
            title: 'Quy mô dự án',
            fields: [
                [
                    'Diện tích dự án',
                    project.acreage != null
                        ? `${project.acreage} m²`
                        : '—',
                ],
                [
                    'Diện tích xây dựng',
                    project.constructArea != null
                        ? `${project.constructArea} m²`
                        : '—',
                ],
                ['Số tòa', displayValue(project.numBlock)],
                ['Số tầng', displayValue(project.numFloors)],
                ['Số căn hộ', displayValue(project.numApartment)],
                [
                    'Diện tích căn hộ',
                    displayValue(project.apartmentArea),
                ],
            ],
        },
        {
            title: 'Đơn vị thực hiện',
            fields: [
                ['Chủ đầu tư', investorName || '—'],
                ['Nhà thầu xây dựng', contractorName || '—'],
                ['Đơn vị thiết kế', designUnitName || '—'],
            ],
        },
        {
            title: 'Thông tin bổ sung',
            fields: [
                ['Tiện ích', utilitiesNames],
                ['Liên kết vùng', regionLinkNames],
                ['Vĩ độ', displayValue(project.latitude)],
                ['Kinh độ', displayValue(project.longitude)],
            ],
        },
    ]

    return (
        <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-detail-title"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2100,
                overflowY: 'auto',
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
            }}
            onClick={onClose}
        >
            <div
                className="modal-dialog modal-xl modal-dialog-scrollable"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="modal-content">
                    <div className="modal-header">
                        <h5
                            className="modal-title fw-bold"
                            id="project-detail-title"
                        >
                            <i
                                className="bi bi-building me-2"
                                aria-hidden="true"
                            />
                            Chi tiết dự án #{project.id}
                        </h5>

                        <button
                            type="button"
                            className="btn-close"
                            aria-label="Đóng"
                            onClick={onClose}
                        />
                    </div>

                    <div className="modal-body">
                        {/* Hiển thị tất cả ảnh đang được lưu trong trường photo. */}
                        <h6 className="fw-bold mb-3">Hình ảnh dự án</h6>

                        {photos.length > 0 ? (
                            <div className="row g-3 mb-4">
                                {photos.map((photo, index) => (
                                    <div
                                        className="col-6 col-md-4 col-lg-3"
                                        key={`${photo}-${index}`}
                                    >
                                        <img
                                            src={photo}
                                            alt={`Ảnh dự án ${index + 1}`}
                                            className="img-fluid w-100 rounded border"
                                            style={{
                                                height: 160,
                                                objectFit: 'cover',
                                            }}
                                            onError={(event) => {
                                                // Tránh trình duyệt lặp tải ảnh lỗi.
                                                event.currentTarget.style.display =
                                                    'none'
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-secondary mb-4">
                                Dự án chưa có hình ảnh.
                            </p>
                        )}

                        {/* Hiển thị mô tả riêng để người xem đọc đầy đủ. */}
                        <h6 className="fw-bold mb-2">Mô tả dự án</h6>
                        <p className="text-break mb-4">
                            {project.description ||
                                'Chưa có mô tả dự án.'}
                        </p>

                        <hr />

                        {sections.map((section) => (
                            <section
                                className="mb-4"
                                key={section.title}
                            >
                                <h6 className="fw-bold mb-3">
                                    {section.title}
                                </h6>

                                <div className="row g-3">
                                    {section.fields.map(
                                        ([label, value]) => (
                                            <div
                                                className="col-12 col-md-6 col-lg-4"
                                                key={label}
                                            >
                                                <div className="text-secondary small mb-1">
                                                    {label}
                                                </div>

                                                <div className="fw-medium text-break">
                                                    {value}
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            </section>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProjectDetailModal
