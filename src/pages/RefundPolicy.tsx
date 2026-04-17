import { AppHeader, AppFooter } from "@/components/AppShell";

const RefundPolicy = () => (
  <div className="min-h-screen bg-background flex flex-col">
    <AppHeader />
    <main className="max-w-3xl mx-auto w-full px-6 py-12 flex-1">
      <h1 className="text-4xl font-serif font-semibold text-foreground mb-2">Refund Policy</h1>
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-10">
        Last updated: April 2026
      </p>

      <div className="space-y-6 font-sans text-foreground/80 leading-relaxed">
        <p>
          We want you to be confident in your purchase of PositionIQ Pro. We offer a{" "}
          <strong>30-day money-back guarantee</strong>.
        </p>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            How it works
          </h2>
          <p>
            If you are not satisfied with PositionIQ Pro, you may request a full refund
            within <strong>30 days</strong> of your initial purchase. After 30 days, you
            may cancel your subscription at any time and you will not be charged for the
            following billing period, but the most recent payment will not be refunded.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            How to request a refund
          </h2>
          <p>
            Refunds are processed by our payment provider,{" "}
            <strong>Paddle</strong>, who is the Merchant of Record for all PositionIQ
            transactions. To request a refund:
          </p>
          <ol className="list-decimal pl-6 space-y-1 mt-3">
            <li>
              Visit{" "}
              <a
                href="https://paddle.net"
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                paddle.net
              </a>{" "}
              and locate your order using the email address you used at checkout, or
            </li>
            <li>Contact our support team via the Service and we will assist you.</li>
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            Cancellation
          </h2>
          <p>
            You can cancel your subscription at any time from the customer portal. Once
            cancelled, your subscription will remain active until the end of your current
            billing period, after which it will not renew.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-serif font-semibold text-foreground mt-6 mb-3">
            Questions
          </h2>
          <p>
            For any questions about billing or refunds, contact our support team or reach
            Paddle directly at{" "}
            <a
              href="https://paddle.net"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              paddle.net
            </a>
            .
          </p>
        </section>
      </div>
    </main>
    <AppFooter />
  </div>
);

export default RefundPolicy;
