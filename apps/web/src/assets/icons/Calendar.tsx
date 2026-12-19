export function Calendar({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}_g`} x1="12" y1="4" x2="12" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
      </defs>
      <rect x="3" y="4" width="18" height="17" rx="3" fill={`url(#${id}_g)`} />
      {/* Header, darker like the house's door */}
      <path d="M3 9V7C3 5.3 4.3 4 6 4H18C19.7 4 21 5.3 21 7V9Z" fill="#9D174D" />
      {/* Binding rings */}
      <path d="M8 2.5V6" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 2.5V6" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
      {/* Days */}
      <g fill="white">
        <rect x="6" y="11.5" width="3" height="2.5" rx="0.75" />
        <rect x="10.5" y="11.5" width="3" height="2.5" rx="0.75" />
        <rect x="15" y="11.5" width="3" height="2.5" rx="0.75" />
        <rect x="6" y="16" width="3" height="2.5" rx="0.75" />
        <rect x="10.5" y="16" width="3" height="2.5" rx="0.75" />
      </g>
    </>
  );
}
