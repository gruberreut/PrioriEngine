export function Scissors({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}_g`} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
      </defs>
      {/* Blades */}
      <g stroke={`url(#${id}_g)`} strokeWidth="2.75" strokeLinecap="round">
        <path d="M20 4.5L8.2 16.3" />
        <path d="M8.2 7.7L20 19.5" />
      </g>
      {/* Handles, darker like the house's door */}
      <g stroke="#9A3412" strokeWidth="2.5">
        <circle cx="6" cy="5.75" r="3" />
        <circle cx="6" cy="18.25" r="3" />
      </g>
    </>
  );
}
