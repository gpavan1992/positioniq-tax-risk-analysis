import { AppHeader, AppFooter } from "@/components/AppShell";
import { Link } from "react-router-dom";
import { useSeo } from "@/hooks/useSeo";

const Terms = () => {
  useSeo({
    title: "Terms & Conditions — PositionIQ",
    description: "The terms governing your use of PositionIQ.",
  });
  return (
  <div className="min-h-screen bg-background flex flex-col">
    <AppHeader />
    <main className="max-w-3xl mx-auto w-full px-6 py-12 flex-1">
      <h1 className="text-4xl font-serif font-semibold text-foreground mb-2">Terms & Conditions</h1>
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-10">
        Last updated: April 2026
      </p>

      <div className="prose prose-sm max-w-none font-sans text-foreground/80 space-y-6 leading-relaxed">
        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">1. Who we are</h2>
          <p>
            PositionIQ ("we", "us", "our") is operated by{" "}
            <strong>PositionIQ Technologies Private Limited</strong>. By using PositionIQ
            (the "Service"), you ("you", "user") agree to these Terms & Conditions.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">2. The Service</h2>
          <p>
            PositionIQ is a research and analysis tool for tax professionals. It produces
            adversarial analyses of tax positions, including arguments for and against, projected
            outcomes, and recommended next steps. The Service is an analysis aid only. It does
            not constitute legal, tax, accounting, or investment advice, and no
            advisor-client relationship is formed.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">3. Acceptance</h2>
          <p>
            By creating an account or continuing to use the Service, you confirm you accept
            these Terms. If you are using the Service on behalf of an organisation, you
            confirm you have authority to bind that organisation. You must be of legal age
            in your jurisdiction.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">4. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>use the Service for unlawful purposes or in violation of any applicable laws;</li>
            <li>submit content you do not have the rights to submit, or that infringes third-party intellectual property;</li>
            <li>attempt to bypass usage limits, rate limits, or paid-tier gating;</li>
            <li>probe, scan, scrape, reverse-engineer, or interfere with the security or integrity of the Service;</li>
            <li>upload malware or otherwise harm other users or our infrastructure;</li>
            <li>use the Service to generate spam, fraud, or harassing content.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">5. AI outputs and accuracy</h2>
          <p>
            PositionIQ uses large language models to generate analyses. Outputs may contain
            errors, omissions, or out-of-date references to law and case authority. You are
            responsible for independently verifying any output before relying on it, and for
            applying qualified human professional judgment. Outputs are not a substitute for
            advice from qualified tax counsel.
          </p>
          <p>
            You are responsible for the prompts and source documents you submit, for
            ensuring you have the right to submit them, and for how you use any outputs.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">6. Account credentials</h2>
          <p>
            You must keep your account credentials confidential and are responsible for all
            activity under your account. Notify us immediately if you suspect unauthorised use.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">7. Intellectual property</h2>
          <p>
            We retain all right, title, and interest in the Service, including all software,
            documentation, branding, and underlying technology. You retain ownership of the
            content you submit. You grant us a limited, non-exclusive licence to host and
            process that content solely to provide the Service to you.
          </p>
          <p>
            Subject to your compliance with these Terms, we grant you a limited,
            non-exclusive, non-transferable right to use the Service within the plan you
            have selected.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">8. Payment, subscriptions and billing</h2>
          <p>
            Our order process is conducted by our online reseller{" "}
            <strong>Paddle.com</strong>. Paddle.com is the Merchant of Record for all our
            orders. Paddle provides all customer service inquiries and handles returns.
          </p>
          <p>
            For payment, billing, taxes, cancellation, and refund mechanics, please refer
            to{" "}
            <a
              href="https://www.paddle.com/legal/checkout-buyer-terms"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Paddle's Buyer Terms
            </a>
            . Subscriptions renew automatically until cancelled. You can cancel at any time
            via the customer portal; cancellation takes effect at the end of the current
            billing period.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">9. Service availability</h2>
          <p>
            We do not guarantee uninterrupted or error-free operation. We may modify,
            suspend, or discontinue features at any time. We aim to communicate material
            changes in advance where reasonable.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">10. Suspension and termination</h2>
          <p>
            We may suspend or terminate your access for material breach of these Terms,
            non-payment, suspected fraud or security risk, or repeated violations of our
            policies. On termination, your right to use the Service ends immediately. You
            may export your saved analyses prior to cancelling.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">11. Disclaimers</h2>
          <p>
            The Service is provided "as is" and "as available". To the fullest extent
            permitted by law, we disclaim all implied warranties, including merchantability
            and fitness for a particular purpose. The Service is not a substitute for
            professional tax, legal, accounting, or investment advice.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">12. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, our aggregate liability for any claim
            arising out of or relating to the Service is capped at the fees you paid us in
            the 12 months preceding the claim. We are not liable for indirect, consequential,
            incidental, special, or punitive damages, including loss of profits, revenue,
            data, or goodwill. Nothing in these Terms excludes liability for fraud, death,
            or personal injury caused by negligence, where such exclusion is prohibited by law.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">13. Indemnity</h2>
          <p>
            You agree to indemnify and hold us harmless from any claims arising from
            content you submit, your use of outputs, your unlawful use of the Service, or
            your breach of these Terms.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">14. Governing law</h2>
          <p>
            These Terms are governed by the laws of India. Disputes will be subject to the
            exclusive jurisdiction of the courts located there, except where mandatory
            consumer protection law provides otherwise.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">15. Changes</h2>
          <p>
            We may update these Terms from time to time. Material changes will be communicated
            via the Service or by email. Continued use after changes take effect constitutes
            acceptance.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-8 mb-3">16. Contact</h2>
          <p>
            Questions about these Terms? Contact us via the Service. See also our{" "}
            <Link to="/refund-policy" className="text-primary hover:underline">
              Refund Policy
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-primary hover:underline">
              Privacy Notice
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
    <AppFooter />
  </div>
  );
};

export default Terms;
