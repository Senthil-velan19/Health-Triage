"use client";

import React from "react";
import {
  Home,
  PlusSquare,
  RefreshCw,
  Clock,
  Settings,
  X,
} from "lucide-react";
import { LungsIcon, SidebarClinicArtwork } from "./MedicalIcons";
import { useTranslation } from "@/lib/i18n";

export type NavTab = "home" | "new-triage" | "queue" | "history" | "settings";

interface AppSidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const { t } = useTranslation();

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "home", label: t("navHome"), icon: Home },
    { id: "new-triage", label: t("navNewTriage"), icon: PlusSquare },
    { id: "queue", label: t("navQueueSync"), icon: RefreshCw },
    { id: "history", label: t("navHistory"), icon: Clock },
    { id: "settings", label: t("navSettings"), icon: Settings },
  ];

  const handleNav = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex flex-col justify-between h-full w-[228px] bg-gradient-to-b from-[#0b1c2c] via-[#0e2638] to-[#081926] text-white select-none relative overflow-hidden shrink-0 shadow-[4px_0_24px_rgba(7,24,37,0.18)]">
      {/* Top Brand + Nav */}
      <div>
        {/* Brand Header */}
        <div className="px-5 pt-6 pb-7 flex items-center justify-between">
          <button
            onClick={() => handleNav("home")}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="text-[#2dd4bf] shrink-0 drop-shadow-[0_0_10px_rgba(45,212,191,0.45)]">
              <LungsIcon className="w-9 h-9" strokeWidth={1.75} />
            </div>
            <div className="leading-tight">
              <div className="text-[19px] font-bold tracking-tight text-white">
                EdgeTriage
              </div>
              <div className="text-[10.5px] font-medium text-[#8fb2c9] tracking-wide">
                {t("subtitleBrand")}
              </div>
            </div>
          </button>

          {/* Mobile close button */}
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="px-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-[#0e9888] via-[#0c7a74] to-[#0b3b47] text-white font-semibold shadow-[0_6px_18px_rgba(14,152,136,0.3)]"
                    : "text-[#cbd8e3] hover:text-white hover:bg-white/[0.06] font-medium"
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? "text-white" : "text-[#b6cad9]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Rural Clinic Silhouette Illustration */}
      <SidebarClinicArtwork />
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
