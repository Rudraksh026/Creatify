import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, Clapperboard, Image as ImageIcon, Sparkles, WandSparkles } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { MediaImage } from "@/components/shared/media-image";
import { DEMO_IMG } from "@/data/options";

const primaryButtonClass = "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand-hover font-semibold text-ink transition-colors duration-fast hover:bg-brand-deep active:bg-brand-deep";

export const metadata: Metadata = {
  title: "AI-powered product ads",
  description: "Turn product photos into polished campaign-ready images and short videos with Creatify.",
};

const features = [
  {
    icon: ImageIcon,
    title: "Product photos to polished ads",
    description: "Transform a single product photo into scroll-stopping creative in a style that fits your brand.",
  },
  {
    icon: Clapperboard,
    title: "Bring your products to life",
    description: "Create short, campaign-ready video concepts from your product imagery.",
  },
  {
    icon: WandSparkles,
    title: "One simple creative workspace",
    description: "Keep projects, generated assets, and new ideas together from first upload to final export.",
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden">
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Brand href="/" />
        <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-6">
          <Link href="#how-it-works" className="hidden text-small font-semibold text-ink-soft transition-colors hover:text-ink sm:inline">
            How it works
          </Link>
          <Link href="/login" className="text-small font-semibold text-ink-soft transition-colors hover:text-ink">
            Sign in
          </Link>
          <Link href="/register" className={`${primaryButtonClass} h-8 px-3 text-small sm:h-10 sm:px-4`}>
            Get started
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-16 lg:grid-cols-[1fr_0.95fr] lg:gap-14 lg:px-10 lg:pb-32 lg:pt-20">
        <div className="pointer-events-none absolute -left-48 top-0 h-[34rem] w-[34rem] rounded-full bg-brand/10 blur-3xl" aria-hidden />
        <div className="relative z-[1]">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1.5 text-caption font-semibold uppercase tracking-[0.12em] text-brand-soft">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Your creative studio, powered by AI
          </div>
          <h1 className="max-w-2xl font-display text-[2.8rem] font-semibold leading-[1.05] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.25rem]">
            Make your next
            <span className="block bg-gradient-to-r from-brand-soft to-white bg-clip-text text-transparent">product ad your best.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-muted">
            Turn everyday product photos into standout images and short videos. Create campaign-ready content without a production crew.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/register" className={`${primaryButtonClass} h-12 px-6 text-body`}>
              Start creating for free
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="#how-it-works" className="inline-flex h-12 items-center gap-2 rounded-md px-3 text-small font-semibold text-ink-soft transition-colors hover:text-ink">
              See how it works
              <ArrowDown className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-small text-ink-muted">
            <li className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-success" aria-hidden /> No design skills needed</li>
            <li className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-success" aria-hidden /> Images and video in one place</li>
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[36rem] lg:ml-auto">
          <div className="absolute -inset-8 rounded-full bg-brand/15 blur-3xl" aria-hidden />
          <div className="relative overflow-hidden rounded-2xl border border-line bg-card p-3 shadow-dialog sm:p-4">
            <div className="flex items-center justify-between gap-3 px-2 pb-4 pt-1">
              <div>
                <p className="text-caption font-semibold uppercase tracking-[0.12em] text-ink-muted">From photo to campaign</p>
                <p className="mt-1 font-display text-h3 text-ink">A fresh look for your product</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-caption font-semibold text-success">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Made with Creatify
              </span>
            </div>
            <div className="grid grid-cols-[0.78fr_1.22fr] items-center gap-3">
              <figure className="overflow-hidden rounded-xl border border-line bg-canvas">
                <MediaImage src={DEMO_IMG("orig-bottle")} alt="Example original product photo of an amber serum bottle" aspect="1 / 1" eager />
                <figcaption className="px-3 py-2.5 text-caption font-medium text-ink-muted">Your product photo</figcaption>
              </figure>
              <figure className="relative overflow-hidden rounded-xl border border-brand/50 bg-canvas shadow-card">
                <MediaImage src={DEMO_IMG("gen-bottle-1")} alt="Example AI-styled campaign image of the same amber serum bottle" aspect="0.88 / 1" eager />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-canvas/90 px-3 py-2.5 text-caption font-semibold text-ink">
                  Your campaign creative
                  <span className="rounded-full bg-brand/20 px-2 py-1 text-brand-soft">Luxury</span>
                </figcaption>
              </figure>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-canvas/70 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand/15 text-brand-soft"><WandSparkles className="h-4 w-4" aria-hidden /></span>
                <span className="text-small font-semibold text-ink-soft">Ready for your next campaign</span>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden />
            </div>
          </div>
          <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-xl border border-line bg-panel p-3 shadow-menu sm:flex">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/15 text-brand-soft"><ImageIcon className="h-5 w-5" aria-hidden /></span>
            <div><p className="text-small font-semibold text-ink">Ready in minutes</p><p className="text-caption text-ink-muted">From upload to inspiration</p></div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-panel/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-3 md:gap-10 lg:px-10 lg:py-16">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="relative">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-brand/25 bg-brand/10 text-brand-soft">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <p className="mb-2 text-caption font-semibold uppercase tracking-[0.12em] text-brand-soft">0{index + 1}</p>
              <h2 className="font-display text-h2 text-ink">{title}</h2>
              <p className="mt-2 max-w-sm text-small leading-6 text-ink-muted">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-10">
        <div>
          <p className="text-caption font-semibold uppercase tracking-[0.14em] text-brand-soft">A simpler way to create</p>
          <h2 className="mt-3 max-w-md font-display text-4xl font-semibold leading-tight tracking-tight text-ink">From product photo to polished creative.</h2>
          <p className="mt-4 max-w-md text-body leading-7 text-ink-muted">Bring your product and your idea. Creatify helps you shape them into creative you can share with the world.</p>
          <Link href="/register" className={`${primaryButtonClass} mt-7 h-10 px-4 text-[14px]`}>
            Try Creatify
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            { number: "01", title: "Upload", description: "Start with a photo of your product." },
            { number: "02", title: "Make it yours", description: "Choose a style and creative direction." },
            { number: "03", title: "Create & share", description: "Generate an image or video for your campaign." },
          ].map((step) => (
            <li key={step.number} className="rounded-xl border border-line bg-card p-5 sm:p-6">
              <span className="font-display text-3xl font-semibold tracking-tight text-brand-soft">{step.number}</span>
              <h3 className="mt-6 font-display text-h3 text-ink">{step.title}</h3>
              <p className="mt-2 text-small leading-6 text-ink-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-24 lg:px-10">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl border border-brand/30 bg-gradient-to-br from-brand-hover/30 via-card to-card px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-96 -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" aria-hidden />
          <div className="relative">
            <Sparkles className="mx-auto h-6 w-6 text-brand-soft" aria-hidden />
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Your next great creative starts with one photo.</h2>
            <p className="mx-auto mt-3 max-w-xl text-body text-ink-muted">Bring your product to Creatify and see where your next campaign can go.</p>
            <Link href="/register" className={`${primaryButtonClass} mt-7 h-12 px-6 text-body`}>
              Create your free account
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-6 sm:flex-row sm:px-8 lg:px-10">
          <Brand href="/" />
          <p className="text-caption text-ink-muted">Create. Transform. Advertise.</p>
          <Link href="/login" className="text-small font-semibold text-ink-muted transition-colors hover:text-ink">Sign in</Link>
        </div>
      </footer>
    </main>
  );
}
