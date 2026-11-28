import intelligence from '../assets/quick-actions/intelligence.svg?no-inline'
import traction from '../assets/quick-actions/traction.svg?no-inline'
import conversations from '../assets/quick-actions/conversations.svg?no-inline'
import profile from '../assets/quick-actions/profile.svg?no-inline'
import funding from '../assets/quick-actions/funding.svg?no-inline'
import editProfile from '../assets/quick-actions/edit-profile.svg?no-inline'
import { DashboardArtwork } from './DashboardArtwork'

const assets = { intelligence, traction, conversations, profile, funding, editProfile }

export type QuickActionAssetName = keyof typeof assets

export function QuickActionAsset({ name, compact = false }: { name: QuickActionAssetName; compact?: boolean }) {
  return (
    <DashboardArtwork
      src={assets[name]}
      size={compact ? 32 : 80}
      className={compact ? 'dashboard-nav-link-icon' : 'quick-action-art'}
    />
  )
}
