/**
 * Cấu hình địa chỉ API dùng chung cho toàn bộ frontend.
 *
 * - Local: mặc định http://localhost:8080
 * - Production (Vercel): đặt biến môi trường VITE_API_URL
 *   ví dụ: VITE_API_URL=https://real-estate-api.onrender.com
 */
const rawApiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/** Địa chỉ gốc của backend, không có dấu / ở cuối. */
export const API_ORIGIN = rawApiUrl.replace(/\/+$/, '')

/** Địa chỉ gốc của REST API: <backend>/api */
export const API_ROOT = `${API_ORIGIN}/api`
