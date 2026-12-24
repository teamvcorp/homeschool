import { tuition, funding, admissionsSteps } from "@/lib/site";
import { Section, SectionHeading } from "../ui/Section";
import { ButtonLink, ArrowIcon } from "../ui/Button";
import { ProcessSteps } from "../ui/ProcessSteps";
import { Callout } from "../ui/Callout";

/**
 * Tuition summary and the four-step admissions process (Document 4 §4.2–4.3).
 *
 * The $200 minimum contribution is the only price stated. The second card says plainly
 * that no state funding is promised — see the PROMISE NOTHING rule on `funding` in
 * lib/site.ts (owner, 2026-12-24).
 */
export default function TuitionTeaser() {
  return (
    <Section id="tuition" tone="muted">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Cost */}
        <div>
          <SectionHeading
            eyebrow="Tuition &amp; Funding"
            title="What enrollment costs"
          />

          <div className="mt-8 flex flex-col gap-4">
            <div className="rounded-2xl border border-line bg-white p-6">
              <p className="font-serif text-4xl font-bold text-navy-900">
                ${tuition.monthlyContribution}
                <span className="ml-2 align-middle text-base font-medium text-ink-subtle">
                  per student / month
                </span>
              </p>
              <p className="mt-1 text-sm font-bold uppercase tracking-[0.12em] text-ink-subtle">
                Minimum family contribution
              </p>
              <p className="mt-2 leading-relaxed text-ink-muted">
                {tuition.monthlyContributionNote}
              </p>
            </div>

            <div className="rounded-2xl border-l-4 border-gold-400 border-y border-r border-y-line border-r-line bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-gold-700">
                {funding.label}
              </p>
              <p className="mt-2 font-serif text-2xl font-bold text-navy-900">
                {funding.amountLabel}
              </p>
              <p className="mt-2 leading-relaxed text-ink-muted">
                {funding.note}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Callout>{tuition.hardshipNote}</Callout>
          </div>

          <ButtonLink href="/tuition" variant="outline" className="mt-6">
            Full tuition &amp; funding details
            <ArrowIcon />
          </ButtonLink>
        </div>

        {/* Process */}
        <div>
          <SectionHeading eyebrow="Admissions" title="How to enroll" />
          <div className="mt-8">
            <ProcessSteps steps={admissionsSteps} />
          </div>
          <ButtonLink href="/enroll" variant="gold" className="mt-8">
            Start the application
            <ArrowIcon />
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
