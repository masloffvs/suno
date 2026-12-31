export function Mark() {
  return (
    <svg viewBox="-20 -20 40 40" width="23" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 22.5})`}
          d="M0 -9 L3 -18"
          stroke="currentColor"
          strokeWidth="2.6"
        />
      ))}
    </svg>
  );
}
