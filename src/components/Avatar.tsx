import { getInitials } from '../utils/format.ts'

interface AvatarProps {
  name: string
  url?: string
  /** Size and text size */
  className: string
}

/** A member's photo, or their initials. The name is always shown next to it. */
export function Avatar({ name, url, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-canvas font-display font-bold text-gorilla-plum ${className}`}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </span>
  )
}
