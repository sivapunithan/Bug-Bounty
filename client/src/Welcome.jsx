import { Bug } from 'lucide-react';
import hosts from './assets/hosts.webp';

// The front screen: title and the two hosts, on phones and on the projector.
export default function Welcome() {
  return (
    <div className="welcome">
      <p>We proudly present</p>
      <h1>
        <span className="mark">
          <Bug size="0.7em" aria-hidden="true" />
        </span>
        Bug Battle
      </h1>
      <img src={hosts} alt="Cartoon of the two hosts with open arms" width="527" height="600" />
    </div>
  );
}
