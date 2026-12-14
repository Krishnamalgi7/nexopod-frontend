"use client";
import Image from "next/image";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Smartphone, ShieldCheck, ArrowRight } from "lucide-react";

import {
  sendShopOwnerOtp,
  verifyShopOwnerOtp,
  getShopOwnerOtpStatus,
} from "@/services/shopowner/authService";
import LoadingState from "@/components/common/LoadingState";

export default function ShopOwnerLoginPage() {
  const router = useRouter();
  const setToken = useShopOwnerAuthStore((state) => state.setToken);
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendSeconds, setResendSeconds] = useState(30);

  useEffect(() => {
    if (!otpRequested || secondsRemaining <= 0) return;

    const timer = setInterval(() => {
      setSecondsRemaining((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [otpRequested, secondsRemaining]);

  // Restore an active OTP session after page refresh.
  useEffect(() => {
    const savedPhone = sessionStorage.getItem("shopOwnerOtpPhone");

    if (!savedPhone || !/^[0-9]{10}$/.test(savedPhone)) {
      return;
    }

    let isMounted = true;

    const restoreOtpSession = async () => {
      setLoading(true);
      setMobileNumber(savedPhone);

      try {
        const result = await getShopOwnerOtpStatus(savedPhone);

        if (!isMounted) return;

        if (result.otpActive && result.expiresIn > 0) {
          setOtpRequested(true);
          setSecondsRemaining(result.expiresIn);
        } else {
          sessionStorage.removeItem("shopOwnerOtpPhone");
          setOtpRequested(false);
          setSecondsRemaining(0);
        }
      } catch (error) {
        if (!isMounted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to restore OTP session.",
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreOtpSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const formattedTime = `${Math.floor(secondsRemaining / 60)
    .toString()
    .padStart(2, "0")}:${(secondsRemaining % 60).toString().padStart(2, "0")}`;

  // Resend OTP becomes available after 30 seconds.
  useEffect(() => {
    if (!otpRequested || resendSeconds <= 0) return;

    const timer = setTimeout(() => {
      setResendSeconds((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [otpRequested, resendSeconds]);

  // Return to phone entry when the OTP expires.
  useEffect(() => {
    if (!otpRequested || secondsRemaining > 0) return;

    setOtpRequested(false);
    sessionStorage.removeItem("shopOwnerOtpPhone");
  }, [otpRequested, secondsRemaining]);

  const handleSendOtp = async () => {
    if (!/^[0-9]{10}$/.test(mobileNumber)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await sendShopOwnerOtp(mobileNumber);

      sessionStorage.setItem("shopOwnerOtpPhone", mobileNumber);

      setOtpRequested(true);
      setOtp("");
      setSecondsRemaining(result.expiresIn || 120);
      setResendSeconds(30);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!otpRequested || secondsRemaining <= 0) {
      setError("OTP expired. Please request a new OTP.");
      return;
    }

    if (!/^[0-9]{4}$/.test(otp)) {
      setError("Enter a valid 4-digit OTP.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await verifyShopOwnerOtp(mobileNumber, otp);

      sessionStorage.removeItem("shopOwnerOtpPhone");

      setToken(result.token);

      router.replace(
        result.store.isActive ? "/shopowner/dashboard" : "/shopowner/profile",
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (otpRequested) {
      handleLogin();
    } else {
      handleSendOtp();
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("nexopod-landing-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-(--background)">
      {/* Visible soft abstract background */}
      <div className="pointer-events-none absolute -left-30 -top-60 h-[460px] w-[460px] rounded-full bg-(--primary)/20 blur-2xl" />

      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[500px] w-[500px] rounded-full bg-(--primary)/20 blur-2xl" />

      <div className="pointer-events-none absolute right-[35%] top-[15%] h-[220px] w-[220px] rounded-full bg-(--primary)/10 blur-2xl" />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 items-center gap-8 px-5 py-10 lg:grid-cols-2 lg:gap-12 lg:px-12">
        {/* Left illustration */}
        <section className="flex items-center justify-center">
          <div className="w-full max-w-[560px]">
            <Image
              src="/nexopod-store-hero.png"
              alt="NexoPod shop illustration"
              width={1200}
              height={1200}
              priority
              className="mx-auto h-auto max-h-[300px] w-full object-contain sm:max-h-[420px] lg:max-h-[620px]"
            />
          </div>
        </section>

        {/* Right login section */}
        <section className="mx-auto w-full max-w-[600px]">
          <div className="mb-9 text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-(--text-primary) sm:text-5xl">
              Nexo<span className="text-(--primary)">Pod</span>
            </h1>

            <h2 className="mt-7 text-2xl font-extrabold text-(--text-primary) sm:text-3xl">
              Shop Owner Login
            </h2>

            <p className="mt-3 text-base text-(--text-secondary) sm:text-lg">
              Welcome back! Sign in to manage your store.
            </p>
          </div>

          <div className="rounded-[26px] border border-(--border) bg-(--surface) p-5 shadow-[0_18px_55px_rgba(20,75,80,0.10)] backdrop-blur-sm sm:p-8">
            <form onSubmit={handleSubmit}>
              <label className="mb-3 block text-lg font-semibold text-(--text-primary)">
                Mobile Number
              </label>

              <div className="mb-7 flex h-[72px] items-center rounded-2xl border border-(--border) bg-(--surface) px-5 transition focus-within:border-[#00BFA5] focus-within:ring-2 focus-within:ring-[#00BFA5]/10">
                <Smartphone size={24} className="shrink-0 text-(--primary)" />

                <span className="ml-5 font-bold text-(--text-primary)">
                  +91
                </span>

                <div className="mx-5 h-9 w-px bg-(--border)" />

                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={mobileNumber}
                  onChange={(event) => {
                    setMobileNumber(
                      event.target.value.replace(/[^0-9]/g, "").slice(0, 10),
                    );
                    setOtpRequested(false);
                    setOtp("");
                    setSecondsRemaining(0);
                    setError("");
                  }}
                  placeholder="Enter mobile number"
                  maxLength={10}
                  className="w-full bg-transparent text-base text-(--text-primary) outline-none placeholder:text-(--text-secondary)"
                />
              </div>

              {otpRequested && (
                <>
                  <label className="mb-3 block text-lg font-semibold text-(--text-primary)">
                    One-Time Password
                  </label>

                  <div className="mb-3 flex h-[72px] items-center rounded-2xl border border-(--border) bg-(--surface) px-5 transition focus-within:border-[#00BFA5] focus-within:ring-2 focus-within:ring-[#00BFA5]/10">
                    <LockKeyhole
                      size={23}
                      className="shrink-0 text-(--primary)"
                    />

                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(event) =>
                        setOtp(
                          event.target.value.replace(/[^0-9]/g, "").slice(0, 4),
                        )
                      }
                      placeholder="Enter 4-digit OTP"
                      maxLength={4}
                      className="ml-4 w-full bg-transparent text-base tracking-[5px] text-(--text-primary) outline-none placeholder:tracking-normal placeholder:text-(--text-secondary)"
                    />
                  </div>

                  <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-start">
                    <div>
                      {secondsRemaining > 0 ? (
                        <p className="text-sm text-(--text-secondary)">
                          OTP expires in{" "}
                          <span className="font-bold text-(--primary)">
                            {formattedTime}
                          </span>
                        </p>
                      ) : (
                        <p className="text-sm font-medium text-red-500">
                          OTP expired
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <p className="text-sm text-(--text-secondary)">
                        Didn't receive the OTP?
                      </p>

                      {resendSeconds > 0 ? (
                        <p className="text-sm font-medium text-(--text-secondary)">
                          Request again in{" "}
                          <span className="font-bold text-(--primary)">
                            {resendSeconds}s
                          </span>
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={loading || secondsRemaining <= 0}
                          className="text-sm font-bold text-(--primary) hover:underline disabled:opacity-50"
                        >
                          Resend OTP
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading || (otpRequested && secondsRemaining <= 0)}
                className="flex h-[70px] w-full items-center justify-center gap-4 rounded-2xl bg-gradient-to-r from-(--primary) to-(--primary) text-lg font-bold text-white shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoadingState size={32} />
                    {otpRequested ? "Verifying..." : "Sending OTP..."}
                  </>
                ) : (
                  <>
                    {otpRequested ? "Verify & Login" : "Send OTP"}
                    <ArrowRight size={22} />
                  </>
                )}
              </button>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-center text-sm text-red-600">
                  {error}
                </p>
              )}
            </form>
          </div>

          <div className="mt-9 flex items-center justify-center gap-3">
            <ShieldCheck size={24} className="text-(--primary)" />
            <p className="text-base font-medium text-(--text-secondary)">
              Secure Shop Owner Access
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
