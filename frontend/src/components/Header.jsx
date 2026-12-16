export default function Header({ health, onRefresh }) {
  const label = health === 'online' ? 'API connected' :
    health === 'checking' ? 'Checking API…' : 'API offline';
  return (
    <header className="header">
      <div className="brand"><span className="brand-mark" aria-hidden="true">T</span>
        <span>Ticket classifier</span>
      </div>
      <div className="connection">
        <span className={'status ' + health} role="status"><i aria-hidden="true" />{label}</span>
        <button className="refresh" type="button" onClick={onRefresh}
          disabled={health === 'checking'}>Check again</button>
      </div>
    </header>
  );
}
