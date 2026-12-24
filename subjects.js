/* Indices into the five campus sheets, 16 illustrations per sheet in reading order.
   Work from the current view and campaign so a language change cannot alter the art. */
const PFSubjects = {
  project(p) {
    return [0,1,2].includes(p?.area) && Number.isInteger(p.stage) && p.stage>=0 && p.stage<8
      ? p.area*8+p.stage : null
  },
  scenario(mode) {
    const i=['founder','rescue','cliff','daily'].indexOf(mode)
    return i<0 ? null : 40+i
  },
  card(c,game) {
    if(typeof c?.id!=='string')return null
    const {id,area,rarity}=c
    if(/^tech([0-9]|1[0-3])$/.test(id))return 24+Number(id.slice(4))
    if(/^badge[0-6]$/.test(id))return 44+Number(id.slice(5))
    const field=[0,1,2].includes(area)
    if(/^lead[0-2]$/.test(id))return field && [0,1,2].includes(rarity) ? 52+area*3+rarity : null
    switch(id){
      case 'plant': return 38
      case 'quality': return 39
      case 'library': return 51
      case 'capital': {
        const available=key=>c.actions?.some(a=>a.id===key && !a.disabled)
        return available('bridge') ? 79 : available('grant') ? 78 : 61
      }
      case 'ledger': return 62
      case 'goals': return 63
      case 'event': return [0,1,2].includes(game?.event?.i) ? 64+game.event.i : null
      case 'market': return field && game?.market ? 67+area*2+Number(game.market.n<0) : null
      case 'boost': return 73
      case 'partnerCard': return 74
      case 'biotech': return field ? 75+area : null
      default: return null
    }
  }
}
if(typeof module!=='undefined')module.exports=PFSubjects
