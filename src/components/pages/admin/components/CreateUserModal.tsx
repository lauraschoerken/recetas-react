import { FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/shared/modal/Modal'
import { adminService, AdminUser } from '@/services/admin'
import { useDialog } from '@/utils/dialog/DialogContext'

interface CreateUserModalProps {
	onClose: () => void
	onCreated: (user: AdminUser) => void
}

export function CreateUserModal({ onClose, onCreated }: CreateUserModalProps) {
	const { t } = useTranslation()
	const { toast } = useDialog()
	const [name, setName] = useState('')
	const [username, setUsername] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [saving, setSaving] = useState(false)

	const save = async (event: FormEvent) => {
		event.preventDefault()
		setSaving(true)
		try {
			const user = await adminService.createUser({
				name: name.trim(),
				email: email.trim(),
				password,
				...(username.trim() && { username: username.trim() }),
			})
			toast.success(t('admin.userCreated'))
			onCreated(user)
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('admin.createUserError'))
			setSaving(false)
		}
	}

	return (
		<Modal isOpen onClose={onClose} title={t('admin.createUser')}>
			<form className='macros-form' onSubmit={save} autoComplete='off'>
				<div className='form-group'>
					<label className='form-label' htmlFor='new-name'>
						{t('auth.name')}
					</label>
					<input
						id='new-name'
						className='form-input'
						value={name}
						onChange={(event) => setName(event.target.value)}
						autoComplete='off'
						required
					/>
				</div>
				<div className='form-group'>
					<label className='form-label' htmlFor='new-username'>
						{t('admin.optionalUsername')}
					</label>
					<input
						id='new-username'
						className='form-input'
						value={username}
						maxLength={40}
						onChange={(event) => setUsername(event.target.value)}
						autoComplete='off'
						autoCapitalize='none'
					/>
				</div>
				<div className='form-group'>
					<label className='form-label' htmlFor='new-email'>
						{t('auth.email')}
					</label>
					<input
						id='new-email'
						type='email'
						className='form-input'
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						autoComplete='off'
						required
					/>
				</div>
				<div className='form-group'>
					<label className='form-label' htmlFor='new-password'>
						{t('auth.password')}
					</label>
					<input
						id='new-password'
						type='password'
						className='form-input'
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						autoComplete='new-password'
						required
					/>
				</div>
				<div className='macros-actions'>
					<button type='submit' className='btn btn-primary' disabled={saving}>
						{t('admin.createUser')}
					</button>
				</div>
			</form>
		</Modal>
	)
}
