import type { Metadata } from "next";
import Link from "next/link";
import { school, tuition, funding, homeschoolAtHome } from "@/lib/site";
import { PageHeader, Prose } from "@/app/components/ui/PageHeader";
import { Section, SectionHeading } from "@/app/components/ui/Section";
import { DataTable } from "@/app/components/ui/Table";
import { Callout } from "@/app/components/ui/Callout";
import { ButtonLink, ExternalButtonLink } from "@/app/components/ui/Button";
import { CTABand } from "@/app/components/ui/CTABand";

/** Source: accreditation package Document 4 §4.3 — Tuition & Fees. */
export const metadata: Metadata = {
  title: "Tuition & Funding",
  description: `${funding.minimumLabel} family contribution. ${funding.short}`,
};

export default function TuitionPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tuition &amp; Funding"
        title="What enrollment costs"
        lead="A minimum family contribution of $200 per student per month, the same in every state. We promise no outside funding."
      />

      {/* Headline numbers */}
      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-white p-8">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-subtle">
              Minimum monthly family contribution
            </p>
            <p className="mt-3 font-serif text-5xl font-bold text-navy-900">
              ${tuition.monthlyContribution}
              <span className="ml-2 align-middle text-base font-medium text-ink-subtle">
                per student / month
              </span>
            </p>
            <p className="mt-4 leading-relaxed text-ink-muted">
              {tuition.monthlyContributionNote}
            </p>
          </div>

          <div className="rounded-2xl border border-line border-l-4 border-l-gold-400 bg-white p-8">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-gold-700">
              {funding.label}
            </p>
            {/* No dollar figure, for any state — see the PROMISE NOTHING rule on
                `funding` in lib/site.ts. */}
            <p className="mt-3 font-serif text-4xl font-bold text-navy-900">
              {funding.amountLabel}
            </p>
            <p className="mt-4 leading-relaxed text-ink-muted">{funding.note}</p>
          </div>
        </div>

        <div className="mt-8">
          <DataTable
            caption="Complete tuition and fee schedule"
            headers={["Fee type", "Amount", "Notes"]}
            rowHeaders
            rows={[
              [
                "Minimum monthly family contribution",
                tuition.monthlyContributionLabel,
                tuition.monthlyContributionNote,
              ],
              [funding.label, funding.amountLabel, funding.note],
              [
                "Financial hardship consideration",
                "Available on request",
                "Contact the Head of School to discuss individually. We would rather have a conversation than lose a student over money.",
              ],
            ]}
          />
        </div>
      </Section>

      {/* Homeschool+ cross-link.

          ⚠️  DELIBERATELY ITS OWN SUBORDINATE SECTION, NOT A THIRD CARD IN THE HEADLINE
          GRID ABOVE. Making that grid `lg:grid-cols-3` would shrink the $200 and ESA
          display numbers and visually equate a $19.95 support SERVICE with accredited-school
          tuition governed by Document 4 §4.3. The placement is the message: a family
          reading about enrollment costs must learn the cheaper option exists, without the
          page implying the two are the same kind of thing. */}
      <Section tone="muted">
        <div className="max-w-3xl">
          <Callout title="Not ready to enroll yet?">
            <p>
              {homeschoolAtHome.summary} {homeschoolAtHome.monthlyFeeLabel}.
            </p>
            <p className="mt-3">{homeschoolAtHome.esaNote}</p>
            <p className="mt-4">
              <ButtonLink href="/homeschool" variant="outline" size="sm">
                See {homeschoolAtHome.name}
              </ButtonLink>
            </p>
          </Callout>
        </div>
      </Section>

      {/* State funding — stated as what we do NOT promise (owner's rule, 2026-12-24). */}
      <Section tone="muted">
        <SectionHeading
          eyebrow="State funding"
          title="What we do not promise"
          lead={funding.note}
        />

        <div className="mt-8 max-w-3xl">
          <Prose>
            <ul>
              <li>
                State programs are run by each state, with their own rules. Any
                application is made <strong>by the family, directly to the
                state</strong> &mdash; the school cannot apply on your behalf.
              </li>
              <li>
                Whether you look into a program or not, the monthly family
                contribution is what enrollment costs.
              </li>
              <li>
                Our accreditation submission is{" "}
                <Link href="/accreditation">published openly</Link>, so you can
                see exactly where the school stands.
              </li>
            </ul>
          </Prose>
        </div>
      </Section>

      {/* Hardship */}
      <Section>
        <div className="max-w-3xl">
          <SectionHeading
            eyebrow="Financial hardship"
            title="If the contribution is a barrier, say so"
            lead={tuition.hardshipNote}
          />
          <Prose className="mt-6">
            <p>
              This is a 501(c)(3) nonprofit, not a business optimizing tuition
              revenue. If the monthly contribution is what stands between your
              student and this school, tell us during the intake meeting or before
              it. There is a conversation to be had, and it is a private one.
            </p>
          </Prose>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <ExternalButtonLink
              href={`mailto:${school.email}?subject=Financial%20hardship%20consideration`}
              variant="primary"
            >
              Email the Head of School
            </ExternalButtonLink>
            <ExternalButtonLink href={school.phoneHref} variant="outline">
              {school.phone}
            </ExternalButtonLink>
          </div>
        </div>
      </Section>

      <CTABand
        title="Ready to start?"
        lead="Your enrollment application asks how the contribution will be paid — you can indicate your intention as you go."
      />
    </>
  );
}
