import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthGuard } from '../../features/auth/components/AuthGuard'
import { LoginPage } from '../../features/auth/pages/LoginPage'
import { VoiceDashboard } from '../../features/agent/components/VoiceDashboard'
import { DebtorsPage } from '../../features/debtors/pages/DebtorsPage'
import { DebtorDetailPage } from '../../features/debtors/pages/DebtorDetailPage'
import { AccountsReceivablePage } from '../../features/accounts-receivable/pages/AccountsReceivablePage'
import { SubscriptionSuccessPage, SubscriptionManagePage } from '../../features/subscription'
import { ExpensesPage } from '../../features/expenses/pages/ExpensesPage'
import { ExpenseCategoriesPage } from '../../features/expenses/pages/ExpenseCategoriesPage'
import { ExpenseTagsPage } from '../../features/expenses/pages/ExpenseTagsPage'
import { ImportExpensesPage } from '../../features/expenses/pages/ImportExpensesPage'
import { SettingsPage } from '../../features/settings/pages/SettingsPage'
import { Layout } from '../../shared/components/layout/Layout'

export const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<LoginPage />} />

        {/* Subscription routes (protected, no layout) */}
        <Route
          path="/subscription/success"
          element={
            <AuthGuard>
              <SubscriptionSuccessPage />
            </AuthGuard>
          }
        />

        <Route
          path="/subscription/manage"
          element={
            <AuthGuard>
              <Layout>
                <SubscriptionManagePage />
              </Layout>
            </AuthGuard>
          }
        />

        {/* Protected routes */}
        <Route
          path="/bot"
          element={
            <AuthGuard>
              <Layout>
                <VoiceDashboard />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/deudores"
          element={
            <AuthGuard>
              <Layout>
                <DebtorsPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/deudores/:debtorId"
          element={
            <AuthGuard>
              <Layout>
                <DebtorDetailPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/cuentas-por-cobrar"
          element={
            <AuthGuard>
              <Layout>
                <AccountsReceivablePage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/expenses"
          element={
            <AuthGuard>
              <Layout>
                <ExpensesPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/expenses/import"
          element={
            <AuthGuard>
              <Layout>
                <ImportExpensesPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/expenses/categories"
          element={
            <AuthGuard>
              <Layout>
                <ExpenseCategoriesPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/expenses/tags"
          element={
            <AuthGuard>
              <Layout>
                <ExpenseTagsPage />
              </Layout>
            </AuthGuard>
          }
        />

        <Route
          path="/settings"
          element={
            <AuthGuard>
              <Layout>
                <SettingsPage />
              </Layout>
            </AuthGuard>
          }
        />

        {/* Default route */}
        <Route path="/" element={<Navigate to="/bot" replace />} />

        {/* Catch all - redirect to bot */}
        <Route path="*" element={<Navigate to="/bot" replace />} />
      </Routes>
    </BrowserRouter>
  )
}