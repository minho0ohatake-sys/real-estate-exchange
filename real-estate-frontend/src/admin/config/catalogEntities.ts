import { API_ROOT } from '../../config/api'

import type {
    AdminColumnConfig,
    AdminEntityConfig,
    AdminFieldConfig,
} from '../components/common/AdminEntityPage'
import type {
    AddressMap,
    ConstructionContractor,
    DesignUnit,
    Investor,
    Location,
    Organization,
    RegionLink,
    Utility,
} from '../../types/catalog'

const API_BASE = API_ROOT

/**
 * Ba bảng Investor, ConstructionContractor và DesignUnit có cùng cấu trúc,
 * nên dùng chung danh sách cột và trường form.
 */
const organizationColumns: AdminColumnConfig<Organization>[] = [
    { key: 'id', label: 'ID', className: 'text-nowrap' },
    { key: 'name', label: 'Tên' },
    { key: 'phone', label: 'Điện thoại' },
    { key: 'email', label: 'Email' },
    { key: 'website', label: 'Website' },
]

const organizationFields: AdminFieldConfig<Organization>[] = [
    {
        key: 'name',
        label: 'Tên',
        required: true,
        maxLength: 1000,
        placeholder: 'Nhập tên đơn vị',
    },
    {
        key: 'phone',
        label: 'Điện thoại',
        type: 'tel',
        maxLength: 50,
        placeholder: 'Ví dụ: 0901234567',
    },
    {
        key: 'phone2',
        label: 'Điện thoại 2',
        type: 'tel',
        maxLength: 50,
    },
    {
        key: 'fax',
        label: 'Fax',
        maxLength: 50,
    },
    {
        key: 'email',
        label: 'Email',
        type: 'email',
        maxLength: 200,
    },
    {
        key: 'website',
        label: 'Website',
        type: 'url',
        maxLength: 1000,
        placeholder: 'https://example.com',
    },
    {
        key: 'address',
        label: 'Mã địa chỉ',
        type: 'number',
        step: '1',
        placeholder: 'ID địa chỉ trong bảng address_map',
    },
    {
        key: 'projects',
        label: 'Dự án',
        type: 'textarea',
        maxLength: 2000,
        rows: 2,
    },
    {
        key: 'description',
        label: 'Mô tả',
        type: 'textarea',
        maxLength: 5000,
    },
    {
        key: 'note',
        label: 'Ghi chú',
        type: 'textarea',
    },
]

/** Cấu hình trang Chủ đầu tư. */
export const investorConfig: AdminEntityConfig<Investor> = {
    key: 'investor',
    title: 'Quản lý chủ đầu tư',
    description: 'Tra cứu, thêm, sửa và xóa chủ đầu tư của các dự án.',
    singular: 'chủ đầu tư',
    endpoint: `${API_BASE}/investors`,
    searchable: true,
    searchPlaceholder: 'Nhập tên, email hoặc số điện thoại...',
    columns: organizationColumns,
    fields: organizationFields,
}

/** Cấu hình trang Nhà thầu xây dựng. */
export const contractorConfig: AdminEntityConfig<ConstructionContractor> = {
    key: 'contractor',
    title: 'Quản lý nhà thầu',
    description: 'Tra cứu, thêm, sửa và xóa đơn vị thi công dự án.',
    singular: 'nhà thầu',
    endpoint: `${API_BASE}/construction-contractors`,
    searchable: true,
    searchPlaceholder: 'Nhập tên, email hoặc số điện thoại...',
    columns: organizationColumns,
    fields: organizationFields,
}

/** Cấu hình trang Đơn vị thiết kế. */
export const designUnitConfig: AdminEntityConfig<DesignUnit> = {
    key: 'design-unit',
    title: 'Quản lý đơn vị thiết kế',
    description: 'Tra cứu, thêm, sửa và xóa đơn vị thiết kế dự án.',
    singular: 'đơn vị thiết kế',
    endpoint: `${API_BASE}/design-units`,
    searchable: true,
    searchPlaceholder: 'Nhập tên, email hoặc số điện thoại...',
    columns: organizationColumns,
    fields: organizationFields,
}

const utilityColumns: AdminColumnConfig<Utility>[] = [
    { key: 'id', label: 'ID', className: 'text-nowrap' },
    { key: 'name', label: 'Tên tiện ích' },
    { key: 'description', label: 'Mô tả' },
    { key: 'photo', label: 'Ảnh' },
]

const utilityFields: AdminFieldConfig<Utility>[] = [
    {
        key: 'name',
        label: 'Tên tiện ích',
        required: true,
        maxLength: 1000,
        placeholder: 'Ví dụ: Hồ bơi',
    },
    {
        key: 'photo',
        label: 'Đường dẫn ảnh',
        type: 'url',
        maxLength: 5000,
        placeholder: '/uploads/ten-anh.jpg',
        colClassName: 'col-12',
    },
    {
        key: 'description',
        label: 'Mô tả',
        type: 'textarea',
        rows: 3,
    },
]

/** Cấu hình trang Tiện ích. */
export const utilityConfig: AdminEntityConfig<Utility> = {
    key: 'utility',
    title: 'Quản lý tiện ích',
    description: 'Tra cứu, thêm, sửa và xóa tiện ích của dự án.',
    singular: 'tiện ích',
    endpoint: `${API_BASE}/utilities`,
    searchable: true,
    searchPlaceholder: 'Nhập tên hoặc mô tả tiện ích...',
    columns: utilityColumns,
    fields: utilityFields,
}

const regionLinkColumns: AdminColumnConfig<RegionLink>[] = [
    { key: 'id', label: 'ID', className: 'text-nowrap' },
    { key: 'name', label: 'Tên liên kết' },
    { key: 'address', label: 'Địa chỉ' },
    { key: 'lat', label: 'Vĩ độ' },
    { key: 'lng', label: 'Kinh độ' },
]

const regionLinkFields: AdminFieldConfig<RegionLink>[] = [
    {
        key: 'name',
        label: 'Tên liên kết',
        required: true,
        maxLength: 1000,
        placeholder: 'Ví dụ: Trung tâm thương mại',
    },
    {
        key: 'address',
        label: 'Địa chỉ',
        maxLength: 5000,
    },
    {
        key: 'lat',
        label: 'Vĩ độ',
        type: 'number',
        step: 'any',
    },
    {
        key: 'lng',
        label: 'Kinh độ',
        type: 'number',
        step: 'any',
    },
    {
        key: 'photo',
        label: 'Đường dẫn ảnh',
        type: 'url',
        maxLength: 5000,
        placeholder: '/uploads/ten-anh.jpg',
        colClassName: 'col-12',
    },
    {
        key: 'description',
        label: 'Mô tả',
        type: 'textarea',
        rows: 3,
    },
]

/** Cấu hình trang Liên kết vùng. */
export const regionLinkConfig: AdminEntityConfig<RegionLink> = {
    key: 'region-link',
    title: 'Quản lý liên kết vùng',
    description: 'Tra cứu, thêm, sửa và xóa các địa điểm liên kết vùng.',
    singular: 'liên kết vùng',
    endpoint: `${API_BASE}/region-links`,
    searchable: true,
    searchPlaceholder: 'Nhập tên, địa chỉ hoặc mô tả...',
    columns: regionLinkColumns,
    fields: regionLinkFields,
}

const addressMapColumns: AdminColumnConfig<AddressMap>[] = [
    { key: 'id', label: 'ID', className: 'text-nowrap' },
    { key: 'address', label: 'Địa chỉ' },
    { key: 'lat', label: 'Vĩ độ' },
    { key: 'lng', label: 'Kinh độ' },
]

const addressMapFields: AdminFieldConfig<AddressMap>[] = [
    {
        key: 'id',
        label: 'ID',
        type: 'number',
        step: '1',
        required: true,
        createOnly: true,
        placeholder: 'ID duy nhất do Admin nhập',
    },
    {
        key: 'address',
        label: 'Địa chỉ',
        type: 'textarea',
        required: true,
        maxLength: 5000,
        rows: 2,
    },
    {
        key: 'lat',
        label: 'Vĩ độ',
        type: 'number',
        step: 'any',
        required: true,
    },
    {
        key: 'lng',
        label: 'Kinh độ',
        type: 'number',
        step: 'any',
        required: true,
    },
]

/** Cấu hình trang Bản đồ địa chỉ. */
export const addressMapConfig: AdminEntityConfig<AddressMap> = {
    key: 'address-map',
    title: 'Quản lý bản đồ địa chỉ',
    description: 'Quản lý địa chỉ và tọa độ dùng cho bất động sản.',
    singular: 'bản đồ địa chỉ',
    endpoint: `${API_BASE}/address-maps`,
    searchable: false,
    columns: addressMapColumns,
    fields: addressMapFields,
}

const locationColumns: AdminColumnConfig<Location>[] = [
    { key: 'id', label: 'ID', className: 'text-nowrap' },
    { key: 'latitude', label: 'Vĩ độ' },
    { key: 'longitude', label: 'Kinh độ' },
]

const locationFields: AdminFieldConfig<Location>[] = [
    {
        key: 'latitude',
        label: 'Vĩ độ',
        type: 'number',
        step: 'any',
        required: true,
    },
    {
        key: 'longitude',
        label: 'Kinh độ',
        type: 'number',
        step: 'any',
        required: true,
    },
]

/** Cấu hình trang Tọa độ. */
export const locationConfig: AdminEntityConfig<Location> = {
    key: 'location',
    title: 'Quản lý tọa độ',
    description: 'Quản lý các cặp tọa độ địa lý trong hệ thống.',
    singular: 'tọa độ',
    endpoint: `${API_BASE}/locations`,
    searchable: false,
    columns: locationColumns,
    fields: locationFields,
}
