import { API_ROOT } from '../../config/api'

import { useCallback, useEffect, useState } from 'react';

// Các kiểu dữ liệu tối thiểu cần dùng trong trang duyệt tin.
interface RealEstate {
    id: number;
    title?: string;
    address?: string;
    price?: number;
    acreage?: number;
    approvalStatus?: string;
    approvalNote?: string | null;
}

interface PageResponse {
    content: RealEstate[];
    totalElements: number;
    totalPages: number;
    number: number;
}

const API_URL = `${API_ROOT}/admin/real-estates`;

/** Lấy JWT của Admin từ sessionStorage. */
function getToken(): string | null {
    return sessionStorage.getItem('token');
}

/**
 * Trang duyệt tin đăng.
 *
 * Chức năng:
 * - Tải danh sách tin PENDING.
 * - Duyệt tin hoặc từ chối kèm lý do.
 * - Hiển thị lỗi 401/403 thân thiện.
 */
export default function AdminApprovalsPage() {
    const [items, setItems] = useState<RealEstate[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [rejectingId, setRejectingId] = useState<number | null>(null);
    const [reason, setReason] = useState('');

    /** Tải danh sách tin đang chờ duyệt theo trang hiện tại. */
    const loadPending = useCallback(async () => {
        const token = getToken();

        if (!token) {
            setError('Không tìm thấy token. Vui lòng đăng nhập Admin.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await fetch(
                `${API_URL}/pending?page=${page}&size=10`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            );

            if (response.status === 401) {
                throw new Error('Phiên đăng nhập hết hạn hoặc token không hợp lệ.');
            }

            if (response.status === 403) {
                throw new Error('Tài khoản hiện tại không có quyền Admin.');
            }

            if (!response.ok) {
                throw new Error(`Không tải được danh sách (${response.status}).`);
            }

            const data: PageResponse = await response.json();

            setItems(data.content ?? []);
            setTotalPages(data.totalPages ?? 0);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.',
            );
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        // Trì hoãn một nhịp để tránh gọi setState đồng bộ trong effect.
        const timer = window.setTimeout(() => {
            void loadPending();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [loadPending]);

    /** Duyệt một tin đang chờ. */
    async function approve(id: number) {
        const token = getToken();
        if (!token) {
            setError('Vui lòng đăng nhập Admin.');
            return;
        }

        if (!window.confirm(`Bạn có chắc muốn duyệt tin #${id}?`)) return;

        setError('');
        setMessage('');

        try {
            const response = await fetch(`${API_URL}/${id}/approve`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error(`Duyệt tin thất bại (${response.status}).`);
            }

            setMessage(`Đã duyệt tin #${id}.`);
            window.dispatchEvent(new Event('notifications-updated'));
            await loadPending();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Không thể duyệt tin.');
        }
    }

    /** Từ chối tin kèm lý do bắt buộc. */
    async function reject(id: number) {
        const token = getToken();

        if (!token) {
            setError('Vui lòng đăng nhập Admin.');
            return;
        }

        if (!reason.trim()) {
            setError('Vui lòng nhập lý do từ chối.');
            return;
        }

        setError('');
        setMessage('');

        try {
            const response = await fetch(`${API_URL}/${id}/reject`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reason: reason.trim() }),
            });

            if (!response.ok) {
                throw new Error(`Từ chối tin thất bại (${response.status}).`);
            }

            setMessage(`Đã từ chối tin #${id}.`);
            window.dispatchEvent(new Event('notifications-updated'));
            setRejectingId(null);
            setReason('');
            await loadPending();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Không thể từ chối tin.');
        }
    }

    return (
        <div className="container-fluid py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="mb-1">Duyệt tin bất động sản</h2>
                    <p className="text-muted mb-0">
                        Kiểm tra và xử lý các tin đang chờ phê duyệt.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => void loadPending()}
                    disabled={loading}
                >
                    Tải lại
                </button>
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

            {loading ? (
                <p>Đang tải danh sách tin...</p>
            ) : items.length === 0 ? (
                <div className="alert alert-info">
                    Hiện không có tin nào đang chờ duyệt.
                </div>
            ) : (
                <>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Tiêu đề</th>
                                    <th>Địa chỉ</th>
                                    <th>Giá</th>
                                    <th>Diện tích</th>
                                    <th>Trạng thái</th>
                                    <th style={{ minWidth: 230 }}>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.id}</td>
                                        <td>{item.title || 'Chưa có tiêu đề'}</td>
                                        <td>{item.address || 'Chưa có địa chỉ'}</td>
                                        <td>
                                            {item.price != null
                                                ? `${item.price.toLocaleString('vi-VN')} đ`
                                                : 'Chưa cập nhật'}
                                        </td>
                                        <td>
                                            {item.acreage != null
                                                ? `${item.acreage} m²`
                                                : 'Chưa cập nhật'}
                                        </td>
                                        <td>
                                            <span className="badge bg-warning text-dark">
                                                Chờ duyệt
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-success"
                                                    onClick={() => void approve(item.id)}
                                                >
                                                    Duyệt
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => {
                                                        setRejectingId(item.id);
                                                        setReason('');
                                                        setError('');
                                                    }}
                                                >
                                                    Từ chối
                                                </button>
                                            </div>

                                            {rejectingId === item.id && (
                                                <div className="mt-3">
                                                    <label
                                                        className="form-label"
                                                        htmlFor={`reason-${item.id}`}
                                                    >
                                                        Lý do từ chối
                                                    </label>

                                                    <textarea
                                                        id={`reason-${item.id}`}
                                                        className="form-control mb-2"
                                                        rows={3}
                                                        maxLength={1000}
                                                        value={reason}
                                                        onChange={(event) => setReason(event.target.value)}
                                                        placeholder="Nhập lý do cụ thể..."
                                                    />

                                                    <div className="d-flex gap-2">
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-danger"
                                                            onClick={() => void reject(item.id)}
                                                        >
                                                            Xác nhận
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-secondary"
                                                            onClick={() => setRejectingId(null)}
                                                        >
                                                            Hủy
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-3">
                        <span>
                            Trang {page + 1} / {Math.max(totalPages, 1)}
                        </span>

                        <div className="d-flex gap-2">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={page === 0 || loading}
                                onClick={() => setPage((current) => current - 1)}
                            >
                                Trang trước
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                disabled={page + 1 >= totalPages || loading}
                                onClick={() => setPage((current) => current + 1)}
                            >
                                Trang sau
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
