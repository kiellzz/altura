import core from '../assets/intelligence/core.svg?no-inline'
import clipboard from '../assets/intelligence/clipboard.svg?no-inline'
import finance from '../assets/intelligence/finance.svg?no-inline'
import units from '../assets/intelligence/units.svg?no-inline'
import summary from '../assets/intelligence/summary.svg?no-inline'
import growth from '../assets/intelligence/growth.svg?no-inline'
import risk from '../assets/intelligence/risk.svg?no-inline'
import quality from '../assets/intelligence/quality.svg?no-inline'
import compass from '../assets/intelligence/compass.svg?no-inline'
import product from '../assets/intelligence/product.svg?no-inline'
import radar from '../assets/intelligence/radar.svg?no-inline'
import intelligence from '../assets/quick-actions/intelligence.svg?no-inline'
import funding from '../assets/quick-actions/funding.svg?no-inline'
import conversations from '../assets/quick-actions/conversations.svg?no-inline'
import { DashboardArtwork } from './DashboardArtwork'

const artwork = { core, clipboard, finance, units, summary, growth, risk, quality, compass, product, radar, intelligence, funding, conversations }
export type IntelligenceArtName = keyof typeof artwork

export function IntelligenceArt({ name, size = 42, className = '' }: {
  name: IntelligenceArtName
  size?: number
  className?: string
}) {
  return <DashboardArtwork src={artwork[name]} size={size} className={`intel-art ${className}`} />
}
