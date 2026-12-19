import { WorkerEntrypoint } from 'cloudflare:workers'
import { t as createClient } from './_libs/unctx+unstorage+skland-kit.mjs'
export { default } from './index.mjs'

// Only reachable via the named Cloudflare service binding.
export class Roster extends WorkerEntrypoint {
  async owned() {
    let stage = 'login'
    try {
      const tokens = this.env.SKLAND_TOKENS.split(',').map(s => s.trim()).filter(Boolean)
      if (tokens.length !== 1) return { error: 'accounts' }
      const c = createClient()
      const { code } = await c.collections.hypergryph.grantAuthorizeCode(tokens[0])
      await c.signIn(code)
      stage = 'binding'
      const { list } = await c.collections.player.getBinding()
      const players = list.flatMap(x => x.bindingList).filter(x => x.gameId === 1)
      const player = players.length === 1 ? players[0] : players.find(x => x.isDefault)
      if (!player) return { error: 'role' }
      stage = 'info'
      const data = await c.collections.player.getInfo({ uid: player.uid })
      const ids = [...new Set(data.chars.map(x => x.charId))]
      if (!ids.length || ids.some(id => !/^char_\d+_\w+$/.test(id)) || ids.length < data.status.charCnt)
        return { error: 'incomplete', count: ids.length, expected: data.status.charCnt }
      let attended = null
      try {
        const query = { uid: player.uid, gameId: 1 }
        const { records } = await c.collections.game.getAttendanceStatus(query)
        const day = ms => new Date(ms + 28800000).toISOString().slice(0, 10)
        attended = records.some(r => day(Number(r.ts) * 1000) === day(Date.now()))
      } catch { /* Attendance and roster availability are independent. */ }
      return { ids, names: ids.map(id => data.charInfoMap?.[id]?.name || id), attended, at: Date.now() }
    } catch { return { error: stage } }
  }
}
