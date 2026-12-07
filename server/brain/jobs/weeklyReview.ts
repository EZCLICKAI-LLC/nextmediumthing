import { addDays, weekStart } from '../../../shared/platforms.ts'
import { closeWeek } from '../../scoring/cityState.ts'
import { withRun } from '../runs.ts'

/** Scores a finished week and hands out building XP. Defaults to last week. */
export function weeklyReview(week: string = addDays(weekStart(), -7)) {
  return withRun('Score the week', {}, async () => {
    const result = closeWeek(week)
    return {
      summary: result.scored
        ? `Week of ${week}: XP awarded to ${result.scored} ${result.scored === 1 ? 'building' : 'buildings'}`
        : `Week of ${week}: nothing to score yet`,
      value: result,
    }
  })
}
