import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './index.css'
import Router from './Router'
import ToastProvider from './components/toast/ToastProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/*
      ToastProvider bọc toàn bộ ứng dụng để mọi trang
      đều có thể dùng useToast().
    */}
    <ToastProvider>
      <Router />
    </ToastProvider>
  </StrictMode>,
)