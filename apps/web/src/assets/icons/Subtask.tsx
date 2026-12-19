export function Subtask({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}_g`} x1="9" y1="10" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0E7490" />
        </linearGradient>
      </defs>
      {/* Parent task, with a branch down to the subtask */}
      <path d="M5.5 7V14C5.5 15.4 6.6 16.5 8 16.5H11" stroke="#0891B2" strokeWidth="2" strokeLinecap="round" />
      <rect x="2" y="2" width="14" height="6" rx="2" fill="#0891B2" />
      {/* Subtask */}
      <rect x="10" y="10.5" width="12" height="12" rx="3" fill={`url(#${id}_g)`} />
      <path d="M16 13.5V19.5M13 16.5H19" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}
