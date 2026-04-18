import { AppHeader, AppFooter } from "@/components/AppShell";
import { useSeo } from "@/hooks/useSeo";

const Privacy = () => {
  useSeo({
    title: "Privacy Notice — PositionIQ",
    description: "How PositionIQ collects, processes, and protects your data.",
  });
  return (
  <div className="min-h-screen bg-background flex flex-col">
    <AppHeader />
    <main className="max-w-3xl mx-auto w-full px-6 py-12 flex-1">
      <h1 className="text-4xl font-serif font-semibold text-foreground mb-2">Privacy Notice</h1>
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-10">
        Last updated: April 2026
      </p>

      <div className="space-y-6 font-sans text-foreground/80 leading-relaxed">
        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            1. Who we are
          </h2>
          <p>
            <strong>PositionIQ Technologies Private Limited</strong> ("we", "us", "our")
            operates the PositionIQ service. We act as the data controller for personal
            data processed in connection with the Service.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            2. Personal data we collect
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li><strong>Account data</strong> — name, email address, hashed password.</li>
            <li>
              <strong>Submitted content</strong> — tax positions, supporting documents,
              additional context, and saved analyses you create.
            </li>
            <li>
              <strong>Usage data</strong> — analyses run, timestamps, plan tier, monthly
              counts.
            </li>
            <li>
              <strong>Support communications</strong> — messages you send to our team.
            </li>
            <li>
              <strong>Technical data</strong> — IP address, browser, device identifiers,
              and basic telemetry needed to operate and secure the Service.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            3. How we use it
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To create your account and provide the Service (legal basis: contract).</li>
            <li>To generate, store, and display your analyses (legal basis: contract).</li>
            <li>
              To prevent fraud, abuse, and security incidents (legal basis: legitimate
              interests).
            </li>
            <li>
              To improve product quality, debug issues, and analyse usage in aggregate
              (legal basis: legitimate interests).
            </li>
            <li>To respond to support requests (legal basis: contract / legitimate interests).</li>
            <li>To meet legal, tax and regulatory obligations (legal basis: legal obligation).</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            4. Who we share data with
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Service providers and subprocessors</strong> — cloud hosting,
              database, authentication, AI inference providers, analytics, support
              tooling, and email delivery, contracted to process data only on our
              instructions.
            </li>
            <li>
              <strong>Paddle.com</strong> — our Merchant of Record. Paddle handles
              checkout, billing, payment processing, tax calculation and remittance,
              invoicing, and refund handling for all paid plans.
            </li>
            <li>
              <strong>Professional advisers</strong> — legal, accounting, and audit
              advisers, where reasonably necessary.
            </li>
            <li>
              <strong>Authorities</strong> — where required by law, court order, or to
              protect rights, safety or property.
            </li>
          </ul>
          <p>We do not sell your personal data.</p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            5. International transfers
          </h2>
          <p>
            Your data may be processed in jurisdictions outside the country where you
            reside, including the United States and the European Union, depending on
            where our service providers operate. Where data leaves the UK or EEA, we rely
            on appropriate safeguards such as Standard Contractual Clauses or adequacy
            decisions.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            6. Data retention
          </h2>
          <p>
            We retain your account and submitted content for as long as your account is
            active. If you delete an analysis, it is removed from our active systems.
            If you close your account, we will delete or anonymise your personal data
            within a reasonable period unless we are required to retain it for legal,
            tax, or fraud-prevention purposes.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            7. Your rights
          </h2>
          <p>
            Depending on your jurisdiction, you may have the right to access, rectify,
            erase, restrict, or port your personal data, to object to certain processing,
            or to withdraw consent at any time. UK and EEA users additionally have the
            right to lodge a complaint with their supervisory authority. We aim to
            respond to verifiable rights requests within one month.
          </p>
          <p>To exercise any of these rights, contact us via the Service.</p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            8. Security
          </h2>
          <p>
            We apply appropriate technical and organisational measures to protect your
            data, including encryption in transit, access controls, audit logging, and
            principle-of-least-privilege for our staff.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            9. Cookies
          </h2>
          <p>
            We use only essential cookies and equivalent local-storage tokens needed to
            keep you signed in and to remember session state. We do not use advertising
            cookies. If we add analytics or marketing cookies in the future, we will ask
            for your consent first where required.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            10. Changes
          </h2>
          <p>
            We may update this Privacy Notice from time to time. Material changes will
            be communicated via the Service or by email.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            11. Contact
          </h2>
          <p>
            For privacy questions or to exercise your rights, contact us via the
            Service. The data controller is{" "}
            <strong>PositionIQ Technologies Private Limited</strong>.
          </p>
        </section>
      </div>
    </main>
    <AppFooter />
  </div>
  );
};

export default Privacy;
