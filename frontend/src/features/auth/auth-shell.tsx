import { Brand } from "@/components/layout/brand";
import { MediaImage } from "@/components/shared/media-image";
import { DEMO_IMG } from "@/data/options";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside
        className="relative hidden flex-col justify-between overflow-hidden border-r border-line p-10 lg:flex xl:p-14"
        style={{ background: "radial-gradient(900px 500px at 15% 10%, rgb(var(--violet-hover) / 0.22), transparent 60%), rgb(var(--bg-sidebar))" }}
      >
        <Brand href="/login" />
        <div className="max-w-md">
          <h2 className="font-display text-display">Turn product photos into campaign-ready ads.</h2>
          <p className="mt-4 text-body text-ink-soft">Upload one photo, pick a style, and get images and short videos you can publish, all in one workspace.</p>
          <div className="mt-10 flex items-end gap-4">
            <figure className="w-[42%] -rotate-2">
              <div className="overflow-hidden rounded-lg border border-line shadow-dialog">
                <MediaImage src={DEMO_IMG("orig-bottle")} alt="Plain product photo of a serum bottle (demo)" aspect="1 / 1" eager />
              </div>
              <figcaption className="mt-2 text-caption text-ink-muted">Your photo</figcaption>
            </figure>
            <figure className="w-[52%] rotate-1">
              <div className="overflow-hidden rounded-lg border border-brand/50 shadow-dialog">
                <MediaImage src={DEMO_IMG("gen-bottle-1")} alt="Styled advertising image of the same bottle (demo)" aspect="4 / 5" eager />
              </div>
              <figcaption className="mt-2 text-caption text-ink-muted">Your ad (sample illustration)</figcaption>
            </figure>
          </div>
        </div>
        <p className="text-small text-ink-muted">Create. Transform. Advertise.</p>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Brand href="/login" />
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center">{children}</div>
      </main>
    </div>
  );
}
