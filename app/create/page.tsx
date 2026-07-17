"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/button";
import {
  getChineseZodiac,
  getWesternZodiac,
  personalities,
} from "@/lib/zodiac";
import { cn } from "@/lib/utils";
import { createPetReferenceImage } from "@/lib/pet-identity/client";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function Create() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(0);
  const [year, setYear] = useState(0);
  const [name, setName] = useState("");
  const [personality, setPersonality] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const zodiac = month && day ? getWesternZodiac(month, day) : "";
  const chinese = year ? getChineseZodiac(year) : "";
  const valid =
    step === 1
      ? Boolean(
          month &&
            day &&
            year > 1920 &&
            year <= new Date().getFullYear(),
        )
      : step === 2
        ? name.trim().length > 1
        : Boolean(personality);

  async function next() {
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const birthday = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const response = await fetch("/api/generate-pet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          birthday,
          zodiac,
          chineseZodiac: chinese,
          personality,
        }),
      });
      const pet = await response.json();
      if (!response.ok) {
        throw new Error(pet.error || "The stars could not be read.");
      }

      const result = { ...pet, owner: name, birthday, personality };
      const reference = await createPetReferenceImage(pet.animal);
      const form = new FormData();
      form.set("pet", JSON.stringify(result));
      form.set("reference", reference, `${pet.id}.png`);
      const identityResponse = await fetch("/api/pets", {
        method: "POST",
        body: form,
      });
      const persisted = await identityResponse.json();
      if (!identityResponse.ok) {
        throw new Error(
          persisted.error || "Could not save your companion identity.",
        );
      }

      const serialized = JSON.stringify(persisted);
      for (const storage of [sessionStorage, localStorage]) {
        storage.setItem("zodiapet-result", serialized);
        storage.setItem(`zodiapet-pet-${pet.id}`, serialized);
        storage.setItem("zodiapet-latest-id", pet.id);
      }
      router.push(`/pet/${pet.id}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not adopt your companion.",
      );
      setLoading(false);
    }
  }

  return (
    <main className="stars min-h-screen">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Logo />
        <span className="text-sm text-white/40">Step {step} of 3</span>
      </nav>
      <div className="mx-auto max-w-2xl px-5 pb-16 pt-8">
        <button
          onClick={() => (step > 1 ? setStep(step - 1) : router.push("/"))}
          className="mb-10 flex items-center gap-2 text-sm text-white/50 hover:text-white"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="mb-12 flex gap-2">
          {[1, 2, 3].map((number) => (
            <div
              key={number}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                number <= step
                  ? "bg-gradient-to-r from-violet-500 to-fuchsia-400"
                  : "bg-white/10",
              )}
            />
          ))}
        </div>

        <section className="glass rounded-[2rem] p-6 sm:p-10">
          {step === 1 && (
            <>
              <span className="grid size-12 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
                <CalendarDays />
              </span>
              <h1 className="mt-6 font-display text-3xl font-bold">
                When did your story begin?
              </h1>
              <p className="mt-2 text-white/50">
                Your birthday reveals the cosmic energies that shape your companion.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Select
                  value={month}
                  onChange={setMonth}
                  label="Month"
                  options={months.map((item, index) => ({
                    label: item,
                    value: index + 1,
                  }))}
                />
                <Select
                  value={day}
                  onChange={setDay}
                  label="Day"
                  options={Array.from({ length: 31 }, (_, index) => ({
                    label: String(index + 1),
                    value: index + 1,
                  }))}
                />
                <div className="col-span-2 sm:col-span-1">
                  <Select
                    value={year}
                    onChange={setYear}
                    label="Year"
                    options={Array.from({ length: 100 }, (_, index) => {
                      const value = new Date().getFullYear() - index;
                      return { label: String(value), value };
                    })}
                  />
                </div>
              </div>
              {zodiac && chinese && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Badge label="Western Zodiac" value={zodiac} />
                  <Badge label="Chinese Zodiac" value={chinese} />
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <span className="text-4xl">✨</span>
              <h1 className="mt-6 font-display text-3xl font-bold">
                What should your pet call you?
              </h1>
              <p className="mt-2 text-white/50">
                A name creates the first thread in your magical bond.
              </p>
              <label className="mt-8 block text-xs font-bold uppercase tracking-widest text-white/40">
                Your name
              </label>
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Emma"
                className="mt-2 h-14 w-full rounded-2xl border border-white/15 bg-white/5 px-5 text-lg outline-none transition placeholder:text-white/20 focus:border-violet-400"
              />
            </>
          )}

          {step === 3 && (
            <>
              <span className="text-4xl">✨</span>
              <h1 className="mt-6 font-display text-3xl font-bold">
                Which energy feels like you?
              </h1>
              <p className="mt-2 text-white/50">
                There is no wrong answer. Choose the one that sparks something.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {personalities.map((item, index) => (
                  <button
                    key={item}
                    onClick={() => setPersonality(item)}
                    className={cn(
                      "flex min-h-24 items-center gap-4 rounded-2xl border p-4 text-left transition",
                      personality === item
                        ? "border-violet-400 bg-violet-500/15"
                        : "border-white/10 bg-white/[.03] hover:bg-white/[.07]",
                    )}
                  >
                    <span className="text-3xl">
                      {["☁️", "⚡", "💗", "✨"][index]}
                    </span>
                    <span className="font-semibold">{item}</span>
                    {personality === item && (
                      <Check className="ml-auto text-violet-300" size={18} />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-center text-sm text-rose-200">
            {error}
          </p>
        )}
        <Button
          disabled={!valid || loading}
          onClick={next}
          className="mt-6 w-full"
        >
          {loading ? (
            <>
              <Sparkles className="mr-2 animate-spin" size={18} />
              Locking your Pet DNA...
            </>
          ) : step === 3 ? (
            <>
              Reveal My Pet <Sparkles className="ml-2" size={18} />
            </>
          ) : (
            <>
              Continue <ArrowRight className="ml-2" size={18} />
            </>
          )}
        </Button>
        <p className="mt-5 text-center text-xs text-white/30">
          Your companion identity is saved when adoption completes.
        </p>
      </div>
    </main>
  );
}

function Select({
  value,
  onChange,
  label,
  options,
}: {
  value: number;
  onChange: (number: number) => void;
  label: string;
  options: { label: string; value: number }[];
}) {
  return (
    <label>
      <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-14 w-full rounded-2xl border border-white/15 bg-[#15162e] px-4 outline-none focus:border-violet-400"
      >
        <option value={0}>Select</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Badge({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-violet-400/20 bg-violet-500/10 px-4 py-3">
      <span className="block text-[10px] uppercase tracking-widest text-violet-300">
        {label}
      </span>
      <strong className="font-display">{value}</strong>
    </div>
  );
}
