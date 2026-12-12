import egramLogo from "@/assets/egram-logo.png";

export function BrandMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <img
      src={egramLogo}
      alt=""
      aria-hidden="true"
      className={`object-contain shrink-0 select-none ${className}`}
      decoding="async"
    />
  );
}
