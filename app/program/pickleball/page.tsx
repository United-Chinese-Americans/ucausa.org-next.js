import type { Metadata } from "next";
import { Lexend, Plus_Jakarta_Sans } from "next/font/google";
import styles from "./Pickleball.module.css";

const lexend = Lexend({
  variable: "--font-pk-headline",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-pk-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "UCA National Pickleball League | United Chinese Americans",
  description:
    "Redefining competitive play through community integration and youth development. Join the premier pickleball circuit of the United Chinese Americans.",
};

const HERO_IMAGE =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBoprcdbr44KLMc2rhjWoQxasY4tZXYXiRiD5jP79BdfxX2ZZiFcoJ0ut7yBZUD53SWEfoJDVy-o_ydhKPq3c70Ak4LGtl8mD8XDeOR3vnRqGm9LoWIsGIjS14jCOa8PwBHQjogj-YRxO789aAGYdJFO6KWAba4wRugE5fcJPShlK6W1StmvjoIo4TnREbpDNDRjAO9i50_DwFRkms891VC8x09vkPwWi29vvO0F_9adX8PKBz-K9hur1uMvBKJGpTKa2_l6hD_rj8";

const MAP_IMAGE =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuD8wsSzVyDJL-SZS5WLdF2nPkeCU-e2jyOLnZFuNXG-ISIxqZEYFtfmMuQasnmuhC_5Zxcjm75Vl2BwBR5fXpHpf8RzE0Nm4hdJwm4aw_XxDFuKzsrm2A-0vM6wMbyQpfr7Uxu2q3FDQClk6bCLyZyLGOBGpX8nZ1ygFgHlMG9bqMoJ5dVRJM_Le5QKT7OoH3NAXBHRRJPDU1ByMrDYiJgCyLDWnoPZoL2ufZGuIV_PqtfZL0x43sE_kMfV5-Pkfy6iCd7TsKM4tWA";

const MILESTONES = [
  {
    date: "06/2024",
    title: "Initiation Phase",
    text: "League formation and regional leadership recruitment starts across major hubs.",
    border: "border-(--pk-primary)",
    color: "text-(--pk-primary)",
  },
  {
    date: "09/2024",
    title: "Regional Opens",
    text: "Kickoff of local qualifying tournaments in 6 primary regions nationwide.",
    border: "border-(--pk-secondary)",
    color: "text-(--pk-secondary)",
  },
  {
    date: "01/2025",
    title: "National Ranking",
    text: "Consolidation of regional points and unveiling of the national bracket.",
    border: "border-(--pk-tertiary)",
    color: "text-(--pk-tertiary)",
  },
  {
    date: "06/2025",
    title: "Final Showdown",
    text: "The inaugural UCA National Championship Tournament event.",
    border: "border-(--pk-primary-fixed-dim)",
    color: "text-(--pk-primary-fixed-dim)",
  },
];

const FORMAT_ITEMS = [
  {
    icon: "groups",
    title: "6-Person Team Dynamic",
    text: "Each squad consists of 3 men and 3 women, ensuring total gender parity in competition.",
    accent: "border-(--pk-primary)",
    iconColor: "text-(--pk-primary)",
  },
  {
    icon: "scoreboard",
    title: "Advanced Scoring",
    text: "Match play includes Men's Doubles, Women's Doubles, and Mixed Doubles sets for total points.",
    accent: "border-(--pk-secondary)",
    iconColor: "text-(--pk-secondary)",
  },
];

const SCORES = [
  { region: "Region A: West", score: 42, leading: true },
  { region: "Region B: Central", score: 38, leading: false },
  { region: "Region C: South", score: 35, leading: false },
];

export default function PickleballPage() {
  return (
    <div
      className={`${styles.page} ${lexend.variable} ${jakarta.variable} bg-(--pk-surface) text-(--pk-on-surface)`}
    >
      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-36 pb-24">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 z-10 bg-linear-to-br from-(--pk-primary)/20 via-transparent to-(--pk-secondary)/30" />
          <div className="absolute inset-0 z-10 bg-linear-to-r from-black/60 via-black/30 to-transparent" />
          <img
            src={HERO_IMAGE}
            alt="Players mid-swing during a pickleball match on a blue and green court"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="relative z-20 max-w-7xl mx-auto px-6 md:px-12 lg:px-16 w-full">
          <div className="max-w-4xl space-y-8">
            <span className="inline-block px-4 py-1.5 bg-(--pk-tertiary-container) text-(--pk-on-tertiary-container) rounded-full font-bold text-sm tracking-widest uppercase">
              Official League Launch
            </span>
            <h1 className={`${styles.headline} text-6xl md:text-9xl font-black leading-[0.9] tracking-tighter text-white`}>
              UCA NATIONAL <br />
              <span className="text-(--pk-primary) italic">PICKLEBALL</span> <br />
              LEAGUE
            </h1>
            <p className="text-xl md:text-2xl text-white max-w-2xl font-medium leading-relaxed">
              Redefining competitive play through community integration and
              youth development. Join the premier circuit of the United Chinese
              Americans.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <a
                href="#"
                className="px-8 py-4 bg-(--pk-primary) text-(--pk-on-primary) rounded-2xl font-bold text-lg hover:bg-(--pk-primary-dim) transition-all flex items-center gap-2"
              >
                Join the League{" "}
                <span className="material-symbols-outlined">arrow_forward</span>
              </a>
              <a
                href="#milestones"
                className="px-8 py-4 bg-white/20 backdrop-blur-md border border-white/30 text-white rounded-2xl font-bold text-lg hover:bg-white/30 transition-all"
              >
                View Schedule
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Mission bento grid */}
      <section className="py-28 md:py-40 px-6 md:px-12 lg:px-16 max-w-7xl mx-auto">
        <div className="mb-20">
          <h2 className={`${styles.headline} text-5xl font-extrabold text-(--pk-secondary) mb-4`}>
            Our Mission
          </h2>
          <p className="text-(--pk-on-surface-variant) text-xl">
            The backbone of UCA&apos;s sporting excellence.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 p-10 md:p-12 bg-(--pk-secondary) text-(--pk-on-secondary) rounded-[3rem] relative overflow-hidden group">
            <span className="material-symbols-outlined text-6xl! text-(--pk-tertiary-container) mb-6">
              architecture
            </span>
            <h3 className={`${styles.headline} text-3xl font-bold mb-4`}>
              Establish Professional Structure
            </h3>
            <p className="text-lg opacity-90 max-w-xl">
              Creating a robust framework for competitive pickleball across all
              UCA regions, ensuring standardized play and professional
              officiating for all members.
            </p>
            <div className="absolute -right-10 -bottom-10 opacity-10 group-hover:scale-110 transition-transform duration-700">
              <span className={`material-symbols-outlined text-[200px]! ${styles.iconFilled}`}>
                architecture
              </span>
            </div>
          </div>

          <div className="md:col-span-4 p-10 md:p-12 bg-(--pk-primary-container) text-(--pk-on-primary-container) rounded-[3rem]">
            <span className="material-symbols-outlined text-5xl! mb-6">workspace_premium</span>
            <h3 className={`${styles.headline} text-2xl font-bold mb-4`}>Annual Tournament</h3>
            <p className="font-medium">
              The pinnacle of our season, crowning national champions through
              elite competition.
            </p>
          </div>

          <div className="md:col-span-4 p-10 md:p-12 bg-(--pk-surface-container-highest) rounded-[3rem] border-l-8 border-(--pk-tertiary)">
            <span className="material-symbols-outlined text-5xl! text-(--pk-tertiary) mb-6">diversity_3</span>
            <h3 className={`${styles.headline} text-2xl font-bold mb-4`}>Integration</h3>
            <p className="text-(--pk-on-surface-variant)">
              Connecting local communities through the fastest growing sport in
              America.
            </p>
          </div>

          <div className="md:col-span-4 p-10 md:p-12 bg-(--pk-surface-container-low) rounded-[3rem]">
            <span className="material-symbols-outlined text-5xl! text-(--pk-primary) mb-6">public</span>
            <h3 className={`${styles.headline} text-2xl font-bold mb-4`}>Global Exchange</h3>
            <p className="text-(--pk-on-surface-variant)">
              Fostering US-China cultural ties through athletic sportsmanship
              and shared play.
            </p>
          </div>

          <div className="md:col-span-4 p-10 md:p-12 bg-(--pk-inverse-surface) text-(--pk-tertiary-fixed) rounded-[3rem] flex flex-col justify-between">
            <div>
              <span className="material-symbols-outlined text-5xl! mb-6">child_care</span>
              <h3 className={`${styles.headline} text-2xl font-bold mb-4`}>Nurture Youth</h3>
            </div>
            <p className="text-white/80">
              Building the next generation of champions with focused clinics
              and mentorship programs.
            </p>
          </div>
        </div>
      </section>

      {/* Milestones timeline */}
      <section id="milestones" className="py-28 md:py-40 bg-(--pk-surface-container-low)">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
          <h2 className={`${styles.headline} text-5xl font-extrabold mb-20 text-center italic`}>
            The Road to Glory
          </h2>
          <div className="relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-(--pk-outline-variant) -translate-y-1/2" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-10 relative z-10">
              {MILESTONES.map((m) => (
                <div
                  key={m.date}
                  className={`bg-white p-10 rounded-[2rem] shadow-sm border-t-4 ${m.border} hover:-translate-y-2 transition-transform`}
                >
                  <span className={`${m.color} font-black text-xl mb-2 block`}>{m.date}</span>
                  <h4 className={`${styles.headline} text-xl font-bold mb-3 text-(--pk-secondary)`}>
                    {m.title}
                  </h4>
                  <p className="text-sm text-(--pk-on-surface-variant)">{m.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* League format & scoreboard */}
      <section className="py-28 md:py-40 px-6 md:px-12 lg:px-16 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <div className="space-y-10">
            <h2 className={`${styles.headline} text-5xl font-extrabold leading-tight`}>
              Elite League <br />
              <span className="text-(--pk-primary)">Format</span>
            </h2>
            <div className="space-y-6">
              {FORMAT_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className={`flex gap-5 p-8 bg-white rounded-[2rem] border-l-4 ${item.accent}`}
                >
                  <span className={`material-symbols-outlined text-4xl! ${item.iconColor}`}>
                    {item.icon}
                  </span>
                  <div>
                    <h4 className={`${styles.headline} text-xl font-bold mb-1`}>{item.title}</h4>
                    <p className="text-(--pk-on-surface-variant)">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <a
                href="#"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-(--pk-secondary) text-white rounded-2xl font-bold hover:bg-(--pk-secondary-dim) transition-colors"
              >
                <span className="material-symbols-outlined">download</span> Download Team Format Rules
              </a>
              <a
                href="#"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-(--pk-tertiary-container) text-(--pk-on-tertiary-container) rounded-2xl font-bold hover:brightness-105 transition-colors"
              >
                <span className="material-symbols-outlined">description</span> Download League Flyer
              </a>
            </div>
          </div>

          <div className="bg-(--pk-inverse-surface) rounded-[3rem] p-10 md:p-12 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4">
              <span className="px-3 py-1 bg-(--pk-tertiary) text-(--pk-on-tertiary) rounded-full text-xs font-black">
                LIVE PREVIEW
              </span>
            </div>
            <h3 className={`${styles.headline} text-2xl font-bold text-(--pk-tertiary-fixed) mb-8`}>
              Scoreboard Logic
            </h3>
            <div className="space-y-6">
              {SCORES.map((s, i) => (
                <div
                  key={s.region}
                  className={`flex justify-between items-center py-4 ${
                    i < SCORES.length - 1 ? "border-b border-white/10" : ""
                  } ${s.leading ? "" : "opacity-70"}`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        s.leading ? "bg-(--pk-primary) animate-pulse" : "bg-white/30"
                      }`}
                    />
                    <span className="font-bold text-xl uppercase tracking-widest">{s.region}</span>
                  </div>
                  <span
                    className={`font-black text-2xl ${
                      s.leading ? "text-(--pk-tertiary-fixed)" : "text-white"
                    }`}
                  >
                    {s.score}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10">
              <p className="text-sm italic text-white/60">
                &ldquo;Points are calculated based on aggregate set wins across
                all regional pairings.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Regional map */}
      <section className="py-28 md:py-40 bg-(--pk-surface)">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
          <div className="text-center mb-20">
            <h2 className={`${styles.headline} text-5xl font-extrabold text-(--pk-secondary) mb-4 italic`}>
              National Territory
            </h2>
            <p className="text-xl text-(--pk-on-surface-variant)">
              Explore the UCA Pickleball regional network across the United
              States.
            </p>
          </div>
          <div className="relative rounded-[3rem] overflow-hidden shadow-2xl h-[480px] md:h-[600px]">
            <img
              src={MAP_IMAGE}
              alt="Map of the United States divided into regions for the UCA Pickleball League"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-linear-to-t from-(--pk-secondary)/80 to-transparent pointer-events-none" />
            <div className="absolute bottom-10 left-10 right-10 md:bottom-14 md:left-14 text-white z-10 max-w-md">
              <h3 className={`${styles.headline} text-3xl font-black mb-2 uppercase italic tracking-tighter`}>
                Expanding to 15+ Cities
              </h3>
              <p className="text-(--pk-on-secondary) opacity-80">
                Our regional structure ensures local talent can compete at a
                national level through our verified qualifying hubs.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
