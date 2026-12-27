"use strict";
//finds the way around walls for anything that flies, mobs going to the player, like sneakers and spawn.AStar(), bullets going to the closest mob, like spores, or snakeBoss going to the closest power up
//the level is a grid of cells that know how much room they have, floodFromPlayer() floods it from the player, so each cell knows how many steps away the player is
//one flood is shared by every mob of about the same size, and only runs when something asks for a route
//a flood stops once it gets to everything that's using it, so it's cheaper when they're close to the player, and only one starts over each cycle
//blocks are ignored, doors and moving walls are walls wherever they are right now, and portals aren't used
const pathFinding = {
    cell: 35,
    reach: 14000, //how far the grid goes past the player, entrance, and exit, some maps have huge walls far outside the level
    refresh: 48, //cycles between looks for a target, so mobs and bullets that can't see it go to where it was up to 2 looks ago
    isLate: false, //set when a flood that's due has to wait for another one, whoever asked should ask again next cycle, see findRoute()
    lanes: 3, //different ways to go, 0 is the fastest, and the rest see random parts of the level as slower, more so for higher lanes, so they often go another way
    mobGroups: 5, //for bullets, 0 is every mob, and the rest split them up, so 2/5 of bullets go to the closest mob and 1/5 each to about the 2nd, 3rd, and 4th closest
    maxOpen: 450000, //the most open cells for a map that spawns bosses with many lanes, about 4ms for a slow flood of all of it, the biggest standard level has 50000 and the biggest community one has 395000
    maxOpenPerformance: 100000, //for performance mode
    noWay: 65535, //steps for walls and places the player can't be reached from
    buckets: 14, //one more than the most steps a cell takes, see slowCells()
    clear() { //a rewind can load the same level at the same cycle with different walls
        pathFinding.grid = { x0: 0, y0: 0, w: 0, h: 0, room: new Uint8Array(0), walls: [], state: new Float64Array(0) } //room is the distance in cells to the nearest wall
        pathFinding.target = { x: 0, y: 0 } //where the player was last seen
        pathFinding.goal = { x: 0, y: 0, cycle: -1 } //where the last route from toPlayer() goes, and when the player was there
        pathFinding.lastUpdate = -Infinity
        pathFinding.floods = [] //by how much room they need and their lane
        pathFinding.mobFloods = [] //by group, see floodFromMobs()
        pathFinding.powerUpFloods = [] //by how much room they need
        pathFinding.slow = [] //by lane, from slowCells()
        pathFinding.lastRestart = -1 //the cycle a flood last started over
        pathFinding.isLate = false
    },
    isTurn(who, phase) { //is it time for this mob or bullet to look for a new route, phase spreads them out over different cycles
        return !((simulation.cycle - (who.pathTurn ?? -phase)) % pathFinding.refresh)
    },
    isTooBig(where) { //is there so much open space around here that flooding it for every lane drops frames, works while a level is still being made
        const limit = localSettings.isHideHUD ? pathFinding.maxOpenPerformance : pathFinding.maxOpen
        const grid = pathFinding.measure(map.filter(who => !who.isRay)) //isWall() needs a finished level
        if (grid.w * grid.h <= limit) return false //even with no walls, there aren't enough cells
        pathFinding.build(grid)
        const starts = [where, { x: level.enter.x + 50, y: level.enter.y - 50 }].map(at => pathFinding.openCell(at, 1)).filter(i => i !== -1)
        const open = pathFinding.floodAll(starts, 1).end //each reachable cell enters the queue once
        pathFinding.clear()
        return open > limit
    },
    isWall(who) { //doors are static blocks
        return !who.isRay && who.isStatic && (who.collisionFilter.mask & cat.mob) !== 0 && (who.collisionFilter.category === cat.map || who.isNotHoldable)
    },
    update(age = 0) { //rebuilds the grid if any wall changed, unless it was checked less than age cycles ago
        if (Math.abs(simulation.cycle - pathFinding.lastUpdate) < age) return
        pathFinding.lastUpdate = simulation.cycle
        const { walls, state } = pathFinding.grid
        const now = map.concat(body, composite).filter(pathFinding.isWall)
        let isCurrent = now.length === walls.length
        for (let i = 0; isCurrent && i < now.length; i++) {
            const { min, max } = now[i].bounds
            isCurrent = now[i] === walls[i] && state[i * 5] === min.x && state[i * 5 + 1] === min.y && state[i * 5 + 2] === max.x && state[i * 5 + 3] === max.y && state[i * 5 + 4] === now[i].angle
        }
        if (!isCurrent) pathFinding.build(pathFinding.measure(now))
    },
    measure(walls) {
        const cell = pathFinding.cell
        const state = new Float64Array(walls.length * 5)
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        for (let i = 0; i < walls.length; i++) {
            const { min, max } = walls[i].bounds
            state.set([min.x, min.y, max.x, max.y, walls[i].angle], i * 5)
            minX = Math.min(minX, min.x)
            minY = Math.min(minY, min.y)
            maxX = Math.max(maxX, max.x)
            maxY = Math.max(maxY, max.y)
        }
        const near = [player.position, level.enter, level.exit]
        const reach = pathFinding.reach
        minX = Math.max(minX, Math.min(...near.map(p => p.x)) - reach) - 300
        minY = Math.max(minY, Math.min(...near.map(p => p.y)) - reach) - 1000 //room to fly over the top
        maxX = Math.min(maxX, Math.max(...near.map(p => p.x)) + reach) + 300
        maxY = Math.min(maxY, Math.max(...near.map(p => p.y)) + reach) + 300
        const x0 = Math.floor(minX / cell) * cell, y0 = Math.floor(minY / cell) * cell
        const w = walls.length ? Math.max(0, Math.ceil((maxX - x0) / cell)) : 0
        const h = walls.length ? Math.max(0, Math.ceil((maxY - y0) / cell)) : 0
        return { x0, y0, w, h, walls, state }
    },
    build({ x0, y0, w, h, walls, state }) {
        const cell = pathFinding.cell
        const room = new Uint8Array(w * h).fill(255)
        const old = pathFinding.grid
        pathFinding.grid = { x0, y0, w, h, room, walls, state }
        if (old.x0 === x0 && old.y0 === y0 && old.w === w && old.h === h) { //doors and elevators
            for (const flood of [...pathFinding.floods, ...pathFinding.powerUpFloods]) if (flood) flood.start = -2 //starts over the next time it's refreshed
        } else {
            pathFinding.floods = []
            pathFinding.mobFloods = []
            pathFinding.powerUpFloods = []
        }
        if (!room.length) return
        const isOpen = new Uint8Array(w * h).fill(1) //0 only where walls reach well into a cell
        for (const who of walls) {
            for (let i = who.parts.length > 1 ? 1 : 0; i < who.parts.length; i++) {
                const part = who.parts[i]
                const thick = part.area / Math.hypot(part.bounds.max.x - part.bounds.min.x, part.bounds.max.y - part.bounds.min.y)
                pathFinding.addWall(part, room, 2)
                pathFinding.addWall(part, isOpen, Math.max(2, Math.min(cell / 5, 0.45 * thick))) //less than half of a thin wall, or it would get holes
            }
        }
        //the edge of the grid is a wall, so nothing below has to check for it
        for (const cells of [room, isOpen]) {
            cells.fill(0, 0, w)
            cells.fill(0, w * (h - 1))
            for (let i = 0; i < cells.length; i += w) cells[i] = cells[i + w - 1] = 0
        }
        //distance to the nearest wall, one pass down and one back up
        for (let y = 1; y < h - 1; y++) {
            for (let i = y * w + 1, end = y * w + w - 1; i < end; i++) room[i] = Math.min(room[i], 1 + Math.min(room[i - 1], room[i - w - 1], room[i - w], room[i - w + 1], 254))
        }
        for (let y = h - 2; y > 0; y--) {
            for (let i = y * w + w - 2, end = y * w; i > end; i--) room[i] = Math.min(room[i], 1 + Math.min(room[i + 1], room[i + w + 1], room[i + w], room[i + w - 1], 254))
        }
        for (let i = 0; i < room.length; i++) if (!room[i]) room[i] = isOpen[i] //small things can use cells that walls barely reach into, so gaps down to 56 wide stay open for them
    },
    addWall(part, cells, slack) { //a convex shape puts a 0 in every cell it reaches more than slack into
        const { x0, y0, w, h } = pathFinding.grid
        const cell = pathFinding.cell
        const v = part.vertices
        const { min, max } = part.bounds
        const lastRow = Math.min(h - 1, Math.floor((max.y - y0) / cell))
        for (let row = Math.max(0, Math.floor((min.y - y0) / cell)); row <= lastRow; row++) {
            const top = y0 + row * cell + slack, bottom = y0 + (row + 1) * cell - slack
            let left = Infinity, right = -Infinity //how wide the shape is in this row
            for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
                const a = v[j].y < v[i].y ? v[j] : v[i], b = a === v[j] ? v[i] : v[j]
                if (b.y < top || a.y > bottom) continue
                const slope = b.y > a.y ? (b.x - a.x) / (b.y - a.y) : 0
                const xa = a.y < top ? a.x + slope * (top - a.y) : a.x
                const xb = b.y > bottom ? a.x + slope * (bottom - a.y) : b.x
                left = Math.min(left, xa, xb)
                right = Math.max(right, xa, xb)
            }
            if (left > right) continue
            const inset = Math.min(slack, (right - left) / 2)
            const c0 = Math.max(0, Math.floor((left + inset - x0) / cell)), c1 = Math.min(w - 1, Math.floor((right - inset - x0) / cell))
            if (c1 >= c0) cells.fill(0, row * w + c0, row * w + c1 + 1)
        }
    },
    cellAt(x, y) { //-1 when it's off the grid
        const { x0, y0, w, h } = pathFinding.grid
        const cx = Math.floor((x - x0) / pathFinding.cell), cy = Math.floor((y - y0) / pathFinding.cell)
        return cx < 0 || cy < 0 || cx >= w || cy >= h ? -1 : cx + cy * w
    },
    center(i) {
        const { x0, y0, w } = pathFinding.grid
        return { x: x0 + (i % w + 0.5) * pathFinding.cell, y: y0 + (Math.floor(i / w) + 0.5) * pathFinding.cell }
    },
    openCell(where, need, steps = null) { //the cell it's in, or the closest one with enough room that isn't behind a wall, -1 if there isn't one, with steps it also has to have a way to the player
        const { w, h, room } = pathFinding.grid
        const isOpen = i => room[i] >= need && (!steps || steps[i] !== pathFinding.noWay)
        const at = pathFinding.cellAt(where.x, where.y)
        if (at === -1 || isOpen(at)) return at
        const cx = at % w, cy = (at - cx) / w
        let best = -1, bestDist = Infinity
        for (let y = Math.max(0, cy - need - 1); y <= Math.min(h - 1, cy + need + 1); y++) {
            for (let x = Math.max(0, cx - need - 1); x <= Math.min(w - 1, cx + need + 1); x++) {
                if (!isOpen(x + y * w)) continue
                const center = pathFinding.center(x + y * w)
                const dist = (center.x - where.x) ** 2 + (center.y - where.y) ** 2
                if (dist < bestDist && !Matter.Query.segmentAny(pathFinding.grid.walls, where, center)) {
                    best = x + y * w
                    bestDist = dist
                }
            }
        }
        return best
    },
    newFlood(need, lane = 0) {
        const size = pathFinding.grid.room.length
        return {
            need,
            cycle: 0, //when it was last refreshed
            target: { x: 0, y: 0, cycle: 0 }, //where the player was then
            start: -1, //the player's cell
            far: 0, //the most steps away it's been used from since it started over
            steps: new Uint16Array(size), //how far each cell is from the start, up, down, left, and right, noWay when it hasn't gotten there
            links: new Int32Array(size), //cells to visit in order for the fastest lane, for the others it's the next cell in the same bucket
            slow: lane ? pathFinding.slowCells(lane) : null, //steps to cross each cell
            buckets: lane ? new Int32Array(pathFinding.buckets) : null, //the first cell to visit for each number of steps, they get reused in turn
            now: 0, //how many steps out it is, or how many cells the fastest lane has visited
            end: 0, //cells it has gotten to
        }
    },
    restart(flood, starts) {
        const { steps, links, buckets } = flood
        steps.fill(pathFinding.noWay)
        if (buckets) buckets.fill(-1)
        flood.now = flood.end = flood.far = 0
        for (const i of starts) {
            if (steps[i] === 0) continue
            steps[i] = 0
            if (buckets) {
                links[i] = buckets[0]
                buckets[0] = i
            } else links[flood.end] = i
            flood.end++
        }
    },
    spread(flood, to, far = 0) { //flood until it gets to a cell, and at least this many steps out, it can pick up where it left off
        const { need, steps, links, slow, buckets } = flood
        const { w, room } = pathFinding.grid
        const noWay = pathFinding.noWay
        if (!slow) {
            let end = flood.end, k = flood.now
            for (; k < end; k++) {
                const i = links[k]
                const now = steps[i]
                if ((now >= far && steps[to] <= now) || now + 1 === noWay) break
                if (steps[i - 1] === noWay && room[i - 1] >= need) steps[links[end++] = i - 1] = now + 1
                if (steps[i + 1] === noWay && room[i + 1] >= need) steps[links[end++] = i + 1] = now + 1
                if (steps[i - w] === noWay && room[i - w] >= need) steps[links[end++] = i - w] = now + 1
                if (steps[i + w] === noWay && room[i + w] >= need) steps[links[end++] = i + w] = now + 1
            }
            flood.now = k
            flood.end = end
            return
        }
        let empty = 0 //buckets in a row with nothing in them
        for (; empty < buckets.length && flood.now < noWay - buckets.length; flood.now++) {
            const now = flood.now
            if (now >= far && steps[to] <= now) return
            let at = buckets[now % buckets.length]
            if (at === -1) {
                empty++
                continue
            }
            empty = 0
            buckets[now % buckets.length] = -1
            while (at !== -1) {
                const after = links[at]
                for (let n = 0; n < 4; n++) {
                    const i = n === 0 ? at - 1 : n === 1 ? at + 1 : n === 2 ? at - w : at + w
                    if (steps[i] !== noWay || room[i] < need) continue //cells take the same steps from any side, so the first way to get there is the fastest
                    const next = now + slow[i]
                    steps[i] = next
                    links[i] = buckets[next % buckets.length]
                    buckets[next % buckets.length] = i
                }
                at = after
            }
        }
    },
    floodAll(starts, need) { //everywhere that can be reached from these cells
        const flood = pathFinding.newFlood(need)
        pathFinding.restart(flood, starts)
        pathFinding.spread(flood, 0, pathFinding.noWay)
        return flood
    },
    slowCells(lane) { //steps to cross a cell, random for each square of the level about 400 wide, from 1 up to 13 for the highest lane, the same every time for a level and lane
        const { x0, y0, w, h } = pathFinding.grid
        const id = [x0, y0, w, h, level.onLevel].join()
        const old = pathFinding.slow[lane]
        if (old?.id === id) return old.cells //doors and elevators rebuild the grid a lot, but its size stays the same
        const cells = new Uint8Array(w * h)
        const left = x0 / pathFinding.cell, top = y0 / pathFinding.cell
        const wide = Math.round(400 / pathFinding.cell)
        const most = 1 + (pathFinding.buckets - 2) * lane / (pathFinding.lanes - 1)
        for (let y = 0; y < h; y++) {
            const row = Math.floor((top + y) / wide)
            for (let x = 0, end; x < w; x = end) {
                const column = Math.floor((left + x) / wide)
                end = Math.min(w, (column + 1) * wide - left)
                const random = Math.abs(Math.sin(column * 12.9898 + row * 78.233 + lane * 37.719 + level.onLevel) * 43758.5453) % 1
                cells.fill(1 + Math.floor(random * most), x + y * w, end + y * w)
            }
        }
        pathFinding.slow[lane] = { id, cells }
        return cells
    },
    routeLength(from, route, to) { //from past every corner to the end, route can be null
        let length = 0
        let last = from
        const turns = route?.length || 0
        for (let i = 0; i <= turns; i++) {
            const corner = i < turns ? route[i] : to
            length += Math.hypot(corner.x - last.x, corner.y - last.y)
            last = corner
        }
        return length
    },
    lengthColor(length, alpha = 1) { //violet at 4000 or more, then blue, cyan, yellow, and red touching the player, with no green, it changes faster up close
        const hue = 140 * Math.sqrt(Math.min(1, Math.max(0, length - 60) / 4000))
        return `hsla(${Math.round(hue > 55 ? hue + 130 : hue)},100%,42%,${alpha})`
    },
    floodFromPlayer(need, lane = 0) { //null when the player is somewhere too tight
        const key = need * pathFinding.lanes + lane
        let flood = pathFinding.floods[key]
        const isBusy = pathFinding.lastRestart === simulation.cycle //another flood started over this cycle, so this one waits for the next time it's asked
        if (!flood && lane && isBusy) {
            pathFinding.isLate = true
            return pathFinding.floodFromPlayer(need)
        }
        const isOld = !flood || Math.abs(simulation.cycle - flood.cycle) >= pathFinding.refresh
        if (isOld && flood && isBusy) {
            pathFinding.isLate = true
        } else if (isOld) {
            pathFinding.update()
            if (!m.isCloak) {
                pathFinding.target.x = player.position.x
                pathFinding.target.y = player.position.y
            }
            flood = pathFinding.floods[key] ||= pathFinding.newFlood(need, lane)
            flood.cycle = flood.target.cycle = simulation.cycle
            flood.target.x = pathFinding.target.x
            flood.target.y = pathFinding.target.y
            const start = pathFinding.openCell(pathFinding.target, need)
            if (start !== flood.start && start !== -1) {
                const far = flood.far
                pathFinding.restart(flood, [start])
                pathFinding.spread(flood, start, far) //do most of it now, so it isn't left for a cycle when other floods are busy
                pathFinding.lastRestart = simulation.cycle
            }
            flood.start = start
        }
        return flood.start === -1 ? null : flood
    },
    isClear(a, b, need) { //does every cell a straight line goes through have enough room
        const { x0, y0, w, h, room } = pathFinding.grid
        const cell = pathFinding.cell
        const ax = (a.x - x0) / cell, ay = (a.y - y0) / cell, bx = (b.x - x0) / cell, by = (b.y - y0) / cell
        let cx = Math.floor(ax), cy = Math.floor(ay)
        const endX = Math.floor(bx), endY = Math.floor(by)
        if (Math.min(cx, cy, endX, endY) < 0 || Math.max(cx, endX) >= w || Math.max(cy, endY) >= h) return false
        const stepX = bx > ax ? 1 : -1, stepY = by > ay ? 1 : -1
        const perX = Math.abs(1 / (bx - ax)), perY = Math.abs(1 / (by - ay)) //how much of the line it takes to cross a cell
        let nextX = cx === endX ? Infinity : perX * (stepX > 0 ? cx + 1 - ax : ax - cx) //where on the line the next column and row start
        let nextY = cy === endY ? Infinity : perY * (stepY > 0 ? cy + 1 - ay : ay - cy)
        const close = 10 / (Math.hypot(b.x - a.x, b.y - a.y) || 1) //10 away or less
        for (let left = Math.abs(endX - cx) + Math.abs(endY - cy); ; left--) {
            if (room[cx + cy * w] < need) return false
            if (!left) return true
            if (Math.abs(nextX - nextY) < close && (room[cx + stepX + cy * w] < need || room[cx + (cy + stepY) * w] < need)) return false //too close to a corner
            if (cy === endY || (cx !== endX && nextX < nextY)) {
                cx += stepX
                nextX += perX
            } else {
                cy += stepY
                nextY += perY
            }
        }
    },
    canReach(from, to, need) { //is it a straight line with enough room, 1 for only seeing it, only uses the grid, so it's much faster than a raycast
        const at = pathFinding.openCell(to, need)
        return at !== -1 && pathFinding.isClear(from, pathFinding.center(at), need)
    },
    needFor(radius) { //how much room a mob needs, the middle of a cell next to a wall is half a cell from it, 0.7 because mobs are narrower across their flat sides, and gaps can lose most of a cell on each side
        return Math.ceil(0.7 * radius / pathFinding.cell + 0.5)
    },
    toPlayer(from, radius, lane = 0) { //the corners to turn at on the way to the player, [] when nothing is in the way, null when there's no way
        const need = pathFinding.needFor(radius)
        const flood = pathFinding.floodFromPlayer(need, lane)
        pathFinding.goal = flood ? flood.target : { x: pathFinding.target.x, y: pathFinding.target.y, cycle: simulation.cycle }
        const at = flood ? pathFinding.reachedCell(from, flood) : -1
        if (at === -1) return Matter.Query.segmentAny(pathFinding.grid.walls, from, pathFinding.target) ? null : []
        if (lane && Vector.magnitudeSquared(Vector.sub(from, pathFinding.target)) < 250000 && pathFinding.isClear(from, pathFinding.target, need)) return [] //close enough to stop wandering
        return pathFinding.trace(from, at, flood.steps, need, lane).corners
    },
    reachedCell(from, flood) { //the cell to start a route from, after flooding out to it, -1 if there's no way
        const { need, steps } = flood
        let at = pathFinding.openCell(from, need)
        if (at === -1) return -1
        pathFinding.spread(flood, at)
        if (steps[at] === pathFinding.noWay) at = pathFinding.openCell(from, need, steps) //closed in, so it flooded everything
        if (at !== -1) flood.far = Math.max(flood.far, steps[at])
        return at
    },
    isMobTarget(who) {
        return who.alive && !who.isBadTarget && !who.isInvulnerable
    },
    floodFromMobs(group = 0) { //from every mob a bullet can target at once, so each cell knows the way to the closest one, or only the mobs in one group
        const isBusy = pathFinding.lastRestart === simulation.cycle //another flood started over this cycle, so this one waits
        let flood = pathFinding.mobFloods[group]
        if (!flood && group && isBusy) {
            pathFinding.isLate = true
            return pathFinding.floodFromMobs()
        }
        const age = flood ? Math.abs(simulation.cycle - flood.cycle) : Infinity
        const isOld = age >= pathFinding.refresh || (age >= 12 && ![...flood.targets.values()].every(pathFinding.isMobTarget)) //don't wait when one died
        if (isOld && flood && isBusy) {
            pathFinding.isLate = true
        } else if (isOld) {
            pathFinding.update()
            flood = pathFinding.mobFloods[group] ||= pathFinding.newFlood(1)
            flood.cycle = simulation.cycle
            flood.targets = new Map() //mobs by their cell
            const all = mob.filter(pathFinding.isMobTarget)
            pathFinding.dealMobs(all)
            const some = group ? all.filter(who => who.targetGroup === group) : all
            for (const who of some.length ? some : all) {
                const at = pathFinding.openCell(who.position, 1)
                if (at !== -1 && !flood.targets.has(at)) flood.targets.set(at, who)
            }
            const far = flood.far
            pathFinding.restart(flood, flood.targets.keys())
            if (flood.end) pathFinding.spread(flood, flood.links[0], far)
            pathFinding.lastRestart = simulation.cycle
        }
        return flood
    },
    dealMobs(all) { //new mobs join the smallest group, closest to the player first, so the closest mob in each group is about the 1st, 2nd, 3rd, and 4th closest, they stay in it so bullets don't keep changing targets
        const distance = who => Vector.magnitudeSquared(Vector.sub(who.position, player.position))
        const sizes = new Array(pathFinding.mobGroups).fill(0)
        sizes[0] = Infinity //group 0 is every mob
        for (const who of all) if (who.targetGroup) sizes[who.targetGroup]++
        for (const who of all.filter(who => !who.targetGroup).sort((a, b) => distance(a) - distance(b))) {
            who.targetGroup = sizes.indexOf(Math.min(...sizes))
            sizes[who.targetGroup]++
        }
    },
    toMob(from, group = 0) { //the closest mob in a group for something small to fly to, and the corners to turn at on the way, null when there's no way to any, where is about where the mob was at cycle
        const flood = pathFinding.floodFromMobs(group)
        const at = flood.targets.size ? pathFinding.reachedCell(from, flood) : -1
        if (at === -1) return group ? pathFinding.toMob(from) : null
        const { corners, end } = pathFinding.trace(from, at, flood.steps, flood.need)
        const who = flood.targets.get(end)
        return pathFinding.isMobTarget(who) ? { who, route: corners, where: pathFinding.center(end), cycle: flood.cycle } : null
    },
    toPowerUp(from, radius) { //the closest power up for a mob to go to, and the corners to turn at on the way, null when there's no way to any
        if (!powerUp.length) return null
        const need = pathFinding.needFor(radius)
        let flood = pathFinding.powerUpFloods[need]
        const isOld = !flood || flood.count !== powerUp.length || Math.abs(simulation.cycle - flood.cycle) >= 12 //more often, because it rarely has to start over
        if (isOld && (!flood || pathFinding.lastRestart !== simulation.cycle)) {
            pathFinding.update()
            flood = pathFinding.powerUpFloods[need] ||= pathFinding.newFlood(need)
            flood.cycle = simulation.cycle
            flood.count = powerUp.length
            flood.targets = new Map() //power ups by their cell
            for (const who of powerUp) {
                const at = pathFinding.openCell(who.position, need)
                if (at !== -1 && !flood.targets.has(at)) flood.targets.set(at, who)
            }
            const start = [...flood.targets.keys()].join()
            if (start !== flood.start) { //they mostly sit still, so it rarely has to start over
                const far = flood.far
                pathFinding.restart(flood, flood.targets.keys())
                if (flood.end) pathFinding.spread(flood, flood.links[0], far)
                pathFinding.lastRestart = simulation.cycle
                flood.start = start
            }
        }
        const at = flood.targets.size ? pathFinding.reachedCell(from, flood) : -1
        if (at === -1) return null
        const { corners, end } = pathFinding.trace(from, at, flood.steps, need)
        const who = flood.targets.get(end)
        return powerUp.includes(who) ? { who, route: corners } : null
    },
    follow(who, route, end) { //the way to push something along a route, end is where to go after the last corner
        while (route.length) { //drop corners it's at or going past
            const [corner, next = end] = route
            const past = Vector.sub(who.position, corner)
            const dist2 = Vector.magnitudeSquared(past)
            if (dist2 > 900 || (dist2 > 100 && (Vector.dot(past, Vector.sub(next, corner)) < 0 || !pathFinding.isClear(who.position, next, 1)))) break
            route.shift()
        }
        const sub = Vector.sub(route[0] || end, who.position)
        if (route.length) { //lose the speed that isn't toward the corner, so it doesn't swing wide
            pathFinding.easeOffWalls(who.position, sub)
            const unit = Vector.normalise(sub)
            const along = Vector.mult(unit, Math.max(0, Vector.dot(who.velocity, unit)))
            Matter.Body.setVelocity(who, Vector.add(along, Vector.mult(Vector.sub(who.velocity, along), 0.85)))
        }
        return sub
    },
    easeOffWalls(from, sub) { //turn sub away from a wall it's flying along or a corner just ahead, since walls can stick a little into open cells and catch things
        const { x0, y0, w, h, room } = pathFinding.grid
        const at = pathFinding.cellAt(from.x, from.y)
        const cx = at % w, cy = (at - cx) / w
        if (at === -1 || cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) return
        const isLevel = Math.abs(sub.x) > Math.abs(sub.y)
        const off = isLevel ? from.y - y0 - (cy + 0.5) * pathFinding.cell : from.x - x0 - (cx + 0.5) * pathFinding.cell //from the middle of the cell
        const amount = Math.min(0.6, (Math.abs(off) - 6) / 10)
        if (amount <= 0) return
        const along = isLevel ? 1 : w
        const beside = at + Math.sign(off) * (isLevel ? w : 1)
        if (room[beside] && room[beside + along] && room[beside - along]) return
        sub[isLevel ? "y" : "x"] -= Math.sign(off) * amount * Vector.magnitude(sub)
    },
    openSide(corner) { //which way is away from the wall a route turns around, 1 is right, -1 is left, 0 when there are walls on both sides or neither
        const { w, room } = pathFinding.grid
        const at = pathFinding.cellAt(corner.x, corner.y)
        if (at === -1) return 0
        const isWall = x => !(room[at + x - w] && room[at + x] && room[at + x + w])
        return isWall(-1) - isWall(1)
    },
    trace(from, at, steps, need, lane = 0) { //the corners from a cell down to where steps was flooded from, and the cell it ends at, it never uses cells farther out than the first one
        const w = pathFinding.grid.w
        const corners = []
        let leg = 0 //slower lanes turn at least every 300, or they'd cut straight across open spaces like the fastest one
        let anchor = from, last = pathFinding.center(at)
        if (!pathFinding.isClear(from, last, need)) corners.push(anchor = last) //get out of a tight spot first
        while (steps[at] > 0) {
            let next = at
            for (const x of [-1, 1]) { //cut diagonally when both sides are open, that's 2 steps in one
                if (steps[at + x] < steps[next]) next = at + x
                for (const y of [-w, w]) {
                    if (steps[at + y] < steps[next]) next = at + y
                    if (steps[at + x + y] < steps[next] && steps[at + x] !== pathFinding.noWay && steps[at + y] !== pathFinding.noWay) next = at + x + y
                }
            }
            at = next
            const where = pathFinding.center(at)
            if ((lane && ++leg * pathFinding.cell > 300) || !pathFinding.isClear(anchor, where, need)) {
                corners.push(anchor = last)
                leg = 0
            }
            last = where
        }
        return { corners, end: at }
    },
    toPlaces(from, radius, places) { //a route to the first of these places it can get to, ending there, null if it can't get to any
        pathFinding.update()
        const need = pathFinding.needFor(radius)
        const start = pathFinding.openCell(from, need)
        if (start === -1) return null
        const { steps } = pathFinding.floodAll([start], need)
        for (const place of places) {
            const at = pathFinding.openCell(place, Math.ceil(radius / pathFinding.cell + 0.5), steps) //room to spin
            if (at === -1) continue
            const where = pathFinding.center(at)
            return [...pathFinding.trace(where, at, steps, need).corners.reverse(), where]
        }
        return null
    },
}
pathFinding.clear()
