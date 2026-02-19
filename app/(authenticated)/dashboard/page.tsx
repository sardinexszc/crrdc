"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, FolderOpen, Users } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";

interface DocumentStats {
  totalDocuments: number;
  isoDocuments: number;
  procurementIn: number;
  procurementOut: number;
  pendingDocuments: number;
  approvedDocuments: number;
  archivedDocuments: number;
}

interface ProjectStats {
  totalProjects: number;
  completedProjects: number;
  inWritingProjects: number;
  submittedProjects: number;
  deferredProjects: number;
  cancelledProjects: number;
  internallyFunded: number;
  externallyFunded: number;
  ipSubmitted: number;
  ipOnReview: number;
  ipGranted: number;
  patentsCount: number;
  umCount: number;
  trademarkCount: number;
  copyrightCount: number;
  industrialDesignCount: number;
}

interface FacultyStats {
  totalEmployees: number;
  activeEmployees: number;
  onStudyLeave: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [documentStats, setDocumentStats] = useState<DocumentStats>({
    totalDocuments: 0,
    isoDocuments: 0,
    procurementIn: 0,
    procurementOut: 0,
    pendingDocuments: 0,
    approvedDocuments: 0,
    archivedDocuments: 0,
  });

  const [projectStats, setProjectStats] = useState<ProjectStats>({
    totalProjects: 0,
    completedProjects: 0,
    inWritingProjects: 0,
    submittedProjects: 0,
    deferredProjects: 0,
    cancelledProjects: 0,
    internallyFunded: 0,
    externallyFunded: 0,
    ipSubmitted: 0,
    ipOnReview: 0,
    ipGranted: 0,
    patentsCount: 0,
    umCount: 0,
    trademarkCount: 0,
    copyrightCount: 0,
    industrialDesignCount: 0,
  });

  const [facultyStats, setFacultyStats] = useState<FacultyStats>({
    totalEmployees: 0,
    activeEmployees: 0,
    onStudyLeave: 0,
  });

  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
    }
  }, [router]);

  const fetchDashboardData = useCallback(async () => {
    try {
      // Fetch documents
      const { data: documents } = await supabase
        .from("documents")
        .select("category, status, document_type");

      if (documents) {
        const documentsList = documents as Array<{
          category?: string | null;
          status?: string | null;
          document_type?: string | null;
        }>;
        const isoCount = documentsList.filter(d => d.category === "ISO Documents").length;
        const procurementDocuments = documentsList.filter(d => d.category === "Procurement");
        const procurementInCount = procurementDocuments.filter(d => d.document_type?.includes("in")).length || 0;
        const procurementOutCount = procurementDocuments.filter(d => d.document_type?.includes("out")).length || procurementDocuments.length;
        const pendingCount = documentsList.filter(d => d.status === "pending").length;
        const approvedCount = documentsList.filter(d => d.status === "approved").length;
        const archivedCount = documentsList.filter(d => d.status === "archived").length;

        setDocumentStats({
          totalDocuments: documentsList.length,
          isoDocuments: isoCount,
          procurementIn: procurementInCount,
          procurementOut: procurementOutCount,
          pendingDocuments: pendingCount,
          approvedDocuments: approvedCount,
          archivedDocuments: archivedCount,
        });
      }

      // Fetch projects
      const { data: projects } = await supabase
        .from("projects")
        .select("project_status, agency_status, ip_status, ip_category");

      if (projects) {
        const projectsList = projects as Array<{
          project_status?: string | null;
          agency_status?: string | null;
          ip_status?: string | null;
          ip_category?: string | null;
        }>;
        const completedCount = projectsList.filter(p => p.project_status === "completed").length;
        const inWritingCount = projectsList.filter(p => p.project_status === "proposal in writing").length;
        const submittedCount = projectsList.filter(p => p.project_status === "submitted").length;
        const deferredCount = projectsList.filter(p => p.project_status === "deferred").length;
        const cancelledCount = projectsList.filter(p => p.project_status === "canceled").length;
        const internalCount = projectsList.filter(p => p.agency_status === "internally").length;
        const externalCount = projectsList.filter(p => p.agency_status === "externally").length;
        const ipSubmittedCount = projectsList.filter(p => p.ip_status === "submitted application").length;
        const ipOnReviewCount = projectsList.filter(p => p.ip_status === "on review").length;
        const ipGrantedCount = projectsList.filter(p => p.ip_status === "granted").length;
        const patentsCount = projectsList.filter(p => p.ip_category === "patent").length;
        const umCount = projectsList.filter(p => p.ip_category === "UM").length;
        const trademarkCount = projectsList.filter(p => p.ip_category === "trademark").length;
        const copyrightCount = projectsList.filter(p => p.ip_category === "copyright").length;
        const industrialCount = projectsList.filter(p => p.ip_category === "Industrial Design").length;

        setProjectStats({
          totalProjects: projectsList.length,
          completedProjects: completedCount,
          inWritingProjects: inWritingCount,
          submittedProjects: submittedCount,
          deferredProjects: deferredCount,
          cancelledProjects: cancelledCount,
          internallyFunded: internalCount,
          externallyFunded: externalCount,
          ipSubmitted: ipSubmittedCount,
          ipOnReview: ipOnReviewCount,
          ipGranted: ipGrantedCount,
          patentsCount,
          umCount,
          trademarkCount,
          copyrightCount,
          industrialDesignCount: industrialCount,
        });
      }

      // Fetch faculty/staff
      const { data: academicEmployees } = await supabase
        .from("academic_employees")
        .select("is_active");

      const { data: nonAcademicEmployees } = await supabase
        .from("non_academic_employees")
        .select("is_active");

      const academicList = academicEmployees || [];
      const nonAcademicList = nonAcademicEmployees || [];
      const combined = [...academicList, ...nonAcademicList];

      const totalEmployees = combined.length;
      const activeEmployees = combined.filter(m => m.is_active === true).length;
      const onStudyLeave = combined.filter(m => m.is_active === false).length;

      setFacultyStats({
        totalEmployees,
        activeEmployees,
        onStudyLeave,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
    fetchDashboardData();
  }, [checkAuth, fetchDashboardData]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon }: { title: string; value: number; icon: any }) => (
    <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-600 font-medium">{title}</p>
        <Icon className="w-5 h-5 text-blue-500" />
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600">Overview of documents and projects</p>
          </div>

          {/* Document Statistics */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-500" />
              Document Statistics
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard title="Total Documents" value={documentStats.totalDocuments} icon={FileText} />
              <StatCard title="ISO Documents" value={documentStats.isoDocuments} icon={FileText} />
              <StatCard title="Procurement - In" value={documentStats.procurementIn} icon={FileText} />
              <StatCard title="Procurement - Out" value={documentStats.procurementOut} icon={FileText} />
            </div>

            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Document Status Breakdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Pending</p>
                  <p className="text-3xl font-bold text-yellow-600">{documentStats.pendingDocuments}</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Approved</p>
                  <p className="text-3xl font-bold text-green-600">{documentStats.approvedDocuments}</p>
                </div>
                <div className="text-center p-4 bg-gray-100 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Archived</p>
                  <p className="text-3xl font-bold text-gray-600">{documentStats.archivedDocuments}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Faculty & Staff Statistics */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-green-600" />
              Faculty & Staff Statistics
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard title="Total Employees" value={facultyStats.totalEmployees} icon={Users} />
              <StatCard title="Active Employees" value={facultyStats.activeEmployees} icon={Users} />
              <StatCard title="On Study Leave" value={facultyStats.onStudyLeave} icon={Users} />
            </div>
          </div>

          {/* Project Statistics */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <FolderOpen className="w-6 h-6 text-purple-500" />
              Project Statistics
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard title="Total Projects" value={projectStats.totalProjects} icon={FolderOpen} />
              <StatCard title="Internally Funded" value={projectStats.internallyFunded} icon={FolderOpen} />
              <StatCard title="Externally Funded" value={projectStats.externallyFunded} icon={FolderOpen} />
            </div>

            {/* Project Status */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Project Status Breakdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{projectStats.completedProjects}</p>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Submitted</p>
                  <p className="text-2xl font-bold text-blue-600">{projectStats.submittedProjects}</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">In Writing</p>
                  <p className="text-2xl font-bold text-yellow-600">{projectStats.inWritingProjects}</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Deferred</p>
                  <p className="text-2xl font-bold text-orange-600">{projectStats.deferredProjects}</p>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Cancelled</p>
                  <p className="text-2xl font-bold text-red-600">{projectStats.cancelledProjects}</p>
                </div>
              </div>
            </div>

            {/* IP Status */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">IP Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Submitted Application</p>
                  <p className="text-3xl font-bold text-gray-600">{projectStats.ipSubmitted}</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">On Review</p>
                  <p className="text-3xl font-bold text-yellow-600">{projectStats.ipOnReview}</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Granted</p>
                  <p className="text-3xl font-bold text-green-600">{projectStats.ipGranted}</p>
                </div>
              </div>
            </div>

            {/* IP Categories */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">IP Categories</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Patent</p>
                  <p className="text-2xl font-bold text-purple-600">{projectStats.patentsCount}</p>
                </div>
                <div className="text-center p-4 bg-indigo-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">UM</p>
                  <p className="text-2xl font-bold text-indigo-600">{projectStats.umCount}</p>
                </div>
                <div className="text-center p-4 bg-pink-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Trademark</p>
                  <p className="text-2xl font-bold text-pink-600">{projectStats.trademarkCount}</p>
                </div>
                <div className="text-center p-4 bg-cyan-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Copyright</p>
                  <p className="text-2xl font-bold text-cyan-600">{projectStats.copyrightCount}</p>
                </div>
                <div className="text-center p-4 bg-teal-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Industrial Design</p>
                  <p className="text-2xl font-bold text-teal-600">{projectStats.industrialDesignCount}</p>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}