'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLMS } from '@/lib/store';
import Link from 'next/link';
import PasswordChangeDialog from './PasswordChangeDialog';
import {
  Search,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Globe
} from 'lucide-react';

interface NavbarProps {
  onOpenSearch: () => void;
}

export default function Navbar({ onOpenSearch }: NavbarProps) {
  const router = useRouter();
  const {
    currentUser,
    currentInstitute,
    activeContextId,
    institutes,
    notifications,
    markNotificationRead,
    switchMembershipContext,
    logoutUser
  } = useLMS();

  const [showTenantMenu, setShowTenantMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const canUseIndependentWorkspace = currentUser.role === 'STUDENT' || currentUser.role === 'TUTOR';
  const availableInstitutes = institutes.filter(institute =>
    institute.status === 'Active' && (
      currentUser.memberships?.some(membership =>
        membership.instituteId === institute.code &&
        membership.status === 'Active' &&
        membership.roleInInstitute === currentUser.role
      ) ||
      (!currentUser.memberships?.length && currentUser.instituteId === institute.code)
    )
  );

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md px-4 md:px-8 flex items-center justify-between gap-4 shadow-xs">
      <div className="flex items-center gap-4 md:gap-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative shrink-0">
            <img src="/cloudwavetech-logo.svg" alt="CloudWaveTech" className="h-10 w-10 drop-shadow-sm group-hover:scale-105 transition-transform duration-300" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">CloudWaveTech</span>
              <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-full bg-slate-900 text-cyan-300 border border-cyan-800/50 font-mono">
                AI·LMS
              </span>
            </div>
            <p className="text-[10px] text-slate-400 -mt-0.5 font-medium font-mono">Cloud. Connect. Innovate.</p>
          </div>
        </Link>

        {/* Unified Workspace Switcher (Independent Space or Institute Tenant) */}
        {currentUser.role !== 'SUPER_ADMIN' && (
          <div className="relative">
            <button
              onClick={() => setShowTenantMenu(!showTenantMenu)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200 text-xs text-slate-700 transition-all cursor-pointer"
            >
              {activeContextId === 'INDEPENDENT' ? (
                <>
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-bold text-slate-800">Independent Space</span>
                </>
              ) : (
                <>
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-bold truncate max-w-[130px] md:max-w-[170px] text-slate-800">{currentInstitute.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono font-semibold">({activeContextId})</span>
                </>
              )}
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showTenantMenu && (
              <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 z-50">
                <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-100">
                  Unified Account Context
                </div>
                {canUseIndependentWorkspace && (
                  <button
                    onClick={() => {
                      switchMembershipContext('INDEPENDENT');
                      setShowTenantMenu(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs mt-1 cursor-pointer ${
                      activeContextId === 'INDEPENDENT' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">Independent Learning Space</div>
                      <div className="text-[11px] text-slate-500">Self-paced courses, CodeLab & Jobs</div>
                    </div>
                    {activeContextId === 'INDEPENDENT' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                )}

                {availableInstitutes.map(inst => (
                  <button
                    key={inst.code}
                    onClick={() => {
                      switchMembershipContext(inst.code);
                      setShowTenantMenu(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs cursor-pointer ${
                      activeContextId === inst.code ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{inst.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{inst.code} · {inst.studentsCount} Students</div>
                    </div>
                    {activeContextId === inst.code && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Global Search */}
      <div className="flex-1 max-w-md hidden md:block">
        <button
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100/70 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-700 text-xs transition-all cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Search className="w-4 h-4 text-slate-400" />
            <span>Search courses, CodeLab, jobs, classes...</span>
          </div>
          <kbd className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-500">Ctrl K</kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 md:gap-3">
        <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800">
          <span className="font-semibold hidden sm:inline text-blue-600">Role: </span>
          <span className="font-extrabold text-blue-900">{currentUser.role.replace('_', ' ')}</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200 text-slate-600 relative cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900">Notifications</span>
                <span className="text-[10px] text-blue-600 font-bold">{unreadCount} Unread</span>
              </div>
              <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                {notifications.map(n => (
                  <div
                    key={n.id}
                    onClick={() => markNotificationRead(n.id)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer ${
                      n.read ? 'bg-slate-50 border-slate-100 text-slate-500' : 'bg-blue-50/60 border-blue-200 text-slate-800'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{n.createdAt}</span>
                    </div>
                    <div className="text-[11px] mt-0.5">{n.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative pl-2 border-l border-slate-200">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-100 text-left cursor-pointer"
          >
            <img
              src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
              alt={currentUser.firstName}
              className="w-8 h-8 rounded-xl object-cover ring-2 ring-blue-500/20"
            />
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-slate-900 leading-tight">{currentUser.firstName} {currentUser.lastName}</div>
              <div className="text-[10px] text-slate-500 font-medium capitalize">{currentUser.role.toLowerCase().replace('_', ' ')}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white shadow-2xl p-2.5 z-50 space-y-2">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-xs text-slate-900">{currentUser.firstName} {currentUser.lastName}</div>
                <div className="text-[11px] text-slate-500 font-mono truncate">{currentUser.email}</div>
                <div className="mt-1.5 flex items-center justify-between text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold uppercase">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                  <span className="text-slate-400 font-mono">{activeContextId}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setShowPasswordDialog(true);
                }}
                className="w-full rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Change password
              </button>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logoutUser();
                  router.push('/login');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Sign Out of Account</span>
              </button>
            </div>
          )}
        </div>
      </div>
      {showPasswordDialog && <PasswordChangeDialog onClose={() => setShowPasswordDialog(false)} />}
    </header>
  );
}
