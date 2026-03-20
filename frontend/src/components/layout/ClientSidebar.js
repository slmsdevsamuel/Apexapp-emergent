import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Bell,
  LogOut,
  Building2,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClientProfileModal } from '@/components/ClientProfileModal';

const menuItems = [
  { path: '/client', icon: LayoutDashboard, label: 'Meu Projeto' },
  { path: '/client/files', icon: FileText, label: 'Arquivos' },
  { path: '/client/support', icon: MessageSquare, label: 'Suporte' },
  { path: '/client/notifications', icon: Bell, label: 'Notificações' },
];

export const ClientSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, clientProfile, logout } = useAuth();
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/client/login');
  };

  return (
    <>
      <div className="fixed left-0 top-0 h-screen w-64 bg-slate-900 text-white flex flex-col z-50 hidden md:flex" data-testid="client-sidebar">
        {/* Logo */}
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-emerald-500" />
            <div>
              <h1 className="text-lg font-bold text-white">Grupo Apex</h1>
              <p className="text-xs text-slate-400">Portal do Cliente</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
                            (item.path !== '/client' && location.pathname.startsWith(item.path));
            
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-r-full mr-4 transition-all ${
                  isActive
                    ? 'bg-white/10 text-white border-l-4 border-emerald-500'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User - Clickable to open profile modal */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={() => setProfileModalOpen(true)}
            className="w-full flex items-center gap-3 mb-3 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            data-testid="open-profile-modal"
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
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            data-testid="logout-button"
            className="w-full justify-start text-slate-400 hover:text-white hover:bg-white/5"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Profile Modal */}
      <ClientProfileModal 
        open={profileModalOpen} 
        onOpenChange={setProfileModalOpen} 
      />
    </>
  );
};
