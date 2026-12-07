import { API_ORIGIN, API_ROOT } from '../../config/api'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Project } from '../../types/project'
import { getApiErrorMessage } from '../../utils/apiError'
import SearchableSelect from '../SearchableSelect'

// API dự án và API upload hình ảnh.
const PROJECT_API_URL = `${API_ROOT}/projects`
const UPLOAD_API_URL = `${API_ROOT}/uploads/images`
// Kiểu dữ liệu dùng chung cho các danh mục có ID và tên.
interface LookupItem {
    id: number
    name: string
}

// Kiểu dữ liệu API có phân trang.
interface LookupResponse<T> {
    content: T[]
    totalPages: number
    totalElements: number
}

// API danh mục có thể trả về mảng hoặc đối tượng phân trang.
type LookupData<T> = T[] | LookupResponse<T>

// Dữ liệu quận/huyện có thêm provinceId để lọc theo tỉnh.
interface DistrictLookup extends LookupItem {
    provinceId: number | null
}

/**
 * Chuyển giá trị từ API sang chuỗi để hiển thị trong input.
 * Giá trị null/undefined được đổi thành chuỗi rỗng.
 */
function toInput(value: string | number | null | undefined): string {
    return value == null ? '' : String(value)
}

/**
 * Chuyển chuỗi ID phân cách bằng dấu phẩy thành mảng số.
 * Dùng cho trường utilities và regionLink của dự án.
 */
function toIdList(value: string | null | undefined): number[] {
    if (!value) {
        return []
    }

    return value
        .split(',')
        .map((item) => Number(item.trim()))
        .filter((item) => Number.isFinite(item))
}

/**
 * Chuyển chuỗi đường dẫn ảnh phân cách bằng dấu phẩy thành mảng.
 */
function toPhotoList(value: string | null | undefined): string[] {
    if (!value) {
        return []
    }

    return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
}

/**
 * Ghép đường dẫn tương đối với địa chỉ backend để hiển thị ảnh.
 */
function toImageUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path
    }

    return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

// Khai báo các hàm mà component cha truyền xuống.
interface ProjectFormModalProps {
    // Đóng modal khi người dùng nhấn nút Đóng hoặc Hủy.
    onClose: () => void

    // Thông báo cho component cha khi tạo/cập nhật dự án thành công.
    onSaved: (project: Project) => void

    // Nếu có giá trị, modal chuyển sang chế độ chỉnh sửa.
    project?: Project
}

// Component hiển thị biểu mẫu thêm hoặc chỉnh sửa dự án.
function ProjectFormModal({
    onClose,
    onSaved,
    project,
}: ProjectFormModalProps) {
    // Chế độ chỉnh sửa khi có dự án được truyền vào.
    const isEdit = Boolean(project)

    // Trạng thái hiển thị thông báo khi gửi dữ liệu.
    const [loading, setLoading] = useState(false)

    // Lưu nội dung lỗi để thông báo cho người dùng.
    const [error, setError] = useState('')

    // Lưu danh sách dữ liệu địa chỉ.
    const [provinces, setProvinces] = useState<LookupItem[]>([])
    const [districts, setDistricts] = useState<DistrictLookup[]>([])
    const [wards, setWards] = useState<LookupItem[]>([])
    const [streets, setStreets] = useState<LookupItem[]>([])

    // Lưu danh sách các đơn vị tham gia dự án.
    const [investors, setInvestors] = useState<LookupItem[]>([])
    const [contractors, setContractors] = useState<LookupItem[]>([])
    const [designUnits, setDesignUnits] = useState<LookupItem[]>([])

    // Lưu danh sách tiện ích và liên kết vùng.
    const [utilities, setUtilities] = useState<LookupItem[]>([])
    const [regionLinks, setRegionLinks] = useState<LookupItem[]>([])

    // Lưu ID địa chỉ người dùng đang lựa chọn.
    const [provinceId, setProvinceId] = useState(() =>
        toInput(project?.provinceId))
    const [districtId, setDistrictId] = useState(() =>
        toInput(project?.districtId))
    const [wardId, setWardId] = useState(() =>
        toInput(project?.wardId))
    const [streetId, setStreetId] = useState(() =>
        toInput(project?.streetId))

    // Thông tin cơ bản của dự án
    const [name, setName] = useState(() => toInput(project?.name))
    const [slogan, setSlogan] = useState(() => toInput(project?.slogan))
    const [address, setAddress] = useState(() =>
        toInput(project?.address))
    const [description, setDescription] = useState(() =>
        toInput(project?.description))

    // Thông tin quy mô và diện tích dự án.
    const [acreage, setAcreage] = useState(() =>
        toInput(project?.acreage))
    const [constructArea, setConstructArea] = useState(() =>
        toInput(project?.constructArea))
    const [numBlock, setNumBlock] = useState(() =>
        toInput(project?.numBlock))
    const [numFloors, setNumFloors] = useState(() =>
        toInput(project?.numFloors))
    const [numApartment, setNumApartment] = useState(() =>
        toInput(project?.numApartment))
    const [apartmentArea, setApartmentArea] = useState(() =>
        toInput(project?.apartmentArea))

    // Lưu ID các đơn vị tham gia dự án.
    const [investorId, setInvestorId] = useState(() =>
        toInput(project?.investor))
    const [contractorId, setContractorId] = useState(() =>
        toInput(project?.constructionContractor))
    const [designUnitId, setDesignUnitId] = useState(() =>
        toInput(project?.designUnit))

    // Lưu danh sách ID tiện ích và liên kết vùng được chọn.
    const [selectedUtilities, setSelectedUtilities] = useState<number[]>(
        () => toIdList(project?.utilities),
    )
    const [selectedRegionLinks, setSelectedRegionLinks] = useState<number[]>(
        () => toIdList(project?.regionLink),
    )

    // Lưu tọa độ vị trí của dự án trên bản đồ.
    const [latitude, setLatitude] = useState(() =>
        toInput(project?.latitude))
    const [longitude, setLongitude] = useState(() =>
        toInput(project?.longitude))

    // Ảnh đã có trên server khi chỉnh sửa dự án.
    const [existingImages, setExistingImages] = useState<string[]>(
        () => toPhotoList(project?.photo),
    )

    // Lưu danh sách ảnh người dùng lựa chọn từ máy tính.
    const [selectedImages, setSelectedImages] = useState<File[]>([])

    // Chuyển dữ liệu danh mục sang options của SearchableSelect.
    // useMemo tránh tạo lại mảng lớn (xã/đường có thể hơn 10.000 phần tử).
    const provinceOptions = useMemo(
        () => provinces.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [provinces],
    )

    const districtOptions = useMemo(
        () => districts.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [districts],
    )

    const wardOptions = useMemo(
        () => wards.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [wards],
    )

    const streetOptions = useMemo(
        () => streets.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [streets],
    )

    const investorOptions = useMemo(
        () => investors.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [investors],
    )

    const contractorOptions = useMemo(
        () => contractors.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [contractors],
    )

    const designUnitOptions = useMemo(
        () => designUnits.map((item) => ({
            value: String(item.id),
            label: item.name,
        })),
        [designUnits],
    )

    // Lưu URL tạm để hiển thị ảnh xem trước.
    const [imagePreviews, setImagePreviews] = useState<string[]>([])

    // Giữ danh sách URL xem trước trong ref để có thể thu hồi khi đóng modal.
    const previewUrlsRef = useRef<string[]>([])

    // Thu hồi toàn bộ URL xem trước khi component bị gỡ khỏi giao diện.
    useEffect(() => {
        const previewUrls = previewUrlsRef.current

        return () => {
            previewUrls.forEach((url) => URL.revokeObjectURL(url))
            previewUrls.length = 0
        }
    }, [])

    // Tải các danh mục ban đầu khi modal được mở.
    useEffect(() => {
        // Tạo controller để hủy request nếu modal bị đóng.
        const controller = new AbortController()

        async function loadInitialLookups() {
            try {
                // Danh sách các API cần tải khi mở modal.
                // Hai API tiện ích và liên kết vùng dùng phân trang.
                // Yêu cầu kích thước 100 bản ghi mỗi trang để lấy đủ dữ liệu.
                const endpoints = [
                    `${API_ROOT}/provinces`,
                    `${API_ROOT}/investors`,
                    `${API_ROOT}/construction-contractors`,
                    `${API_ROOT}/design-units`,
                    `${API_ROOT}/utilities?page=0&size=100`,
                    `${API_ROOT}/region-links?page=0&size=100`,
                ]

                // Gọi đồng thời các API để tiết kiệm thời gian.
                const responses = await Promise.all(
                    endpoints.map((url) =>
                        fetch(url, { signal: controller.signal }),
                    ),
                )

                // Kiểm tra tất cả phản hồi HTTP.
                const failedResponse = responses.find(
                    (response) => !response.ok,
                )

                if (failedResponse) {
                    throw new Error(
                        `Không thể tải danh mục (HTTP ${failedResponse.status}).`,
                    )
                }

                // Đọc dữ liệu JSON từ các API.
                const [
                    provinceData,
                    investorData,
                    contractorData,
                    designUnitData,
                    utilityData,
                    regionLinkData,
                ] = await Promise.all(
                    responses.map(
                        (response) =>
                            response.json() as Promise<LookupData<LookupItem>>,
                    ),
                )

                // Chuẩn hóa dữ liệu: mảng thì lấy trực tiếp,
                // dữ liệu phân trang thì lấy danh sách trong content.
                function getLookupItems<T>(data: LookupData<T>): T[] {
                    return Array.isArray(data)
                        ? data
                        : data.content ?? []
                }

                // Cập nhật dữ liệu danh mục vào các state.
                setProvinces(getLookupItems(provinceData))
                setInvestors(getLookupItems(investorData))
                setContractors(getLookupItems(contractorData))
                setDesignUnits(getLookupItems(designUnitData))
                setUtilities(getLookupItems(utilityData))
                setRegionLinks(getLookupItems(regionLinkData))
            } catch (err) {
                // Không báo lỗi khi request bị hủy do đóng modal.
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải dữ liệu danh mục.',
                )
            }
        }

        void loadInitialLookups()

        // Hủy các request đang chạy khi component bị đóng.
        return () => controller.abort()
    }, [])
    // Khi người dùng chọn tỉnh, tải danh sách quận/huyện tương ứng.
    useEffect(() => {
        // Chưa chọn tỉnh thì chưa cần tải quận/huyện.
        if (!provinceId) {
            return
        }

        const controller = new AbortController()

        async function loadDistricts() {
            try {
                const response = await fetch(
                    `${API_ORIGIN}/api/districts?provinceId=${provinceId}`,
                    { signal: controller.signal },
                )

                if (!response.ok) {
                    throw new Error('Không thể tải danh sách quận/huyện.')
                }

                const data: DistrictLookup[] = await response.json()

                setDistricts(data)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Lỗi tải danh sách quận/huyện.',
                )
            }
        }

        void loadDistricts()

        return () => controller.abort()
    }, [provinceId])

    // Khi chọn quận/huyện, tải phường/xã và đường thuộc quận/huyện đó.
    useEffect(() => {
        if (!districtId) {
            return
        }

        const controller = new AbortController()

        async function loadDistrictDetails() {
            try {
                // Hai API đều lọc theo districtId.
                const [wardResponse, streetResponse] = await Promise.all([
                    fetch(
                        `${API_ORIGIN}/api/wards?districtId=${districtId}`,
                        { signal: controller.signal },
                    ),
                    fetch(
                        `${API_ORIGIN}/api/streets?districtId=${districtId}`,
                        { signal: controller.signal },
                    ),
                ])

                if (!wardResponse.ok || !streetResponse.ok) {
                    throw new Error('Không thể tải phường/xã hoặc đường.')
                }

                const [wardData, streetData] = await Promise.all([
                    wardResponse.json() as Promise<LookupItem[]>,
                    streetResponse.json() as Promise<LookupItem[]>,
                ])

                setWards(wardData)
                setStreets(streetData)
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Lỗi tải thông tin địa chỉ.',
                )
            }
        }

        void loadDistrictDetails()

        return () => controller.abort()
    }, [districtId])

    // Xử lý khi người dùng thay đổi tỉnh/thành phố.
    function handleProvinceChange(value: string) {
        setProvinceId(value)

        // Xóa các lựa chọn thuộc tỉnh cũ.
        setDistrictId('')
        setWardId('')
        setStreetId('')

        // Xóa dữ liệu địa chỉ cũ trên giao diện.
        setDistricts([])
        setWards([])
        setStreets([])

        // Xóa thông báo lỗi cũ nếu có.
        setError('')
    }

    // Xử lý khi người dùng thay đổi quận/huyện.
    function handleDistrictChange(value: string) {
        setDistrictId(value)

        // Phường/xã và đường thuộc quận/huyện cũ không còn hợp lệ.
        setWardId('')
        setStreetId('')

        setWards([])
        setStreets([])

        setError('')
    }

    // Thêm hoặc bỏ một tiện ích khỏi danh sách đã chọn.
    function handleUtilityChange(id: number) {
        setSelectedUtilities((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id],
        )
    }

    // Thêm hoặc bỏ một liên kết vùng khỏi danh sách đã chọn.
    function handleRegionLinkChange(id: number) {
        setSelectedRegionLinks((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id],
        )
    }

    // Xử lý khi người dùng chọn nhiều ảnh từ máy tính.
    function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? [])

        // Chỉ chấp nhận ảnh JPEG, PNG và WEBP.
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

        // Kiểm tra định dạng và dung lượng từng ảnh.
        const invalidFile = files.find(
            (file) =>
                !allowedTypes.includes(file.type) ||
                file.size > 5 * 1024 * 1024,
        )

        if (invalidFile) {
            setError(
                'Ảnh phải có định dạng JPEG, PNG hoặc WEBP và dung lượng không quá 5MB.',
            )
            event.target.value = ''
            return
        }

        // Tạo URL xem trước cho các ảnh mới.
        const previewUrls = files.map((file) =>
            URL.createObjectURL(file)
        )

        // Cộng ảnh mới vào danh sách ảnh đã chọn trước đó.
        setSelectedImages((previous) => [...previous, ...files])
        setImagePreviews((previous) => [...previous, ...previewUrls])
        previewUrlsRef.current = [
            ...previewUrlsRef.current,
            ...previewUrls,
        ]

        // Xóa thông báo lỗi cũ.
        setError('')

        // Cho phép chọn lại cùng một file nếu cần.
        event.target.value = ''
    }

    // Xóa một ảnh khỏi danh sách ảnh đã chọn.
    function handleRemoveImage(index: number) {
        const previewUrl = imagePreviews[index]

        // Thu hồi URL tạm của ảnh bị xóa.
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
            previewUrlsRef.current = previewUrlsRef.current.filter(
                (url) => url !== previewUrl,
            )
        }

        setSelectedImages((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index),
        )
        setImagePreviews((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index),
        )
    }

    // Bỏ một ảnh cũ khỏi dự án khi chỉnh sửa.
    // Ảnh chỉ bị gỡ khỏi chuỗi photo, không xóa file trên server.
    function handleRemoveExistingImage(index: number) {
        setExistingImages((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index),
        )
    }

    // Upload từng ảnh lên Backend và nhận về đường dẫn ảnh.
    async function uploadProjectImages(): Promise<string[]> {
        const token = sessionStorage.getItem('token')

        if (!token) {
            throw new Error('Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn.')
        }

        const imageUrls: string[] = []

        // Upload lần lượt từng ảnh đã chọn.
        for (const image of selectedImages) {
            const formData = new FormData()
            formData.append('file', image)

            const response = await fetch(UPLOAD_API_URL, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            })

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        'Upload ảnh dự án thất bại.',
                    ),
                )
            }

            const result: { url: string } = await response.json()

            // Lưu đường dẫn ảnh Backend trả về.
            imageUrls.push(result.url)
        }

        return imageUrls
    }
    // Chuyển chuỗi nhập từ input thành số.
    // Nếu người dùng để trống thì gửi null lên Backend.
    function numberOrNull(value: string): number | null {
        if (value.trim() === '') {
            return null
        }

        const number = Number(value)

        return Number.isFinite(number) ? number : null
    }

    // Xử lý khi người dùng nhấn nút lưu dự án.
    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        // Xóa thông báo lỗi cũ.
        setError('')

        // Kiểm tra các trường bắt buộc theo Backend.
        if (!numApartment || Number(numApartment) < 0) {
            setError('Vui lòng nhập số căn hộ hợp lệ.')
            return
        }

        if (!investorId) {
            setError('Vui lòng chọn chủ đầu tư.')
            return
        }

        if (selectedUtilities.length === 0) {
            setError('Vui lòng chọn ít nhất một tiện ích.')
            return
        }

        if (selectedRegionLinks.length === 0) {
            setError('Vui lòng chọn ít nhất một liên kết vùng.')
            return
        }

        // Kiểm tra token đăng nhập.
        const token = sessionStorage.getItem('token')

        if (!token) {
            setError('Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn.')
            return
        }

        // Bắt đầu quá trình gửi dữ liệu.
        setLoading(true)

        try {
            // Bước 1: Upload các ảnh đã chọn lên Backend.
            const imageUrls = await uploadProjectImages()

            // Bước 2: Ghép ảnh cũ và ảnh mới thành chuỗi.
            // Backend lưu nhiều ảnh trong một trường photo,
            // các đường dẫn được phân cách bằng dấu phẩy.
            const allImages = [...existingImages, ...imageUrls]
            const photo = allImages.length > 0
                ? allImages.join(',')
                : null
            // Bước 3: Chuẩn bị dữ liệu dự án gửi lên Backend.
            const projectData = {
                name: name.trim() || null,

                provinceId: numberOrNull(provinceId),
                districtId: numberOrNull(districtId),
                wardId: numberOrNull(wardId),
                streetId: numberOrNull(streetId),

                address: address.trim() || null,
                slogan: slogan.trim() || null,
                description: description.trim() || null,

                acreage: numberOrNull(acreage),
                constructArea: numberOrNull(constructArea),
                numBlock: numberOrNull(numBlock),
                numFloors: numFloors.trim() || null,
                numApartment: Number(numApartment),
                apartmentArea: apartmentArea.trim() || null,

                investor: Number(investorId),
                constructionContractor: numberOrNull(contractorId),
                designUnit: numberOrNull(designUnitId),

                // Backend nhận chuỗi ID phân cách bằng dấu phẩy.
                utilities: selectedUtilities.join(','),
                regionLink: selectedRegionLinks.join(','),

                // Đường dẫn ảnh sau khi upload thành công.
                photo,

                latitude: numberOrNull(latitude),
                longitude: numberOrNull(longitude),
            }
            // Bước 4: Gửi thông tin dự án lên Backend.
            // Có project nghĩa là đang chỉnh sửa, dùng PUT và endpoint có ID.
            const endpoint = project
                ? `${PROJECT_API_URL}/${project.id}`
                : PROJECT_API_URL

            const response = await fetch(endpoint, {
                method: project ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(projectData),
            })

            // Kiểm tra kết quả từ Backend.
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        isEdit
                            ? 'Cập nhật dự án thất bại.'
                            : 'Tạo dự án thất bại.',
                    ),
                )
            }

            // Nhận thông tin dự án vừa được tạo/cập nhật.
            const savedProject: Project = await response.json()

            // Thông báo cho component cha cập nhật danh sách.
            onSaved(savedProject)

            // Đóng modal sau khi lưu thành công.
            onClose()
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : isEdit
                        ? 'Không thể cập nhật dự án.'
                        : 'Không thể tạo dự án.',
            )
        } finally {
            setLoading(false)
        }
    }
    return (
        <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-form-title"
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
                <form
                    className="modal-content"
                    onSubmit={handleSubmit}
                >

                    {/* Tiêu đề modal và nút đóng. */}
                    <div className="modal-header">
                        <h5
                            className="modal-title fw-bold"
                            id="project-form-title"
                        >
                            <i
                                className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-building-add'} me-2`}
                                aria-hidden="true"
                            />
                            {isEdit ? 'Chỉnh sửa dự án' : 'Thêm dự án mới'}
                        </h5>

                        <button
                            type="button"
                            className="btn-close"
                            aria-label="Đóng"
                            onClick={onClose}
                        />
                    </div>

                    {/* Nội dung biểu mẫu sẽ được bổ sung ở các bước tiếp theo. */}
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        {/* Nhóm thông tin địa chỉ của dự án. */}
                        <h6 className="fw-bold mb-3">
                            Địa chỉ dự án
                        </h6>

                        <div className="row g-3">

                            {/* Chọn tỉnh/thành phố. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Tỉnh/Thành phố
                                </label>

                                <SearchableSelect
                                    id="project-province"
                                    value={provinceId}
                                    options={provinceOptions}
                                    onChange={handleProvinceChange}
                                    placeholder="-- Chọn tỉnh/thành phố --"
                                    searchPlaceholder="Tìm tỉnh/thành phố..."
                                />
                            </div>

                            {/* Chọn quận/huyện theo tỉnh đã chọn. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Quận/Huyện
                                </label>

                                <SearchableSelect
                                    id="project-district"
                                    value={districtId}
                                    options={districtOptions}
                                    onChange={handleDistrictChange}
                                    placeholder="-- Chọn quận/huyện --"
                                    searchPlaceholder="Tìm quận/huyện..."
                                    disabled={!provinceId}
                                />
                            </div>

                            {/* Chọn phường/xã theo quận/huyện. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Phường/Xã
                                </label>

                                <SearchableSelect
                                    id="project-ward"
                                    value={wardId}
                                    options={wardOptions}
                                    onChange={setWardId}
                                    placeholder="-- Chọn phường/xã --"
                                    searchPlaceholder="Tìm phường/xã..."
                                    disabled={!districtId}
                                />
                            </div>

                            {/* Chọn đường theo quận/huyện. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Đường
                                </label>

                                <SearchableSelect
                                    id="project-street"
                                    value={streetId}
                                    options={streetOptions}
                                    onChange={setStreetId}
                                    placeholder="-- Chọn đường --"
                                    searchPlaceholder="Tìm đường..."
                                    disabled={!districtId}
                                />
                            </div>

                        </div>

                        {/* Nhóm thông tin cơ bản của dự án. */}
                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Thông tin cơ bản
                        </h6>

                        <div className="row g-3">

                            {/* Tên dự án. */}
                            <div className="col-12">
                                <label className="form-label fw-semibold">
                                    Tên dự án
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập tên dự án"
                                    value={name}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                    maxLength={200}
                                />
                            </div>

                            {/* Slogan của dự án. */}
                            <div className="col-12">
                                <label className="form-label fw-semibold">
                                    Slogan
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập slogan dự án"
                                    value={slogan}
                                    onChange={(event) =>
                                        setSlogan(event.target.value)
                                    }
                                />
                            </div>

                            {/* Địa chỉ chi tiết. */}
                            <div className="col-12">
                                <label className="form-label fw-semibold">
                                    Địa chỉ chi tiết
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập địa chỉ chi tiết của dự án"
                                    value={address}
                                    onChange={(event) =>
                                        setAddress(event.target.value)
                                    }
                                    maxLength={1000}
                                />
                            </div>

                            {/* Mô tả chi tiết dự án. */}
                            <div className="col-12">
                                <label className="form-label fw-semibold">
                                    Mô tả dự án
                                </label>

                                <textarea
                                    className="form-control"
                                    rows={5}
                                    placeholder="Nhập thông tin mô tả dự án"
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(event.target.value)
                                    }
                                />
                            </div>

                        </div>
                        {/* Nhập tọa độ vị trí dự án. */}
                        <div className="row g-3 mt-2">

                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Vĩ độ (Latitude)
                                </label>

                                <input
                                    type="number"
                                    step="any"
                                    className="form-control"
                                    placeholder="Ví dụ: 10.742755"
                                    value={latitude}
                                    onChange={(event) => setLatitude(event.target.value)}
                                />
                            </div>

                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Kinh độ (Longitude)
                                </label>

                                <input
                                    type="number"
                                    step="any"
                                    className="form-control"
                                    placeholder="Ví dụ: 106.6097422"
                                    value={longitude}
                                    onChange={(event) => setLongitude(event.target.value)}
                                />
                            </div>

                        </div>

                        {/* Nhóm thông tin quy mô dự án. */}
                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Quy mô dự án
                        </h6>

                        <div className="row g-3">

                            {/* Diện tích tổng thể dự án. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Diện tích dự án (m²)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="form-control"
                                    value={acreage}
                                    onChange={(event) =>
                                        setAcreage(event.target.value)
                                    }
                                />
                            </div>

                            {/* Diện tích xây dựng. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Diện tích xây dựng (m²)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="form-control"
                                    value={constructArea}
                                    onChange={(event) =>
                                        setConstructArea(event.target.value)
                                    }
                                />
                            </div>

                            {/* Số lượng block. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Số block
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max="32767"
                                    step="1"
                                    className="form-control"
                                    value={numBlock}
                                    onChange={(event) =>
                                        setNumBlock(event.target.value)
                                    }
                                />
                            </div>

                            {/* Số tầng của dự án, giữ kiểu chuỗi theo Backend. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Số tầng
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Ví dụ: 2 tầng hầm, 25 tầng nổi"
                                    value={numFloors}
                                    onChange={(event) =>
                                        setNumFloors(event.target.value)
                                    }
                                />
                            </div>

                            {/* Số căn hộ: Backend yêu cầu không được null. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Số căn hộ <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    className="form-control"
                                    value={numApartment}
                                    onChange={(event) =>
                                        setNumApartment(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            {/* Diện tích căn hộ, có thể nhập nhiều khoảng diện tích. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Diện tích căn hộ
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Ví dụ: 50 - 100 m²"
                                    value={apartmentArea}
                                    onChange={(event) =>
                                        setApartmentArea(event.target.value)
                                    }
                                />
                            </div>

                        </div>
                        {/* Nhóm thông tin các đơn vị tham gia dự án. */}
                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Đơn vị tham gia dự án
                        </h6>

                        <div className="row g-3">

                            {/* Chọn chủ đầu tư - trường bắt buộc theo Backend. */}
                            <div className="col-12 col-md-4">
                                <label className="form-label fw-semibold">
                                    Chủ đầu tư <span className="text-danger">*</span>
                                </label>

                                <SearchableSelect
                                    id="project-investor"
                                    value={investorId}
                                    options={investorOptions}
                                    onChange={setInvestorId}
                                    placeholder="-- Chọn chủ đầu tư --"
                                    searchPlaceholder="Tìm chủ đầu tư..."
                                />
                            </div>

                            {/* Chọn nhà thầu xây dựng. */}
                            <div className="col-12 col-md-4">
                                <label className="form-label fw-semibold">
                                    Nhà thầu xây dựng
                                </label>

                                <SearchableSelect
                                    id="project-contractor"
                                    value={contractorId}
                                    options={contractorOptions}
                                    onChange={setContractorId}
                                    placeholder="-- Chọn nhà thầu --"
                                    searchPlaceholder="Tìm nhà thầu..."
                                />
                            </div>

                            {/* Chọn đơn vị thiết kế. */}
                            <div className="col-12 col-md-4">
                                <label className="form-label fw-semibold">
                                    Đơn vị thiết kế
                                </label>

                                <SearchableSelect
                                    id="project-design-unit"
                                    value={designUnitId}
                                    options={designUnitOptions}
                                    onChange={setDesignUnitId}
                                    placeholder="-- Chọn đơn vị thiết kế --"
                                    searchPlaceholder="Tìm đơn vị thiết kế..."
                                />
                            </div>

                        </div>
                        {/* Nhóm hình ảnh của dự án. */}
                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Hình ảnh dự án
                        </h6>

                        <div className="mb-3">
                            <label className="form-label fw-semibold">
                                Chọn hình ảnh
                            </label>

                            <input
                                type="file"
                                className="form-control"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={handleImageChange}
                                disabled={loading}
                            />

                            <small className="text-muted">
                                Chấp nhận JPEG, PNG, WEBP. Tối đa 5MB mỗi ảnh.
                            </small>
                        </div>

                        {/* Ảnh đã có trên server khi chỉnh sửa dự án. */}
                        {existingImages.length > 0 && (
                            <div className="mb-3">
                                <div className="form-label fw-semibold">
                                    Ảnh hiện có
                                </div>

                                <div className="row g-3">
                                    {existingImages.map((url, index) => (
                                        <div
                                            className="col-6 col-md-3"
                                            key={`${url}-${index}`}
                                        >
                                            <div className="border rounded p-2 h-100">
                                                <img
                                                    src={toImageUrl(url)}
                                                    alt={`Ảnh dự án hiện có ${index + 1}`}
                                                    className="img-fluid rounded"
                                                    style={{
                                                        width: '100%',
                                                        height: '140px',
                                                        objectFit: 'cover',
                                                    }}
                                                />

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger w-100 mt-2"
                                                    onClick={() =>
                                                        handleRemoveExistingImage(index)
                                                    }
                                                    disabled={loading}
                                                >
                                                    <i className="bi bi-trash me-1" />
                                                    Bỏ ảnh
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Hiển thị ảnh xem trước trước khi upload. */}
                        {selectedImages.length > 0 && (
                            <div className="row g-3">
                                {selectedImages.map((file, index) => (
                                    <div className="col-6 col-md-3" key={`${file.name}-${index}`}>
                                        <div className="border rounded p-2 h-100">
                                            <img
                                                src={imagePreviews[index]}
                                                alt={`Ảnh dự án ${index + 1}`}
                                                className="img-fluid rounded"
                                                style={{
                                                    width: '100%',
                                                    height: '140px',
                                                    objectFit: 'cover',
                                                }}
                                            />

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger w-100 mt-2"
                                                onClick={() => handleRemoveImage(index)}
                                                disabled={loading}
                                            >
                                                <i className="bi bi-trash me-1" />
                                                Xóa ảnh
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        {/* Nhóm tiện ích và liên kết vùng của dự án. */}
                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Tiện ích và liên kết vùng
                        </h6>

                        <div className="row g-3">

                            {/* Cho phép chọn nhiều tiện ích. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Tiện ích <span className="text-danger">*</span>
                                </label>

                                <div className="border rounded p-3">
                                    {utilities.length === 0 ? (
                                        <p className="text-muted mb-0">
                                            Không có dữ liệu tiện ích.
                                        </p>
                                    ) : (
                                        utilities.map((item) => (
                                            <div
                                                className="form-check mb-2"
                                                key={item.id}
                                            >
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    id={`utility-${item.id}`}
                                                    checked={selectedUtilities.includes(item.id)}
                                                    onChange={() =>
                                                        handleUtilityChange(item.id)
                                                    }
                                                />

                                                <label
                                                    className="form-check-label"
                                                    htmlFor={`utility-${item.id}`}
                                                >
                                                    {item.name}
                                                </label>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Cho phép chọn nhiều liên kết vùng. */}
                            <div className="col-12 col-md-6">
                                <label className="form-label fw-semibold">
                                    Liên kết vùng <span className="text-danger">*</span>
                                </label>

                                <div className="border rounded p-3">
                                    {regionLinks.length === 0 ? (
                                        <p className="text-muted mb-0">
                                            Không có dữ liệu liên kết vùng.
                                        </p>
                                    ) : (
                                        regionLinks.map((item) => (
                                            <div
                                                className="form-check mb-2"
                                                key={item.id}
                                            >
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    id={`region-link-${item.id}`}
                                                    checked={selectedRegionLinks.includes(item.id)}
                                                    onChange={() =>
                                                        handleRegionLinkChange(item.id)
                                                    }
                                                />

                                                <label
                                                    className="form-check-label"
                                                    htmlFor={`region-link-${item.id}`}
                                                >
                                                    {item.name}
                                                </label>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Khu vực nút thao tác. */}
                    <div className="modal-footer">
                        {/* Nút hủy thao tác. */}
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Hủy
                        </button>

                        {/* Nút gửi biểu mẫu thêm/cập nhật dự án. */}
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span
                                        className="spinner-border spinner-border-sm me-2"
                                        aria-hidden="true"
                                    />
                                    {isEdit ? 'Đang cập nhật...' : 'Đang tạo...'}
                                </>
                            ) : (
                                <>
                                    <i
                                        className={`bi ${isEdit ? 'bi-save' : 'bi-plus-circle'} me-2`}
                                    />
                                    {isEdit ? 'Cập nhật dự án' : 'Thêm dự án'}
                                </>
                            )}
                        </button>
                    </div>

                </form>
            </div>
        </div >
    )
}

export default ProjectFormModal