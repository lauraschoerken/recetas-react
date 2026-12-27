import { FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/shared/modal/Modal'
import { adminService, AdminUser } from '@/services/admin'
import { authService } from '@/services/auth'
import { useDialog } from '@/utils/dialog/DialogContext'

interface UserAccessModalProps {
	user: AdminUser
	onClose: () => void
	onSaved: (user: AdminUser) => void
}

export function UserAccessModal({ user, onClose, onSaved }: UserAccessModalProps) {
	const { t } = useTranslation()
	const { toast } = useDialog()
	const [username, setUsername] = useState(user.username ?? '')
	const [password, setPassword] = useState('')
	const [saving, setSaving] = useState(false)
	// La propia se cambia desde el perfil, que pide la actual.
	const isSelf = authService.getUser()?.id === user.id
	const usernameChanged = username.trim() !== (user.username ?? '')

	const save = async (event: FormEvent) => {
		event.preventDefault()
		setSaving(true)
		try {
			const updated = await adminService.setAccess(user.id, {
				...(usernameChanged && { username: username.trim() }),
				...(password && { password }),
			})
			toast.success(t('admin.accessSaved'))
			onSaved({ ...user, username: updated.username })
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('admin.accessError'))
			setSaving(false)
		}
	}

	return (
		<Modal isOpen onClose={onClose} title={t('admin.accessTitle', { name: user.name })}>
			<form className='macros-form' onSubmit={save} autoComplete='off'>
				<div className='form-group'>
					<label className='form-label' htmlFor='access-username'>
						{t('auth.username')}
					</label>
					<input
						id='access-username'
						type='text'
						className='form-input'
						value={username}
						maxLength={40}
						onChange={(event) => setUsername(event.target.value)}
						autoComplete='off'
						autoCapitalize='none'
					/>
				</div>
				{isSelf ? (
					<p>{t('admin.ownPasswordHint')}</p>
				) : (
					<div className='form-group'>
						<label className='form-label' htmlFor='access-password'>
							{t('admin.newPassword')}
						</label>
						<input
							id='access-password'
							type='password'
							className='form-input'
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							autoComplete='new-password'
						/>
						<small className='form-hint'>{t('admin.newPasswordHint')}</small>
					</div>
				)}
				<div className='macros-actions'>
					<button
						type='submit'
						className='btn btn-primary'
						disabled={saving || (!usernameChanged && !password)}>
						{t('save')}
					</button>
				</div>
			</form>
		</Modal>
	)
}
