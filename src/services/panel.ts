import type { PanelConsent, PanelLink } from '@/models'
import { api } from '@/services/api'

export const panelService = {
	async authorize(request: PanelConsent, approved: boolean): Promise<string> {
		const { redirectUrl } = await api.post<{ redirectUrl: string }>(
			'/integrations/household/v1/authorize',
			{ ...request, approved }
		)
		return redirectUrl
	},

	getLinks(): Promise<PanelLink[]> {
		return api.get('/integrations/household/links')
	},

	removeLink(id: string): Promise<void> {
		return api.delete(`/integrations/household/links/${id}`)
	},
}
