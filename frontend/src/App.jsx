import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import TicketForm from './components/TicketForm.jsx';
import PredictionResult from './components/PredictionResult.jsx';
import { checkHealth, classifyTicket } from './services/ticketApi.js';

export default function App() {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState('checking');

  async function refreshHealth() {
    setHealth('checking');
    try {
      await checkHealth();
      setHealth('online');
    } catch {
      setHealth('offline');
    }
  }

  useEffect(() => { refreshHealth(); }, []);

  function clearResult() {
    setResult(null);
    setError('');
  }

  function reset() {
    setSubject('');
    setDescription('');
    clearResult();
  }

  function loadExample() {
    setSubject('VPN problem');
    setDescription('Unable to connect to the company VPN.');
    clearResult();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    clearResult();
    const cleanDescription = description.trim();
    if (!cleanDescription) {
      setError('Enter a ticket description.');
      return;
    }
    setBusy(true);
    try {
      const prediction = await classifyTicket(subject.trim(), cleanDescription);
      setResult(prediction);
      setHealth('online');
    } catch (err) {
      setError(err.message);
      await refreshHealth();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header health={health} onRefresh={refreshHealth} />
      <main className="workspace">
        <div className="intro">
          <h1>Classify a support ticket</h1>
          <p>Submit a ticket to the fastText model to identify its support category.</p>
        </div>
        <div className="layout">
          <TicketForm subject={subject} description={description}
            onSubject={value => { setSubject(value); clearResult(); }}
            onDescription={value => { setDescription(value); clearResult(); }}
            onReset={reset} onExample={loadExample} onSubmit={submit} busy={busy} />
          <PredictionResult result={result} error={error} busy={busy} />
        </div>
        <footer>Local demonstration · Ticket classification only · No ticket storage or routing</footer>
      </main>
    </>
  );
}
