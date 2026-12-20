import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { AppShell } from './components/AppShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { apiRequest } from './lib/api.ts';
import { AdminPage } from './pages/app/AdminPage.tsx';
import { AuditLogsPage } from './pages/app/AuditLogsPage.tsx';
import { CaseDetailPage } from './pages/app/CaseDetailPage.tsx';
import { CasesPage } from './pages/app/CasesPage.tsx';
import { DashboardPage } from './pages/app/DashboardPage.tsx';
import { DocumentsPage } from './pages/app/DocumentsPage.tsx';
import { InstitutionsPage } from './pages/app/InstitutionsPage.tsx';
import { NewVerificationPage } from './pages/app/NewVerificationPage.tsx';
import { PermissionsPage } from './pages/app/PermissionsPage.tsx';
import { ReportsPage } from './pages/app/ReportsPage.tsx';
import { SettingsPage } from './pages/app/SettingsPage.tsx';
import { UsersPage } from './pages/app/UsersPage.tsx';
import { VerificationDetailPage } from './pages/app/VerificationDetailPage.tsx';
import { VerificationsListPage } from './pages/app/VerificationsListPage.tsx';
import { EduDashboardPage } from './pages/edu/EduDashboardPage.tsx';
import { EduDocumentsPage } from './pages/edu/EduDocumentsPage.tsx';
import { EduNewStudentPage } from './pages/edu/EduNewStudentPage.tsx';
import { EduStudentProfilePage } from './pages/edu/EduStudentProfilePage.tsx';
import { EduStudentsPage } from './pages/edu/EduStudentsPage.tsx';
import { EduUploadsPage } from './pages/edu/EduUploadsPage.tsx';
import { LeCertificatesPage } from './pages/le/LeCertificatesPage.tsx';
import { LeChildrenRegistryPage } from './pages/le/LeChildrenRegistryPage.tsx';
import { LeDashboardPage } from './pages/le/LeDashboardPage.tsx';
import { LeDecisionsPage } from './pages/le/LeDecisionsPage.tsx';
import { LeDemoFaceAnalysisPage } from './pages/le/LeDemoFaceAnalysisPage.tsx';
import { LeInquiriesListPage } from './pages/le/LeInquiriesListPage.tsx';
import { LeInquiryDetailPage } from './pages/le/LeInquiryDetailPage.tsx';
import { LeNewInquiryPage } from './pages/le/LeNewInquiryPage.tsx';
import { LeReviewsPage } from './pages/le/LeReviewsPage.tsx';
import { ContactPage } from './pages/public/ContactPage.tsx';
import { LoginPage } from './pages/public/LoginPage.tsx';
import type { AuditLog } from './types.ts';

const PUBLIC_PATHS = new Set(['/', '/contact', '/login']);

function AccessRestrictedNotice({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="bg-white border border-[#DCE7F3] rounded-xl p-8 max-w-xl mx-auto text-center space-y-4">
      <div className="w-12 h-12 rounded-xl bg-[#FDECEC] text-[#DC4C4C] flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h1 className="text-lg font-bold text-[#123B70]">Kiriş huquqi çeklangan</h1>
      <p className="text-sm text-[#4A607A] leading-relaxed">
        Sizning joriy rolingiz uşbu bölimni oçiş vakolatiga ega emas. Barça ruxsatlar
        rolga asoslangan kiriş siyosati (RBAC) orqali himoyalangan.
      </p>
      <button
        type="button"
        onClick={() => onNavigate('/dashboard')}
        className="px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
      >
        Öz kabinetimga qaytiş
      </button>
    </div>
  );
}

function AppRouter() {
  const { session, authReady } = useAuth();
  const [path, setPath] = useState(() => window.location.pathname || '/');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const currentFull = window.location.pathname + window.location.search;
    if (nextPath !== currentFull) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath.split('?')[0] || '/');
    window.scrollTo({ top: 0 });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  useEffect(() => {
    if (
      !session?.token ||
      (session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'AUDITOR')
    ) {
      setRecentLogs([]);
      return;
    }
    void apiRequest<{ items: AuditLog[] }>('/api/audit-logs', { token: session.token })
      .then((res) => setRecentLogs(res.items.slice(0, 6)))
      .catch(() => {
        // Ignore silent notification fetch issues
      });
  }, [session?.token, session?.user.role, path]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F9FD] flex items-center justify-center text-sm text-[#123B70]">
        QALQON KIDS yuklanmoqda...
      </div>
    );
  }

  const isPublic = PUBLIC_PATHS.has(path);

  if (!isPublic && !session) {
    return <LoginPage onNavigate={navigate} />;
  }

  if (isPublic) {
    if (session && (path === '/' || path === '/login')) {
      return (
        <AppShell
          currentPath="/le/dashboard"
          onNavigate={navigate}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          recentNotifications={[]}
        >
          <LeDashboardPage onNavigate={navigate} />
        </AppShell>
      );
    }
    if (path === '/contact') {
      return (
        <PublicLayout currentPath={path} onNavigate={navigate}>
          <ContactPage />
        </PublicLayout>
      );
    }
    return <LoginPage onNavigate={navigate} />;
  }

  const role = session?.user.role;
  const notifications = recentLogs.map((l) => ({
    id: l.id,
    text: l.description,
    time: l.createdAt,
  }));

  const defaultDashboard =
    role === 'EDUCATION_ADMIN' ? (
      <EduDashboardPage onNavigate={navigate} onSuccessToast={showToast} />
    ) : role === 'LAW_ENFORCEMENT' ? (
      <LeDashboardPage onNavigate={navigate} />
    ) : (
      <DashboardPage onNavigate={navigate} recentLogs={recentLogs} />
    );

  let appView: React.ReactNode = defaultDashboard;

  if (path === '/dashboard') {
    appView = defaultDashboard;
  } else if (path === '/edu/dashboard') {
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduDashboardPage onNavigate={navigate} onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/edu/students') {
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduStudentsPage
          globalSearch={globalSearch}
          onNavigate={navigate}
          onSuccessToast={showToast}
        />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/edu/students/new') {
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduNewStudentPage onNavigate={navigate} onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path.startsWith('/edu/students/')) {
    const studentId = path.replace('/edu/students/', '');
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduStudentProfilePage
          studentId={studentId}
          onNavigate={navigate}
          onSuccessToast={showToast}
        />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/edu/documents') {
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduDocumentsPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/edu/uploads') {
    appView =
      role === 'EDUCATION_ADMIN' || role === 'SUPER_ADMIN' ? (
        <EduUploadsPage />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/dashboard') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' ? (
        <LeDashboardPage onNavigate={navigate} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/inquiries/new') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' ? (
        <LeNewInquiryPage onNavigate={navigate} onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/inquiries') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' || role === 'AUDITOR' ? (
        <LeInquiriesListPage globalSearch={globalSearch} onNavigate={navigate} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path.startsWith('/le/inquiries/')) {
    const inquiryId = path.replace('/le/inquiries/', '');
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' || role === 'AUDITOR' ? (
        <LeInquiryDetailPage
          inquiryId={inquiryId}
          onNavigate={navigate}
          onSuccessToast={showToast}
        />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/demo-face-analysis') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' ? (
        <LeDemoFaceAnalysisPage onNavigate={navigate} onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/children') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <LeChildrenRegistryPage
          globalSearch={globalSearch}
          onNavigate={navigate}
          onSuccessToast={showToast}
        />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/certificates') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <LeCertificatesPage />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/decisions') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' ? (
        <LeDecisionsPage globalSearch={globalSearch} onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/le/reviews') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' || role === 'AUDITOR' ? (
        <LeReviewsPage onNavigate={navigate} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/verification') {
    appView = (
      <VerificationsListPage
        mode="ACTIVE"
        globalSearch={globalSearch}
        onNavigate={navigate}
      />
    );
  } else if (path === '/verification/new') {
    appView =
      role === 'AUDITOR' ? (
        <AccessRestrictedNotice onNavigate={navigate} />
      ) : (
        <NewVerificationPage onNavigate={navigate} onSuccessToast={showToast} />
      );
  } else if (path === '/verification/history') {
    appView = (
      <VerificationsListPage
        mode="HISTORY"
        globalSearch={globalSearch}
        onNavigate={navigate}
      />
    );
  } else if (path.startsWith('/verification/')) {
    const id = path.replace('/verification/', '');
    appView = (
      <VerificationDetailPage
        verificationId={id}
        onNavigate={navigate}
        onSuccessToast={showToast}
      />
    );
  } else if (path === '/documents') {
    appView = <DocumentsPage globalSearch={globalSearch} onSuccessToast={showToast} />;
  } else if (path === '/cases') {
    appView = (
      <CasesPage
        globalSearch={globalSearch}
        onNavigate={navigate}
        onSuccessToast={showToast}
      />
    );
  } else if (path.startsWith('/cases/')) {
    const id = path.replace('/cases/', '');
    appView = (
      <CaseDetailPage
        caseId={id}
        onNavigate={navigate}
        onSuccessToast={showToast}
      />
    );
  } else if (path === '/reports') {
    appView =
      role === 'LAW_ENFORCEMENT' || role === 'SUPER_ADMIN' || role === 'AUDITOR' ? (
        <ReportsPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/audit') {
    appView =
      role === 'SUPER_ADMIN' || role === 'AUDITOR' ? (
        <AuditLogsPage globalSearch={globalSearch} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/users') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <UsersPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/settings') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <SettingsPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/admin') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <AdminPage onNavigate={navigate} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/admin/institutions') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <InstitutionsPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  } else if (path === '/admin/permissions') {
    appView =
      role === 'SUPER_ADMIN' ? (
        <PermissionsPage onSuccessToast={showToast} />
      ) : (
        <AccessRestrictedNotice onNavigate={navigate} />
      );
  }

  return (
    <AppShell
      currentPath={path}
      onNavigate={navigate}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      recentNotifications={notifications}
    >
      {appView}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#123B70] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-xs font-medium max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#C7D9F0] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <AppRouter />
          <OfflineIndicator />
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
