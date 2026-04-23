"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, User, Settings } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { getRoleDisplayName, isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";

// In-memory cache for user data
let userCache: { data: any; timestamp: number } | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    created_at: string;
    read_at: string | null;
  }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    try {
      const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, message, type, created_at, read_at")
        .gte("created_at", cutoff)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      const rows = (data || []) as Array<{
        id: string;
        title: string;
        message: string;
        type: string;
        created_at: string;
        read_at: string | null;
      }>;
      setNotifications(rows);
      setUnreadCount(rows.filter((n) => !n.read_at).length);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, []);

  const getUser = useCallback(async () => {
    const now = Date.now();
    if (userCache && (now - userCache.timestamp) < CACHE_DURATION) {
      setUser(userCache.data);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: userData } = await supabase
        .from("users")
        .select("full_name, email, avatar_url, role")
        .eq("id", user.id)
        .single();

      const userInfo = userData || { full_name: user.email, email: user.email, role: "administrative" };

      userCache = {
        data: userInfo,
        timestamp: now
      };

      setUser(userInfo);
    }
  }, []);

  useEffect(() => {
    getUser();
    fetchNotifications();
  }, [getUser, fetchNotifications]);

  useEffect(() => {
    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    // Close dropdowns when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      const isInsideHeader = target.closest('header');

      if (!isInsideHeader && (showDropdown || showNotifications)) {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showDropdown, showNotifications]);


  const markAsRead = async (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, read_at: new Date().toISOString() }
          : notification
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId);
  };

  const markAllAsRead = async () => {
    const now = new Date().toISOString();
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read_at: now }))
    );
    setUnreadCount(0);
    await supabase
      .from("notifications")
      .update({ read_at: now })
      .is("read_at", null);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'project':
        return '📁';
      case 'staff':
        return '👥';
      case 'document':
        return '📄';
      case 'system':
        return '⚙️';
      case 'backup':
        return '🗄️';
      default:
        return '🔔';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - notificationTime.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const handleLogout = async () => {
    // Clear the user cache
    userCache = null;
    await supabase.auth.signOut();
    router.push("/loginaccesscrrdc2026");
  };

  const handleOpenUserManagement = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isSuperUser(user?.email, user?.role)) {
      return;
    }
    setShowDropdown(false);
    setShowNotifications(false);
    router.push("/faculties-staff");
  };

  const effectiveRole = isSuperUser(user?.email, user?.role)
    ? "administrative"
    : normalizeUserRole(user?.role);

  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm backdrop-blur-sm bg-white/95">
      <div className="h-full px-4 lg:px-6 flex items-center justify-between">

        {/* Left Section - Logo/Brand */}
        <div className="flex items-center">
          <h1 className="text-xl font-bold text-[#1e6508] hidden sm:block"></h1>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowNotifications(!showNotifications);
                setShowDropdown(false);
              }}
              className="relative p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105 group"
            >
              <Bell className="w-5 h-5 text-gray-600 group-hover:text-[#1e6508] transition-colors duration-200" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowNotifications(false)}
                />
                <div className="fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-20 md:top-auto md:mt-2 w-auto md:w-80 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20 animate-fade-in backdrop-blur-sm max-h-[calc(100vh-6rem)] md:max-h-96 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-[#1e6508] hover:text-[#154a06] transition-colors"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-[calc(100vh-12rem)] md:max-h-80 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer border-l-4 ${notification.read_at ? 'border-transparent' : 'border-[#1e6508] bg-blue-50/30'
                            }`}
                          onClick={() => markAsRead(notification.id)}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-lg mt-0.5">
                              {getNotificationIcon(notification.type)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${notification.read_at ? 'text-gray-700' : 'text-gray-900'
                                }`}>
                                {notification.title}
                              </p>
                              <p className="text-xs text-gray-500 mt-1 overflow-hidden" style={{
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical'
                              }}>
                                {notification.message}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                {formatTimeAgo(notification.created_at)}
                              </p>
                            </div>
                            {!notification.read_at && (
                              <div className="w-2 h-2 bg-[#1e6508] rounded-full mt-2 flex-shrink-0"></div>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-8 text-center">
                        <Bell className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No notifications</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDropdown(!showDropdown);
                setShowNotifications(false);
              }}
              className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105 group"
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center shadow-md group-hover:shadow-lg transition-all duration-200 overflow-hidden">
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt="User Avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#1e6508] to-[#fbd502] rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {user?.full_name?.charAt(0).toUpperCase() || "A"}
                    </span>
                  </div>
                )}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold text-gray-900 group-hover:text-[#1e6508] transition-colors duration-200">
                  {user?.full_name || "Admin"}
                </p>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-gray-500">{getRoleDisplayName(effectiveRole)}</p>
                  <span
                    onClick={handleOpenUserManagement}
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
                      isSuperUser(user?.email, user?.role)
                        ? "bg-green-50 text-green-700 border-green-200 cursor-pointer hover:bg-green-100"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                    }`}
                  >
                    Super Admin: {isSuperUser(user?.email, user?.role) ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </button>

            {/* Dropdown Menu */}
            {showDropdown && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowDropdown(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20 animate-fade-in backdrop-blur-sm">
                  <div className="px-4 py-3 border-b border-gray-200">
                    <p className="text-sm font-semibold text-gray-900">
                      {user?.full_name || "Admin User"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user?.email || "admin@crrdc.edu"}
                    </p>
                    <div className="mt-2">
                      <span
                        onClick={handleOpenUserManagement}
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
                          isSuperUser(user?.email, user?.role)
                            ? "bg-green-50 text-green-700 border-green-200 cursor-pointer hover:bg-green-100"
                            : "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                      >
                        Super Admin: {isSuperUser(user?.email, user?.role) ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      router.push("/settings");
                      setShowDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                  >
                    <User className="w-4 h-4" />
                    Profile Settings
                  </button>

                  <button
                    onClick={() => {
                      router.push("/settings");
                      setShowDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                  >
                    <Settings className="w-4 h-4" />
                    System Settings
                  </button>

                  <div className="border-t border-gray-200 mt-2 pt-2">
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}