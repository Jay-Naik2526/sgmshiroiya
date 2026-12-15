import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import PageView from './PageView'
import Curtain from './Curtain'
if (typeof window !== 'undefined' && window.location.pathname === '/') import('./Scene.jsx')   // start fetching the 3D scene while Home itself loads
const Home = lazy(() => import('./Home'))
export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Curtain />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/page/:slug" element={<PageView />} />
          <Route path="*" element={<PageView />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
