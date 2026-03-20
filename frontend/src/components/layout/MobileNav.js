import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Bell,
  LogOut,
  Menu,
  X,
  Users,
  FolderKanban,
  Ticket,
  Settings,
  Shield,
  Building2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClientProfileModal } from '@/components/ClientProfileModal';

// Client Menu Items
const clientMenuItems = [
  { path: '/client', icon: LayoutDashboard, label: 'Meu Projeto' },
  { path: '/client/files', icon: FileText, label: 'Arquivos' },
  { path: '/client/support', icon: MessageSquare, label: 'Suporte' },
  { path: '/client/notifications', icon: Bell, label: 'Notificações' },
];

// Admin Menu Items
const adminMenuItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/admin/clients', icon: Users, label: 'Clientes' },
  { path: '/admin/projects', icon: FolderKanban, label: 'Projetos' },
  { path: '/admin/tickets', icon: Ticket, label: 'Tickets' },
  { path: '/admin/project-template', icon: Settings, label: 'Projeto Padrão' },
  { path: '/admin/manage-admins', icon: Shield, label: 'Administradores' },
];

// Mobile Sidebar Component
export const MobileSidebar = ({ isOpen, onClose, isAdmin = false, onOpenProfile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, clientProfile, logout } = useAuth();

  const menuItems = isAdmin ? adminMenuItems : clientMenuItems;
  const loginPath = isAdmin ? '/admin/login' : '/client/login';
  const roleLabel = isAdmin ? 'Administrador' : 'Cliente';
  const portalLabel = isAdmin ? 'Painel Administrativo' : 'Portal do Cliente';

  const handleLogout = async () => {
    await logout();
    navigate(loginPath);
  };

  const handleNavigation = (path) => {
    navigate(path);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black/50 z-[60] md:hidden"
        onClick={onClose}
        data-testid="mobile-sidebar-overlay"
      />
      
      {/* Sidebar */}
      <div 
        className="fixed left-0 top-0 h-full w-72 bg-slate-900 text-white z-[70] transform transition-transform duration-300 ease-in-out md:hidden"
        data-testid="mobile-sidebar"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-emerald-500" />
            <div>
              <h1 className="text-lg font-bold text-white">Grupo Apex</h1>
              <p className="text-xs text-slate-400">{portalLabel}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/10"
            data-testid="close-sidebar-btn"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const basePath = isAdmin ? '/admin' : '/client';
            const isActive = location.pathname === item.path || 
                            (item.path !== basePath && location.pathname.startsWith(item.path));
            
            return (
              <button
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                data-testid={`mobile-nav-${item.label.toLowerCase().replace(' ', '-')}`}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left ${
                  isActive
                    ? 'bg-white/10 text-white border-l-4 border-emerald-500'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800 bg-slate-900">
          {!isAdmin && onOpenProfile ? (
            <button
              onClick={() => {
                onClose();
                onOpenProfile();
              }}
              className="w-full flex items-center gap-3 mb-3 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Avatar className="w-10 h-10">
                <AvatarImage src={clientProfile?.logo_url || user?.picture} />
                <AvatarFallback className="bg-emerald-500">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <Settings className="w-3 h-3" />
                  Editar Perfil
                </p>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-3 mb-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={user?.photo_url || user?.picture} />
                <AvatarFallback className="bg-emerald-500">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-400">{roleLabel}</p>
              </div>
            </div>
          )}
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            data-testid="mobile-logout-button"
            className="w-full justify-start text-slate-400 hover:text-white hover:bg-white/5"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>
    </>
  );
};

// Client Bottom Navigation
export const ClientMobileBottomNav = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const bottomNavItems = [
    { path: '/client/files', icon: FileText, label: 'Arquivos' },
    { path: '/client/support', icon: MessageSquare, label: 'Suporte' },
    { path: '/client', icon: Building2, label: 'Projeto', isCenter: true },
    { path: '/client/notifications', icon: Bell, label: 'Notificações' },
    { action: 'menu', icon: Menu, label: 'Menu' },
  ];

  const handleItemClick = (item) => {
    if (item.action === 'menu') {
      setSidebarOpen(true);
    } else {
      navigate(item.path);
    }
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav 
        className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 z-50 md:hidden"
        data-testid="client-mobile-bottom-nav"
      >
        <div className="flex items-center justify-around h-16 px-2">
          {bottomNavItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = item.path && (
              location.pathname === item.path || 
              (item.path !== '/client' && location.pathname.startsWith(item.path))
            );
            
            // Center item (logo/project)
            if (item.isCenter) {
              return (
                <button
                  key={item.path}
                  onClick={() => handleItemClick(item)}
                  data-testid="mobile-nav-project-center"
                  className="flex flex-col items-center justify-center -mt-6"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${
                    isActive 
                      ? 'bg-emerald-500' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${
                    isActive ? 'text-emerald-400' : 'text-slate-400'
                  }`}>
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.path || item.action}
                onClick={() => handleItemClick(item)}
                data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                className={`flex flex-col items-center justify-center py-2 px-3 transition-all ${
                  isActive 
                    ? 'text-emerald-400' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Sidebar */}
      <MobileSidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        isAdmin={false}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      {/* Profile Modal */}
      <ClientProfileModal 
        open={profileModalOpen} 
        onOpenChange={setProfileModalOpen} 
      />
    </>
  );
};

// Admin Bottom Navigation
export const AdminMobileBottomNav = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const bottomNavItems = [
    { path: '/admin/clients', icon: Users, label: 'Clientes' },
    { path: '/admin/projects', icon: FolderKanban, label: 'Projetos' },
    { path: '/admin', icon: Building2, label: 'Dashboard', isCenter: true },
    { path: '/admin/tickets', icon: Ticket, label: 'Tickets' },
    { action: 'menu', icon: Menu, label: 'Menu' },
  ];

  const handleItemClick = (item) => {
    if (item.action === 'menu') {
      setSidebarOpen(true);
    } else {
      navigate(item.path);
    }
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav 
        className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 z-50 md:hidden"
        data-testid="admin-mobile-bottom-nav"
      >
        <div className="flex items-center justify-around h-16 px-2">
          {bottomNavItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = item.path && (
              location.pathname === item.path || 
              (item.path !== '/admin' && location.pathname.startsWith(item.path))
            );
            
            // Center item (dashboard)
            if (item.isCenter) {
              return (
                <button
                  key={item.path}
                  onClick={() => handleItemClick(item)}
                  data-testid="mobile-nav-dashboard-center"
                  className="flex flex-col items-center justify-center -mt-6"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${
                    isActive 
                      ? 'bg-emerald-500' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${
                    isActive ? 'text-emerald-400' : 'text-slate-400'
                  }`}>
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.path || item.action}
                onClick={() => handleItemClick(item)}
                data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                className={`flex flex-col items-center justify-center py-2 px-3 transition-all ${
                  isActive 
                    ? 'text-emerald-400' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Sidebar */}
      <MobileSidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        isAdmin={true}
      />
    </>
  );
};
