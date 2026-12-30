import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { copyTextToClipboard } from '@/utils/clipboard'
import { useDialog } from '@/utils/dialog/DialogContext'
import {
	getRecipeAiPackage,
	getRecipeJsonExample,
	RecipeTemplateLanguage,
	RecipeTemplateMode,
} from '@/utils/recipeAiTemplates'

export function RecipeAiTemplatePanel() {
	const { t, i18n } = useTranslation()
	const { toast } = useDialog()
	const [mode, setMode] = useState<RecipeTemplateMode>('advanced')
	const language: RecipeTemplateLanguage = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'es'
	const jsonExample = getRecipeJsonExample(language, mode)
	const aiPackage = getRecipeAiPackage(language, mode)

	const copy = async (content: string, successKey: string) => {
		try {
			await copyTextToClipboard(content)
			toast.success(t(successKey))
		} catch {
			toast.error(t('settings.templateCopyError'))
		}
	}

	return (
		<>
			<h3 className='settings-subsection-title'>{t('settings.recipeJsonTemplate')}</h3>
			<p className='settings-card-description'>{t('settings.additionalSectionDesc')}</p>
			<p className='settings-card-description' style={{ marginTop: '-0.25rem' }}>
				{t('settings.additionalSectionHint')}
			</p>

			<div
				style={{
					display: 'flex',
					gap: '0.5rem',
					justifyContent: 'space-between',
					flexWrap: 'wrap',
					marginBottom: '0.75rem',
				}}>
				<select
					className='form-input'
					aria-label={t('settings.recipeTemplateMode')}
					value={mode}
					onChange={(event) => setMode(event.target.value as RecipeTemplateMode)}
					style={{ width: 'auto' }}>
					<option value='minimal'>{t('settings.recipeTemplateMinimal')}</option>
					<option value='advanced'>{t('settings.recipeTemplateAdvanced')}</option>
				</select>
				<div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
					<button
						type='button'
						className='btn btn-outline btn-sm'
						onClick={() => void copy(jsonExample, 'settings.jsonExampleCopied')}>
						{t('settings.copyJsonExample')}
					</button>
					<button
						type='button'
						className='btn btn-primary btn-sm'
						onClick={() => void copy(aiPackage, 'settings.instructionsAndExampleCopied')}>
						{t('settings.copyInstructionsAndExample')}
					</button>
				</div>
			</div>

			<textarea
				readOnly
				value={aiPackage}
				aria-label={t('settings.recipeTemplatePreview')}
				style={{
					width: '100%',
					height: '560px',
					padding: '1rem',
					borderRadius: '14px',
					border: '1px solid var(--border-color)',
					background: 'var(--surface-1)',
					color: 'var(--text-primary)',
					fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
					fontSize: '0.81rem',
					lineHeight: 1.5,
					resize: 'vertical',
				}}
			/>
		</>
	)
}
