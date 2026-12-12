'use client';

import React from 'react';
import { useLMS } from '@/lib/store';
import {
  LayoutDashboard,
  BookOpen,
  Video,
  PlayCircle,
  FolderTree,
  FileText,
  Code2,
  CheckSquare,
  Bot,
  TrendingUp,
  UserCircle,
  Users,
  Building2,
  BarChart3,
  Settings,
  History,
  GraduationCap,
  X,
  ShieldCheck,
  Briefcase,
  ClipboardList,
  CreditCard,
  Layers,
  Award,
  Database,
  MessagesSquare
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({ currentTab, setCurrentTab, isMobileOpen, onCloseMobile }: SidebarProps) {
  const { currentUser, activeContextId, currentInstitute } = useLMS();

  const getNavItems = () => {
    switch (currentUser.role) {
      case 'STUDENT':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'community', label: 'Chat & Community', icon: MessagesSquare, highlight: true },
          { id: 'my-learning', label: 'My Learning', icon: Award },
          { id: 'courses', label: 'Courses', icon: BookOpen },
          { id: 'live-classes', label: 'Live Classes', icon: Video, badge: 'Live' },
          { id: 'assignments', label: 'Assignments', icon: FileText },
          { id: 'tests', label: 'Exams', icon: CheckSquare },
          { id: 'mock-tests', label: 'Mock Tests', icon: ClipboardList },
          { id: 'practice', label: 'CodeLab', icon: Code2, highlight: true },
          { id: 'ai-interview', label: 'AI Interview', icon: Bot, highlight: true },
          { id: 'careers', label: 'Career Opportunities', icon: Briefcase, highlight: true },
          { id: 'my-applications', label: 'My Applications', icon: TrendingUp },
          { id: 'recorded', label: 'Recorded Classes', icon: PlayCircle },
          { id: 'materials', label: 'Study Materials', icon: FolderTree },
          { id: 'profile', label: 'Profile', icon: UserCircle }
        ];

      case 'TUTOR': {
        const tutorItems = [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'community', label: 'Chat & Community', icon: MessagesSquare, highlight: true },
          { id: 'courses', label: 'My Courses', icon: BookOpen },
          { id: 'live-classes', label: 'My Classes', icon: Video, badge: 'Schedule' },
          { id: 'students', label: 'Students', icon: GraduationCap },
          { id: 'assignments', label: 'Assignments', icon: FileText, badge: 'GitHub+AI' },
          { id: 'tests', label: 'Examinations', icon: CheckSquare },
          { id: 'mock-tests', label: 'Mock Tests', icon: ClipboardList },
          { id: 'question-bank', label: 'Question Bank', icon: Database },
          { id: 'results', label: 'Results', icon: Award },
          { id: 'jobs', label: 'Job Openings', icon: Briefcase },
          { id: 'materials', label: 'Study Materials', icon: FolderTree },
          { id: 'profile', label: 'Profile', icon: UserCircle }
        ];
        if (currentUser.instituteId === 'INDEPENDENT') {
          tutorItems.splice(5, 0, { id: 'batches', label: 'My Batches', icon: Layers });
        }
        return tutorItems;
      }

      case 'INSTITUTE_ADMIN':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'community', label: 'Chat & Community', icon: MessagesSquare, highlight: true },
          { id: 'students', label: 'Students', icon: GraduationCap },
          { id: 'tutors', label: 'Tutors', icon: Users },
          { id: 'batches', label: 'Batches', icon: Layers },
          { id: 'courses', label: 'Courses', icon: BookOpen },
          { id: 'classes', label: 'Live Classes', icon: Video },
          { id: 'materials', label: 'Study Materials', icon: FolderTree },
          { id: 'assignments', label: 'Assignments', icon: FileText },
          { id: 'tests', label: 'Exams', icon: CheckSquare },
          { id: 'mock-tests', label: 'Mock Tests', icon: ClipboardList },
          { id: 'question-bank', label: 'Question Bank', icon: Database },
          { id: 'results', label: 'Results', icon: Award },
          { id: 'placements', label: 'Placements', icon: Briefcase, highlight: true },
          { id: 'jobs', label: 'Job Openings', icon: Briefcase },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
          { id: 'settings', label: 'Settings', icon: Settings }
        ];

      case 'SUPER_ADMIN':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'community', label: 'Chat & Community', icon: MessagesSquare, highlight: true },
          { id: 'institutes', label: 'Institutes', icon: Building2, badge: 'Tenants' },
          { id: 'individual-tutors', label: 'Individual Tutors', icon: Users },
          { id: 'individual-students', label: 'Individual Students', icon: GraduationCap },
          { id: 'coding-challenges', label: 'Coding Challenges', icon: Code2 },
          { id: 'jobs', label: 'Job Openings', icon: Briefcase },
          { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
          { id: 'settings', label: 'Settings', icon: Settings },
          { id: 'audit-logs', label: 'Audit Logs', icon: History }
        ];
    }
  };

  const navItems = getNavItems();

  const getThemeColor = () => {
    switch (currentUser.role) {
      case 'STUDENT':
        return { activeBg: 'bg-emerald-600', activeShadow: 'shadow-emerald-500/25', accentText: 'text-emerald-700', accentBg: 'bg-emerald-50/70', badgeActive: 'bg-white/20 text-white' };
      case 'TUTOR':
        return { activeBg: 'bg-blue-600', activeShadow: 'shadow-blue-500/25', accentText: 'text-blue-700', accentBg: 'bg-blue-50/70', badgeActive: 'bg-white/20 text-white' };
      case 'INSTITUTE_ADMIN':
        return { activeBg: 'bg-amber-600', activeShadow: 'shadow-amber-500/25', accentText: 'text-amber-700', accentBg: 'bg-amber-50/70', badgeActive: 'bg-white/20 text-white' };
      case 'SUPER_ADMIN':
      default:
        return { activeBg: 'bg-purple-600', activeShadow: 'shadow-purple-500/25', accentText: 'text-purple-700', accentBg: 'bg-purple-50/70', badgeActive: 'bg-white/20 text-white' };
    }
  };

  const theme = getThemeColor();

  const handleSelectTab = (id: string) => {
    setCurrentTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavContent = () => (
    <>
      <div className="space-y-1.5">
        <div className="px-3 py-1.5 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
          <span>{currentUser.role.replace('_', ' ')}</span>
          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
            currentUser.role === 'STUDENT' ? 'bg-emerald-100 text-emerald-800' :
            currentUser.role === 'TUTOR' ? 'bg-blue-100 text-blue-800' :
            currentUser.role === 'INSTITUTE_ADMIN' ? 'bg-amber-100 text-amber-800' :
            'bg-purple-100 text-purple-800'
          }`}>
            {currentUser.role === 'SUPER_ADMIN' ? 'Root' : activeContextId === 'INDEPENDENT' ? 'Independent' : currentInstitute.code}
          </span>
        </div>

        <nav className="space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group cursor-pointer ${
                  active
                    ? `${theme.activeBg} text-white shadow-sm ${theme.activeShadow} font-bold`
                    : item.highlight
                    ? `${theme.accentText} ${theme.accentBg} hover:opacity-90`
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : item.highlight ? theme.accentText : 'text-slate-400 group-hover:text-slate-700'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                    active ? theme.badgeActive : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 mt-4">
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
            <span>Context:</span>
            <span className="font-mono text-blue-700 font-bold">{activeContextId}</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Unified multi-tenant guard</span>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <aside className="w-64 shrink-0 border-r border-slate-200/90 bg-white p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-4rem)] shadow-xs">
        {renderNavContent()}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-slate-950/60 backdrop-blur-sm">
          <div className="w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col justify-between shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="font-bold text-sm text-slate-900">IntelSkill Navigation</span>
              <button onClick={onCloseMobile} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">{renderNavContent()}</div>
          </div>
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
