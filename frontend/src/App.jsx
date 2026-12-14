import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { MobileBottomBar } from './components/common/MobileBottomBar';
import { HomePage } from './pages/HomePage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { ExploreIssuesPage } from './pages/ExploreIssuesPage';
import { IssueDetailsPage } from './pages/IssueDetailsPage';
import { TrackIssuePage } from './pages/TrackIssuePage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCategoryIssuesPage } from './pages/admin/AdminCategoryIssuesPage';
import { AdminIssueManagePage } from './pages/admin/AdminIssueManagePage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col pb-14 md:pb-0">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomBar />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/report" element={<ReportIssuePage />} />
                  <Route path="/issues" element={<ExploreIssuesPage />} />
                  <Route path="/issues/:id" element={<IssueDetailsPage />} />
                  <Route path="/track" element={<TrackIssuePage />} />
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="category/:categoryId" element={<AdminCategoryIssuesPage />} />
                  <Route path="issues/:id" element={<AdminIssueManagePage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
