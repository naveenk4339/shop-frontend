// The message shown when a page's data fails to load, with a way to try again.
export default function LoadError({ message, onRetry }) {
  return (
    <div className="alert alert-error load-error" role="alert">
      <span>{message}</span>
      <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
