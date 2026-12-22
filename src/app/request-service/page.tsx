"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import { Navbar } from "@/frontend/components/layout/Navbar";
import { Card } from "@/frontend/components/ui/Card";
import { Input } from "@/frontend/components/ui/Input";
import { Button } from "@/frontend/components/ui/Button";
import {
  fetchServices,
  submitLeadEnquiry,
} from "@/frontend/services/leads.service";
import { ApiClientError } from "@/frontend/services/apiClient";
import { SERVICE_NAMES } from "@/shared/constants/services";
import { INDIAN_MOBILE_REGEX } from "@/shared/schemas/lead.schema";
import type { ServiceDTO } from "@/shared/types/domain";

export default function RequestServicePage() {
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [serviceName, setServiceName] = useState<string>(SERVICE_NAMES[0]);
  const [description, setDescription] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<{
    referenceId: string;
    leadId: string;
    allocationStatus: string;
    assignedCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchServices();
        if (active && data.services?.length) {
          setServices(data.services);
          setServiceName(data.services[0].name);
        }
      } catch {
        // fallback to SERVICE_NAMES
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const serviceOptions =
    services.length > 0 ? services.map((s) => s.name) : [...SERVICE_NAMES];

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!customerName.trim() || customerName.trim().length < 2) {
      nextErrors.customerName =
        "Please enter your full name (at least 2 characters).";
    }
    const cleanMobile = mobile.replace(/\s+/g, "");
    if (!INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      nextErrors.mobile =
        "Enter a valid 10-digit Indian mobile number starting with 6–9.";
    }
    if (!city.trim() || city.trim().length < 2) {
      nextErrors.city = "Please enter your city.";
    }
    if (!serviceName) {
      nextErrors.serviceName = "Please select a service.";
    }
    if (!description.trim() || description.trim().length < 10) {
      nextErrors.description =
        "Please describe your requirement (at least 10 characters).";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!validate()) return;

    setLoading(true);
    try {
      const data = await submitLeadEnquiry({
        customerName: customerName.trim(),
        mobile: mobile.replace(/\s+/g, ""),
        city: city.trim(),
        serviceName,
        description: description.trim(),
      });

      setSubmitSuccess({
        referenceId: data.lead?.referenceId || data.lead?._id || "",
        leadId: data.lead?._id || "",
        allocationStatus: data.lead?.allocationStatus || "allocated",
        assignedCount: data.assignedProviders?.length ?? 0,
      });

      setCustomerName("");
      setMobile("");
      setCity("");
      setDescription("");
      setErrors({});
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF8]">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-7 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075C46]">
            Service Booking
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#17231F]">
            Request a Service
          </h1>
          <p className="text-sm text-[#66736D]">
            Share your requirement below. We&apos;ll route your enquiry to
            available local service businesses in your area.
          </p>
        </div>

        <Card padding="lg">
          {submitSuccess && (
            <div className="mb-6 p-4 rounded-xl bg-[#239B65]/10 border border-[#239B65]/25 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#239B65] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-[#17231F]">
                  Service Request Received
                </p>
                <p className="text-[#66736D] mt-0.5">
                  Reference:{" "}
                  <span className="font-mono text-xs font-medium text-[#17231F]">
                    {submitSuccess.referenceId}
                  </span>{" "}
                  — Status:{" "}
                  <span className="font-medium capitalize text-[#075C46]">
                    {submitSuccess.allocationStatus === "allocated"
                      ? `Assigned (${submitSuccess.assignedCount} local businesses)`
                      : "Pending allocation"}
                  </span>
                  .
                </p>
              </div>
            </div>
          )}

          {submitError && (
            <div className="mb-6 p-4 rounded-xl bg-[#D9534F]/10 border border-[#D9534F]/25 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#D9534F] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-[#D9534F]">
                  Unable to Submit Request
                </p>
                <p className="text-[#66736D] mt-0.5">{submitError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                placeholder="e.g. Aarav Deshmukh"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                error={errors.customerName}
                required
              />
              <Input
                label="Mobile Number"
                placeholder="10-digit mobile (e.g. 9820001099)"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                error={errors.mobile}
                maxLength={10}
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="City"
                placeholder="e.g. Mumbai, Pune, Thane"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={errors.city}
                required
              />

              <div className="flex flex-col gap-1.5 w-full">
                <label
                  htmlFor="service-type"
                  className="text-[13px] font-medium text-[#17231F]"
                >
                  Required Service <span className="text-[#D9534F]">*</span>
                </label>
                <select
                  id="service-type"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#DCE6E0] px-3.5 py-2.5 text-sm text-[#17231F] focus:outline-none focus:ring-2 focus:ring-[#075C46]/20 focus:border-[#075C46]"
                >
                  {serviceOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {errors.serviceName && (
                  <p className="text-xs text-[#D9534F]">{errors.serviceName}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="requirement"
                className="text-[13px] font-medium text-[#17231F]"
              >
                Requirement Description{" "}
                <span className="text-[#D9534F]">*</span>
              </label>
              <textarea
                id="requirement"
                rows={4}
                placeholder="Briefly describe the work needed, property type, and preferred schedule..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`w-full rounded-xl bg-white border px-3.5 py-2.5 text-sm text-[#17231F] placeholder:text-[#66736D]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[#075C46]/20 ${
                  errors.description
                    ? "border-[#D9534F]"
                    : "border-[#DCE6E0] focus:border-[#075C46]"
                }`}
              />
              {errors.description && (
                <p className="text-xs text-[#D9534F]">{errors.description}</p>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#66736D]">
                Duplicate bookings for the same mobile and service are blocked
                automatically.
              </p>
              <Button type="submit" variant="primary" size="lg" loading={loading}>
                <Send className="w-4 h-4" />
                Submit Request
              </Button>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
}
