import './ConfirmDialog.scss'

import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { InfoIcon, WarningIcon } from '@/components/shared/icons'

export interface ConfirmDialogProps {
	isOpen: boolean
	title: string
	message: string
	confirmText?: string
	cancelText?: string
	type?: 'danger' | 'warning' | 'info'
	onConfirm: () => void
	onCancel: () => void
}

export function ConfirmDialog({
	isOpen,
	title,
	message,
	confirmText,
	cancelText,
	type = 'danger',
	onConfirm,
	onCancel,
}: ConfirmDialogProps) {
	const { t } = useTranslation()
	const titleId = useId()
	const messageId = useId()
	const dialogRef = useRef<HTMLDivElement>(null)
	const previousFocusRef = useRef<HTMLElement | null>(null)
	const resolvedConfirmText = confirmText ?? t('confirm')
	const resolvedCancelText = cancelText ?? t('cancel')
	useEffect(() => {
		if (isOpen) {
			previousFocusRef.current = document.activeElement as HTMLElement | null
			document.body.style.overflow = 'hidden'
			requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>('button')?.focus())
		} else {
			document.body.style.overflow = ''
		}
		return () => {
			document.body.style.overflow = ''
			previousFocusRef.current?.focus()
		}
	}, [isOpen])

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!isOpen) return
			if (e.key === 'Escape') onCancel()
			if (e.key === 'Tab') {
				const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
				if (buttons.length === 0) return
				const first = buttons[0]
				const last = buttons[buttons.length - 1]
				if (e.shiftKey && document.activeElement === first) {
					e.preventDefault()
					last.focus()
				} else if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault()
					first.focus()
				}
			}
		}
		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [isOpen, onConfirm, onCancel])

	if (!isOpen) return null

	const getIcon = () => {
		switch (type) {
			case 'danger':
				return <WarningIcon size={28} aria-hidden='true' />
			case 'warning':
				return <WarningIcon size={28} aria-hidden='true' />
			case 'info':
				return <InfoIcon size={28} aria-hidden='true' />
		}
	}

	return (
		<div className='confirm-dialog-overlay' onClick={onCancel}>
			<div
				ref={dialogRef}
				className='confirm-dialog'
				role='alertdialog'
				aria-modal='true'
				aria-labelledby={titleId}
				aria-describedby={messageId}
				onClick={(e) => e.stopPropagation()}>
				<div className={`confirm-dialog-icon ${type}`}>{getIcon()}</div>
				<h3 id={titleId} className='confirm-dialog-title'>
					{title}
				</h3>
				<p id={messageId} className='confirm-dialog-message'>
					{message}
				</p>
				<div className='confirm-dialog-actions'>
					<button type='button' className='btn btn-outline' onClick={onCancel}>
						{resolvedCancelText}
					</button>
					<button
						type='button'
						className={`btn btn-${type === 'danger' ? 'danger' : 'primary'}`}
						onClick={onConfirm}>
						{resolvedConfirmText}
					</button>
				</div>
			</div>
		</div>
	)
}
