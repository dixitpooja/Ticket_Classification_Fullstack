export default function TicketForm({ subject, description, onSubject, onDescription,
  onSubmit, onReset, onExample, busy }) {
  return (
    <section className="panel" aria-labelledby="ticket-heading">
      <div className="panel-heading">
        <h2 id="ticket-heading">Ticket details</h2>
        <button type="button" className="text-button" onClick={onExample} disabled={busy}>Use example</button>
      </div>
      <form onSubmit={onSubmit}>
        <label htmlFor="subject">Subject <span className="muted">(optional)</span></label>
        <input id="subject" value={subject} onChange={e => onSubject(e.target.value)}
          maxLength={250} placeholder="e.g. VPN connection issue" disabled={busy} />
        <label htmlFor="description">Description <span className="required">*</span></label>
        <textarea id="description" value={description} onChange={e => onDescription(e.target.value)}
          maxLength={5000} required rows={7} disabled={busy}
          placeholder="Describe the problem you are experiencing…" />
        <div className="character-count">{description.length.toLocaleString()} / 5,000</div>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy || !description.trim()}>
            {busy ? 'Classifying…' : 'Classify ticket'}
          </button>
          <button type="button" className="secondary" onClick={onReset} disabled={busy}>Clear</button>
        </div>
      </form>
    </section>
  );
}
