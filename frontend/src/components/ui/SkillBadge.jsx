import { MATCH_STATUS, capitalize } from '../../utils/helpers'

export default function SkillBadge({ skill, status }) {
  const config = MATCH_STATUS[status]
  const Icon = config?.icon
  return (
    <span className={`badge tone-${config?.tone || 'gray'}`}>
      {Icon && <Icon size={12} />}
      {capitalize(skill)}
    </span>
  )
}
