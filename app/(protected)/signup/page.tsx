"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/utils/supabase/client";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { getClsuEmailError, isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";

export default function SignupPageWrapper() {
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const access = sessionStorage.getItem("accessGranted");
    if (!access) {
      router.replace("/access?redirect=signup");
    } else {
      setHasAccess(true);
    }
  }, [router]);

  if (!hasAccess) {
    return null;
  }

  return <SignupForm />;
}

function SignupForm() {
  const router = useRouter();
  const divisionOptions = [
    "Crop Management Division",
    "Farm Resources and Post-Harvest Division",
    "Information and Communication Division",
    "Plant Breeding and Genetic Resources Division",
    "Others",
  ];

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    clsuEmail: "",
    division: "",
    employeeType: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { toasts, showToast, removeToast } = useToast();

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = "Name must be at least 2 characters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    } else if (!isClsuEmail(formData.email)) {
      newErrors.email = getClsuEmailError();
    }

    if (!formData.clsuEmail.trim()) {
      newErrors.clsuEmail = "CLSU email is required";
    } else if (!emailRegex.test(formData.clsuEmail)) {
      newErrors.clsuEmail = "Please enter a valid CLSU email address";
    } else if (!isClsuEmail(formData.clsuEmail)) {
      newErrors.clsuEmail = getClsuEmailError();
    }

    if (
      formData.email.trim() &&
      formData.clsuEmail.trim() &&
      normalizeEmail(formData.email) !== normalizeEmail(formData.clsuEmail)
    ) {
      newErrors.clsuEmail = "CLSU Email must match your login email.";
    }

    if (!formData.division.trim()) {
      newErrors.division = "Division is required";
    }

    if (!formData.employeeType.trim()) {
      newErrors.employeeType = "Employee type is required";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = "Password must contain uppercase, lowercase, and number";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const normalizedEmail = normalizeEmail(formData.email);
      const normalizedClsuEmail = normalizeEmail(formData.clsuEmail);

      if (!isClsuEmail(normalizedEmail) || !isClsuEmail(normalizedClsuEmail)) {
        setErrors({ submit: getClsuEmailError() });
        return;
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            clsu_email: normalizedClsuEmail,
            division: formData.division.trim(),
            employee_type: formData.employeeType,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        setErrors({ submit: signUpError.message });
        return;
      }

      if (authData.user) {
        const provisionResponse = await fetch("/api/auth/provision-user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: authData.user.id,
            email: normalizedEmail,
            fullName: formData.fullName.trim(),
            clsuEmail: normalizedClsuEmail,
            division: formData.division.trim(),
            employeeType: formData.employeeType,
          }),
        });

        const provisionResult = await provisionResponse.json();
        if (!provisionResponse.ok || !provisionResult?.ok) {
          console.error("Error provisioning pending user:", provisionResult?.error);
          setErrors({ submit: provisionResult?.error || "Account created but approval setup failed. Please contact administrator." });
          setTimeout(() => router.push("/login"), 3000);
          return;
        }

        // Clear access flag using sessionStorage
        sessionStorage.removeItem("accessGranted");

        showToast("Account created. Please wait for super-account approval before logging in.", "success");
        setTimeout(() => router.push("/login"), 2000);
      }
    } catch (err: any) {
      console.error("Signup error:", err);
      setErrors({ submit: err.message || "An unexpected error occurred. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setErrors({});
    setIsLoading(true);

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          queryParams: {
            hd: "clsu.edu.ph",
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setErrors({ submit: oauthError.message || "Unable to start Google sign-up." });
        setIsLoading(false);
      }
    } catch (error: any) {
      setErrors({ submit: error?.message || "Unable to start Google sign-up." });
      setIsLoading(false);
    }
  };

  const getPasswordStrength = () => {
    const password = formData.password;
    if (!password) return { strength: 0, label: "", color: "" };

    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (password.length >= 12) strength += 25;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength += 25;
    if (/\d/.test(password)) strength += 15;
    if (/[^a-zA-Z\d]/.test(password)) strength += 10;

    if (strength <= 25) return { strength, label: "Weak", color: "bg-red-500" };
    if (strength <= 50) return { strength, label: "Fair", color: "bg-orange-500" };
    if (strength <= 75) return { strength, label: "Good", color: "bg-yellow-500" };
    return { strength, label: "Strong", color: "bg-green-500" };
  };

  const passwordStrength = getPasswordStrength();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1e6508] via-[#2a8f0c] to-[#fbd502] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 animate-[slideUp_0.5s_ease-out]">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1e6508] to-[#fbd502] rounded-full blur-xl opacity-30 animate-pulse"></div>
            <img
              src="/images/crrdc.png"
              alt="CRRDC Logo"
              className="relative h-16 w-16 object-contain"
            />
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Account</h1>
          <p className="text-sm text-gray-600">Join the CRRDC admin portal</p>
        </div>

        {errors.submit && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg animate-[fadeIn_0.3s_ease-out]">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          </div>
        )}

        <div className="space-y-4 mb-6">
          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={isLoading}
            className="w-full py-3 border-2 border-gray-200 bg-white text-gray-800 font-semibold rounded-xl hover:border-[#1e6508] hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
            </svg>
            Continue with Google
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500">or continue with email</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={formData.fullName}
              onChange={(e) => handleChange("fullName", e.target.value)}
              placeholder="Juan Dela Cruz"
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all text-gray-900 ${errors.fullName ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
              disabled={isLoading}
            />
            {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="your.name@clsu.edu.ph"
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all text-gray-900 ${errors.email ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
              disabled={isLoading}
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="clsuEmail" className="block text-sm font-medium text-gray-700 mb-2">
              CLSU Email
            </label>
            <input
              id="clsuEmail"
              type="email"
              value={formData.clsuEmail}
              onChange={(e) => handleChange("clsuEmail", e.target.value)}
              placeholder="Must match your @clsu.edu.ph login email"
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all text-gray-900 ${errors.clsuEmail ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
              disabled={isLoading}
            />
            {errors.clsuEmail && <p className="mt-1 text-xs text-red-600">{errors.clsuEmail}</p>}
          </div>

          <div>
            <label htmlFor="division" className="block text-sm font-medium text-gray-700 mb-2">
              Division
            </label>
            <select
              id="division"
              value={formData.division}
              onChange={(e) => handleChange("division", e.target.value)}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all text-gray-900 bg-white ${errors.division ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
              disabled={isLoading}
            >
              <option value="">Select division</option>
              {divisionOptions.map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
            {errors.division && <p className="mt-1 text-xs text-red-600">{errors.division}</p>}
          </div>

          <div>
            <label htmlFor="employeeType" className="block text-sm font-medium text-gray-700 mb-2">
              Employee Type
            </label>
            <select
              id="employeeType"
              value={formData.employeeType}
              onChange={(e) => handleChange("employeeType", e.target.value)}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all text-gray-900 bg-white ${errors.employeeType ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
              disabled={isLoading}
            >
              <option value="">Select employee type</option>
              <option value="academic">Academic</option>
              <option value="non_academic">Non-Academic</option>
              <option value="contractual">Contractual</option>
              <option value="part_time">Part-Time</option>
              <option value="others">Others</option>
            </select>
            {errors.employeeType && <p className="mt-1 text-xs text-red-600">{errors.employeeType}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                placeholder="••••••••"
                className={`w-full px-4 py-3 pr-12 border-2 rounded-xl focus:outline-none transition-all text-gray-900 ${errors.password ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>
            {formData.password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${passwordStrength.color}`} style={{ width: `${passwordStrength.strength}%` }} />
                </div>
                <span className="text-xs font-medium text-gray-600">{passwordStrength.label}</span>
              </div>
            )}
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                placeholder="••••••••"
                className={`w-full px-4 py-3 pr-12 border-2 rounded-xl focus:outline-none transition-all text-gray-900 ${errors.confirmPassword ? "border-red-500" : "border-gray-300 focus:border-[#1e6508] focus:ring-4 focus:ring-green-100"}`}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>
            {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-xl hover:shadow-lg disabled:opacity-50 transition-all"
          >
            {isLoading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">Already registered?</span>
          </div>
        </div>

        <div className="text-center">
          <Link href="/access?redirect=login" className="text-[#1e6508] hover:text-[#2a8f0c] font-semibold transition-colors">
            Sign in to your account →
          </Link>
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}