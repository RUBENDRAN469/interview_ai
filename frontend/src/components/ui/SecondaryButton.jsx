import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const BASE_CLASSES =
  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#F4F6FF]/14 bg-[#1B2540]/80 px-5 py-2.5 text-sm font-medium text-[#F4F6FF] transition-all duration-150 hover:border-[#32C5F4]/45 hover:bg-[#1B2540] disabled:cursor-not-allowed disabled:opacity-55'

export function SecondaryButton({
  children,
  to,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  ariaLabel,
  ...props
}) {
  if (to) {
    return (
      <motion.div
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        className="inline-flex"
      >
        <Link
          to={to}
          aria-label={ariaLabel}
          className={`${BASE_CLASSES} ${className}`}
          {...props}
        >
          {children}
        </Link>
      </motion.div>
    )
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      whileHover={disabled ? undefined : { scale: 1.015 }}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      className={`${BASE_CLASSES} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}
