import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  getProjects,
  getAssets,
  getStats,
  createProject,
  createAsset,
  createStaff,
  deleteProject,
  deleteAsset
} from './services/api';

import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProjectModal from './components/ProjectModal';
import AssetModal from './components/AssetModal';
import StaffModal from './components/StaffModal';
import CreateProjectPage from './pages/CreateProjectPage';

import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Assets from './pages/Assets';
import Staff from './pages/Staff';
import Maintenance from './pages/Maintenance';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import LoginPage from './pages/LoginPage';

function MainApp() {
  const { users, refreshUsers, isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [startProjectEdit, setStartProjectEdit] = useState(false);
  const [filterProjectType, setFilterProjectType] = useState('ALL');

  const [projects, setProjects] = useState([]);
  const [assets, setAssets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projectRefreshError, setProjectRefreshError] = useState('');

  // Modals
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isCreateProjectPageOpen, setIsCreateProjectPageOpen] = useState(false);
  const [cpInitialCategory, setCpInitialCategory] = useState(null);
  const [cpInitialServiceKey, setCpInitialServiceKey] = useState(null);
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const refreshInFlight = useRef(false);

  const loadAllData = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    try {
      setLoading(true);
      const [projRes, assetRes, statRes] = await Promise.all([
        getProjects(),
        getAssets(),
        getStats()
      ]);

      if (!projRes.data?.success) throw new Error(projRes.data?.message || 'Unable to load projects');
      setProjects(projRes.data.data);
      setProjectRefreshError('');
      if (assetRes.data?.success) setAssets(assetRes.data.data);
      if (statRes.data?.success) setStats(statRes.data.data);
      if (isAdmin) await refreshUsers();
    } catch (e) {
      console.error('Error fetching data center state:', e);
      setProjectRefreshError('Unable to refresh project notifications. Please try again.');
    } finally {
      refreshInFlight.current = false;
      setLoading(false);
    }
  }, [isAdmin, refreshUsers]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadAllData();

    const refreshInterval = window.setInterval(loadAllData, 15000);
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') loadAllData();
    };
    document.addEventListener('visibilitychange', refreshOnFocus);
    window.addEventListener('focus', loadAllData);

    return () => {
      window.clearInterval(refreshInterval);
      document.removeEventListener('visibilitychange', refreshOnFocus);
      window.removeEventListener('focus', loadAllData);
    };
  }, [isAuthenticated, loadAllData]);

  // Create Project (from dedicated page)
  const handleCreateProjectFromPage = async (projectData) => {
    await createProject(projectData);
    await loadAllData();
    setIsProjectModalOpen(false);
  };

  // Delete Project
  const handleDeleteProject = async (id) => {
    await deleteProject(id);
    if (selectedProjectId === id) setSelectedProjectId(null);
    await loadAllData();
  };

  // Create Asset
  const handleCreateAsset = async (assetData) => {
    await createAsset(assetData);
    await loadAllData();
  };

  // Delete Asset
  const handleDeleteAsset = async (id) => {
    await deleteAsset(id);
    await loadAllData();
  };

  // Create Staff
  const handleCreateStaff = async (staffData) => {
    await createStaff(staffData);
    await refreshUsers();
    await loadAllData();
  };

  // Navigate to filtered projects from dashboard
  const handleFilterFromDashboard = (typeKey) => {
    setFilterProjectType(typeKey);
    setSelectedProjectId(null);
    setCurrentTab('projects');
  };

  const handleSelectProject = (id) => {
    setStartProjectEdit(false);
    setSelectedProjectId(id);
  };

  const handleEditProject = (id) => {
    setStartProjectEdit(true);
    setSelectedProjectId(id);
  };

  const handleBackFromProject = () => {
    setStartProjectEdit(false);
    setSelectedProjectId(null);
  };

  const handleOpenReviews = () => {
    setIsCreateProjectPageOpen(false);
    setStartProjectEdit(false);
    setSelectedProjectId(null);
    setCurrentTab('dashboard');
    loadAllData();
  };

  const handleFilterStaffProjects = (staffId) => {
    setSelectedProjectId(null);
    setCurrentTab('projects');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070B14] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased transition-colors duration-200">
      {/* Top Navigation */}
      <Navbar
        onOpenNewProject={() => setIsCreateProjectPageOpen(true)}
        dbMode={stats?.dbMode}
        reviewCount={projects.filter(project => project.readyForApproval).length}
        onOpenReviews={handleOpenReviews}
      />

      {/* Main Body */}
      <div className="flex flex-1">
        {/* Left Sidebar */}
        <Sidebar
          currentTab={currentTab}
          isAdmin={isAdmin}
          projectRefreshError={projectRefreshError}
          setTab={(tab) => {
            setCurrentTab(tab);
            setSelectedProjectId(null);
            loadAllData();
          }}
          stats={stats}
        />

        {/* Content Area */}
        {isCreateProjectPageOpen && isAdmin ? (
          <CreateProjectPage
            onBack={() => {
              setCpInitialCategory(null);
              setCpInitialServiceKey(null);
              setIsCreateProjectPageOpen(false);
            }}
            initialCategory={cpInitialCategory}
            initialServiceKey={cpInitialServiceKey}
          />
        ) : (
          <main className="flex-1 p-4 lg:p-6 xl:p-8 w-full overflow-y-auto min-w-0">
            {selectedProjectId ? (
              <ProjectDetail
                projectId={selectedProjectId}
                staffMembers={users}
                onBack={handleBackFromProject}
                onProjectUpdated={loadAllData}
                startInEditMode={startProjectEdit}
              />
            ) : (
              <>
                {currentTab === 'dashboard' && (
                  <Dashboard
                    stats={stats}
                    projects={projects}
                    onSelectProject={handleSelectProject}
                    onFilterType={handleFilterFromDashboard}
                    onOpenNewProject={() => setIsCreateProjectPageOpen(true)}
                    isAdmin={isAdmin}
                  />
                )}

                {currentTab === 'projects' && (
                  <Projects
                    projects={projects}
                    initialFilterType={filterProjectType}
                    onSelectProject={handleSelectProject}
                    onEditProject={handleEditProject}
                    onOpenNewProject={() => setIsCreateProjectPageOpen(true)}
                    onDeleteProject={handleDeleteProject}
                  />
                )}

                {currentTab === 'assets' && (
                  <Assets
                    assets={assets}
                    onOpenNewAsset={() => setIsAssetModalOpen(true)}
                    onDeleteAsset={handleDeleteAsset}
                  />
                )}

                {currentTab === 'staff' && (
                  <Staff
                    staff={users}
                    projects={projects}
                    onOpenNewStaff={() => setIsStaffModalOpen(true)}
                    onFilterStaffProjects={handleFilterStaffProjects}
                  />
                )}

                {currentTab === 'maintenance' && (
                  <Maintenance
                    projects={projects}
                    onSelectProject={(id) => setSelectedProjectId(id)}
                    isAdmin={isAdmin}
                    onOpenNewProject={() => {
                      setCpInitialCategory('MAINTENANCE');
                      setCpInitialServiceKey('MAINTENANCE_SERVER');
                      setIsCreateProjectPageOpen(true);
                    }}
                  />
                )}

                {currentTab === 'reports' && (
                  <Reports
                    projects={projects}
                    assets={assets}
                    staff={users}
                  />
                )}

                {currentTab === 'settings' && isAdmin && (
                  <Settings />
                )}
              </>
            )}
          </main>
        )}
      </div>

      {/* Modals */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onProjectCreated={handleCreateProjectFromPage}
        assets={assets}
        staff={users}
      />

      <AssetModal
        isOpen={isAssetModalOpen}
        onClose={() => setIsAssetModalOpen(false)}
        onAssetCreated={handleCreateAsset}
        assets={assets}
      />

      <StaffModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onStaffCreated={handleCreateStaff}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ThemeProvider>
  );
}
