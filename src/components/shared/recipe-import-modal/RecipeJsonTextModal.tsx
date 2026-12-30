import './RecipeJsonTextModal.scss'

import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/shared/modal/Modal'

interface RecipeJsonTextModalProps {
	isOpen: boolean
	value: string
	error: string
	onChange: (value: string) => void
	onClose: () => void
	onSubmit: () => void
	title?: string
	placeholder?: string
	actionLabel?: string
}

export function RecipeJsonTextModal({
	isOpen,
	value,
	error,
	onChange,
	onClose,
	onSubmit,
	title,
	placeholder,
	actionLabel,
}: RecipeJsonTextModalProps) {
	const { t } = useTranslation()

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title={title ?? t('recipes.importJsonTextTitle')}
			closeLabel={t('close')}
			contentClassName='json-text-modal'>
			<div className='json-text-modal__content'>
				<label className='sr-only' htmlFor='recipe-json-paste-box'>
					{title ?? t('recipes.importJsonTextTitle')}
				</label>
				<textarea
					id='recipe-json-paste-box'
					className='form-input'
					value={value}
					onChange={(e) => onChange(e.target.value)}
					placeholder={placeholder ?? t('recipes.importJsonTextPlaceholder')}
					rows={18}
				/>
				{error && (
					<div className='field-error' role='alert'>
						{error}
					</div>
				)}
				<div className='json-text-modal__actions'>
					<button type='button' className='btn btn-primary' onClick={onSubmit}>
						{actionLabel ?? t('recipes.importJsonTextAction')}
					</button>
					<button type='button' className='btn btn-outline' onClick={onClose}>
						{t('cancel')}
					</button>
				</div>
			</div>
		</Modal>
	)
}
