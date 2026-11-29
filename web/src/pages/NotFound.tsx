import { useEffect } from 'react';
import { Link } from 'react-router';
import { SwitchMark } from '../components/marks';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Not found · Interface Wars';
  }, []);
  return (
    <div className="not-found container page-pad">
      <p className="not-found__code">404</p>
      <h1>This flag is off.</h1>
      <p>The page you asked for is not served in any environment.</p>
      <div className="not-found__toggle" aria-hidden="true">
        <SwitchMark on={false} />
        <span className="mono">page_exists = false</span>
      </div>
      <Link className="btn btn--ink" to="/">
        Back to the results
      </Link>
    </div>
  );
}
