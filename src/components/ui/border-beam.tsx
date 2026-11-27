// Magic UI — BorderBeam: a light travelling around the border of its parent.
// The parent needs `position: relative`; `radius` must match its border radius.
export default function BorderBeam({
  duration = 9,
  radius = 22,
}: {
  duration?: number;
  radius?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="fx-border-beam"
      style={
        {
          "--beam-duration": `${duration}s`,
          "--beam-radius": `${radius}px`,
        } as React.CSSProperties
      }
    />
  );
}
