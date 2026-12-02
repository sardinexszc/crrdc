"use client";

import { useEffect, useState } from "react";
import { User, Lock, Bell, Settings, Database, Save, Download, Upload, Clock, AlertTriangle, CheckCircle, FileText, Monitor, Globe, Shield, Trash2, RefreshCw } from "lucide-react";
import { useConfirm } from "@/components/ui/useConfirm";
import PageHeader from "../components/common/page-header";
import { supabase } from "@/utils/supabase/client";

import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { createNotification } from "@/utils/notifications";
import { usePortalSession } from "../contexts/PortalSessionContext";
import { isSuperUser } from "@/utils/auth/rbac";

type Section = "profile" | "security" | "notifications" | "system" | "backup";

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<Section>("profile");
  const [loading, setLoading] = useState(false);
  const { toasts, showToast, removeToast } = useToast();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const { email, rawRole } = usePortalSession();
  const canSeeAdvancedSettings = isSuperUser(email, rawRole);

  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
  });

  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    orderNotifications: true,
    productNotifications: false,
  });

  const [backupHistory, setBackupHistory] = useState<any[]>([]);
  const [backupHistoryLoading, setBackupHistoryLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [backupStatus, setBackupStatus] = useState<'idle' | 'creating' | 'restoring' | 'completed' | 'error'>('idle');
  const [runningAlerts, setRunningAlerts] = useState(false);
  const [alertsRunSummary, setAlertsRunSummary] = useState<{
    pendingUsers: number;
    expiringDocs: number;
    staleProjects: number;
    created: number;
    ranAt: string;
  } | null>(null);

  const [systemSettings, setSystemSettings] = useState({
    siteName: "CRRDC",
    siteDescription: "Crops and Resources Research and Development Center",
    maintenanceMode: false,
    autoBackup: true,
    backupFrequency: "daily",
    maxFileSize: "10",
    allowedFileTypes: "jpg,jpeg,png,pdf,doc,docx",
    emailNotifications: true,
    smsNotifications: false,
    theme: "light",
    language: "en",
    timezone: "Asia/Manila",
    sessionTimeout: "30",
    passwordPolicy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: true,
    },
    securitySettings: {
      twoFactorAuth: false,
      ipWhitelist: "",
      loginAttempts: 5,
      lockoutDuration: 15,
    }
  });

  useEffect(() => {
    fetchUserData();
    fetchBackupHistory();
    fetchSystemSettings();
  }, []);

  useEffect(() => {
    if (!canSeeAdvancedSettings && (activeSection === "system" || activeSection === "backup")) {
      setActiveSection("profile");
    }
  }, [activeSection, canSeeAdvancedSettings]);

  const fetchSystemSettings = async () => {
    try {
      // In a real app, this would fetch from a settings table
      // For now, we'll use localStorage or keep default values
      const savedSettings = localStorage.getItem('systemSettings');
      if (savedSettings) {
        setSystemSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error("Error fetching system settings:", error);
    }
  };

  const handleSystemSettingsSave = async () => {
    setLoading(true);
    try {
      // Save to localStorage (in real app, save to database)
      localStorage.setItem('systemSettings', JSON.stringify(systemSettings));
      showToast("System settings saved successfully!", "success");
    } catch (error) {
      console.error("Error saving system settings:", error);
      showToast("Error saving system settings", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSystemReset = async () => {
    const confirmReset = await confirm({
      title: "Reset system settings",
      message: "Are you sure you want to reset all system settings to default? This action cannot be undone.",
      confirmText: "Reset",
      type: "danger",
    });

    if (confirmReset) {
      setSystemSettings({
        siteName: "CRRDC",
        siteDescription: "College of Research and Development Center",
        maintenanceMode: false,
        autoBackup: true,
        backupFrequency: "daily",
        maxFileSize: "10",
        allowedFileTypes: "jpg,jpeg,png,pdf,doc,docx",
        emailNotifications: true,
        smsNotifications: false,
        theme: "light",
        language: "en",
        timezone: "Asia/Manila",
        sessionTimeout: "30",
        passwordPolicy: {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
        },
        securitySettings: {
          twoFactorAuth: false,
          ipWhitelist: "",
          loginAttempts: 5,
          lockoutDuration: 15,
        }
      });
      showToast("System settings reset to default", "success");
    }
  };

  const handleClearCache = async () => {
    const confirmClear = await confirm({
      title: "Clear cache",
      message: "Are you sure you want to clear all cached data? This will require users to re-login.",
      confirmText: "Clear cache",
      type: "warning",
    });

    if (confirmClear) {
      try {
        // Clear localStorage cache
        localStorage.clear();
        showToast("Cache cleared successfully!", "success");
        // Optionally redirect to login
        setTimeout(() => {
          window.location.href = "/loginaccesscrrdc2026";
        }, 2000);
      } catch (error) {
        console.error("Error clearing cache:", error);
        showToast("Error clearing cache", "error");
      }
    }
  };

  const fetchUserData = async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (authUser) {
        const { data: userData } = await supabase
          .from("users")
          .select("*")
          .eq("id", authUser.id)
          .single();

        if (userData) {
          setProfileData({
            full_name: userData.full_name || "",
            email: userData.email || "",
            phone: userData.phone || "",
          });
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const handleProfileSave = async () => {
    setLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (authUser) {
        const { error } = await supabase
          .from("users")
          .update({
            full_name: profileData.full_name,
            phone: profileData.phone,
          })
          .eq("id", authUser.id);

        if (error) throw error;
        showToast("Profile updated successfully!", "success");
        fetchUserData();
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      showToast("Error updating profile", "error");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!securityData.currentPassword) {
      showToast("Current password is required!", "error");
      return;
    }

    if (securityData.newPassword !== securityData.confirmPassword) {
      showToast("Passwords do not match!", "error");
      return;
    }

    if (securityData.newPassword.length < 8) {
      showToast("Password must be at least 8 characters!", "error");
      return;
    }

    setLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const emailToVerify = authUser?.email?.trim().toLowerCase();
      if (!emailToVerify) {
        throw new Error("Unable to verify account email. Please re-login.");
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: emailToVerify,
        password: securityData.currentPassword,
      });

      if (verifyError) {
        throw new Error("Current password is incorrect.");
      }

      const { error } = await supabase.auth.updateUser({
        password: securityData.newPassword,
      });

      if (error) throw error;

      showToast("Password updated successfully!", "success");
      setSecurityData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error("Error updating password:", error);
      showToast("Error updating password", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchBackupHistory = async () => {
    setBackupHistoryLoading(true);
    try {
      const res = await fetch("/api/backups");
      if (!res.ok) return;
      const json = await res.json();
      if (json.ok) setBackupHistory(json.backups || []);
    } catch (error) {
      console.error("Error fetching backup history:", error);
    } finally {
      setBackupHistoryLoading(false);
    }
  };

  const handleBackup = async () => {
    setBackupStatus('creating');
    try {
      const res = await fetch("/api/backups/run", { method: "POST" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      setBackupStatus('completed');
      showToast(`Backup completed — ${json.totalRows} rows captured (${json.sizeMb} MB)`, "success");
      await createNotification({
        title: "Backup created",
        message: `Backup "${json.backup.backup_name}" was created successfully.`,
        type: "backup",
        targetType: "backup",
      });
      fetchBackupHistory();
    } catch (error: any) {
      console.error("Error creating backup:", error);
      setBackupStatus('error');
      showToast(error?.message || "Error creating backup", "error");
      await createNotification({
        title: "Backup failed",
        message: "Error creating backup.",
        type: "system",
        targetType: "backup",
      });
    }
  };

  const handleRunAlerts = async () => {
    setRunningAlerts(true);
    try {
      const res = await fetch("/api/jobs/alerts/run", { method: "POST" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      const { pendingUsers, expiringDocs, staleProjects } = json.summary;
      setAlertsRunSummary({
        pendingUsers,
        expiringDocs,
        staleProjects,
        created: (json.alertsCreated || []).length,
        ranAt: new Date().toISOString(),
      });
      showToast(
        `Alerts scanned — ${pendingUsers} pending users, ${expiringDocs} expiring docs, ${staleProjects} stale projects`,
        json.alertsCreated.length > 0 ? "success" : "info"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to run alerts", "error");
    } finally {
      setRunningAlerts(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type === 'application/json') {
        setSelectedFile(file);
        showToast("Backup file selected", "success");
      } else {
        showToast("Please select a valid JSON backup file", "error");
      }
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      showToast("Please select a backup file first", "error");
      return;
    }

    setBackupStatus('restoring');
    try {
      const text = await selectedFile.text();
      const backupData = JSON.parse(text);

      // Validate backup data structure
      if (!backupData.data || !backupData.timestamp) {
        throw new Error("Invalid backup file format");
      }

      // Confirm restore action
      const confirmRestore = await confirm({
        title: "Restore backup",
        message: "WARNING: This will replace all current data with the backup data. This action cannot be undone. Are you sure you want to continue?",
        confirmText: "Restore",
        type: "danger",
      });

      if (!confirmRestore) {
        setBackupStatus('idle');
        return;
      }

      // Restore data to database
      const { error: usersError } = await supabase
        .from('users')
        .upsert(backupData.data.users, { onConflict: 'id' });

      const { error: productsError } = await supabase
        .from('products')
        .upsert(backupData.data.products, { onConflict: 'id' });

      const { error: ordersError } = await supabase
        .from('orders')
        .upsert(backupData.data.orders, { onConflict: 'id' });

      if (usersError || productsError || ordersError) {
        throw new Error("Error restoring data to database");
      }

      setBackupStatus('completed');
      setSelectedFile(null);
      showToast("Data restored successfully!", "success");
      await createNotification({
        title: "Backup restored",
        message: "Data restored from backup file.",
        type: "backup",
        targetType: "backup",
      });

      // Clear file input
      const fileInput = document.getElementById('backup-file') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

    } catch (error) {
      console.error("Error restoring backup:", error);
      setBackupStatus('error');
      showToast("Error restoring backup", "error");
      await createNotification({
        title: "Restore failed",
        message: "Error restoring backup.",
        type: "system",
        targetType: "backup",
      });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const sections = [
    { id: "profile" as Section, name: "Profile Settings", icon: User },
    { id: "security" as Section, name: "Security", icon: Lock },
    { id: "notifications" as Section, name: "Notifications", icon: Bell },
    ...(canSeeAdvancedSettings
      ? [
        { id: "system" as Section, name: "System Settings", icon: Settings },
        { id: "backup" as Section, name: "Backup & Restore", icon: Database },
      ]
      : []),
  ];

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader title="Settings" description="Manage your application preferences" />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Settings Navigation */}
            <div className="lg:col-span-1">
              <div className="rounded-[1.75rem] glass p-4">
                <nav aria-label="Settings sections" className="space-y-1">
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSection(section.id)}
                      aria-current={activeSection === section.id ? "page" : undefined}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors ${activeSection === section.id
                        ? "bg-brand-950 text-white shadow-sm"
                        : "text-ink hover:bg-white/70 hover:text-brand-800"
                        }`}
                    >
                      <section.icon aria-hidden="true" className="w-5 h-5" />
                      <span className="font-medium inline-flex items-center gap-1.5">
                        {section.name}
                        {canSeeAdvancedSettings && (section.id === "system" || section.id === "backup") && (
                          <span title="Super Admin only" aria-label="Super Admin only" className="inline-flex">
                            <Lock className="w-3.5 h-3.5 opacity-80" />
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </nav>

                {!canSeeAdvancedSettings && (
                  <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs text-amber-800">
                      <Shield className="w-4 h-4 inline mr-1" />
                      System Settings and Backup &amp; Restore are Super Admin only.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Settings Content */}
            <div className="lg:col-span-3">
              {/* Profile Section */}
              {activeSection === "profile" && (
                <div className="rounded-[1.75rem] glass p-6">
                  <h2 className="text-xl font-bold text-ink mb-6">Profile Settings</h2>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="set-full-name" className="block text-sm font-medium text-ink mb-2">
                        Full Name
                      </label>
                      <input id="set-full-name"
                        type="text"
                        value={profileData.full_name}
                        onChange={(e) =>
                          setProfileData({ ...profileData, full_name: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                    </div>

                    <div>
                      <label htmlFor="set-email" className="block text-sm font-medium text-ink mb-2">
                        Email
                      </label>
                      <input id="set-email"
                        type="email"
                        value={profileData.email}
                        disabled
                        className="w-full px-4 py-2 border border-ink/10 rounded-lg bg-white/55"
                      />
                    </div>

                    <div>
                      <label htmlFor="set-phone" className="block text-sm font-medium text-ink mb-2">
                        Phone
                      </label>
                      <input id="set-phone"
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) =>
                          setProfileData({ ...profileData, phone: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                    </div>

                    <button
                      onClick={handleProfileSave}
                      disabled={loading}
                      className="flex items-center gap-2 h-11 px-5 bg-brand-950 text-white font-semibold rounded-full hover:bg-brand-900 transition-all disabled:opacity-50"
                    >
                      <Save className="w-5 h-5" />
                      Save Changes
                    </button>
                  </div>
                </div>
              )}

              {/* Security Section */}
              {activeSection === "security" && (
                <div className="rounded-[1.75rem] glass p-6">
                  <h2 className="text-xl font-bold text-ink mb-6">Security Settings</h2>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="set-current-password" className="block text-sm font-medium text-ink mb-2">
                        Current Password
                      </label>
                      <input id="set-current-password"
                        type="password"
                        value={securityData.currentPassword}
                        onChange={(e) =>
                          setSecurityData({ ...securityData, currentPassword: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                    </div>

                    <div>
                      <label htmlFor="set-new-password" className="block text-sm font-medium text-ink mb-2">
                        New Password
                      </label>
                      <input id="set-new-password"
                        type="password"
                        value={securityData.newPassword}
                        onChange={(e) =>
                          setSecurityData({ ...securityData, newPassword: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                    </div>

                    <div>
                      <label htmlFor="set-confirm-new-password" className="block text-sm font-medium text-ink mb-2">
                        Confirm New Password
                      </label>
                      <input id="set-confirm-new-password"
                        type="password"
                        value={securityData.confirmPassword}
                        onChange={(e) =>
                          setSecurityData({ ...securityData, confirmPassword: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                    </div>

                    <button
                      onClick={handlePasswordChange}
                      disabled={loading}
                      className="flex items-center gap-2 h-11 px-5 bg-brand-950 text-white font-semibold rounded-full hover:bg-brand-900 transition-all disabled:opacity-50"
                    >
                      <Save className="w-5 h-5" />
                      Update Password
                    </button>
                  </div>
                </div>
              )}

              {/* Notifications Section */}
              {activeSection === "notifications" && (
                <div className="rounded-[1.75rem] glass p-6">
                  <h2 className="text-xl font-bold text-ink mb-6">Notification Preferences</h2>

                  <div className="space-y-4">
                    {Object.entries(notifications).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between p-4 bg-white/55 rounded-lg">
                        <div>
                          <p className="font-medium text-ink">
                            {key.replace(/([A-Z])/g, " $1").trim()}
                          </p>
                          <p className="text-sm text-ink-muted">
                            Receive {key.toLowerCase()} notifications
                          </p>
                        </div>
                        <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                          <input
                            type="checkbox"
                            aria-label={`${key.replace(/([A-Z])/g, " $1").trim()} notifications`}
                            checked={value}
                            onChange={(e) =>
                              setNotifications({ ...notifications, [key]: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-ink/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-700/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-ink/10 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-950"></div>
                        </label>
                      </div>
                    ))}

                    <button
                      onClick={() => showToast("Notification preferences saved!", "success")}
                      className="flex items-center gap-2 h-11 px-5 bg-brand-950 text-white font-semibold rounded-full hover:bg-brand-900 transition-all"
                    >
                      <Save className="w-5 h-5" />
                      Save Preferences
                    </button>
                  </div>
                </div>
              )}

              {/* System Section */}
              {canSeeAdvancedSettings && activeSection === "system" && (
                <div className="space-y-6">
                  {/* General Settings */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <Monitor className="w-6 h-6 text-brand-700" />
                      General Settings
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-ink mb-2">
                          Site Name
                        </label>
                        <input id="set-setnotifications-classname-sr-only-peer-"
                          type="text"
                          value={systemSettings.siteName}
                          onChange={(e) => setSystemSettings({ ...systemSettings, siteName: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        />
                      </div>

                      <div>
                        <label htmlFor="set-site-description" className="block text-sm font-medium text-ink mb-2">
                          Site Description
                        </label>
                        <input id="set-site-description"
                          type="text"
                          value={systemSettings.siteDescription}
                          onChange={(e) => setSystemSettings({ ...systemSettings, siteDescription: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        />
                      </div>

                      <div>
                        <label htmlFor="set-language" className="block text-sm font-medium text-ink mb-2">
                          Language
                        </label>
                        <select id="set-language"
                          value={systemSettings.language}
                          onChange={(e) => setSystemSettings({ ...systemSettings, language: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        >
                          <option value="en">English</option>
                          <option value="es">Spanish</option>
                          <option value="fr">French</option>
                          <option value="de">German</option>
                          <option value="zh">Chinese</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="set-timezone" className="block text-sm font-medium text-ink mb-2">
                          Timezone
                        </label>
                        <select id="set-timezone"
                          value={systemSettings.timezone}
                          onChange={(e) => setSystemSettings({ ...systemSettings, timezone: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        >
                          <option value="Asia/Manila">Asia/Manila</option>
                          <option value="America/New_York">America/New_York</option>
                          <option value="Europe/London">Europe/London</option>
                          <option value="Asia/Tokyo">Asia/Tokyo</option>
                          <option value="Australia/Sydney">Australia/Sydney</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="set-theme" className="block text-sm font-medium text-ink mb-2">
                          Theme
                        </label>
                        <select id="set-theme"
                          value={systemSettings.theme}
                          onChange={(e) => setSystemSettings({ ...systemSettings, theme: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        >
                          <option value="light">Light</option>
                          <option value="dark">Dark</option>
                          <option value="auto">Auto</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="set-session-timeout-minutes" className="block text-sm font-medium text-ink mb-2">
                          Session Timeout (minutes)
                        </label>
                        <input id="set-session-timeout-minutes"
                          type="number"
                          value={systemSettings.sessionTimeout}
                          onChange={(e) => setSystemSettings({ ...systemSettings, sessionTimeout: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          min="5"
                          max="480"
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="maintenanceMode"
                          checked={systemSettings.maintenanceMode}
                          onChange={(e) => setSystemSettings({ ...systemSettings, maintenanceMode: e.target.checked })}
                          className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                        />
                        <label htmlFor="maintenanceMode" className="text-sm font-medium text-ink">
                          Enable Maintenance Mode
                        </label>
                      </div>
                      <span className="text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                        Users will see maintenance page
                      </span>
                    </div>
                  </div>

                  {/* File Upload Settings */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <Globe className="w-6 h-6 text-brand-700" />
                      File Upload Settings
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="set-maximum-file-size-mb" className="block text-sm font-medium text-ink mb-2">
                          Maximum File Size (MB)
                        </label>
                        <input id="set-maximum-file-size-mb"
                          type="number"
                          value={systemSettings.maxFileSize}
                          onChange={(e) => setSystemSettings({ ...systemSettings, maxFileSize: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          min="1"
                          max="100"
                        />
                      </div>

                      <div>
                        <label htmlFor="set-allowed-file-types" className="block text-sm font-medium text-ink mb-2">
                          Allowed File Types
                        </label>
                        <input id="set-allowed-file-types"
                          type="text"
                          value={systemSettings.allowedFileTypes}
                          onChange={(e) => setSystemSettings({ ...systemSettings, allowedFileTypes: e.target.value })}
                          placeholder="jpg,jpeg,png,pdf,doc,docx"
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                        />
                        <p className="text-xs text-ink-muted mt-1">Separate file extensions with commas</p>
                      </div>
                    </div>
                  </div>

                  {/* Security Settings */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <Shield className="w-6 h-6 text-brand-700" />
                      Security Settings
                    </h2>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label htmlFor="set-login-attempts-limit" className="block text-sm font-medium text-ink mb-2">
                            Login Attempts Limit
                          </label>
                          <input id="set-login-attempts-limit"
                            type="number"
                            value={systemSettings.securitySettings.loginAttempts}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              securitySettings: {
                                ...systemSettings.securitySettings,
                                loginAttempts: parseInt(e.target.value)
                              }
                            })}
                            className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                            min="3"
                            max="10"
                          />
                        </div>

                        <div>
                          <label htmlFor="set-lockout-duration-minutes" className="block text-sm font-medium text-ink mb-2">
                            Lockout Duration (minutes)
                          </label>
                          <input id="set-lockout-duration-minutes"
                            type="number"
                            value={systemSettings.securitySettings.lockoutDuration}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              securitySettings: {
                                ...systemSettings.securitySettings,
                                lockoutDuration: parseInt(e.target.value)
                              }
                            })}
                            className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                            min="5"
                            max="60"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="set-ip-whitelist" className="block text-sm font-medium text-ink mb-2">
                          IP Whitelist
                        </label>
                        <textarea id="set-ip-whitelist"
                          value={systemSettings.securitySettings.ipWhitelist}
                          onChange={(e) => setSystemSettings({
                            ...systemSettings,
                            securitySettings: {
                              ...systemSettings.securitySettings,
                              ipWhitelist: e.target.value
                            }
                          })}
                          placeholder="192.168.1.1, 10.0.0.1"
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          rows={3}
                        />
                        <p className="text-xs text-ink-muted mt-1">Enter IP addresses separated by commas (leave empty to allow all)</p>
                      </div>

                      <div className="flex items-center gap-4 p-4 bg-white/55 rounded-lg">
                        <input
                          type="checkbox"
                          id="twoFactorAuth"
                          checked={systemSettings.securitySettings.twoFactorAuth}
                          onChange={(e) => setSystemSettings({
                            ...systemSettings,
                            securitySettings: {
                              ...systemSettings.securitySettings,
                              twoFactorAuth: e.target.checked
                            }
                          })}
                          className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                        />
                        <label htmlFor="twoFactorAuth" className="text-sm font-medium text-ink">
                          Enable Two-Factor Authentication
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Password Policy */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <Lock className="w-6 h-6 text-brand-700" />
                      Password Policy
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="set-minimum-length" className="block text-sm font-medium text-ink mb-2">
                          Minimum Length
                        </label>
                        <input id="set-minimum-length"
                          type="number"
                          value={systemSettings.passwordPolicy.minLength}
                          onChange={(e) => setSystemSettings({
                            ...systemSettings,
                            passwordPolicy: {
                              ...systemSettings.passwordPolicy,
                              minLength: parseInt(e.target.value)
                            }
                          })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          min="6"
                          max="20"
                        />
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="requireUppercase"
                            checked={systemSettings.passwordPolicy.requireUppercase}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              passwordPolicy: {
                                ...systemSettings.passwordPolicy,
                                requireUppercase: e.target.checked
                              }
                            })}
                            className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                          />
                          <label htmlFor="requireUppercase" className="text-sm text-ink">
                            Require Uppercase Letters
                          </label>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="requireLowercase"
                            checked={systemSettings.passwordPolicy.requireLowercase}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              passwordPolicy: {
                                ...systemSettings.passwordPolicy,
                                requireLowercase: e.target.checked
                              }
                            })}
                            className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                          />
                          <label htmlFor="requireLowercase" className="text-sm text-ink">
                            Require Lowercase Letters
                          </label>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="requireNumbers"
                            checked={systemSettings.passwordPolicy.requireNumbers}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              passwordPolicy: {
                                ...systemSettings.passwordPolicy,
                                requireNumbers: e.target.checked
                              }
                            })}
                            className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                          />
                          <label htmlFor="requireNumbers" className="text-sm text-ink">
                            Require Numbers
                          </label>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="requireSpecialChars"
                            checked={systemSettings.passwordPolicy.requireSpecialChars}
                            onChange={(e) => setSystemSettings({
                              ...systemSettings,
                              passwordPolicy: {
                                ...systemSettings.passwordPolicy,
                                requireSpecialChars: e.target.checked
                              }
                            })}
                            className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                          />
                          <label htmlFor="requireSpecialChars" className="text-sm text-ink">
                            Require Special Characters
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Backup Settings */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <Database className="w-6 h-6 text-brand-700" />
                      Backup Settings
                    </h2>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-white/55 rounded-lg">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="autoBackup"
                            checked={systemSettings.autoBackup}
                            onChange={(e) => setSystemSettings({ ...systemSettings, autoBackup: e.target.checked })}
                            className="w-4 h-4 text-brand-700 border-ink/10 rounded focus:ring-brand-700/30"
                          />
                          <label htmlFor="autoBackup" className="text-sm font-medium text-ink">
                            Enable Automatic Backup
                          </label>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="set-backup-frequency" className="block text-sm font-medium text-ink mb-2">
                          Backup Frequency
                        </label>
                        <select id="set-backup-frequency"
                          value={systemSettings.backupFrequency}
                          onChange={(e) => setSystemSettings({ ...systemSettings, backupFrequency: e.target.value })}
                          className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          disabled={!systemSettings.autoBackup}
                        >
                          <option value="hourly">Hourly</option>
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* System Actions */}
                  <div className="rounded-[1.75rem] glass p-6">
                    <h2 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <RefreshCw className="w-6 h-6 text-brand-700" />
                      System Actions
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button
                        onClick={handleSystemSettingsSave}
                        disabled={loading}
                        className="flex items-center gap-2 h-11 px-5 bg-brand-950 text-white font-semibold rounded-full hover:bg-brand-900 transition-all disabled:opacity-50"
                      >
                        <Save className="w-5 h-5" />
                        Save Settings
                      </button>

                      <button
                        onClick={handleSystemReset}
                        className="flex items-center gap-2 h-11 px-5 bg-red-700 text-white font-semibold rounded-lg hover:bg-red-800 transition-all"
                      >
                        <RefreshCw className="w-5 h-5" />
                        Reset to Default
                      </button>

                      <button
                        onClick={handleClearCache}
                        className="flex items-center gap-2 h-11 px-5 border border-white/80 bg-white/70 text-ink font-semibold rounded-full hover:bg-white transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                        Clear Cache
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Backup Section */}
              {canSeeAdvancedSettings && activeSection === "backup" && (
                <div className="rounded-[1.75rem] glass p-6">
                  <h2 className="text-xl font-bold text-ink mb-6">Backup & Restore</h2>

                  <div className="space-y-6">
                    {/* Backup Status */}
                    {backupStatus !== 'idle' && (
                      <div className={`p-4 rounded-lg flex items-center gap-3 ${backupStatus === 'creating' ? 'bg-blue-50 border border-blue-200' :
                        backupStatus === 'restoring' ? 'bg-yellow-50 border border-yellow-200' :
                          backupStatus === 'completed' ? 'bg-brand-50 border border-brand-100' :
                            'bg-red-50 border border-red-200'
                        }`}>
                        {backupStatus === 'creating' && <Database className="w-5 h-5 text-blue-600 animate-spin" />}
                        {backupStatus === 'restoring' && <Upload className="w-5 h-5 text-yellow-600 animate-spin" />}
                        {backupStatus === 'completed' && <CheckCircle className="w-5 h-5 text-brand-700" />}
                        {backupStatus === 'error' && <AlertTriangle className="w-5 h-5 text-red-600" />}
                        <p className={`text-sm font-medium ${backupStatus === 'creating' ? 'text-blue-800' :
                          backupStatus === 'restoring' ? 'text-yellow-800' :
                            backupStatus === 'completed' ? 'text-brand-900' :
                              'text-red-800'
                          }`}>
                          {backupStatus === 'creating' && 'Creating backup...'}
                          {backupStatus === 'restoring' && 'Restoring data...'}
                          {backupStatus === 'completed' && 'Operation completed successfully!'}
                          {backupStatus === 'error' && 'Operation failed. Please try again.'}
                        </p>
                      </div>
                    )}

                    {/* Create Backup Section */}
                    <div className="border border-ink/10 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                        <Download className="w-5 h-5 text-brand-700" />
                        Create Backup
                      </h3>
                      <p className="text-ink-muted mb-4">
                        Snapshot all key data tables (documents, projects, activities, services, staff, and more) and store it as a named backup in the system.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={handleBackup}
                          disabled={backupStatus === 'creating'}
                          className="h-11 flex items-center gap-2 px-5 bg-brand-950 text-white text-sm font-semibold rounded-full hover:bg-brand-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Database className="w-5 h-5" />
                          {backupStatus === 'creating' ? 'Creating...' : 'Create Backup Now'}
                        </button>
                        <button
                          onClick={handleRunAlerts}
                          disabled={runningAlerts}
                          className="h-11 flex items-center gap-2 px-5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Bell className="w-5 h-5" />
                          {runningAlerts ? 'Running Alerts...' : 'Run Alerts Now'}
                        </button>
                      </div>

                      <div className="mt-4 px-4 py-3 rounded-lg border border-amber-200 bg-amber-50">
                        <p className="text-sm font-semibold text-amber-800 leading-5">Alert Automation</p>
                        {runningAlerts && (
                          <p className="text-xs text-amber-700 mt-1">Running checks for pending users, expiring documents, and stale projects...</p>
                        )}
                        {!runningAlerts && !alertsRunSummary && (
                          <p className="text-xs text-amber-700 mt-1">Run Alerts Now to generate actionable notifications from current system data.</p>
                        )}
                        {!runningAlerts && alertsRunSummary && (
                          <p className="text-xs text-amber-700 mt-1">
                            Last run: {new Date(alertsRunSummary.ranAt).toLocaleString()} • {alertsRunSummary.pendingUsers} pending users, {alertsRunSummary.expiringDocs} expiring docs, {alertsRunSummary.staleProjects} stale projects, {alertsRunSummary.created} notification(s) created.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Restore Backup Section */}
                    <div className="border border-ink/10 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                        <Upload className="w-5 h-5 text-brand-700" />
                        Restore Backup
                      </h3>
                      <p className="text-ink-muted mb-4">
                        Import data from a previously created backup file. This will replace all current data.
                      </p>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-ink mb-2">
                            Select Backup File
                          </label>
                          <input
                            id="backup-file"
                            type="file"
                            accept=".json"
                            onChange={handleFileSelect}
                            className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          />
                          {selectedFile && (
                            <div className="mt-2 p-3 bg-brand-50 border border-brand-100 rounded-lg">
                              <p className="text-sm text-brand-900">
                                <FileText className="w-4 h-4 inline mr-1" />
                                {selectedFile.name} ({formatFileSize(selectedFile.size)})
                              </p>
                            </div>
                          )}
                        </div>

                        <button
                          onClick={handleRestore}
                          disabled={!selectedFile || backupStatus === 'restoring'}
                          className="flex items-center gap-2 h-11 px-5 bg-red-700 text-white font-semibold rounded-lg hover:bg-red-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Upload className="w-5 h-5" />
                          {backupStatus === 'restoring' ? 'Restoring...' : 'Restore Data'}
                        </button>
                      </div>
                    </div>

                    {/* Backup History */}
                    <div className="border border-ink/10 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-brand-700" />
                        Recent Backups
                      </h3>

                      {backupHistoryLoading && (
                        <p className="text-sm text-ink-muted">Loading backup history...</p>
                      )}

                      {!backupHistoryLoading && backupHistory.length === 0 && (
                        <div className="p-4 rounded-lg border border-dashed border-ink/10 bg-white/55 text-center">
                          <p className="text-sm text-ink-muted italic">No backups yet.</p>
                          <p className="text-xs text-ink-muted mt-1">Use Create Backup Now to generate your first system snapshot.</p>
                        </div>
                      )}

                      {!backupHistoryLoading && backupHistory.length > 0 && (
                        <div className="space-y-2">
                          {backupHistory.map((backup) => (
                            <div key={backup.id} className="flex items-center justify-between p-3 bg-white/55 rounded-lg">
                              <div className="flex items-center gap-3">
                                <FileText className="w-4 h-4 text-ink-muted" />
                                <div>
                                  <p className="text-sm font-medium text-ink">{backup.backup_name}</p>
                                  <p className="text-xs text-ink-muted">
                                    {new Date(backup.created_at).toLocaleString()} • {backup.backup_size_mb ? `${Number(backup.backup_size_mb).toFixed(2)} MB` : '—'}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  backup.status === 'completed' ? 'bg-brand-100 text-brand-900' :
                                  backup.status === 'restore_requested' ? 'bg-amber-100 text-amber-700' :
                                  'bg-paper text-ink-muted'
                                }`}>
                                  {backup.status ?? 'completed'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {confirmDialog}

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}