"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";

export default function AccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pin, setPin] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const inputsRef = useRef<HTMLInputElement[]>([]);
  const redirectTo = searchParams.get("redirect") || "signup";

  useEffect(() => {
    const checkAuth = async () => {
      // Check if user is already authenticated
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // User is already logged in, redirect to dashboard
        router.replace("/dashboard");
        return;
      }

      // Clear any existing access flags (both localStorage and sessionStorage)
      localStorage.removeItem("accessGranted");
      sessionStorage.removeItem("accessGranted");
      
      setIsChecking(false);
      
      // Auto-focus first input
      setTimeout(() => {
        inputsRef.current[0]?.focus();
      }, 100);
    };

    checkAuth();
  }, [router]);

  const handleChange = (value: string, index: number) => {
    if (!/^\d?$/.test(value)) return;
    
    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);
    setError("");

    if (value && index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Backspace") {
      if (!pin[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      } else {
        const newPin = [...pin];
        newPin[index] = "";
        setPin(newPin);
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 4);
    if (!/^\d+$/.test(pastedData)) return;

    const newPin = [...pin];
    pastedData.split("").forEach((digit, idx) => {
      if (idx < 4) newPin[idx] = digit;
    });
    setPin(newPin);
    inputsRef.current[Math.min(pastedData.length, 3)]?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = pin.join("");
    
    if (entered.length < 4) {
      setError("Please enter all 4 digits");
      return;
    }

    if (entered === process.env.NEXT_PUBLIC_SIGNUP_PASSCODE) {
      // Use sessionStorage instead of localStorage (more secure, clears on browser close)
      sessionStorage.setItem("accessGranted", "true");
      
      // Redirect to the intended destination
      if (redirectTo === "login") {
        router.push("/login");
      } else {
        router.push("/signup");
      }
    } else {
      setError("Invalid passcode");
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setPin(["", "", "", ""]);
      inputsRef.current[0]?.focus();
    }
  };

  // Show loading state while checking auth
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1e6508] via-[#2a8f0c] to-[#fbd502] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1e6508] via-[#2a8f0c] to-[#fbd502] flex items-center justify-center p-4">
      <div className={`w-full max-w-sm bg-white rounded-2xl shadow-xl p-8 transition-all duration-300 ${isShaking ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}>
        
        {/* Logo */}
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

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Required
          </h1>
          <p className="text-sm text-gray-600">
            Enter your 4-digit passcode to continue
          </p>
        </div>

        {/* PIN Inputs */}
        <form onSubmit={handleSubmit}>
          <div className="flex gap-3 justify-center mb-6">
            {pin.map((digit, idx) => (
              <input
                key={idx}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                ref={(el) => {
                  inputsRef.current[idx] = el!;
                }}
                onChange={(e) => handleChange(e.target.value, idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                onPaste={handlePaste}
                className={`w-14 h-14 text-center text-2xl font-bold border-2 rounded-xl transition-all duration-200 
                  ${digit ? 'border-[#1e6508] bg-green-50' : 'border-gray-300'} 
                  ${error ? 'border-red-500 bg-red-50' : ''}
                  focus:border-[#1e6508] focus:ring-4 focus:ring-green-100 focus:outline-none
                  hover:border-[#2a8f0c]`}
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg mb-6 animate-[fadeIn_0.3s_ease-out]">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-xl shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
          >
            Verify & Continue
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Don't have access? Contact administrator
          </p>
        </div>
      </div>
    </div>
  );
}