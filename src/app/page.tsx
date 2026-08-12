import { Badge, Button, Card, SectionLabel, StatCard } from "@/components/ui";
import { IconActivity, IconCheck, IconProjects, IconTraining } from "@/components/icons";
import { env } from "@/env";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      {/* Brand surface — navy → purple gradient */}
      <div className="bg-brand-gradient mb-8 rounded-xl px-6 py-8 text-white">
        <p className="text-2xs font-bold uppercase tracking-wide text-white/70">
          {env.APP_NAME}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Hello, world</h1>
        <p className="mt-2 max-w-xl text-sm text-white/80">
          A starting point wired to the Zyte house style — Geist, the shared
          design tokens, and the standard UI primitives.
        </p>
      </div>

      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-secondary-500">
            Scaffold check
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Everything below is rendered from the shared token set.
          </p>
        </div>
        <Badge tone="green">Ready</Badge>
      </div>

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Modules" value="0" icon={<IconTraining className="size-5" />} />
        <StatCard label="Sessions" value="0" icon={<IconProjects className="size-5" />} />
        <StatCard label="Completions" value="0" icon={<IconActivity className="size-5" />} />
      </section>

      <Card className="p-6">
        <SectionLabel className="mb-3">Next steps</SectionLabel>
        <ul className="space-y-2 text-sm text-neutral-700">
          {[
            "Define what the PMO training app needs to do",
            "Add Prisma + Neon once there is data to store",
            "Add Auth.js when the app needs sign-in",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <IconCheck className="mt-0.5 size-4 shrink-0 text-success-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex gap-2">
          <Button variant="primary" size="sm">
            Primary
          </Button>
          <Button variant="secondary" size="sm">
            Secondary
          </Button>
          <Button variant="outline" size="sm">
            Outline
          </Button>
          <Button variant="soft" size="sm">
            Soft
          </Button>
        </div>
      </Card>
    </main>
  );
}
