import * as React from "react";

/**
 * "Become a sponsor" section. The form posts to /api/sponsor (functions/api/sponsor.js),
 * which saves the request. Tiers come from event-data.json under "sponsorship".
 */
export default function SponsorForm({ sponsorship, prospectusUrl, contactUrl }) {
  const [status, setStatus] = React.useState("idle");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const res = await fetch("/api/sponsor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      if (!res.ok) {
        throw new Error(String(res.status));
      }
      form.reset();
      setStatus("sent");
    } catch {
      // What was typed stays in the form, so it can be sent again.
      setStatus("failed");
    }
  };

  return (
    <section className="kcd-section kcd-section-sponsor" id="sponsor">
      <div className="kcd-container kcd-updates-grid">
        <div className="kcd-updates-copy">
          <p className="kcd-eyebrow">Sponsors</p>
          <h2 className="kcd-title">{sponsorship.title}</h2>
          <p className="kcd-lead">{sponsorship.text}</p>
          {prospectusUrl && (
            <p>
              <a href={prospectusUrl} className="kcd-button kcd-button-ghost" target="_blank" rel="noopener noreferrer">
                View the prospectus
                <span className="kcd-sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          )}
        </div>
        <form className="kcd-updates-card kcd-form" onSubmit={handleSubmit}>
          <div className="kcd-form-field">
            <label htmlFor="sp-name">Your name</label>
            <input id="sp-name" name="name" type="text" required maxLength={200} autoComplete="name" />
          </div>
          <div className="kcd-form-field">
            <label htmlFor="sp-company">Company</label>
            <input id="sp-company" name="company" type="text" required maxLength={200} autoComplete="organization" />
          </div>
          <div className="kcd-form-field kcd-form-wide">
            <label htmlFor="sp-email">Work email</label>
            <input id="sp-email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="kcd-form-field kcd-form-wide">
            <label htmlFor="sp-tier">Interested in</label>
            <select id="sp-tier" name="tier" defaultValue="Not sure yet">
              <option>Not sure yet</option>
              {sponsorship.tiers.map((tier) => (
                <option key={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div className="kcd-form-field kcd-form-wide">
            <label htmlFor="sp-message">
              Anything else? <span className="kcd-form-optional">(optional)</span>
            </label>
            <textarea id="sp-message" name="message" rows={3} maxLength={1800} />
          </div>
          {/* Honeypot: people never see it, bots fill it in */}
          <div hidden>
            <label htmlFor="sp-website">Website</label>
            <input id="sp-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button type="submit" className="kcd-button kcd-button-primary kcd-form-wide" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send request"}
          </button>
          <p className="kcd-form-status kcd-form-wide" role="status">
            {status === "sent" && "Thank you! We have your request and will get back to you soon."}
            {status === "failed" && (
              <>
                Sorry, we could not send your request. Please try again in a moment
                {contactUrl && (
                  <>
                    {" "}or <a href={contactUrl} target="_blank" rel="noopener noreferrer">message us on LinkedIn</a>
                  </>
                )}
                .
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
