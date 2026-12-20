import Image from "next/image";

type BrandLogoProps = {
  /** Rendered height in pixels. The width follows the logo's 193:46 ratio. */
  height?: number;
  className?: string;
  priority?: boolean;
};

const LOGO_WIDTH = 193;
const LOGO_HEIGHT = 46;

/** The main Cryingdo logo: the dash icon with the Cryingdo wordmark. */
export function BrandLogo({ height = 46, className, priority = false }: BrandLogoProps) {
  return (
    <Image
      className={className}
      src="/brand/logo/svg/cryingdo-logo.svg"
      alt="Cryingdo"
      width={Math.round((LOGO_WIDTH * height) / LOGO_HEIGHT)}
      height={height}
      priority={priority}
    />
  );
}
