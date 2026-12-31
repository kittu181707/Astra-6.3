import { cash, tier, targets, homes, day, shop, purchase } from './career.js'
import { exits, shops } from './rules.js'
import { relay, route, pathLength } from './streets.js'
import watch from 'lucide-static/icons/watch.svg?raw'
import diamond from 'lucide-static/icons/gem.svg?raw'
import bullion from 'lucide-static/icons/landmark.svg?raw'
import egg from 'lucide-static/icons/egg.svg?raw'
import crown from 'lucide-static/icons/crown.svg?raw'
const icons = [watch, diamond, bullion, egg, crown]
const tabs = ['Contracts', 'Market', 'Collection', 'Records']
const panel = () => document.getElementById('panel')
function row(action, icon, name, description, label, disabled = false) {
  return `<button class="lineItem" ${disabled ? 'disabled' : ''} data-id="${action}">${icon}<span>${name}<small>${description}</small></span><b>${label}</b></button>`
}
export function safehouse(c, modal, close, launch, preview) {
  const thief = () => preview({ type: 'suit', title: 'The Red Scarf', caption: homes[c.home] })
  function prize(index) {
    const owned = c.collection[index]
    preview({
      type: 'loot',
      index,
      title: targets[index].title,
      caption: owned
        ? 'In collection  ·  ×' + owned
        : targets[index].rank + '  /  ' + cash(targets[index].value),
    })
  }
  function gear(i) {
    const item = shop[i]
    preview({
      ...item,
      type: item.slot === 'car' ? 'car' : 'suit',
      caption: c.owned.includes(item.id) ? 'Owned' : 'Preview  /  ' + cash(item.cost),
    })
  }
  function page(n = 0, at = 0) {
    const rank = tier(c)
    const cards = targets.map((t, i) =>
      row(
        i,
        icons[i],
        t.title,
        t.rank + ' · ' + t.seconds + 's · ' + t.detail,
        i > rank ? t.wins + ' escapes' : cash(t.value),
        i > rank,
      ),
    )
    let list = ''
    if (n === 0)
      list =
        cards.join('') +
        row(
          'daily',
          '✧',
          'Daily score · ' + day(),
          'Same vaults all day (UTC). First escape pays double base.',
          !c.wins ? '1 escape' : c.daily === day() ? 'Replay' : '+€54,000',
          !c.wins,
        )
    if (n === 1)
      list = shop
        .map((v, i) => {
          const own = c.owned.includes(v.id),
            active = c[v.slot] === v.id
          return row(
            i,
            own ? '◆' : '◇',
            v.title,
            v.description,
            own ? (v.slot ? (active ? 'Remove' : 'Equip') : 'Owned') : cash(v.cost),
            own ? !v.slot : c.balance < v.cost,
          )
        })
        .join('')
    if (n === 2)
      list = `<div class="cabinet ${c.home}">${targets.map((t, i) => `<button class="${c.collection[i] ? 'found' : ''}" aria-label="Inspect ${t.title}" data-prize="${i}" ${c.collection[i] ? '' : 'disabled'}>${icons[i]}<small>${t.label}</small>×${c.collection[i]}</button>`).join('')}</div>
 <p>Getaway crew · ${c.crew.length}/2</p>${c.crew.map((x, i) => row('', i + 1, shops[x.shop].name, exits[x.out].name, 'Ready', true)).join('')}
 <p>Your last two escapes each give you a double. Send one to fetch a café tip or draw police away. A clean single theft reduces heat.</p>`
    if (n === 3)
      list =
        `<p>${cash(c.earned)} earned · Best 20 escapes on this browser</p>` +
        c.history
          .map((x, i) =>
            row(
              '',
              i + 1,
              targets[x.tier].title + (x.daily ? ' · Daily' : ''),
              x.day + ' · ' + exits[x.out].name + ' · ×' + x.count + ' · ' + x.time + 's left',
              cash(x.amount),
              true,
            ),
          )
          .join('')
    modal(
      'club',
      homes[c.home] + '  /  ' + targets[rank].rank + '  /  HEAT ' + c.heat,
      cash(c.balance),
      `<div class="shelf">${tabs.map((t, i) => `<button aria-pressed="${n === i}">${t}</button>`).join('')}</div>
 <div class="ledger ${n >= 2 ? 'readOnly' : ''}">${list}</div><small>${c.wins} escapes · ${c.stored ? 'Saved on this browser' : 'Storage unavailable · Temporary session'}</small>`,
      [],
      close,
    )
    const box = panel().querySelector('.ledger')
    box.scrollTop = at
    if (!n) prize(rank)
    else if (n === 2 && c.collection.some(Boolean)) prize(c.collection.findLastIndex(Boolean))
    else thief()
    box.querySelectorAll('[data-prize]').forEach((b) => (b.onclick = () => prize(Number(b.dataset.prize))))
    if (n < 2)
      box.querySelectorAll('.lineItem').forEach((b) => {
        const i = b.dataset.id === 'daily' ? 2 : Number(b.dataset.id)
        const display = () => (n === 0 ? prize(i) : gear(i))
        b.onpointerenter = b.onfocus = display
      })
    panel()
      .querySelectorAll('.shelf button')
      .forEach((b, i) => (b.onclick = () => page(i)))
    box.querySelectorAll('.lineItem:not(:disabled)').forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.id
          if (n === 0) return id === 'daily' ? launch(2, true) : launch(Number(id), false)
          if (n === 1) {
            purchase(c, shop[Number(id)])
            page(n, box.scrollTop)
            const item = shop[Number(id)]
            if (!item.slot || c[item.slot] === item.id) gear(Number(id))
            else
              preview({
                type: item.slot === 'car' ? 'car' : 'suit',
                title: item.slot === 'car' ? 'Vert Classique' : 'The Red Scarf',
                caption: 'Equipped',
              })
          }
        }),
    )
  }
  page()
}
export function itinerary(modal, job, s, p, accept, close) {
  let chosen = job.out,
    via = !!s.waypoint
  const from = s.driving ? p : s.auto
  function show() {
    const dest = exits[chosen],
      courier = relay({ ...job, out: chosen, exit: dest })
    const path = via
      ? [...route(from, courier, job.block), ...route(courier, dest, job.block)]
      : route(from, dest, job.block)
    const pin = (a, color, r) => `<circle cx="${a.x}" cy="${a.z}" r="${r}" fill="${color}"/>`
    const map = `<svg class="chart" viewBox="-96 -96 192 192" aria-label="Escape route">${[-64, 0, 64].map((i) => `<path d="M-96 ${i}h192M${i} -96v192" stroke="#415055" stroke-width="13"/>`).join('')}
 <polyline fill="none" stroke-width="2.7" stroke="#ffc566" points="${[from, ...path].map((a) => a.x + ',' + a.z).join(' ')}"/>
 ${pin(job.block, '#f95747', 6)}${pin(dest, '#ffc566', 6)}${via ? pin(courier, '#96deff', 5) : ''}${pin(from, 'white', 4)}</svg>`
    modal(
      'plan',
      'GETAWAY   /   ' + Math.round(pathLength(from, path)) + ' M',
      'Choose an exit',
      `<div class="planner">${map}<div>${exits.map((e, i) => `<button aria-pressed="${i === chosen}" ${i === job.closed ? 'disabled' : ''}>${['N', 'E', 'W', 'S'][i]} · ${e.name}${i === job.closed ? ' ×' : ''}</button>`).join('')}</div></div><p>White is your car. Red is the roadblock. ${s.longWay ? 'Courier bonus secured.' : 'The courier detour adds 25% to your take.'}</p>`,
      [
        ...(s.longWay
          ? []
          : [
              [
                (via ? 'Skip' : 'Add') + ' detour',
                () => {
                  via = !via
                  show()
                },
                'outline',
              ],
            ]),
        ['Set route', () => accept(chosen, via)],
      ],
      close,
    )
    panel()
      .querySelectorAll('.planner button')
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            chosen = i
            show()
          }),
      )
  }
  show()
}
