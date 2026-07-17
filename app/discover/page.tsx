"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Sparkles, Stars } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { MagicButton } from "@/components/MagicButton";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function DiscoverPage() {
  const router = useRouter();
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(0);
  const [year, setYear] = useState(0);
  const [error, setError] = useState("");

  function reveal() {
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day &&
      year >= 1920 &&
      date <= new Date();
    if (!valid) {
      setError("The stars need a valid birthday to find you.");
      return;
    }
    localStorage.setItem(
      "zodiapet-mvp-birth-date",
      JSON.stringify({ month, day, year }),
    );
    router.push("/birth");
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <section className="relative mx-auto flex min-h-[760px] max-w-5xl items-center justify-center px-5 pb-20 pt-8">
        <div className="absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-purple/15 blur-[110px]" />
        <div className="relative w-full max-w-2xl text-center">
          <div className="magic-pill"><Stars size={14} /> A birthday ritual</div>
          <h1 className="mt-7 font-display text-5xl font-bold tracking-tight sm:text-6xl">
            When were you born?
          </h1>
          <p className="mt-4 text-lg text-white/50">The stars remember your story.</p>

          <div className="relative mt-12 overflow-hidden rounded-[2.5rem] border border-brand-gold/15 bg-white/[.055] p-6 shadow-[0_30px_100px_rgba(0,0,0,.35)] backdrop-blur-2xl sm:p-10">
            <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-brand-gold/60 to-transparent" />
            <CalendarDays className="mx-auto text-brand-gold" size={30} />
            <p className="mt-4 text-sm leading-6 text-white/40">
              Place your birthday inside the star circle. No account or form is needed.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <RitualSelect
                label="Month"
                value={month}
                onChange={setMonth}
                options={months.map((label, index) => ({ label, value: index + 1 }))}
              />
              <RitualSelect
                label="Day"
                value={day}
                onChange={setDay}
                options={Array.from({ length: 31 }, (_, index) => ({
                  label: String(index + 1),
                  value: index + 1,
                }))}
              />
              <div className="col-span-2 sm:col-span-1">
                <RitualSelect
                  label="Year"
                  value={year}
                  onChange={setYear}
                  options={Array.from({ length: 100 }, (_, index) => {
                    const value = new Date().getFullYear() - index;
                    return { label: String(value), value };
                  })}
                />
              </div>
            </div>
            {error && <p className="mt-5 text-sm text-rose-200">{error}</p>}
            <MagicButton
              onClick={reveal}
              disabled={!month || !day || !year}
              className="mt-8 w-full disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reveal My Companion <Sparkles size={18} />
            </MagicButton>
          </div>
        </div>
      </section>
    </main>
  );
}

function RitualSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  options: { label: string; value: number }[];
}) {
  return (
    <label className="text-left">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-[.2em] text-brand-gold/70">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-14 w-full rounded-2xl border border-white/10 bg-[#10132e] px-4 text-white outline-none transition focus:border-brand-gold/50"
      >
        <option value={0}>Choose</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
