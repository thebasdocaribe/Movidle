import { useCallback, useEffect, useState } from 'react'
import {
  dismissHowto,
  resolveHowtoKey,
  shouldShowHowto,
  type ModeHowtoKey,
} from '../lib/modeHowto'

type UseModeHowtoOpts = {
  /** Se false, não abre sozinho no mount (só via show()). */
  auto?: boolean
}

export function useModeHowto(
  screenOrMode: Parameters<typeof resolveHowtoKey>[0],
  opts: UseModeHowtoOpts = {},
) {
  const auto = opts.auto !== false
  const mode = resolveHowtoKey(screenOrMode)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!auto) return
    if (shouldShowHowto(mode)) setOpen(true)
    else setOpen(false)
  }, [mode, auto])

  const show = useCallback(() => setOpen(true), [])
  const close = useCallback(() => setOpen(false), [])
  const dismissForever = useCallback(() => {
    dismissHowto(mode)
    setOpen(false)
  }, [mode])

  return {
    mode: mode as ModeHowtoKey,
    open,
    show,
    close,
    dismissForever,
  }
}
