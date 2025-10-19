"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, ShoppingCart, DollarSign, Users, TrendingUp, TrendingDown, ArrowUpRight } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";

interface Stats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalStaff: number;
}

interface PreviousStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalStaff: number;
}

interface RecentOrder {
  id: string;
  order_number: string;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalStaff: 0,
  });
  const [previousStats, setPreviousStats] = useState<PreviousStats>({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalStaff: 0,
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    fetchDashboardData();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
    }
  };

  const fetchDashboardData = async () => {
    try {
      // Current period data (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Previous period data (30-60 days ago)
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      // Fetch current products count
      const { count: productsCount } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true });

      // Fetch current orders count and revenue (last 30 days)
      const { data: orders, count: ordersCount } = await supabase
        .from("orders")
        .select("total_amount, created_at, status", { count: "exact" })
        .gte("created_at", thirtyDaysAgo.toISOString());

      // Calculate revenue only from completed orders
      const completedOrders = orders?.filter(order => order.status === "completed") || [];
      const totalRevenue = completedOrders.reduce((sum, order) => sum + Number(order.total_amount), 0);

      // Fetch current staff count
      const { count: staffCount } = await supabase
        .from("team_members")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");

      // Fetch previous period orders for comparison (30-60 days ago)
      const { data: previousOrders, count: previousOrdersCount } = await supabase
        .from("orders")
        .select("total_amount, status", { count: "exact" })
        .gte("created_at", sixtyDaysAgo.toISOString())
        .lt("created_at", thirtyDaysAgo.toISOString());

      // Calculate previous revenue only from completed orders
      const previousCompletedOrders = previousOrders?.filter(order => order.status === "completed") || [];
      const previousRevenue = previousCompletedOrders.reduce((sum, order) => sum + Number(order.total_amount), 0);

      // Fetch previous period products count (assuming products are created over time)
      const { count: previousProductsCount } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .lt("created_at", thirtyDaysAgo.toISOString());

      // Fetch previous period staff count
      const { count: previousStaffCount } = await supabase
        .from("team_members")
        .select("*", { count: "exact", head: true })
        .eq("status", "active")
        .lt("created_at", thirtyDaysAgo.toISOString());

      // Fetch recent orders (max 5)
      const { data: recentOrdersData } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, total_amount, status, created_at")
        .order("created_at", { ascending: false })
        .limit(5);

      setStats({
        totalProducts: productsCount || 0,
        totalOrders: ordersCount || 0,
        totalRevenue,
        totalStaff: staffCount || 0,
      });

      setPreviousStats({
        totalProducts: previousProductsCount || 0,
        totalOrders: previousOrdersCount || 0,
        totalRevenue: previousRevenue,
        totalStaff: previousStaffCount || 0,
      });

      setRecentOrders(recentOrdersData || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get recent orders (already limited to 5)
  const getRecentOrders = () => {
    return recentOrders.slice(0, 5);
  };

  // Calculate percentage change
  const calculatePercentageChange = (current: number, previous: number): string => {
    if (previous === 0) {
      return current > 0 ? "+100%" : "0%";
    }
    const change = ((current - previous) / previous) * 100;
    const sign = change >= 0 ? "+" : "";
    return `${sign}${Math.round(change)}%`;
  };

  const statCards = [
    {
      title: "Total Products",
      value: stats.totalProducts,
      icon: Package,
      color: "blue",
      change: calculatePercentageChange(stats.totalProducts, previousStats.totalProducts),
    },
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: ShoppingCart,
      color: "green",
      change: calculatePercentageChange(stats.totalOrders, previousStats.totalOrders),
    },
    {
      title: "Total Revenue",
      value: `₱${stats.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: "yellow",
      change: calculatePercentageChange(stats.totalRevenue, previousStats.totalRevenue),
    },
    {
      title: "Team Members",
      value: stats.totalStaff,
      icon: Users,
      color: "purple",
      change: calculatePercentageChange(stats.totalStaff, previousStats.totalStaff),
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "processing":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          {/* Welcome Section */}
          <div className="mb-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Welcome back!
            </h1>
            <p className="text-gray-600">Here's what's happening with your store today.</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {statCards.map((stat, index) => (
              <div
                key={stat.title}
                className="bg-white rounded-xl shadow-sm p-6 hover:shadow-lg transition-all duration-300 hover:scale-105 animate-fade-in group"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-${stat.color}-100 group-hover:scale-110 transition-transform duration-200`}>
                    <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                  </div>
                  <span className={`flex items-center text-sm font-medium transition-colors duration-200 ${stat.change.startsWith('+') || stat.change === '0%'
                    ? 'text-green-600 group-hover:text-green-700'
                    : 'text-red-600 group-hover:text-red-700'
                    }`}>
                    {stat.change.startsWith('+') || stat.change === '0%' ? (
                      <TrendingUp className="w-4 h-4 mr-1" />
                    ) : (
                      <TrendingDown className="w-4 h-4 mr-1" />
                    )}
                    {stat.change}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-1 group-hover:text-gray-700 transition-colors duration-200">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 group-hover:text-[#1e6508] transition-colors duration-200">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Recent Orders & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Orders */}
            <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-lg transition-all duration-300 animate-fade-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
                <button
                  onClick={() => router.push("/orders")}
                  className="text-sm text-[#1e6508] hover:text-[#2a8f0c] font-medium flex items-center gap-1 hover:scale-105 transition-all duration-200 group"
                >
                  View All
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-200" />
                </button>
              </div>

              <div className="space-y-4">
                {recentOrders.length > 0 ? (
                  getRecentOrders().map((order, index) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all duration-200 hover:scale-[1.02] animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div>
                        <p className="font-semibold text-gray-900">{order.order_number}</p>
                        <p className="text-sm text-gray-600">{order.customer_name}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">₱{Number(order.total_amount).toLocaleString()}</p>
                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-8">No orders yet</p>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-lg transition-all duration-300 animate-fade-in">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => router.push("/products-management")}
                  className="p-6 bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-xl transition-all duration-300 flex flex-col items-center gap-3 hover:scale-105 group"
                >
                  <Package className="w-8 h-8 group-hover:scale-110 transition-transform duration-200" />
                  <span className="font-semibold">Add Product</span>
                </button>

                <button
                  onClick={() => router.push("/orders")}
                  className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-xl transition-all duration-300 flex flex-col items-center gap-3 hover:scale-105 group"
                >
                  <ShoppingCart className="w-8 h-8 group-hover:scale-110 transition-transform duration-200" />
                  <span className="font-semibold">View Orders</span>
                </button>

                <button
                  onClick={() => router.push("/faculties-staff")}
                  className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg hover:shadow-xl transition-all duration-300 flex flex-col items-center gap-3 hover:scale-105 group"
                >
                  <Users className="w-8 h-8 group-hover:scale-110 transition-transform duration-200" />
                  <span className="font-semibold">Manage Staff</span>
                </button>

                <button
                  onClick={() => router.push("/content-management")}
                  className="p-6 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg hover:shadow-xl transition-all duration-300 flex flex-col items-center gap-3 hover:scale-105 group"
                >
                  <TrendingUp className="w-8 h-8 group-hover:scale-110 transition-transform duration-200" />
                  <span className="font-semibold">Content</span>
                </button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}