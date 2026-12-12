'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLMS } from '@/lib/store';
import Navbar from '@/components/layout/Navbar';
import Sidebar from '@/components/layout/Sidebar';
import SearchModal from '@/components/layout/SearchModal';
import { Lock, ArrowRight, Menu, ChevronRight } from 'lucide-react';

// Student views
import StudentDashboard from '@/components/student/StudentDashboard';
import MyLearningView from '@/components/student/MyLearningView';
import MyCoursesView from '@/components/student/MyCoursesView';
import LiveClassesView from '@/components/student/LiveClassesView';
import RecordedClassesView from '@/components/student/RecordedClassesView';
import StudyMaterialsView from '@/components/student/StudyMaterialsView';
import AssignmentsView from '@/components/student/AssignmentsView';
import PracticeView from '@/components/student/PracticeView';
import OnlineTestsView from '@/components/student/OnlineTestsView';
import MockTestsView from '@/components/student/MockTestsView';
import AiInterviewView from '@/components/student/AiInterviewView';
import CareerOpportunitiesView from '@/components/student/CareerOpportunitiesView';
import MyApplicationsView from '@/components/student/MyApplicationsView';
import ProgressView from '@/components/student/ProgressView';
import ProfileView from '@/components/student/ProfileView';

// Tutor, Institute Admin & Super Admin views
import TutorDashboard from '@/components/tutor/TutorDashboard';
import InstituteAdminDashboard from '@/components/admin/InstituteAdminDashboard';
import SuperAdminDashboard from '@/components/superadmin/SuperAdminDashboard';
import CommunityHub from '@/components/community/CommunityHub';

export default function PortalPage() {
  const router = useRouter();
  const { currentUser, isLoggedIn } = useLMS();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    setCurrentTab('dashboard');
  }, [currentUser.role]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCheckingAuth(false);
      if (!isLoggedIn) {
        const saved = typeof window !== 'undefined' ? sessionStorage.getItem('ls_auth_session') : null;
        if (!saved) {
          router.push('/login');
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [isLoggedIn, router]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Verifying unified session...</span>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7 text-blue-600" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-extrabold tracking-widest px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Authenticated Access Only
            </span>
            <h2 className="text-xl font-black text-slate-900 mt-2">Sign In Required</h2>
            <p className="text-xs text-slate-500 mt-1">
              Sign in with your unified IntelSkill account to access courses, CodeLab, AI Interview Studio, and Career Opportunities.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg"
          >
            <span>Proceed to Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    if (currentTab === 'community') {
      return <CommunityHub onNavigate={setCurrentTab} />;
    }

    switch (currentUser.role) {
      case 'SUPER_ADMIN':
        return <SuperAdminDashboard currentTab={currentTab} onNavigate={setCurrentTab} />;

      case 'INSTITUTE_ADMIN':
        return <InstituteAdminDashboard currentTab={currentTab} onNavigate={setCurrentTab} />;

      case 'TUTOR':
        return <TutorDashboard currentTab={currentTab} onNavigate={setCurrentTab} />;

      case 'STUDENT':
      default:
        switch (currentTab) {
          case 'my-learning':
            return <MyLearningView onNavigate={setCurrentTab} />;
          case 'courses':
            return <MyCoursesView onNavigate={setCurrentTab} />;
          case 'live-classes':
            return <LiveClassesView />;
          case 'recorded':
            return <RecordedClassesView />;
          case 'materials':
            return <StudyMaterialsView />;
          case 'assignments':
            return <AssignmentsView />;
          case 'practice':
            return <PracticeView />;
          case 'tests':
            return <OnlineTestsView />;
          case 'mock-tests':
            return <MockTestsView />;
          case 'ai-interview':
            return <AiInterviewView />;
          case 'careers':
            return <CareerOpportunitiesView onNavigate={setCurrentTab} />;
          case 'my-applications':
            return <MyApplicationsView />;
          case 'progress':
            return <ProgressView />;
          case 'profile':
            return <ProfileView />;
          case 'dashboard':
          default:
            return <StudentDashboard onNavigate={setCurrentTab} />;
        }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 shadow-xs">
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
        >
          <Menu className="w-4 h-4 text-blue-600" />
          <span>Menu</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
          <span className="text-slate-400 capitalize">{currentUser.role.toLowerCase().replace('_', ' ')}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <span className="text-slate-900 font-bold">{currentTab.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
        </div>
      </div>

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          isMobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-full">{renderContent()}</main>
      </div>

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={tabId => setCurrentTab(tabId)}
      />
    </div>
  );
}
