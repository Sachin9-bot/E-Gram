import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Eye,
  EyeOff,
  Hammer,
  Info,
  Layers,
  Lock,
  LogIn,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { useCurrentUser, useLogin } from "@/api/auth";
import { ApiError } from "@/api/client";
import heroLandscapeImg from "@/assets/krishnagiri-hero-landscape.jpg";
import heroLandscapeWebp from "@/assets/krishnagiri-hero-landscape.webp";
import { PrototypeBanner } from "@/components/common/PrototypeBanner";
import { BrandMark } from "@/components/layout/BrandMark";
import { Alert } from "@/components/ui/Alert";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const loginMutation = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const showDemoAccounts = (import.meta.env.VITE_DEMO_BANNER ?? "true") === "true";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (currentUser) {
      navigate("/admin", { replace: true });
    }
  }, [currentUser, navigate]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(values);
      navigate("/admin", { replace: true });
    } catch {
      // Error surfaced via loginMutation.error below.
    }
  };

  const errorMessage =
    loginMutation.error instanceof ApiError
      ? loginMutation.error.message
      : loginMutation.error
        ? t("auth.invalidCredentials")
        : null;

  const features = [
    {
      icon: Layers,
      title: t("auth.featureExploreTitle"),
      description: t("auth.featureExploreDesc"),
    },
    {
      icon: Hammer,
      title: t("auth.featureWorksTitle"),
      description: t("auth.featureWorksDesc"),
    },
    {
      icon: Bell,
      title: t("auth.featureUpdatesTitle"),
      description: t("auth.featureUpdatesDesc"),
    },
    {
      icon: ShieldCheck,
      title: t("auth.featureVerifiedTitle"),
      description: t("auth.featureVerifiedDesc"),
    },
  ];

  const demoAccounts = [
    { username: "demo_panchayat", role: "Panchayat Operator" },
    { username: "demo_block", role: "Block Reviewer" },
    { username: "demo_district", role: "District Reviewer" },
    { username: "demo_superadmin", role: "Platform Super Admin" },
  ];

  return (
    <div className="min-h-dvh-safe flex flex-col bg-gradient-to-br from-[#F4F9FD] via-[#EBF4FA] to-[#E2EFF8]">
      <PrototypeBanner demoMode={showDemoAccounts} />

      <main className="relative flex-1 overflow-hidden flex items-center">
        {/* Bottom illustrative landscape + sweeping teal/emerald ribbon */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[240px] sm:h-[340px]"
        >
          <picture>
            <source srcSet={heroLandscapeWebp} type="image/webp" />
            <img
              src={heroLandscapeImg}
              alt=""
              className="h-full w-full lg:w-[66%] object-cover object-bottom opacity-85"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to top, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.5) 62%, transparent 100%)",
                maskImage:
                  "linear-gradient(to top, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.5) 62%, transparent 100%)",
              }}
            />
          </picture>
          <div
            className="hidden lg:block absolute inset-y-0 left-[46%] right-0 bg-gradient-to-r from-transparent via-[#E5F0F9]/85 to-[#E2EFF8]"
          />
          <svg
            viewBox="0 0 1440 110"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 w-full h-14 sm:h-20"
          >
            <defs>
              <linearGradient
                id="login-bottom-wave"
                x1="0"
                y1="55"
                x2="1440"
                y2="55"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#043A4A" />
                <stop offset="45%" stopColor="#087F80" />
                <stop offset="100%" stopColor="#2FB57D" />
              </linearGradient>
            </defs>
            <path
              d="M 0 65 C 280 12, 540 88, 880 78 C 1140 70, 1300 28, 1440 48 L 1440 110 L 0 110 Z"
              fill="#19A375"
              fillOpacity="0.35"
            />
            <path
              d="M 0 78 C 320 26, 620 96, 980 86 C 1220 78, 1340 52, 1440 62 L 1440 110 L 0 110 Z"
              fill="url(#login-bottom-wave)"
            />
          </svg>
        </div>

        {/* Centered 2-column content (login card first on mobile, side-by-side on desktop) */}
        <div className="relative z-10 max-w-[1220px] w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 lg:py-12 grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start">
          {/* Left branding & feature pillars */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-5 pt-2 lg:pt-6">
            <div className="hidden lg:flex items-center gap-3.5">
              <BrandMark className="h-14 w-14" />
              <div>
                <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#06283B] leading-tight">
                  {t("brand.name")}
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#64748B]">
                  {t("brand.subtitle")}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <h2 className="text-2xl sm:text-[34px] font-extrabold tracking-tight text-[#06283B] leading-[1.18]">
                <span className="block">{t("auth.platformHeadlineLine1")}</span>
                <span className="block">{t("auth.platformHeadlineLine2")}</span>
              </h2>
              <div className="h-1 w-14 rounded-full bg-[#199B6B]" />
              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed max-w-md">
                {t("auth.platformDescription")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 sm:gap-y-5 pt-2 max-w-lg rounded-2xl bg-white/70 lg:bg-transparent backdrop-blur-[2px] lg:backdrop-blur-none p-4 lg:p-0 border border-white/70 lg:border-0">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-[#E4F6EE] border border-[#BFE8D4] text-[#087F80] flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#06283B] leading-snug">
                        {feat.title}
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5 leading-snug">
                        {feat.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right sign-in card & demo accounts */}
          <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center lg:items-end">
            <div className="w-full max-w-[460px] space-y-4">
              {/* Compact mobile brand header */}
              <div className="flex lg:hidden items-center justify-center gap-3 pb-1">
                <BrandMark className="h-11 w-11" />
                <div>
                  <div className="text-lg font-extrabold tracking-tight text-[#06283B] leading-tight">
                    {t("brand.name")}
                  </div>
                  <p className="text-xs font-medium text-[#64748B]">
                    {t("brand.subtitle")}
                  </p>
                </div>
              </div>

              <section className="rounded-2xl border border-[#DCE5EC] bg-white/95 backdrop-blur-sm p-5 sm:p-7 shadow-[0_14px_38px_-10px_rgba(6,40,59,0.14)]">
                <div className="flex items-start gap-3 sm:gap-3.5 mb-5">
                  <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-[#E6F7F2] border border-[#C0E8DB] text-[#087F80] flex items-center justify-center shrink-0">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-lg sm:text-xl font-bold text-[#06283B] leading-snug">
                      {t("auth.title")}
                    </h1>
                    <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                      {t("auth.subtitle")}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-4"
                  noValidate
                >
                  {errorMessage && (
                    <Alert variant="danger">{errorMessage}</Alert>
                  )}

                  <div>
                    <label
                      htmlFor="username"
                      className="block text-xs sm:text-sm font-semibold text-[#102438] mb-1.5"
                    >
                      {t("auth.username")}
                    </label>
                    <div className="relative flex items-center">
                      <User
                        className="h-4 w-4 text-[#64748B] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="username"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        {...register("username")}
                        className="h-11 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] pl-10 pr-4 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
                      />
                    </div>
                    {errors.username && (
                      <p className="mt-1 text-xs text-red-700" role="alert">
                        {errors.username.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs sm:text-sm font-semibold text-[#102438] mb-1.5"
                    >
                      {t("auth.password")}
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="h-4 w-4 text-[#64748B] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        {...register("password")}
                        className="h-11 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] pl-10 pr-12 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={t("auth.togglePassword")}
                        aria-pressed={showPassword}
                        className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#06283B] transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-red-700" role="alert">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loginMutation.isPending}
                    className="min-h-[44px] h-11 w-full rounded-xl bg-[#004D60] hover:bg-[#087F80] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:pointer-events-none disabled:opacity-50"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {loginMutation.isPending
                        ? t("auth.signingIn")
                        : t("auth.signIn")}
                    </span>
                  </button>
                </form>

                <div className="relative my-5 flex items-center justify-center">
                  <div className="w-full border-t border-[#E2E8F0]" />
                  <span className="absolute bg-white px-3 text-xs text-[#64748B]">
                    {t("auth.orSeparator")}
                  </span>
                </div>

                <Link
                  to="/"
                  className="min-h-[44px] h-11 w-full rounded-xl border border-[#DCE5EC] bg-white hover:bg-slate-50 text-sm font-semibold text-[#06283B] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Users className="h-4 w-4 text-[#087F80]" aria-hidden="true" />
                  <span>{t("nav.citizenPortal")}</span>
                </Link>
              </section>

              {showDemoAccounts && (
                <section
                  aria-label={t("auth.demoAccountsTitle")}
                  className="rounded-2xl border border-[#CBD8E4] bg-[#F1F6FA]/95 backdrop-blur-sm p-5 shadow-sm text-xs space-y-2"
                >
                  <div className="flex items-center gap-2 font-bold text-[#06283B]">
                    <Info
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t("auth.demoAccountsTitle")}</span>
                  </div>
                  <p className="text-[#475569] leading-relaxed">
                    {t("auth.demoAccountsHint")}
                  </p>
                  <ul className="space-y-1 pt-0.5 text-[#334155]">
                    {demoAccounts.map((acc) => (
                      <li
                        key={acc.username}
                        className="flex items-center gap-2"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#087F80] shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <code className="font-mono font-semibold text-[#06283B]">
                            {acc.username}
                          </code>{" "}
                          ({acc.role})
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
