import { ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { MediaScope, mediaService } from '@/services/media'
import { useDialog } from '@/utils/dialog/DialogContext'

import { ServerImagePicker } from './ServerImagePicker'

interface ImageUploadButtonProps {
	scope: MediaScope
	onUploaded: (url: string) => void
	disabled?: boolean
}

export function ImageUploadButton({ scope, onUploaded, disabled }: ImageUploadButtonProps) {
	const { t } = useTranslation()
	const { toast } = useDialog()
	const inputRef = useRef<HTMLInputElement>(null)
	const [uploading, setUploading] = useState(false)
	const [browsing, setBrowsing] = useState(false)

	const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return
		setUploading(true)
		try {
			onUploaded(await mediaService.upload(file, scope))
			toast.success(t('media.uploaded'))
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('media.uploadError'))
		} finally {
			setUploading(false)
		}
	}

	return (
		<>
			<input
				ref={inputRef}
				type='file'
				accept='image/jpeg,image/png,image/webp,image/gif,image/avif'
				onChange={handleFile}
				hidden
			/>
			<span className='image-upload-actions'>
				<button
					type='button'
					className='btn btn-outline btn-sm'
					disabled={disabled || uploading}
					onClick={() => inputRef.current?.click()}>
					{uploading ? t('media.uploading') : t('media.upload')}
				</button>
				<button
					type='button'
					className='btn btn-outline btn-sm'
					disabled={disabled}
					onClick={() => setBrowsing(true)}>
					{t('media.fromServer')}
				</button>
			</span>
			{browsing && <ServerImagePicker onChoose={onUploaded} onClose={() => setBrowsing(false)} />}
		</>
	)
}
