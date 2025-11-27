import React from 'react';

export function TopMarquee() {
  const items = Array.from({ length: 8 }).map((_, i) => (
    <span key={i} className="marquee-item">
      ⚙️ Ethereum Request for Comments by HeimLabs
    </span>
  ));

  return (
    <div className="marquee">
      <div className="marquee-track">{items}</div>
    </div>
  );
}
