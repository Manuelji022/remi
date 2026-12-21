import { useContext } from 'react'
import { Button } from './Button'
import { DismissContext } from './useModalDialog'
import type { ButtonProps } from './Button'

type DistributiveOmit<T, TKey extends PropertyKey> = T extends unknown
  ? Omit<T, TKey>
  : never

/** A button that does a surface's own dismissal: the Cancel or Close that
 *  does exactly what `onDismiss` does. It plays the exit animation like Escape
 *  and the scrim, then asks `onDismiss`. A button that does anything else
 *  (Delete, Replace, Save) stays a plain `Button`. */
export type DismissButtonProps = DistributiveOmit<
  Extract<ButtonProps, { to?: undefined }>,
  'onClick' | 'to'
>

export function DismissButton(props: DismissButtonProps) {
  const requestDismiss = useContext(DismissContext)
  if (!requestDismiss) {
    throw new Error(
      'DismissButton needs a <Dialog>, <Sheet> or <Drawer> above it.',
    )
  }
  return <Button {...(props as ButtonProps)} onClick={requestDismiss} />
}
