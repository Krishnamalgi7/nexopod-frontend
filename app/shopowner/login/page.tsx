"use client";
import Image from "next/image";
import Link from "next/link";
import { House } from "lucide-react";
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
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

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

  useEffect(() => {
    let baselineHeight = window.innerHeight;
    const viewport = window.visualViewport;

    const updateKeyboardState = () => {
      const isMobile = window.matchMedia("(max-width: 1023px)").matches;
      const activeElement = document.activeElement;

      const isInputFocused =
        activeElement instanceof HTMLElement &&
        ["INPUT", "TEXTAREA"].includes(activeElement.tagName);

      const currentHeight = viewport?.height ?? window.innerHeight;

      if (!isInputFocused) {
        baselineHeight = window.innerHeight;
      }

      setViewportHeight(currentHeight);

      setIsKeyboardOpen(
        isMobile && isInputFocused && baselineHeight - currentHeight > 120,
      );
    };

    updateKeyboardState();

    window.addEventListener("resize", updateKeyboardState);
    window.addEventListener("focusin", updateKeyboardState);
    window.addEventListener("focusout", updateKeyboardState);

    viewport?.addEventListener("resize", updateKeyboardState);
    viewport?.addEventListener("scroll", updateKeyboardState);

    return () => {
      window.removeEventListener("resize", updateKeyboardState);
      window.removeEventListener("focusin", updateKeyboardState);
      window.removeEventListener("focusout", updateKeyboardState);

      viewport?.removeEventListener("resize", updateKeyboardState);
      viewport?.removeEventListener("scroll", updateKeyboardState);
    };
  }, []);

  return (
    <main
      className="relative min-h-[100svh] overflow-x-hidden overflow-y-auto bg-(--background) lg:overflow-hidden"
      style={
        isKeyboardOpen && viewportHeight
          ? { minHeight: `${viewportHeight}px` }
          : undefined
      }
    >
      {/* Visible soft abstract background */}
      <div className="pointer-events-none absolute -left-30 -top-60 h-[460px] w-[460px] rounded-full bg-(--primary)/20 blur-2xl" />

      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[500px] w-[500px] rounded-full bg-(--primary)/20 blur-2xl" />

      <div className="pointer-events-none absolute right-[35%] top-[15%] h-[220px] w-[220px] rounded-full bg-(--primary)/10 blur-2xl" />

      <div
        className={`relative z-10 mx-auto grid max-w-[1600px] grid-cols-1 items-center lg:grid-cols-2 lg:gap-12 lg:px-12 lg:py-10 ${
          isKeyboardOpen
            ? "min-h-0 gap-3 px-4 py-3 lg:min-h-screen"
            : "min-h-screen gap-8 px-5 py-10"
        }`}
      >
        {/* Left illustration */}
        <section
          className={`items-center justify-center ${
            isKeyboardOpen ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="w-full max-w-[560px]">
            <Image
              src="/nexonpodlanding.png"
              alt="NexonPod shop illustration"
              width={1200}
              height={1200}
              priority
              className="mx-auto h-auto max-h-[300px] w-full object-contain sm:max-h-[420px] lg:max-h-[620px]"
            />
          </div>
        </section>

        {/* Right login section */}
        <section className="mx-auto w-full max-w-[600px]">
          <div
            className={`text-center ${
              isKeyboardOpen ? "mb-3 lg:mb-9" : "mb-9"
            }`}
          >
            <h1
              className={`font-extrabold tracking-tight text-(--text-primary) ${
                isKeyboardOpen ? "text-2xl lg:text-4xl" : "text-4xl sm:text-5xl"
              }`}
            >
              Nexon<span className="text-(--primary)">Pod</span>
            </h1>

            <h2
              className={`text-2xl font-extrabold text-(--text-primary) sm:text-3xl ${
                isKeyboardOpen ? "mt-2 lg:mt-7" : "mt-7"
              }`}
            >
              Shop Owner Login
            </h2>

            <p
              className={`text-base text-(--text-secondary) sm:text-lg ${
                isKeyboardOpen ? "hidden lg:block" : "mt-3"
              }`}
            >
              Welcome back! Sign in to manage your store.
            </p>
          </div>

          <div
            className={`rounded-[26px] border border-(--border) bg-(--surface) shadow-[0_18px_55px_rgba(20,75,80,0.10)] backdrop-blur-sm ${
              isKeyboardOpen ? "p-4 lg:p-8" : "p-5 sm:p-8"
            }`}
          >
            <form onSubmit={handleSubmit}>
              <label className="mb-3 block text-lg font-semibold text-(--text-primary)">
                Mobile Number
              </label>

              <div
                className={`mb-7 flex items-center rounded-2xl border border-(--border) bg-(--surface) px-5 transition focus-within:border-[#00BFA5] focus-within:ring-2 focus-within:ring-[#00BFA5]/10 ${
                  isKeyboardOpen ? "h-[58px] mb-4 lg:mb-7" : "h-[72px]"
                }`}
              >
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

                  <div
                    className={`mb-3 flex items-center rounded-2xl border border-(--border) bg-(--surface) px-5 transition focus-within:border-[#00BFA5] focus-within:ring-2 focus-within:ring-[#00BFA5]/10 ${
                      isKeyboardOpen ? "h-[58px]" : "h-[72px]"
                    }`}
                  >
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
                className={`flex w-full items-center justify-center gap-4 rounded-2xl bg-gradient-to-r from-(--primary) to-(--primary) font-bold text-white shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${
                  isKeyboardOpen
                    ? "h-[58px] text-base lg:h-[70px] lg:text-lg"
                    : "h-[70px] text-lg"
                }`}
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

            <div className="mt-4 flex justify-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-4 py-2.5 text-sm font-semibold text-(--text-primary) transition hover:border-(--primary) hover:text-(--primary)"
              >
                <House size={17} />
                Home
              </Link>
            </div>
          </div>

          <div
            className={`mt-9 items-center justify-center gap-3 ${
              isKeyboardOpen ? "hidden lg:flex" : "flex"
            }`}
          >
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
