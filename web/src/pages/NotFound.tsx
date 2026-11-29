import { useEffect } from 'react';
import { Link } from 'react-router';
import { PixelToggle } from '../components/pixel';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Not found · Interface Wars';
  }, []);
  return (
    <div className="not-found container page-pad">
      <p className="pixel not-found__code">404</p>
      <h1>This flag is off.</h1>
      <p>The page you asked for is not served in any environment.</p>
      <div className="not-found__toggle" aria-hidden="true">
        <PixelToggle on={false} label="page_exists" onChange={() => {}} />
      </div>
      <Link className="btn btn--primary" to="/">
        Back to the war
      </Link>
    </div>
  );
}
