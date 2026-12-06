"use client";

import Image from "next/image";
import { useState } from "react";

interface FormData {
  email: string;
  postalCode: string;
  maxMileage: number;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

interface FormErrors {
  email?: string;
  postalCode?: string;
  maxMileage?: string;
}

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    email: "",
    postalCode: "",
    maxMileage: 25
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Postal code validation (basic format)
    if (!formData.postalCode) {
      newErrors.postalCode = "Postal code is required";
    } else if (formData.postalCode.length < 3) {
      newErrors.postalCode = "Please enter a valid postal code";
    }

    // Maximum mileage validation
    if (!formData.maxMileage || formData.maxMileage < 1) {
      newErrors.maxMileage = "Maximum mileage must be at least 1 mile";
    } else if (formData.maxMileage > 500) {
      newErrors.maxMileage = "Maximum mileage cannot exceed 500 miles";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setSubmitStatus({ type: null, message: "" });

    try {
      const response = await fetch(`${API_BASE}/api/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitStatus({
          type: "success",
          message: "Successfully signed up! We\'ll notify you when we\'re available in your area."
        });
        setFormData({ email: "", postalCode: "", maxMileage: 25 });
      } else {
        setSubmitStatus({
          type: "error",
          message: result.error || "An error occurred. Please try again."
        });
      }
    } catch (error) {
      setSubmitStatus({
        type: "error",
        message: "Network error. Please check your connection and try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <main className="flex flex-col gap-8 row-start-2 items-center max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-4">
          <Image
            className="mx-auto mb-6 h-40 w-40 rounded-full object-cover shadow-lg ring-4 ring-white dark:ring-gray-700"
            src="/photo.jpg"
            alt="Smiling person in a black t-shirt sitting on a couch"
            width={160}
            height={160}
            priority
          />
          {/*<Image*/}
          {/*  className="dark:invert mx-auto mb-6"*/}
          {/*  src="/next.svg"*/}
          {/*  alt="Next.js logo"*/}
          {/*  width={180}*/}
          {/*  height={38}*/}
          {/*  priority*/}
          {/*/>*/}
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Sign up for the Event Alerter!
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            You will be alerted while email when there is a hearing in your area!
          </p>
        </div>

        {/* Signup Form */}
        <div className="w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                  errors.email 
                    ? "border-red-500 bg-red-50 dark:bg-red-900/20" 
                    : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                } text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400`}
                placeholder="email@example.com"
                disabled={isLoading}
              />

              {errors.email && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400 fade-in">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Postal Code Field */}
            <div>
              <label htmlFor="postalCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Postal Code
              </label>
              <input
                type="text"
                id="postalCode"
                value={formData.postalCode}
                onChange={(e) => handleInputChange("postalCode", e.target.value.toUpperCase())}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                  errors.postalCode 
                    ? "border-red-500 bg-red-50 dark:bg-red-900/20" 
                    : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                } text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400`}
                placeholder="90210"
                disabled={isLoading}
              />
              {errors.postalCode && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400 fade-in">
                  {errors.postalCode}
                </p>
              )}
            </div>

            {/* Maximum Mileage Field */}
            <div>
              <label htmlFor="maxMileage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Maximum Distance (miles)
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  id="maxMileage"
                  min="1"
                  max="500"
                  value={formData.maxMileage}
                  onChange={(e) => handleInputChange("maxMileage", parseInt(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-thumb"
                  disabled={isLoading}
                />
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={formData.maxMileage}
                    onChange={(e) => handleInputChange("maxMileage", parseInt(e.target.value) || 1)}
                    className={`w-20 px-3 py-2 text-sm border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.maxMileage 
                        ? "border-red-500 bg-red-50 dark:bg-red-900/20" 
                        : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                    } text-gray-900 dark:text-white`}
                    disabled={isLoading}
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">mi</span>
                </div>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                How far will you be willing to travel to attend a hearing?
              </p>
              {errors.maxMileage && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400 fade-in">
                  {errors.maxMileage}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 focus:ring-4 focus:ring-blue-500 focus:ring-opacity-50 flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Signing up...</span>
                </>
              ) : (
                <span>Sign Up for Updates</span>
              )}
            </button>
          </form>

          {/* Status Message */}
          {submitStatus.type && (
            <div className={`mt-4 p-4 rounded-lg fade-in ${
              submitStatus.type === "success" 
                ? "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800" 
                : "bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
            }`}>
              <div className="flex items-start">
                {submitStatus.type === "success" ? (
                  <svg className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                )}
                <p className="text-sm">{submitStatus.message}</p>
              </div>
            </div>
          )}
        </div>

        {/* Additional Info */}
        <div className="text-center text-sm text-gray-500 dark:text-gray-400 max-w-sm">
          <p>
            We'll use your Zip-Code to notify you when there is a hearing in your area.
            Your information will be kept secure and private.
          </p>
        </div>
      </main>

      {/*<footer className="row-start-3 flex gap-6 flex-wrap items-center justify-center text-sm text-gray-500 dark:text-gray-400">*/}
      {/*  <a*/}
      {/*    className="flex items-center gap-2 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"*/}
      {/*    href="https://nextjs.org/learn"*/}
      {/*    target="_blank"*/}
      {/*    rel="noopener noreferrer"*/}
      {/*  >*/}
      {/*    <Image*/}
      {/*      aria-hidden*/}
      {/*      src="/file.svg"*/}
      {/*      alt="File icon"*/}
      {/*      width={16}*/}
      {/*      height={16}*/}
      {/*    />*/}
      {/*    Learn*/}
      {/*  </a>*/}
      {/*  <a*/}
      {/*    className="flex items-center gap-2 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"*/}
      {/*    href="https://vercel.com/templates?framework=next.js"*/}
      {/*    target="_blank"*/}
      {/*    rel="noopener noreferrer"*/}
      {/*  >*/}
      {/*    <Image*/}
      {/*      aria-hidden*/}
      {/*      src="/window.svg"*/}
      {/*      alt="Window icon"*/}
      {/*      width={16}*/}
      {/*      height={16}*/}
      {/*    />*/}
      {/*    Examples*/}
      {/*  </a>*/}
      {/*  <a*/}
      {/*    className="flex items-center gap-2 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"*/}
      {/*    href="https://nextjs.org"*/}
      {/*    target="_blank"*/}
      {/*    rel="noopener noreferrer"*/}
      {/*  >*/}
      {/*    <Image*/}
      {/*      aria-hidden*/}
      {/*      src="/globe.svg"*/}
      {/*      alt="Globe icon"*/}
      {/*      width={16}*/}
      {/*      height={16}*/}
      {/*    />*/}
      {/*    Go to nextjs.org →*/}
      {/*  </a>*/}
      {/*</footer>*/}
    </div>
  );
}
