import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";

export function PanchayatSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/panchayats?q=${encodeURIComponent(q)}` : "/panchayats");
  };

  return (
    <form
      onSubmit={handleSearch}
      className="flex items-center gap-1.5 rounded-xl bg-white p-1.5 shadow-[0_10px_28px_rgba(4,28,43,0.28)] border border-white/80 max-w-[500px]"
    >
      <label htmlFor="home-panchayat-search" className="sr-only">
        {t("directory.searchPlaceholder")}
      </label>
      <div className="relative flex-1 min-w-0 flex items-center">
        <Search
          className="h-4 w-4 text-slate-400 ml-2.5 sm:ml-3 shrink-0"
          aria-hidden="true"
        />
        <input
          id="home-panchayat-search"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t("directory.searchPlaceholder")}
          className="w-full min-w-0 min-h-[44px] bg-transparent px-2 sm:px-2.5 py-2 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="min-h-[44px] rounded-lg bg-[#087F80] hover:bg-[#066768] px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A89D]"
      >
        {t("common.search")}
      </button>
    </form>
  );
}
