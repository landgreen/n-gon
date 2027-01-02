"use strict";
//global player variables for use in matter.js physics
let player, jumpSensor, playerBody, playerHead, headSensor;
let lastTouchedBlock = null;

// player Object Prototype *********************************************
const m = {
    spawn() {
        //load player in matter.js physic engine
        // let vector = Vertices.fromPath("0 40  50 40   50 115   0 115   30 130   20 130"); //player as a series of vertices
        let vertices = Vertices.fromPath("0,40, 50,40, 50,115, 30,130, 20,130, 0,115"); //player as a series of vertices, a repeated corner can give the body a collision axis with no direction, and then it goes through everything
        playerBody = Bodies.fromVertices(0, 0, vertices);
        jumpSensor = Bodies.rectangle(0, 46, 36, 6, {       //(0, 46, 50, 6, { //for wall jumping
            //this sensor check if the player is on the ground to enable jumping
            sleepThreshold: 99999999999,
            isSensor: true
        });
        vertices = Vertices.fromPath("16 -82  2 -66  2 -37  43 -37  43 -66  30 -82");
        playerHead = Bodies.fromVertices(0, -55, vertices); //this part of the player lowers on crouch
        headSensor = Bodies.rectangle(0, -57, 48, 45, {
            //senses if the player's head is empty and can return after crouching
            sleepThreshold: 99999999999,
            isSensor: true
        });
        player = Body.create({
            parts: [playerBody, playerHead, jumpSensor, headSensor],
            inertia: Infinity, //prevents player rotation
            friction: 0.002,
            frictionAir: 0.001,
            //frictionStatic: 0.5,
            restitution: 0,
            sleepThreshold: Infinity,
            ngIsReshaped: true, //moveFloor() moves vertices by hand, so matter.js can't reuse their contacts
            collisionFilter: {
                group: 0,
                category: cat.player,
                mask: cat.body | cat.map | cat.mob | cat.mobBullet | cat.mobShield
            },
            scale: 1, //can be shrunk, used in drawing and placing bullets/laser/field
            surfaceGrip: 0, //a belt doesn't drag the player around, they walk on it, see m.carryOnBelt()
        });
        Matter.Body.setMass(player, m.mass);
        Composite.add(engine.world, [player]);
        m.skin.floorDrop = 0 //the new body has normal floor vertices, so scale invariance's remove() doesn't lower them
        m.turnSpeed = 0.29
    },
    cycle: 600, //starts at 600 cycles instead of 0 to prevent bugs with m.history
    lastKillCycle: 0,
    lastHarmCycle: 0,
    lastFireFieldCycle: 0, //last cycle the fire or field key was held or a gun fired, used by decorrelation and anticorrelation
    width: 50,
    radius: 30,
    eyeFillColor: "#000",
    fillColor: null, //set by setFillColors
    fillColorDark: null, //set by setFillColors
    bodyGradient: null, //set by setFillColors
    color: {
        hue: 0,
        sat: 0,
        light: 100,
    },
    setFillColors() {
        m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
        m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 25}%)`
        let grd = ctx.createLinearGradient(-30, 0, 30, 0);
        grd.addColorStop(0, m.fillColorDark);
        grd.addColorStop(1, m.fillColor);
        m.bodyGradient = grd
    },
    // setFillColorsAlpha(alpha = 0.5) {
    //     m.fillColor = `hsla(${m.color.hue},${m.color.sat}%,${m.color.light}%,${alpha})`
    //     m.fillColorDark = `hsla(${m.color.hue},${m.color.sat}%,${m.color.light - 25}%,${alpha})`
    //     let grd = ctx.createLinearGradient(-30, 0, 30, 0);
    //     grd.addColorStop(0, m.fillColorDark);
    //     grd.addColorStop(1, m.fillColor);
    //     m.bodyGradient = grd
    // },
    height: 42,
    yOffWhen: {
        crouch: 22,
        stand: 49,
        jump: 70
    },
    defaultMass: 5,
    mass: 5,
    FxNotHolding: 0.015,
    Fx: 0.016, //run Force on ground //
    jumpForce: 0.42,
    setMovement() {
        // console.log(player.mass)
        // m.FxAir = 0.4 / mass / mass 

        // m.Fx = tech.baseFx * m.fieldFx * m.squirrelFx * (tech.fastTime ? 1.5 : 1) / player.mass //base player mass is 5
        // m.jumpForce = tech.baseJumpForce * m.fieldJump * m.squirrelJump * (tech.fastTime ? 1.13 : 1) / player.mass / player.mass //base player mass is 5

        m.Fx = tech.baseFx * m.fieldFx * m.squirrelFx * tech.fastTime / player.mass //base player mass is 5
        m.jumpForce = tech.baseJumpForce * m.fieldJump * m.squirrelJump * tech.fastTimeJump / player.mass / player.mass //base player mass is 5
    },
    FxAir: 0.016, // 0.4/5/5  run Force in Air
    yOff: 70,
    yOffGoal: 70,
    onGround: false, //checks if on ground or in air
    lastOnGroundCycle: 0, //use to calculate coyote time
    // groundCount: 0, // used to prevent wall jumps
    coyoteCycles: 8,
    jumpBufferCycles: 7, //a jump pressed this many cycles before landing still jumps
    hardLanding: 130,
    landingUntil: 0, //their feet touch the ground after a fast fall, but until this cycle it might not have stopped them yet
    softLandingCycle: 0, //they landed in a crouch, so it doesn't stun
    squirrelFx: 1,
    squirrelJump: 1,
    velocitySmooth: { x: 0, y: 0 },//use for drawing skin's velocity gel tail
    standingOn: undefined,
    isPassingRay: false, //tech: ray, the player is going through the line left behind, so the stuck checks skip it
    numTouching: 0,
    crouch: false,
    // isHeadClear: true,
    spawnPos: {
        x: 0,
        y: 0
    },
    spawnVel: {
        x: 0,
        y: 0
    },
    pos: {
        x: 0,
        y: 0
    },
    yPosDifference: 24.2859, //player.position.y - m.pos.y  //24.285923217549026
    // yPosDifferenceCrouched: -2.7140767824453604,
    Sy: 0, //adds a smoothing effect to vertical only
    Vx: 0,
    Vy: 0,
    friction: {
        ground: 0.01,
        air: 0.0025
    },
    airSpeedLimit: 25, // 25/mass = 5
    airTurnFx: 1.5, //air force scale when pushing against your horizontal velocity
    shortJumpDamp: 0.85, //y-velocity scale each cycle after letting go of jump early, lower makes short hops shorter
    apexGravity: 0.6, //gravity scale near the top of a jump while holding jump
    apexSpeed: 3, //vertical speed below which the top of a jump counts as the apex
    ceilingSlide: 14, //how far the player can slide sideways around a ceiling corner while jumping
    ledgeStep: 30, //how far above the player's foot a ledge can be and still be climbed onto
    ledgeClimbSpeed: 3, //how fast the player climbs up a ledge they barely missed
    slopeJumpX: 0.315, //horizontal jump force scale when jumping downhill off a slope (run speed is ~1/3 of jump speed)
    steepSlope: 2, //rise over run, the player can't walk up a slope steeper than this, about 63°
    noJumpAngle: 70, //degrees, jumping while pushing into a slope gets lower from 45° to no height here
    jumpLean: 0.28, //most horizontal push from leaning into a jump on flat ground, as a fraction of jump force, like the grip of the player's feet, it never pushes past run speed
    jumpLeanCycles: 5, //a direction pressed this many cycles after a straight up jump still angles it
    jumpLeanUntil: 0, //the last cycle a late direction can still angle the jump
    supports: [], //everything touching the jump sensor this physics step
    groundSlopeLeft: 0, //rise over run of the ground under the player's left and right foot, positive when it goes down to the right, kept during coyote time
    groundSlopeRight: 0,
    groundSteepness: 0, //the same for the flattest ground under the player, however steep, 0 if it slopes both ways like a peak or a notch
    angle: 0,
    walk_cycle: 0,
    legPhase: 0, //where the legs are in their step, see updateLegGround
    legWalkLast: 0,
    stepSize: 0,
    flipLegs: -1,
    legSlope: 0, //smoothed rise over run of the ground under the player, positive when the ground goes down to the right
    legSlopeGoal: 0,
    legGap: 0, //smoothed height of the ground line under the player's center, below their lowest point
    legGapGoal: 0,
    legLineX: 0, //a point on the ground line the legs step along, in the player's own directions like the edges below
    legLineY: 0,
    isLegEdgeLeft: false, //the ground the player stands on ends at legEdgeLeftX, like a ledge or the top of a peak
    legEdgeLeftX: 0,
    isLegEdgeRight: false,
    legEdgeRightX: 0,
    legEdgeShift: 0, //smoothed shift of the step back onto a ledge
    legStrideScale: 1, //smoothed, steps get shorter near where the ground ends
    legLift: 1, //0 to 1, how high the feet lift as they step, 0 keeps them on the ground to slide
    isLegGround: false, //the feet touch the ground, also when the player slides down a slope too steep to stand on
    isLegLine: false, //the legs step along the line through legLineX, legLineY, otherwise flat
    legGroundCycle: -1, //the cycle updateLegGround last ran, so skins that draw many legs only run it once
    hip: {
        x: 12,
        y: 24
    },
    knee: {
        x: 0,
        y: 0,
        x2: 0,
        y2: 0
    },
    foot: {
        x: 0,
        y: 0
    },
    legLength1: 55,
    legLength2: 45,
    transX: 0,
    transY: 0,
    history: new Array(600), //tracks the last ten seconds at 60 cycles per second
    rewindCount: 0, //used with time dilation rewind mode
    resetHistory() {
        if (m.isShipMode) {
            m.pos.x = player.position.x
            m.pos.y = player.position.y
        } else if (playerBody) {
            m.setPos()
        }
        for (let i = 0; i < 600; i++) { //each slot gets its own object, m.recordHistory() writes into it
            m.history[i] = { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }
            m.recordHistory(i)
        }
    },
    recordHistory(index) { //reuses the slot's object instead of making a new one every cycle
        let h = m.history[index]
        if (!h) h = m.history[index] = { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }
        h.position.x = player.position.x
        h.position.y = player.position.y
        h.headX = m.pos.x - player.position.x
        h.headY = m.pos.y - player.position.y
        h.velocity.x = player.velocity.x
        h.velocity.y = player.velocity.y
        h.yOff = m.yOff
        h.scale = player.scale
        h.standAngle = player.angle
        h.angle = m.angle
        h.health = m.health
        h.energy = m.energy
        h.activeGun = b.activeGun
    },
    // *********************************************
    // ****** which way is down for the player *****
    // *********************************************
    //gravity can pull the player any direction, and they turn to stand on whatever is that way, like in a sideways level.gravityZone()
    //movement code works in the player's own directions: side is toward their right, down is toward their feet, m.side() and m.down() read them from a world x, y
    //upright they're exactly world x and y
    isSticky: false, //tech: adhesion, down switches it
    isStuckToWall: false, //tech: adhesion, standing on a wall or ceiling counts as wall grabbing for shape-memory and pseudoelasticity
    standSource: null, //what is turning the player, see standOn(), null is upright
    standSourceCycle: 0, //the last cycle it called standOn()
    standAngle: 0, //the way gravity pulls the player, radians clockwise from upright, -Math.PI / 2 stands on a wall to the right, Math.PI on a ceiling, the body turns to match over a few cycles, player.angle is where it is now
    standCos: 1,
    standSin: 0,
    turnSpeed: 0.29, //radians a cycle, half a turn takes 11 cycles, faster when small, see setPlayerScale()
    turnDirection: 1, //which way to go around for half a turn
    side(v) {
        return v.x * m.standCos + v.y * m.standSin
    },
    down(v) {
        return v.y * m.standCos - v.x * m.standSin
    },
    toWorld(side, down) { //the player's own directions back to a world x, y
        return { x: side * m.standCos - down * m.standSin, y: down * m.standCos + side * m.standSin }
    },
    near(side, down) { //a spot in the world this far from the player's head
        return Vector.add(m.pos, m.toWorld(side, down))
    },
    addForce(side, down) {
        player.force.x += side * m.standCos - down * m.standSin
        player.force.y += down * m.standCos + side * m.standSin
    },
    setForce(side, down) {
        player.force.x = side * m.standCos - down * m.standSin
        player.force.y = down * m.standCos + side * m.standSin
    },
    addGravity(scale) { //times the player's normal gravity, -1 cancels it
        m.addForce(0, scale * player.mass * simulation.g)
    },
    setVelocity(side, down) {
        Matter.Body.setVelocity(player, m.toWorld(side, down))
    },
    wrapAngle(angle) { //to between -Math.PI and Math.PI
        return Math.atan2(Math.sin(angle), Math.cos(angle))
    },
    lookAngle() { //m.angle measured from the player's own right, -Math.PI / 2 is always straight over their head
        return m.standAngle === 0 ? m.angle : m.wrapAngle(m.angle - m.standAngle)
    },
    isFacingRight() { //the player's own right, for drawing
        const angle = player.angle === 0 ? m.angle : m.wrapAngle(m.angle - player.angle)
        return angle > -Math.PI / 2 && angle < Math.PI / 2
    },
    faceLegs() { //turns the canvas so legs point at the player's feet, and mirrors them to face the way the player looks
        if (player.angle !== 0) ctx.rotate(player.angle)
        ctx.scale(m.flipLegs, 1)
    },
    isTurning() { //the body hasn't lined up with gravity yet
        return player.angle !== m.standAngle && !m.isShipMode
    },
    standOn(source) { //call each cycle to turn the player to source.standAngle, it wears off if the calls stop, like a zone the level editor removed
        m.standSource = source
        m.standSourceCycle = m.cycle
    },
    standGravity() { //once a cycle from simulation.gravity(), pulls the player down, whichever way that is
        if (m.standSource && m.cycle > m.standSourceCycle + 2) m.standSource = null
        const angle = m.standSource && !m.isShipMode ? m.standSource.standAngle : 0
        if (angle !== m.standAngle) m.setStandAngle(angle)
        if (m.isTurning()) m.turnBody()
        const pull = player.zonePull //level.custom runs after physics, use its zones once on the next step
        if (!pull) return m.addGravity(1)
        player.zonePull = null
        if (!pull.isDirected) return m.addGravity(pull.scale)
        player.force.x += pull.x * player.mass * simulation.g
        player.force.y += pull.y * player.mass * simulation.g
    },
    setStandAngle(angle) {
        const turn = m.wrapAngle(angle - player.angle)
        if (Math.PI - Math.abs(turn) < 0.01) m.turnDirection = player.velocity.x < 0 ? -1 : 1 //half a turn could go either way, roll the way they're moving
        m.standAngle = angle
        m.standCos = Math.abs(Math.cos(angle)) < 1e-12 ? 0 : Math.cos(angle) //exact for straight up, down, left, and right
        m.standSin = Math.abs(Math.sin(angle)) < 1e-12 ? 0 : Math.sin(angle)
        if (Math.abs(turn) <= m.turnSpeed) return //a small turn keeps them standing, like crawling over a bump
        //the old ground isn't below them anymore
        if (m.onGround) m.yOffGoal = m.crouch ? m.yOffWhen.crouch : m.yOffWhen.jump
        m.onGround = false
        m.lastOnGroundCycle = m.cycle - m.coyoteCycles //no coyote time jump off it
        m.hardLandCD = m.landingUntil = m.softLandingCycle = 0
        if (typeof playerSweep !== "undefined") playerSweep.impact = 0
        m.jumpLeanUntil = 0
        m.groundSlopeLeft = m.groundSlopeRight = m.groundSteepness = 0
        m.legSlopeGoal = 0
        m.isLegLine = m.isLegEdgeLeft = m.isLegEdgeRight = false
    },
    resetStand() { //upright right away, for a new level
        const adhesion = typeof simulation !== "undefined" && simulation.ephemera?.find(effect => effect.name === "adhesion")
        if (adhesion) adhesion.letGo()
        m.standSource = null
        m.hardLandCD = m.landingUntil = m.softLandingCycle = 0
        if (typeof playerSweep !== "undefined") {
            playerSweep.body = null
            playerSweep.impact = 0
        }
        if (m.isStuckToWall) {
            m.isStuckToWall = false
            if (typeof tech !== "undefined" && tech.isGrabFireRate && typeof b !== "undefined") b.setFireCD()
        }
        if (!player) return
        player.zonePull = null
        if (m.isShipMode) return
        if (m.standAngle !== 0) m.setStandAngle(0)
        if (player.angle !== 0) Matter.Body.setAngle(player, 0)
    },
    turnBody() { //turn the body toward standAngle, one step a cycle
        const from = { x: player.position.x, y: player.position.y }, fromAngle = player.angle
        let turn = m.wrapAngle(m.standAngle - fromAngle)
        if (Math.PI - Math.abs(turn) < 0.01) turn = m.turnDirection * Math.PI
        const terrain = m.standSource?.terrain ? m.standSource.terrain() : m.playerMap()
        const depth = Math.max(6, m.mapDepth(terrain)) //normal play stays below 6
        Matter.Body.setAngle(player, Math.abs(turn) <= m.turnSpeed ? m.standAngle : fromAngle + Math.sign(turn) * m.turnSpeed)
        for (let i = 0; i < 4 && m.mapDepth(terrain) > depth; i++) m.pushOutOf(terrain) //a tall player turning in a tight spot needs to scoot over
        if (m.mapDepth(terrain) > depth || Matter.Query.segmentAny(terrain, from, player.position)) { //no room
            Matter.Body.setPosition(player, from)
            Matter.Body.setAngle(player, fromAngle)
            m.doCrouch() //try again smaller next cycle, they stand back up when their head is clear
        }
    },
    pushOutOf(terrain) { //move the player out of the map they're deepest in
        let deepest = null, who = null
        for (const part of [playerBody, playerHead]) {
            for (const hit of Matter.Query.collides(part, terrain)) {
                if (!deepest || hit.depth > deepest.depth) {
                    deepest = hit
                    who = part
                }
            }
        }
        if (!deepest) return
        const out = deepest.bodyA === who ? deepest.depth : -deepest.depth //Matter's normal points toward bodyA
        Matter.Body.setPosition(player, { x: player.position.x + out * deepest.normal.x, y: player.position.y + out * deepest.normal.y })
    },
    setPos() { //m.pos is the center of the player's head, above their body
        if (player.angle === 0) {
            m.pos.x = player.position.x;
            m.pos.y = playerBody.position.y - m.yOff * player.scale
            return
        }
        const cos = Math.cos(player.angle), sin = Math.sin(player.angle)
        const up = m.yOff * player.scale - (playerBody.position.y - player.position.y) * cos + (playerBody.position.x - player.position.x) * sin
        m.pos.x = player.position.x + up * sin
        m.pos.y = player.position.y - up * cos
    },
    flipHistoryPose(history) { //upside down, for levels that flip vertically
        history.headY *= -1
        history.standAngle = m.wrapAngle(Math.PI - history.standAngle)
    },
    historyPos(history) { //where the center of the player's head was
        if (history.headX !== undefined) return { x: history.position.x + history.headX, y: history.position.y + history.headY }
        const up = (history.yOff - (49 - m.yPosDifference)) * (history.scale ?? player.scale)
        const angle = history.standAngle || 0
        return { x: history.position.x + up * Math.sin(angle), y: history.position.y - up * Math.cos(angle) }
    },
    move() {
        if (m.onGround) m.findGroundSlopes() //remembered for coyote time jumps
        m.setPos()
        m.Vx = m.side(player.velocity) - m.carryX;
        m.carryX = 0
        m.Vy = m.down(player.velocity);

        //tracks the last 10s of player information
        m.recordHistory(simulation.cycle % 600)
        // const back = 59  // 59 looks at 1 second ago //29 looks at 1/2 a second ago
        // historyIndex = (m.cycle - back) % 600
    },
    transSmoothX: 0,
    transSmoothY: 0,
    lastGroundedPositionY: 0,
    // mouseZoom: 0,
    lookSmoothing: 0.07, //1 is instant jerky,  0.001 is slow smooth zoom, 0.07 is standard
    look() { }, //set to lookDefault()
    lookDefault() {
        //always on mouse look
        m.angle = Math.atan2(simulation.mouseInGame.y - m.pos.y, simulation.mouseInGame.x - m.pos.x);
        //smoothed mouse look translations
        const scale = 0.8;
        m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale
        m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale

        m.transX += (m.transSmoothX - m.transX) * m.lookSmoothing;
        m.transY += (m.transSmoothY - m.transY) * m.lookSmoothing;
    },
    headHeight() { //how far playerHead is above the player's center, along their body
        return (playerHead.position.x - player.position.x) * Math.sin(player.angle) - (playerHead.position.y - player.position.y) * Math.cos(player.angle)
    },
    setHeadHeight(height) {
        const up = height * player.scale
        Matter.Body.setPosition(playerHead, { x: player.position.x + up * Math.sin(player.angle), y: player.position.y - up * Math.cos(player.angle) })
    },
    doCrouch() {
        if (!m.crouch) {
            m.crouch = true;
            m.yOffGoal = m.yOffWhen.crouch;
            if (m.headHeight() > 0) m.setHeadHeight(-9.1740767)
        }
    },
    undoCrouch() {
        if (m.crouch) {
            m.crouch = false;
            m.yOffGoal = m.yOffWhen.stand;
            if (m.headHeight() < 0) m.setHeadHeight(30.28592321)
        }
    },
    hardLandCD: 0,
    hardLandCDScale: 1,
    checkHeadClear() {
        if (m.standSource?.isLowAhead) return false //tech: adhesion crouches before they reach a low ceiling
        const terrain = m.standSource?.terrain ? m.standSource.terrain() : m.playerMap()
        const isWall = hit => Math.abs(m.down(hit.normal)) < 0.3 && hit.depth < 5 * player.scale //the head is about this much narrower than its sensor, a belt or a block can press the player this far into a wall
        return Matter.Query.collides(headSensor, terrain).every(isWall)
    },
    mapDepth(terrain = m.playerMap()) { //how deep the player's body or head is in the map, normal play stays below 6 and stuck players are above 15
        let depth = 0
        for (const part of [playerBody, playerHead]) {
            const hits = Matter.Query.collides(part, terrain)
            for (let i = 0; i < hits.length; i++) {
                if (hits[i].depth > depth) depth = hits[i].depth
            }
        }
        return depth
    },
    isInsideMap() { //the center of the player is in the map, or they are deep in a thin platform or wedged in a narrow gap
        const terrain = m.playerMap()
        return Matter.Query.rayAny(terrain, m.pos, player.position) || m.mapDepth(terrain) > 15
    },
    playerMap() { //the map the player can touch, tech: ray's line left behind lets the player through from the eye's side
        return tech.isRay && m.isPassingRay ? map.filter(who => !who.isRay) : map //tech.isRay, so a pass cut short by dying doesn't carry into the next run
    },
    lastUnstuckCycle: -1000,
    unstuck() { //move the player to the last spot in their history where they weren't in the map, or to the level start if it keeps happening
        let where = { x: level.enter.x + 50, y: level.enter.y - 20 }
        if (m.cycle > m.lastUnstuckCycle + 900) {
            m.doCrouch() //test spots with the smallest player, they stand back up when their head is clear
            for (let i = 10; i < 600; i += 10) {
                const history = m.history[(simulation.cycle - i) % 600]
                if (!history) continue
                Matter.Body.setPosition(player, history.position)
                if (m.mapDepth() < 8) { //normal play stays below 6
                    where = history.position
                    break
                }
            }
        }
        m.lastUnstuckCycle = m.cycle
        Matter.Body.setVelocity(player, { x: 0, y: 0 });
        Matter.Body.setPosition(player, where);
        for (let i = 0; i < bullet.length; i++) { //move bots
            if (bullet[i].botType) {
                Matter.Body.setPosition(bullet[i], Vector.add(player.position, { x: 250 * (Math.random() - 0.5), y: 250 * (Math.random() - 0.5) }));
                Matter.Body.setVelocity(bullet[i], { x: 0, y: 0 });
            }
        }
    },
    buttonCD_jump: 0, //cool down for player buttons
    rayJumpScale: 1.75, //tech: eddy current, jump force off tech: ray's line, 3x as high
    isJumpBuffered() { //jump was pressed in the last few cycles, so tapping jump just before landing still jumps
        const cyclesSincePress = m.cycle - input.upPressCycle
        return cyclesSincePress >= 0 && cyclesSincePress < m.jumpBufferCycles
    },
    findGroundSlopes() { //the slope under each foot, the spot of ground touching the jump sensor that's farthest to that side, so it works on seams, peaks, and several blocks at once
        const x = m.side(jumpSensor.position), y = m.down(jumpSensor.position) //all in the player's own directions
        const left = x - 18 * player.scale, right = x + 18 * player.scale //not jumpSensor.bounds, they stretch in the direction the player moves
        const top = y - 6 * player.scale, bottom = y + 6 * player.scale //the sensor and a few pixels of slack
        let leftX = Infinity, leftY = 0, rightX = -Infinity, rightY = 0
        const slack = 8 * player.scale //the player's body can hold the sensor a bit off a steep slope
        let downLeft = Infinity, downRight = Infinity //the flattest ground going down to each side
        m.groundSlopeLeft = m.groundSlopeRight = 0
        for (const who of m.supports) {
            const v = who.vertices
            const centerX = m.side(who.position), centerY = m.down(who.position)
            for (let i = 0, len = v.length; i < len; i++) {
                const a = v[i], b = v[(i + 1) % len]
                const ax = m.side(a), ay = m.down(a), bx = m.side(b)
                const dx = bx - ax, dy = m.down(b) - ay
                if (dx === 0) continue
                if (dx * (dx * (centerY - ay) - dy * (centerX - ax)) <= 0) continue //an underside, the body's center is above it
                const x1 = Math.max(left, Math.min(ax, bx)), x2 = Math.min(right, Math.max(ax, bx))
                if (x1 >= x2) continue
                let slope = dy / dx
                const y1 = ay + (x1 - ax) * slope, y2 = ay + (x2 - ax) * slope
                if (Math.min(y1, y2) > bottom + slack || Math.max(y1, y2) < top - slack) continue
                if (m.isNarrowEnd(v, i)) slope = 0 //the raised end of a toggle or a thin plank faces the other way, but it's a tip, not a slope to push off
                if (slope <= 0) downLeft = Math.min(downLeft, -slope)
                if (slope >= 0) downRight = Math.min(downRight, slope)
                if (Math.abs(slope) > m.steepSlope || Math.min(y1, y2) > bottom || Math.max(y1, y2) < top) continue
                //when two surfaces reach equally far the player stands on the higher one
                if (x1 < leftX - 1 || (x1 < leftX + 1 && y1 < leftY)) {
                    leftX = x1
                    leftY = y1
                    m.groundSlopeLeft = slope
                }
                if (x2 > rightX + 1 || (x2 > rightX - 1 && y2 < rightY)) {
                    rightX = x2
                    rightY = y2
                    m.groundSlopeRight = slope
                }
            }
        }
        if (downLeft < Infinity && downRight < Infinity) m.groundSteepness = 0
        else m.groundSteepness = downRight < Infinity ? downRight : downLeft < Infinity ? -downLeft : 0
    },
    isNarrowEnd(v, i) { //the side after corner i is narrower than a foot, and the sides next to it turn back on each other, unlike a short side of a curve or a beveled corner
        const len = v.length
        const a = v[i], b = v[(i + 1) % len]
        if (Math.hypot(b.x - a.x, b.y - a.y) > 18 * player.scale) return false
        const before = v[(i + len - 1) % len], after = v[(i + 2) % len]
        const x1 = a.x - before.x, y1 = a.y - before.y, x2 = after.x - b.x, y2 = after.y - b.y
        return x1 * x2 + y1 * y2 < -0.5 * Math.hypot(x1, y1) * Math.hypot(x2, y2)
    },
    isSlopeKnown() { //the slopes under the player last through normal coyote time, but not a late air jump
        return m.onGround || m.cycle - m.lastOnGroundCycle <= 8
    },
    uphill(dir) { //how steeply the ground under the front foot rises in this direction, negative is downhill, 0 past m.steepSlope
        if (!m.isSlopeKnown()) return 0
        return dir > 0 ? -m.groundSlopeRight : m.groundSlopeLeft
    },
    downhill(dir) {
        const steep = tech.isWallJump || !m.isSlopeKnown() ? 0 : dir * m.groundSteepness //uphill() skips these
        return Math.max(0, -m.uphill(dir), steep)
    },
    jumpPush(dir, jumpForce) { //horizontal force of a jump while pressing left or right
        const slopePush = jumpForce * Math.sin(Math.atan(m.downhill(dir))) * m.slopeJumpX //along the ground's normal
        if (typeof autopilot !== "undefined" && autopilot.isOn && !input.movementKeys.size) return dir * slopePush //it plans its jumps without the lean
        //a slow player leans into the jump and pushes off toward run speed, a player already running has nothing to gain, uphill there's less grip to push against
        const grip = jumpForce * Math.max(0, m.jumpLean - Math.max(0, m.uphill(dir)))
        const toRunSpeed = 0.89 / 0.11 * m.Fx - dir * (m.side(player.velocity) - m.moverSide()) * player.mass / simulation.delta ** 2 //0.89 is the friction at run speed in m.groundControl()
        return dir * (slopePush + Math.max(0, Math.min(grip, toRunSpeed)))
    },
    moverSide() { //how fast the mover or block under the player carries them toward their right
        return m.moverX * m.standCos + m.moverY * m.standSin
    },
    walkDirection() { //1 toward the player's own right, -1 toward their left, 0 for neither or both keys, so on a ceiling left goes right on the screen
        return (input.right && !input.left) ? 1 : (input.left && !input.right) ? -1 : 0
    },
    isOnSteepSlope() { //jumps work differently on ground steeper than 45°, see m.jump()
        if (Math.abs(m.groundSteepness) <= 1.0001 || tech.isWallJump || !m.isSlopeKnown()) return false
        const x = m.side(player.position), y = m.down(player.position) + 40 * player.scale
        const downhill = x + Math.sign(m.groundSteepness) * 30 * player.scale
        return !m.isMapBetween(x, y, downhill, y) && !m.isMapBetween(x, y, downhill, y, body) //stuck between the slope and a wall, a normal jump gets them out
    },
    jump() {
        m.buttonCD_jump = m.cycle; //can't jump again until 20 cycles pass
        input.upPressCycle = -Infinity //use up the buffered jump press
        const jumpForce = m.jumpForce * (tech.isPerfectBrake && tech.isRay && m.standingOn?.isRay ? m.rayJumpScale : 1); //player jump force, tech: eddy current jumps higher off tech: ray's line
        if (m.onGround) m.findGroundSlopes()
        const isSteep = m.isOnSteepSlope()
        const dir = m.walkDirection() || (isSteep ? Math.sign(m.groundSteepness) : 0) //with no direction pressed they jump off a steep slope, not straight up
        let jumpY = -jumpForce
        if (isSteep && dir * m.groundSteepness < 0) { //pushing into it
            const degrees = Math.atan(Math.abs(m.groundSteepness)) * 180 / Math.PI
            jumpY *= Math.sqrt(Math.max(0, (m.noJumpAngle - degrees) / (m.noJumpAngle - 45))) //height goes with the jump force squared
        }
        const jumpX = dir ? m.jumpPush(dir, jumpForce) : 0
        m.jumpLeanUntil = dir ? 0 : m.cycle + m.jumpLeanCycles
        //apply a fraction of the jump force to the body the player is jumping off of
        // 0.2 * Math.max(0, Math.min(3 * (m.cycle - m.lastOnGroundCycle), Math.min(120, m.lastOnGroundCycle + m.coyoteCycles - m.cycle)))
        if (m.cycle - m.lastOnGroundCycle < 6 && !player.stickyBlock?.(m.standingOn?.parent)) {
            const reaction = 0.12 * Math.min(m.standingOn.mass, 5)
            const scale = jumpForce ? m.jumpForce / jumpForce : 1
            Matter.Body.applyForce(m.standingOn, m.pos, m.toWorld(-jumpX * scale * reaction, -jumpY * scale * reaction));
        }
        m.setForce(m.side(player.force) + jumpX, jumpY)
        //zero player y-velocity for consistent jumps, cap velocity contribution from blocks you are standing on to 10 in the vertical
        m.setVelocity(m.side(player.velocity), Math.max(-10, Math.min(m.down(m.standingOn.velocity), 10)))
    },
    moverX: 0, //used to tell the player about moving platform x velocity, this and moverY are world x and y
    moverY: 0, //y velocity of the block under the player's feet, ground friction slows the player toward it, not toward 0, so they don't float off a block moving down
    carryX: 0, //velocity toward the player's right from the block they're standing on, taken off m.Vx in m.move() so the legs don't walk in place
    carriedBy: null, //the block carrying the player last cycle, and its x velocity under their feet then
    carriedVx: 0,
    carryOnBlock() { //moving blocks carry the player standing on them, fading in from no carry at mass 5 to full carry at mass 8, lighter blocks slide easily, so walking on one drags it along, which carries the player faster, which drags it more
        const who = m.standingOn && m.standingOn.parent //a concave block is made of parts, the parent has the velocity
        const carry = m.moverX !== 0 || !who || who.isStatic || who.isMover || (m.isHolding && who === m.holdingTarget) || !body.includes(who) || !m.isRidingOn(m.standingOn) ? 0 : Math.max(0, Math.min(1, (who.mass - 5) / 3)) //0 when a mover or transport already set m.moverX, or it's not a loose block the player is riding
        if (carry === 0) {
            m.carriedBy = null
            return
        }
        const anchor = m.standSource?.name === "adhesion" ? player : jumpSensor //adhesion rotates with the block, so its center rides the spin
        const footX = anchor.position.x - who.position.x //the spot under the player's feet, on a spinning or swinging block it moves differently than the block's center
        const footY = anchor.position.y - who.position.y
        m.moverX = carry * (who.velocity.x - who.angularVelocity * footY)
        m.moverY = carry * (who.velocity.y + who.angularVelocity * footX)
        m.carryX = m.moverSide()
        //when the block turns around or changes speed, the player changes with it, like their feet grip it, instead of sliding until ground friction catches up
        if (m.carriedBy === who) m.setVelocity(m.side(player.velocity) + m.carryX - m.carriedVx, m.down(player.velocity))
        m.carriedBy = who
        m.carriedVx = m.carryX
    },
    carryOnBelt() { //a moving surface under the player's feet carries them along it, see level.belt()
        for (const part of m.supports) {
            const speed = part.parent.surfaceSpeed
            if (!speed) continue
            let x = m.standCos, y = m.standSin //clockwise around the belt is toward the player's right, (y, -x) is the way the surface faces
            const hit = Matter.Collision.collides(playerBody, part)
            if (hit) { //along the slope they're standing on
                const facing = hit.bodyA === playerBody ? hit.normal : Vector.neg(hit.normal)
                if (-m.down(facing) < 0.7) continue //touching its side
                x = -facing.y
                y = facing.x
            }
            if (!Matter.Resolver.ngIsBelt(part.parent, y, -x)) continue //only its top moves
            m.moverX += speed * x
            m.moverY += speed * y
            m.carryX = m.moverSide()
            return
        }
    },
    walkPush: 0, //how hard walking pushes back on the block carrying the player, used in the next physics step
    grippingBlocks: [], //the blocks under the player during a physics step, and their normal friction
    gripBlocks() { //before each physics step, the block under the player's feet and the blocks it's stacked on hold on tight to what they rest on, so walking doesn't slide them, and they can't be surfed on
        const push = m.walkPush
        m.walkPush = 0
        const who = m.onGround && m.standingOn?.parent
        if (!who || who.isStatic || who.isMover || (m.isHolding && who === m.holdingTarget) || !body.includes(who)) return
        const stack = m.isBlockConstrained(who) ? null : m.restingStack(who)
        if (!stack) {
            if (push && m.carriedBy === who) m.pushOffBlock(push)
            return
        }
        for (const block of stack) {
            m.grippingBlocks.push({ block, friction: block.friction, frictionStatic: block.frictionStatic })
            block.friction = Math.max(0.2, block.friction) //a block sliding at 10 takes about 15 cycles to stop
            block.frictionStatic = Math.max(5, block.frictionStatic) //it won't start sliding, even on a 40° slope
        }
    },
    restingStack(who) { //a block and the loose blocks under it, or null if it's falling, on ice, or something pushes them, like wind or a train
        const stack = [who]
        let isResting = false
        for (let i = 0; i < stack.length && i < 8; i++) {
            if (Math.abs(m.side(stack[i].force)) > 1e-12) return null
            for (const { isActive, isSensor, collision } of engine.pairs.list) {
                if (!isActive || isSensor) continue
                //Matter's normal points toward parentA
                const downNormal = m.down(collision.normal)
                const under = collision.parentA === stack[i] && downNormal < -0.7 ? collision.parentB : collision.parentB === stack[i] && downNormal > 0.7 ? collision.parentA : null
                if (!under || under === player) continue
                if (under.isMover && under.surfaceSpeed === null) return null //a train, not a belt
                const isLoose = !under.isStatic && body.includes(under)
                if (!isLoose && under.friction < 0.01) continue
                isResting = true
                if (isLoose && !stack.includes(under)) stack.push(under)
            }
        }
        return isResting ? stack : null
    },
    releaseBlocks() { //after each physics step, so nothing else sees the extra friction
        for (const { block, friction, frictionStatic } of m.grippingBlocks) {
            block.friction = friction
            block.frictionStatic = frictionStatic
        }
        m.grippingBlocks.length = 0
    },
    pushOffBlock(force) { //walking pushes a swaying block the other way, so they can't drag it along and surf on it faster and faster
        const push = m.toWorld(-force * Math.min(1, m.carriedBy.mass - 5), 0) //fades in from mass 5, where the carry starts, to a full push at 6, a weaker push still lets them surf
        m.carriedBy.force.x += push.x //at the block's center, so it doesn't tip
        m.carriedBy.force.y += push.y
    },
    isRidingOn(part) { //the surface under the player is no steeper than 45°, steeper they're touching its side, like walking into a small triangle, and pushing it would carry them along with the push, faster and faster
        //walking up a gentler slope pushes a light wedge ahead of them the same way, the carry starting at mass 5 keeps those out, a heavier block tilting as it swings carries them while they walk with it
        const hit = Matter.Collision.collides(playerBody, part)
        if (!hit) return false
        const facing = hit.bodyA === playerBody ? hit.normal : Vector.neg(hit.normal) //which way the surface under them faces, Matter's normal points toward bodyA
        return -m.down(facing) > 0.7
    },
    groundControl() {
        if (m.landingUntil > m.cycle) return
        m.carryOnBlock()
        m.carryOnBelt()
        const moveX = m.side(player.velocity) - m.moverSide() //account for mover platforms
        const dir = m.walkDirection()
        //check for crouch or jump
        if (m.crouch) {
            if (!(input.down) && m.checkHeadClear() && m.hardLandCD < m.cycle) m.undoCrouch();
        } else if (input.down || m.hardLandCD > m.cycle) {
            m.doCrouch(); //on ground && not crouched and pressing s or down
        } else if (m.buttonCD_jump + 20 < m.cycle && (m.isJumpBuffered() || input.up && !m.isAutopilotHoldingJump())) {
            // console.log("ground", m.groundCount, player.speed, player.velocity)
            m.jump()
        }
        const sideBefore = m.side(player.velocity)
        const walkForce = dir * m.Fx * (dir * moveX < 2 ? 1.5 : 1) //extra force to start moving or turn around
        if (dir) {
            m.addForce(walkForce, 0)
        } else {
            const stoppingFriction = 0.92; //come to a stop if no move key is pressed
            Matter.Body.setVelocity(player, { x: m.moverX * 0.08 + player.velocity.x * stoppingFriction, y: m.moverY * 0.08 + player.velocity.y * stoppingFriction });
        }

        if (Math.abs(moveX) > 4) { //come to a stop if fast     // if (player.speed > 4) { //come to a stop if fast 
            const stoppingFriction = (m.crouch && (input.down || !m.checkHeadClear())) ? 0.65 : 0.89; // this controls speed when crouched 
            Matter.Body.setVelocity(player, { x: m.moverX * (1 - stoppingFriction) + player.velocity.x * stoppingFriction, y: m.moverY * (1 - stoppingFriction) + player.velocity.y * stoppingFriction });
        }
        //at a steady run the ground friction cancels the walking force, so the block is only pushed while the player changes speed, see gripBlocks()
        m.walkPush = dir && m.carriedBy ? walkForce + (m.side(player.velocity) - sideBefore) * player.mass / simulation.delta ** 2 : 0
        m.moverX = 0 //reset the level mover offset
        m.moverY = 0
    },
    isAutopilotHoldingJump() { //holding a jump in the air must not launch another one when the feet catch a ledge
        return typeof autopilot !== "undefined" && autopilot.isOn && autopilot.flight?.isJumped &&
            autopilot.flight.airJumpAt === undefined && !autopilot.pending?.isJump && !input.movementKeys.size
    },
    airControl() {
        m.moverX = 0 //a mover's speed from before the player left it, so it doesn't nudge them on landing
        m.moverY = 0
        m.carriedBy = null
        if (m.crouch && m.cycle % 5 === 0 && m.checkHeadClear()) {
            m.undoCrouch();
            m.yOffGoal = m.yOffWhen.jump;
        }
        //check for coyote time jump
        if (input.up && m.buttonCD_jump + 20 < m.cycle && m.lastOnGroundCycle + m.coyoteCycles > m.cycle && !m.isAutopilotHoldingJump()) {
            // console.log("air", m.groundCount, player.speed, player.velocity)
            m.jump()
        }
        //pressing a direction just after jumping still angles the jump
        if (m.cycle <= m.jumpLeanUntil && input.left !== input.right) {
            m.jumpLeanUntil = 0
            m.addForce(m.jumpPush(m.walkDirection(), m.jumpForce), 0)
        }
        //check for short jumps   //moving up   //recently pressed jump  //but not pressing jump key now
        if (m.buttonCD_jump + 60 > m.cycle && !(input.up) && m.Vy < 0) {
            m.setVelocity(m.side(player.velocity), m.down(player.velocity) * m.shortJumpDamp); //reduce player y-velocity every cycle
        }
        //hang at the top of a jump while holding jump
        if (input.up && m.buttonCD_jump + 60 > m.cycle && Math.abs(m.down(player.velocity)) < m.apexSpeed) m.addGravity(m.apexGravity - 1)
        m.ceilingCornerSlide()
        m.ledgeAssist()

        //turning around in the air uses extra force, like on the ground
        if (!m.holdingConstraint) {
            const vx = m.side(player.velocity)
            if (input.left) {
                if (vx > -m.airSpeedLimit / player.mass) m.addForce(-m.FxAir * (vx > 0 ? m.airTurnFx : 1), 0); // move player   left / a
            }
            if (input.right) {
                if (vx < m.airSpeedLimit / player.mass) m.addForce(m.FxAir * (vx < 0 ? m.airTurnFx : 1), 0); //move player  right / d
            }
        }
    },
    isMapAt(x, y, terrain = map) { //x and y are in the player's own directions
        return Matter.Query.point(terrain, m.toWorld(x, y)).length > 0
    },
    isMapBetween(x1, y1, x2, y2, terrain = map) { //in the player's own directions
        return Matter.Query.segmentAny(terrain, m.toWorld(x1, y1), m.toWorld(x2, y2))
    },
    ownBounds(part) { //a part's bounds in the player's own directions
        if (m.standAngle === 0) return part.bounds
        const min = { x: Infinity, y: Infinity }, max = { x: -Infinity, y: -Infinity }
        for (const vertex of part.vertices) {
            const x = m.side(vertex), y = m.down(vertex)
            if (x < min.x) min.x = x
            if (x > max.x) max.x = x
            if (y < min.y) min.y = y
            if (y > max.y) max.y = y
        }
        const vx = m.side(player.velocity), vy = m.down(player.velocity) //Matter's bounds stretch the way a body moves
        if (vx > 0) max.x += vx
        else min.x += vx
        if (vy > 0) max.y += vy
        else min.y += vy
        return { min, max }
    },
    ceilingCornerSlide() { //jumping into the edge of a ceiling slides the player around it over the cycles before they touch it
        if (m.isTurning()) return
        const v = { x: m.side(player.velocity), y: m.down(player.velocity) } //all in the player's own directions
        if (v.y > -1) return
        const terrain = m.playerMap()
        const ahead = 4 //cycles to look ahead for a ceiling corner
        for (const part of [playerHead, playerBody]) { //the body is wider than the head, so check the corners of both
            const bounds = m.ownBounds(part)
            const top = bounds.min.y
            const left = bounds.min.x + 1
            const right = bounds.max.x - 1
            const isHitAhead = x => m.isMapBetween(x, top, x + ahead * v.x, top + ahead * v.y, terrain) //this corner's path, so thin platforms aren't skipped
            const isLeftBlocked = isHitAhead(left)
            if (isLeftBlocked === isHitAhead(right)) continue //clear above, or a gap narrower than the player
            const dir = isLeftBlocked ? 1 : -1 //slide away from the blocked side
            const edge = isLeftBlocked ? left : right
            //a stationary side probe is a point, including its boundary, rather than an open segment
            if (v.x === 0 ? m.isMapAt(edge, top, terrain) : m.isMapBetween(edge, top, edge + ahead * v.x, top, terrain)) continue //a wall beside the player, not a ceiling above them
            const vx = dir * v.x < 0 ? 0 : v.x //stop steering into the ceiling's edge, like bumping into its side
            let cycles = 1 //cycles until this corner reaches the ceiling
            while (cycles < ahead && !m.isMapAt(edge + cycles * vx, top + cycles * v.y, terrain)) cycles++
            const x = edge + cycles * vx //where the corner meets the ceiling
            const y = top + cycles * v.y
            if (m.isMapAt((left + right) / 2 + cycles * vx, y, terrain)) return //the ceiling covers the middle of the player
            const maxSlide = m.ceilingSlide * player.scale
            if (m.isMapAt(x + dir * maxSlide, y, terrain)) return //the ceiling's edge is too far in to slide around
            if (vx !== v.x) m.setVelocity(0, v.y)
            if (!m.isMapAt(x, y, terrain)) return //stopping the steering was enough
            let slide = 1
            while (slide < maxSlide && m.isMapAt(x + dir * slide, y, terrain)) slide++
            const shift = dir * (slide + 1) / cycles //spread the slide evenly so it looks like a glancing hit
            const depth = m.mapDepth(terrain)
            Matter.Body.setPosition(player, Vector.add(player.position, m.toWorld(shift, 0)))
            if (m.mapDepth(terrain) > depth) Matter.Body.setPosition(player, Vector.add(player.position, m.toWorld(-shift, 0))) //undo if it pushed the player into the map
            return
        }
    },
    ledgeAssist() { //pressing into a ledge the player barely missed climbs them up until their slanted foot rides over the corner
        const dir = m.walkDirection()
        const vx = m.side(player.velocity), vy = m.down(player.velocity)
        if (!dir || vy > 8 || m.isTurning()) return //falling too fast to catch the ledge
        const bounds = m.ownBounds(playerBody)
        const x = (dir > 0 ? bounds.max.x : bounds.min.x) + dir * (Math.max(0, dir * vx) + 2) //just ahead of the player next cycle
        const foot = bounds.max.y
        const terrain = m.playerMap()
        const footSlant = 12 * player.scale //the slanted bottom of the player rides up over corners lower than this
        if (m.isMapAt(x, foot - footSlant, terrain) && !m.isMapAt(x, foot - m.ledgeStep * player.scale, terrain)) { //a ledge, not a wall too tall to step onto
            m.setVelocity(vx, Math.min(vy, -m.ledgeClimbSpeed * player.scale))
        }
    },
    printBlock() {
        const sides = Math.floor(4 + 6 * Math.random() * Math.random())
        body[body.length] = Matter.Bodies.polygon(m.pos.x, m.pos.y, sides, 8, {
            friction: 0.05,
            frictionAir: 0.001,
            collisionFilter: { category: 0, mask: 0 }, //no collision because player is holding
            classType: "body",
            isPrinted: true,
            radius: 10, //used to grow and warp the shape of the block
            density: 0.001,
        });
        const who = body[body.length - 1]
        Composite.add(engine.world, who); //add to world
        lastTouchedBlock = who
        m.throwCharge = 4;
        m.holdingTarget = who
        m.isHolding = true;
    },
    growPrintedBlock() { //additive manufacturing, grow and warp a printed block while holding the field button
        const who = m.holdingTarget
        if (!who?.isPrinted || who.isImmutable) return
        who.radius += Math.min(1.1, 1.3 / who.mass) //growth slows as it gets heavier
        const r1 = who.radius * (1 + 0.12 * Math.sin(m.cycle * 0.11))
        const r2 = who.radius * (1 + 0.12 * Math.cos(m.cycle * 0.11))
        let angle = (m.cycle * 0.01) % (2 * Math.PI) //rotate the object
        const vertices = []
        for (let i = 0, len = who.vertices.length; i < len; i++) {
            angle += 2 * Math.PI / len
            vertices.push({ x: who.position.x + r1 * Math.cos(angle), y: who.position.y + r2 * Math.sin(angle) })
        }
        Matter.Body.setVertices(who, vertices)
        m.definePlayerMass(m.holdingMass(who))
        m.fieldUpgrades[4].endoThermic(0.01)
    },
    alive: false,
    isSwitchingWorlds: false,
    switchWorlds(giveTech = "") {
        if (!m.isSwitchingWorlds) {
            let totalTech = 0;
            const keep = tech.nonDemolition //localization: your "field", "gun", or other "tech" don't change
            powerUps.boost.endCycle = 0
            simulation.isTextLogOpen = false; //prevent console spam
            if (keep) {
                //only remove the tech that aren't kept, giving kept tech back would repeat their one time effects
                for (const t of tech.tech.slice()) {
                    if (t.count > 0 && (t.isLore || (!t.isAltRealityTech && !tech.isNonDemolitionKept(t)))) {
                        if (!t.isLore && !t.isNonRefundable) totalTech += t.count
                        t.remove()
                        if (!t.isInstant) tech.totalCount -= t.count
                        t.count = 0
                        if (tech.zeitgeistRemoveName === t.name) tech.zeitgeistRemoveName = null
                    }
                }
                lore.techCount = 0
                if (keep !== "tech") { //other tech are randomized, so also reset what they leave behind like resetAllTech does
                    tech.duplication = 0
                    tech.emptySetCount = 0
                    tech.eigenMemory = null
                    tech.pauseEjectTech = 2
                    powerUps.retainList = []
                    powerUps.setPowerUpMode()
                }
            } else {
                const addBack = []
                for (let i = tech.tech.length - 1; i > -1; i--) {
                    if (tech.tech[i].count > 0 && !tech.tech[i].isLore && !tech.tech[i].isNonRefundable) {
                        if (tech.tech[i].isAltRealityTech) {
                            addBack.push(tech.tech[i].name)
                        } else {
                            totalTech += tech.tech[i].count
                        }
                    }
                }
                tech.resetAllTech(false) //keep the run's mob/boss spawn order intact across alternate realities
                // if (giveTech) tech.giveTech(giveTech) //give many worlds back
                for (let i = 0; i < addBack.length; i++) tech.giveTech(addBack[i])
            }
            const world = typeof seedRng !== "undefined" ? seedRng.nextWorld() : { world: 0, branch: "", random: Math.random }
            const rand = world.random
            const isQubitChanged = powerUps.qubit.switchWorlds(!!keep, rand) //resetAllTech wiped the qubits' damage taken, unless localization skipped it

            b.clearProjectiles()

            //randomize
            if (keep !== "tech") powerUps.research.count = Math.floor(powerUps.research.count * (0.5 + 1.5 * rand()))
            if (keep !== "field") m.coupling = Math.floor(m.coupling * (0.5 + 1.5 * rand()))
            //randomize health
            m.health = m.health * (1 + 0.5 * (rand() - 0.5))
            if (m.health > 1) m.health = 1;
            //randomize field
            if (keep !== "field") {
                const fields = [] //not field emitter or fields only found in lore
                for (let i = 1; i < m.fieldUpgrades.length; i++) if (!m.fieldUpgrades[i].isLoreField) fields.push(i)
                m.setField(fields[Math.floor(rand() * fields.length)])
            }
            if (keep !== "gun") {
                //removes guns and ammo
                b.inventory = [];
                b.activeGun = null;
                b.inventoryGun = 0;
                for (let i = 0, len = b.guns.length; i < len; ++i) {
                    b.guns[i].have = false;
                    if (b.guns[i].ammo !== Infinity) {
                        b.guns[i].ammo = 0;
                        b.guns[i].onAmmoReset?.();
                    }
                }
                b.resetAmmoPacks()
                //give random guns
                // const totalGuns = 1 + Math.floor(b.inventory.length * (0.5 + 1.5 * rand()))
                const totalGuns = 1 + Math.floor(rand() * rand() * 7)
                for (let i = 0; i < totalGuns; i++) b.giveGuns("random", 22, rand)

                //randomize ammo based on ammo/ammoPack count
                for (let i = 0, len = b.inventory.length; i < len; i++) {
                    if (b.guns[b.inventory[i]].ammo !== Infinity) b.guns[b.inventory[i]].ammo = Math.floor(b.guns[b.inventory[i]].ammo * (0.25 + rand() + rand() + rand()))
                }
            }

            simulation.queueAction({ type: "reality tech", remaining: totalTech, keep })

            if (tech.isAltRealitySpawn) {
                // powerUps.spawn(m.pos.x - 10, m.pos.y, powerUps.healGiveMaxEnergy ? "Casimir" : "heal", false)
                powerUps.spawn(m.pos.x - 20, m.pos.y, "boost", false)
                powerUps.spawn(m.pos.x - 10, m.pos.y, "coupling", false)
                powerUps.spawn(m.pos.x, m.pos.y, tech.isBoostReplaceAmmo ? "boost" : "ammo", false)
                powerUps.spawn(m.pos.x + 10, m.pos.y, "research", false)
                powerUps.spawn(m.pos.x + 20, m.pos.y, "Casimir", false)
                powerUps.spawn(m.pos.x + 30, m.pos.y, "qubit", false)
                //random bullets

                const where = m.pos
                const things = [
                    () => { //spore
                        b.spore(where)
                    },
                    () => { //worm
                        b.worm(where)
                    },
                    () => { //flea
                        const speed = 10 + 5 * rand()
                        const angle = 2 * Math.PI * rand()
                        b.flea(where, {
                            x: speed * Math.cos(angle),
                            y: speed * Math.sin(angle)
                        })
                    },
                    () => { // drones
                        b.drone(where)
                    },
                    () => { // ice IX
                        b.iceIX(1, rand() * 2 * Math.PI, where)
                    },
                    () => { //missile
                        b.missile(where, -Math.PI / 2 + 0.5 * (rand() - 0.5), 0, 1)
                    },
                    () => { //super ball
                        const speed = 36
                        const angle = 2 * Math.PI * rand()
                        b.superBall(where, {
                            x: speed * Math.cos(angle),
                            y: speed * Math.sin(angle)
                        }, 11 * tech.bulletSize)
                    },
                ]
                for (let i = 0; i < 5; i++) things[Math.floor(rand() * things.length)]()

            }
            b.respawnBots();
            // for (let i = 0; i < randomBotCount; i++) b.randomBot()
            simulation.makeGunHUD(); //update gun HUD
            simulation.updateTechHUD();
            m.displayHealth();
            simulation.isTextLogOpen = true;
            if (world.branch) simulation.inGameConsole(`<span class='color-var'>Math</span>.seed <span class='color-symbol'>=</span> ${seedRng.escape(world.branch)} <em>//parallel universe</em>`)
            if (isQubitChanged) simulation.inGameConsole(`${powerUps.orb.qubit(1)} <span class='color-var'>powerUps</span>.qubit.count <span class='color-symbol'>=</span> ${powerUps.qubit.count} <em>//alternate reality</em>`)
            m.drop();
            if (simulation.paused) build.pauseGrid() //update the build when paused
        }
    },
    death() {
        simulation.resetScreenMirror()
        if (levelEditor.isActive) return levelEditor.respawn() //back to the spawn instead of ending the run
        if (tech.isEigenstate && m.eigen.deathCount === 0) {
            m.eigen.deathCount++
            m.eigen.isAlive[m.eigen.state] = false
            m.eigen.swap()
            simulation.inGameConsole(`<em>//your other state died</em>`)
            simulation.inGameConsole(`<span class='color-var'>m</span>.eigen.isAlive<span class='color-symbol'>[</span>m.eigen.state<span class='color-var'>]</span> <span class='color-var'>=</span> false `)
            // m.addHealth(1)
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].name === "eigenstate") {
                    powerUps.ejectTech(i, true)
                    break
                }
            }
            tech.eigenMemory = null //the dead state is gone, so finding eigenstate again makes a new one
            for (let i = 0; i < tech.tech.length; i++) { //stops optimization from swapping back to eigenstate to revive your other state
                if (tech.tech[i].name === "optimization") {
                    powerUps.ejectTech(i, true)
                    break
                }
            }
        } else if (tech.isImmortal && tech.isImmortalRewind && saveGame.isRewindable()) { //self-locating uncertainty, load this level's checkpoint instead of an alternate reality
            m.health = 1 //stay alive until the checkpoint loads
            m.displayHealth()
            saveGame.rewind(save => {
                tech.isImmortalRewind = false //only works once, set after loading or the checkpoint would turn it back on
                saveGame.pendingMessage = `<span class='color-var'>saveGame</span>.rewind() <em>//self-locating uncertainty</em>` //players can type this in the console too
            })
        } else if (tech.isImmortal) { //if player has the immortality buff, spawn on the same level with randomized damage
            //remove immortality tech
            // for (let i = 0; i < tech.tech.length; i++) {
            //     if (tech.tech[i].name === "quantum immortality") tech.removeTech(i)
            // }

            m.setMaxHealth()
            m.health = 1;
            // m.addHealth(1)

            simulation.wipe = function () { //set wipe to have trails
                ctx.fillStyle = "rgba(255,255,255,0)";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            level.isFlipped = false
            simulation.clearNow = true; //triggers a map reset

            m.switchWorlds()
            const swapPeriod = 1000
            for (let i = 0, len = 5; i < len; i++) {
                setTimeout(function () {
                    simulation.wipe = function () { //set wipe to have trails
                        ctx.fillStyle = "rgba(255,255,255,0)";
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                    // simulation.clearNow = true; //triggers a map reset
                    // m.switchWorlds()
                    simulation.isTextLogOpen = true;
                    simulation.inGameConsole(`simulation.amplitude <span class='color-symbol'>=</span> 0.${len - i - 1}`, swapPeriod);
                    simulation.isTextLogOpen = false;
                    simulation.wipe = function () { //set wipe to have trails
                        ctx.fillStyle = `rgba(255,255,255,${(i + 1) * (i + 1) * 0.006})`;
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                }, (i + 1) * swapPeriod);
            }
            setTimeout(function () {
                simulation.wipe = function () { //set wipe to normal
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                }
                simulation.isTextLogOpen = true;
                simulation.inGameConsole("simulation.amplitude <span class='color-symbol'>=</span> null");
                tech.isImmortal = false //disable future immortality
            }, 6 * swapPeriod);
        } else if (m.alive) { //normal death code here
            const killer = m.damageSource
            if (!simulation.isTraining) { //dying in a training run keeps the saved run, the next run's bonus tech, and the entanglement from the last real run
                if (!simulation.isCheating && localSettings.isAllowed) {
                    localSettings.levelsClearedLastGame = level.levelsCleared
                    localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                }
                m.storeTech()
                saveGame.clearAutosave() //a run that ended can't be continued
            }
            level.pendingTransfers = null;
            m.alive = false;
            if (typeof lore !== "undefined") lore.stopTrainingSpeech?.();
            simulation.paused = true;
            m.health = 0;
            simulation.ephemera = []
            document.getElementById("defense-bar").style.display = "none"; //hide defense
            m.displayHealth();
            m.deathSummary(killer)
            document.getElementById("fade-out").style.opacity = 0.9; //slowly fade to 90% white on top of canvas
            setTimeout(function () {
                document.getElementById("text-log").style.display = "none"
                document.getElementById("text-log").style.zIndex = ""
                Composite.clear(engine.world);
                Engine.clear(engine);
                simulation.splashReturn();
            }, 5000);
        }
    },
    deathSummary(killer) { //the end of a run in the in-game console, above the fade out: levels cleared and what killed the player
        const log = document.getElementById("text-log")
        log.style.display = "none"
        if (simulation.isTraining) return
        simulation.isTextLogOpen = true //show the summary even if a cutscene or tech temporarily closed the console
        simulation.lastLogTime = 0 //starts a new console instead of adding to the last messages
        simulation.inGameConsole(`<span class='color-var'>level</span>.levelsCleared <span class='color-symbol'>=</span> ${level.levelsCleared}`, Infinity)
        const name = killer?.mobName || killer?.spawnName
        const shooter = killer?.madeBy && killer.madeBy !== name ? killer.madeBy : null //a mob's bullet names the mob that shot it
        if (name) simulation.inGameConsole(`<span class='color-var'>m</span>.killedBy <span class='color-symbol'>=</span> "<span class='color-text'>${shooter || name}</span>"${shooter ? ` <em>//${name}</em>` : ""}`, Infinity)
        const seedLabel = seedRng.worldCount ? `${Math.initialSeed}#${seedRng.worldCount}` : Math.initialSeed
        if (seedLabel) simulation.inGameConsole(`<span class='color-var'>Math</span>.seed <span class='color-symbol'>=</span> ${seedRng.escape(seedLabel)}`, Infinity)
        log.style.zIndex = 3 //above #fade-out
    },
    storeTech() {
        let i, len //store a copy of your tech,  it will show up at your location next run in the entanglement power up
        if (localSettings.isAllowed && !simulation.isCheating) {
            const gunList = [] //store gun names
            for (i = 0, len = b.inventory.length; i < len; i++) gunList.push(b.inventory[i])
            const techList = [] //store tech names
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].count > 0 && !tech.tech[i].isNonRefundable) techList.push(tech.tech[i].name)
            }
            if (techList.length) {
                localSettings.entanglement = {
                    fieldIndex: m.fieldMode,
                    gunIndexes: gunList,
                    techIndexes: techList,
                    position: {
                        x: m.pos.x,
                        y: m.pos.y
                    },
                    levelName: level.levels[level.onLevel],
                    isHorizontalFlipped: simulation.isHorizontalFlipped
                }
                if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
            }
        }
    },
    health: 0,
    maxHealth: 1, //set in simulation.reset()
    drawHealth() {
        if (m.health < 1) {
            ctx.fillStyle = "rgba(100, 100, 100, 0.5)";
            ctx.fillRect(m.pos.x - m.radius, m.meterY(), 60, 10);
            ctx.fillStyle = "#f00";
            ctx.fillRect(
                m.pos.x - m.radius,
                m.meterY(),
                60 * m.health,
                10
            );
        }
    },
    healthBarWidth(health) { //px width of a health bar, linear up to 1 health, then approaches the window width but never reaches it
        if (health <= 1) return 300 * health
        const fullWidth = Math.max(300, window.innerWidth - 30)
        const extra = health - 1
        return 300 + (fullWidth - 300) * extra / (extra + 4) //4 makes 7 health cover about 2/3 of the screen
    },
    displayHealth() {
        let id
        id = document.getElementById("health");
        // health display is a x^1.5 rule to make it seem like the player has lower health 
        id.style.width = Math.floor(m.healthBarWidth(m.maxHealth) * Math.pow(Math.max(0, m.health) / m.maxHealth, 1.4)) + "px";
        if (m.health < 0) {
            id.style.borderRightColor = "#f00"
        } else if (m.health === m.maxHealth) {
            id.style.borderRightColor = "rgb(9, 245, 166)"
            // id.style.borderRightColor = "pink"
        } else {
            id.style.borderRightColor = "rgb(51, 162, 125)"
        }
        //css animation blink if health is low
        // if (m.health < 0.3) {
        //     id.classList.add("low-health");
        // } else {
        //     id.classList.remove("low-health");
        // }
    },
    addHealth(heal) {
        if (!tech.isEnergyHealth) {
            heal *= simulation.healScale * (level.isLowHeal ? (simulation.difficultyOptions.isStrongerConstraints ? 0.3 : 0.5) : 1);
            heal = Math.min(heal, m.maxHealth - m.health)
            m.health += heal
            // if (m.health > m.maxHealth) m.health = m.maxHealth;
            m.displayHealth();
            simulation.dmgNumbers({ x: m.pos.x, y: m.pos.y - 13 }, Math.ceil(100 * heal).toFixed(0), "rgba(0, 238, 187,", 60, true)
        }
    },
    baseHealth: 1,
    setMaxHealth(isMessage) {
        m.maxHealth = m.baseHealth + tech.extraMaxHealth + 6 * tech.isFallingDamage
        m.maxHealth /= m.fieldUpgrades[1].energyHealthRatio
        if (level.isReducedHealth) {
            const scale = (simulation.difficultyOptions.isStrongerConstraints) ? 0.3 : 0.6
            level.reducedHealthLost = Math.max(0, m.health - m.maxHealth * scale)
            m.maxHealth *= scale
        }

        document.getElementById("health-bg").style.width = `${Math.floor(m.healthBarWidth(m.maxHealth))}px`
        document.getElementById("defense-bar").style.width = Math.max(0, Math.floor(m.healthBarWidth(m.maxHealth) * (1 - m.defense()))) + "px";

        if (isMessage) simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-h' data-help='health'>maxHealth</span> <span class='color-symbol'>=</span> ${m.maxHealth.toFixed(2)}`)
        if (m.health > m.maxHealth) m.health = m.maxHealth;
        m.displayHealth();
    },
    lastDamageCycle: 0, //the red screen fades once a step goes by without damage
    immuneCycle: 0, //used in engine
    lastCalculatedDamage: 0, //used to decided if damage bar needs to be redrawn  (in simulation.checks)
    lastCalculatedDefense: 0, //used to decided if defense bar needs to be redrawn  (in simulation.checks)
    damageDone: 1,
    damageReduction: 1,
    defense() {
        if (tech.isHyperpolarisation || m.skin?.isPolarDefense) m.skin.updatePolarDefense()
        let dmg = m.damageReduction * powerUps.difficulty.damageReduction
        if (tech.proportionality !== null) dmg *= Math.pow(tech.proportionality, 1.631)
        if (tech.isEnergyDefense && m.energy > 1.99) dmg *= 0.1
        if (powerUps.boost.isDefense && powerUps.boost.endCycle > simulation.cycle) dmg *= 0.3
        if (tech.isMaxHealthDefense && (m.health === m.maxHealth || (tech.isEnergyHealth && m.energy > m.maxEnergy - 0.01))) dmg *= 0.1
        if (tech.isDiaphragm) dmg *= 0.6 + 0.4 * Math.sin(m.cycle * 0.01);
        if (tech.isHarmDarkMatter) dmg *= (tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 0.25 / 2.2 : 0.15625) : 0.3
        if (m.fieldMode === 0) dmg *= 0.992 ** m.coupling
        if (m.fieldMode === 3) dmg *= 0.977 ** m.coupling
        if (tech.isHarmReduceNoKill && m.lastKillCycle + 300 < m.cycle) dmg *= 0.3
        if (tech.isAddBlockMass && (m.isHolding || b.guns[10].charge > 0)) dmg *= 0.1
        if (tech.isSpeedHarm && (tech.speedAdded + player.speed) > 0.1) dmg *= 1 - Math.min((tech.speedAdded + player.speed) * 0.01583, 0.95) //capped at speed of 60
        if (tech.isHarmReduce && input.field) dmg *= 0.1
        if (tech.isNeutronium && input.field && m.fieldCDcycle < m.cycle) dmg *= 0.05
        if (tech.isBotArmor) dmg *= 0.96 ** b.totalBots(0.5)
        if (tech.isHarmArmor && m.lastHarmCycle + 600 > m.cycle) dmg *= 0.5;
        if (tech.isNoFireDefense && m.cycle > m.lastFireFieldCycle + 120) dmg *= 0.3
        if (tech.isTurret && m.crouch) dmg *= 0.3;
        if (tech.isFirstDer && b.inventory[0] === b.activeGun) dmg *= 0.85 ** b.inventory.length
        if (tech.isScaleInvariance && player.scale < m.skin.baseScale()) dmg *= tech.isBijection ? 0.5 : 0.7
        if (tech.isLargePortal) dmg *= 0.6
        if (tech.isLowHealthDefense) dmg *= Math.pow(0.2, Math.max(0, 1 - (tech.isEnergyHealth ? m.energy / m.maxEnergy : m.health / m.maxHealth)))
        if (tech.isRemineralize) {
            //reduce mineral percent based on time since last check
            const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
            tech.mineralLastCheck = simulation.cycle
            tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
            tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);
            dmg *= tech.mineralDamageReduction
        }
        if (tech.isInPilot && m.fieldOn && Vector.magnitude(Vector.sub(m.fieldPosition, m.pos)) < m.fieldRadius + 100) dmg *= 0.25
        if (tech.isHolonomy && m.fieldMode === 9) dmg *= m.fieldUpgrades[9].holonomyDefense()
        if (tech.isPhosphorescence && tech.phosphorescenceDefenseEnd > m.cycle) dmg *= 0.1
        // return tech.isEnergyHealth ? Math.pow(dmg, 0.7) : dmg //defense has less effect
        // dmg *= m.fieldHarmReduction
        return dmg * m.fieldHarmReduction
    },
    rewind(steps) { // m.rewind(Math.floor(Math.min(599, 137 * m.energy)))
        if (tech.isRewindGrenade) {
            const immunityDuration = 50
            const immunityCycle = m.cycle + immunityDuration + 10 + tech.isPetalsExplode * 30 + tech.isCircleExplode * 21
            if (m.immuneCycle < immunityCycle) m.immuneCycle = immunityCycle; //player is immune to damage until after grenades might explode...

            for (let i = 1, len = Math.floor(4 + steps / 40); i < len; i++) {
                b.grenade(Vector.add(m.pos, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) }), -i * Math.PI / len) //fire different angles for each grenade
                const who = bullet[bullet.length - 1]

                if (tech.isNeutronBomb) {
                    Matter.Body.setVelocity(who, { x: who.velocity.x * 0.3, y: who.velocity.y * 0.3 });
                } else if (tech.isVacuumBomb) {
                    Matter.Body.setVelocity(who, { x: who.velocity.x * 0.5, y: who.velocity.y * 0.5 });
                    who.endCycle = simulation.cycle + immunityDuration

                } else if (tech.isRPG) {
                    who.endCycle = simulation.cycle + 10
                } else {
                    Matter.Body.setVelocity(who, { x: who.velocity.x * 0.5, y: who.velocity.y * 0.5 });
                    who.endCycle = simulation.cycle + immunityDuration
                }
            }
        }

        let history = m.history[(simulation.cycle - steps) % 600]
        Matter.Body.setPosition(player, history.position);
        Matter.Body.setVelocity(player, { x: history.velocity.x, y: history.velocity.y });
        m.yOff = history.yOff
        if (m.yOff < 48) {
            m.doCrouch()
        } else {
            m.undoCrouch()
        }

        // b.activeGun = history.activeGun
        // for (let i = 0; i < b.inventory.length; i++) {
        //     if (b.inventory[i] === b.activeGun) b.inventoryGun = i
        // }
        // simulation.updateGunHUD();
        // simulation.boldActiveGunHUD();

        // move bots to player's new position
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType) {
                Matter.Body.setPosition(bullet[i], Vector.add(player.position, { x: 250 * (Math.random() - 0.5), y: 250 * (Math.random() - 0.5) }));
                Matter.Body.setVelocity(bullet[i], { x: 0, y: 0 });
            }
        }
        m.energy = Math.max(m.energy - steps / 330, 0.01)
        if (m.immuneCycle < m.cycle + m.collisionImmuneCycles) m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage for 30 cycles

        let isDrawPlayer = true
        const shortPause = function () {
            if (m.lastDamageCycle < m.cycle) {
                document.getElementById("dmg").style.transition = "opacity 1s";
                document.getElementById("dmg").style.opacity = "0";
            } else {
                requestAnimationFrame(shortPause);
                if (isDrawPlayer) {
                    isDrawPlayer = false
                    ctx.save();
                    ctx.globalCompositeOperation = "lighter";
                    ctx.translate(canvas.width2, canvas.height2); //center
                    ctx.scale(simulation.zoom / simulation.edgeZoomOutSmooth, simulation.zoom / simulation.edgeZoomOutSmooth); //zoom in once centered
                    ctx.translate(-canvas.width2 + m.transX, -canvas.height2 + m.transY); //translate
                    for (let i = 1; i < steps; i++) {
                        history = m.history[(simulation.cycle - i) % 600]
                        Object.assign(m.pos, m.historyPos(history))
                        m.yOff = history.yOff
                        m.draw();
                    }
                    ctx.restore();
                    m.resetHistory()
                }
            }
        };

        if (m.lastDamageCycle < m.cycle) requestAnimationFrame(shortPause);
        simulation.hitFreeze(333)
        m.lastDamageCycle = m.cycle
        if (tech.rewindBotCount) {
            const len = steps * 0.05 * tech.rewindBotCount
            const botStep = Math.floor(steps / len)
            for (let i = 0; i < len; i++) {
                const where = m.history[(simulation.cycle - i * botStep) % 600].position //same trail as the rewind
                b.randomBot({ x: where.x + 20 * (Math.random() - 0.5), y: where.y + 20 * (Math.random() - 0.5) }, 440 + Math.floor(120 * Math.random()), false)
            }
        }
    },
    timeStop(fill = "#ccc") {
        m.immuneCycle = m.cycle + 10; //invulnerable to harm while time is stopped,  this also disables regen
        //draw field everywhere
        ctx.globalCompositeOperation = "saturation"
        ctx.fillStyle = fill;
        ctx.fillRect(-50000, -50000, 100000, 100000)
        ctx.globalCompositeOperation = "source-over"
        m.freezeTime()
    },
    freezeTime() { //put mobs, blocks, and bullets to sleep for a cycle, undone by m.wakeCheck()
        m.isTimeDilated = true;
        function sleep(who) {
            for (let i = 0, len = who.length; i < len; ++i) {
                if (!who[i].isSleeping) {
                    who[i].storeVelocity = who[i].velocity
                    who[i].storeAngularVelocity = who[i].angularVelocity
                }
                Matter.Sleeping.set(who[i], true)
            }
        }
        sleep(mob);
        sleep(body);
        sleep(bullet);
        simulation.cycle--; //pause all functions that depend on game cycle increasing
    },
    collisionImmuneCycles: 30,
    canRewindDamage(dmg) {
        return tech.isRewindAvoidDeath && m.energy > 0.85 * Math.min(1, m.maxEnergy) && dmg > 0;
    },
    takeDamage(dmg, isDefense = true) {
        if (levelEditor.isActive && levelEditor.isInvincible) return //the level editor's invincible checkbox
        if (m.canRewindDamage(dmg)) {
            const steps = Math.floor(Math.min(299, 150 * m.energy)) //150 * m.energy
            simulation.inGameConsole(`<span class='color-var'>m</span>.rewind(${steps})`)
            m.rewind(steps)
            return
        }
        m.lastHarmCycle = m.cycle
        if (tech.isDroneOnDamage && b.shotCount() < 180) { //chance to build a drone on damage from tech
            const len = Math.min((dmg - 0.045 * Math.random()) * 95, 65) / tech.droneEnergyReduction * (tech.isEnergyHealth ? 0.5 : 1)
            for (let i = 0; i < len; i++) {
                if (Math.random() < 0.5) b.drone({
                    x: m.pos.x + 30 * Math.cos(m.angle) + 100 * (Math.random() - 0.5),
                    y: m.pos.y + 30 * Math.sin(m.angle) + 100 * (Math.random() - 0.5)
                }) //spawn drone
            }
            m.fieldUpgrades[4].endoThermic(Math.min(5 * dmg, 1))
        }
        if (tech.isEnergyHealth) {
            if (isDefense) {
                dmg *= Math.pow(m.defense(), 0.6) //if you change this, search for this code and adjust it everywhere (like paradigm shift)
                dmg = Math.min(dmg, 0.49 * m.maxHealth)
            }
            m.energy -= dmg //scale damage with heal reduction difficulty
            simulation.dmgNumbers({ x: m.pos.x, y: m.pos.y - 13 }, Math.ceil(100 * dmg).toFixed(0), "rgba(0, 255, 255,", 1000 * Math.max(Math.min(0.07, dmg), 0.03), true)

            if (tech.isEnergyNoAmmo && m.energy < 0.33) {
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].name === "non-renewables") {
                        powerUps.ejectTech(i)
                        break
                    }
                }
            }
            if (tech.crouchAmmoCount && m.energy < 0.33) {
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].name === "desublimated ammunition") {
                        powerUps.ejectTech(i)
                        break
                    }
                }
            }

            if (m.energy < 0 || isNaN(m.energy)) { //taking deadly damage
                if (tech.isDeathAvoid && powerUps.research.count && !tech.isDeathAvoidedThisLevel) {

                    tech.isDeathAvoidedThisLevel = true
                    powerUps.research.changeRerolls(-1)
                    simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-r' data-help='research'>research</span><span class='color-symbol'>--</span><br>${powerUps.research.count}`)
                    powerUps.spawnDelay("heal", 16, 8);//(type, count, delay = 2, location = m.pos) {
                    m.energy = m.maxEnergy + 0.1
                    if (m.immuneCycle < m.cycle + 300) m.immuneCycle = m.cycle + 300 //disable this.immuneCycle bonus seconds
                    simulation.wipe = function () { //set wipe to have trails
                        ctx.fillStyle = "rgba(255,255,255,0.03)";
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                    setTimeout(function () {
                        simulation.wipe = function () { //set wipe to normal
                            ctx.clearRect(0, 0, canvas.width, canvas.height);
                        }
                    }, 3000);

                } else { //death
                    m.health = 0;
                    m.energy = 0;
                    m.death();
                }
                return;
            }
        } else {
            if (isDefense) {
                dmg *= m.defense()
                dmg = Math.min(dmg, 0.4 * m.maxHealth)
            }
            m.health -= dmg;
            simulation.dmgNumbers({ x: m.pos.x, y: m.pos.y - 13 }, Math.ceil(100 * dmg).toFixed(0), "rgba(255, 255, 255,", 1000 * Math.max(Math.min(0.07, dmg), 0.03), true)


            if (tech.isEnergyNoAmmo && m.health < 0.33) {
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].name === "non-renewables") {
                        powerUps.ejectTech(i)
                        break
                    }
                }
            }
            if (tech.crouchAmmoCount && m.health < 0.33) {
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].name === "desublimated ammunition") {
                        powerUps.ejectTech(i)
                        break
                    }
                }
            }
            if (m.health < 0 || isNaN(m.health)) {
                if (tech.isDeathAvoid && powerUps.research.count > 0 && !tech.isDeathAvoidedThisLevel) { //&& Math.random() < 0.5

                    m.health = 0.01
                    tech.isDeathAvoidedThisLevel = true
                    powerUps.research.changeRerolls(-1)
                    simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-r' data-help='research'>research</span><span class='color-symbol'>--</span><br>${powerUps.research.count}`)
                    setTimeout(function () {
                        powerUps.spawnDelay("heal", 16, 16);//(type, count, delay = 2, location = m.pos) {
                    }, 800);
                    simulation.ephemera.push({
                        levelsCleared: level.levelsCleared,
                        do() {
                            m.timeStop(Math.random() < 0.1 ? "#00cccc55" : "#ccc")
                            if (m.health > Math.min(0.7 * m.maxHealth, 0.7) || this.levelsCleared !== level.levelsCleared) {
                                m.wakeCheck(false); //unpause time
                                simulation.removeEphemera(this);
                                simulation.wipe = function () { //set wipe to normal
                                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                                }
                            }
                        },
                    });
                    simulation.wipe = function () { //set wipe to have trails
                        ctx.fillStyle = "rgba(255,255,255,0.3)";
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }


                } else if (tech.isNoDeath) {
                    if (tech.isDeathTech && !tech.isDeathTechTriggered) {
                        tech.isDeathTechTriggered = true
                        powerUps.spawn(player.position.x, player.position.y, "tech");
                        tech.addJunkTechToPool(0.02)
                    }
                } else {
                    m.health = 0;
                    m.displayHealth();
                    m.death();
                    return;
                }
            }
            m.displayHealth();
            document.getElementById("dmg").style.transition = "opacity 0s";
            document.getElementById("dmg").style.opacity = 0.1 + Math.min(0.6, dmg * 4);
        }
        if (dmg > 0.03) {
            m.lastHit = dmg;
            if (dmg > 0.06 / m.holdingMassScale) m.drop(); //drop block if holding  // m.holdingMassScale = 0.5 for most fields
            if (m.isCloak) m.fireCDcycle = m.cycle //forced exit cloak
        }
        const fadeDamage = function () {
            if (m.lastDamageCycle < m.cycle) {
                document.getElementById("dmg").style.transition = "opacity 1s";
                document.getElementById("dmg").style.opacity = "0";
                // canvas.style.filter = 'grayscale(0)';
            } else {
                requestAnimationFrame(fadeDamage);
            }
        };

        if (m.lastDamageCycle < m.cycle) requestAnimationFrame(fadeDamage);
        if (dmg > 0.05) { // freeze game for high damage hits
            simulation.hitFreeze(250)

            if (tech.isHarmFreeze) {
                for (let i = 0, len = mob.length; i < len; i++) mobs.statusSlow(mob[i], 480) //freeze all mobs
            }

            // simulation.ephemera.push({
            //     count: 120,
            //     do() {
            //         canvas.style.filter = `grayscale(${this.count / 120})`;
            //         this.count--
            //         if (this.count < 0) {
            //             simulation.removeEphemera(this)
            //         }
            //     }
            // })
            // canvas.style.filter = 'grayscale(1)';
        }
        m.lastDamageCycle = m.cycle
        if (level.isMobHealPlayerDamage) {
            for (let i = 0; i < mob.length; i++) {
                if (mob[i].health < 1 && mob[i].isDropPowerUp && mob[i].alive) {
                    simulation.drawList.push({
                        x: mob[i].position.x,
                        y: mob[i].position.y,
                        radius: mob[i].radius + 20,
                        color: "rgba(0,255,100,0.5)",
                        time: 10
                    });
                    mob[i].health += dmg * (simulation.difficultyOptions.isStrongerConstraints ? 10 : 5)
                    if (mob[i].health > 1) mob[i].health = 1
                }
            }
        }
        // if (!noTransition) {
        //   document.getElementById("health").style.transition = "width 0s ease-out"
        // } else {
        //   document.getElementById("health").style.transition = "width 1s ease-out"
        // }
    },
    buttonCD: 0, //cool down for player buttons
    // *********************************************
    // ****** drawing player and skins *************
    // *********************************************
    drawLeg(stroke) { },
    drawToes(length, drop, rise = 0) { //two toe lines from the foot that lie along a slope and keep their length, rise moves where they start
        const slope = m.legSlope * m.flipLegs //legs are drawn mirrored when facing left
        const toeX = length / Math.sqrt(1 + slope * slope)
        const toeY = toeX * slope
        ctx.moveTo(m.foot.x, m.foot.y + rise);
        ctx.lineTo(m.foot.x - toeX, m.foot.y + drop - toeY);
        ctx.moveTo(m.foot.x, m.foot.y + rise);
        ctx.lineTo(m.foot.x + toeX, m.foot.y + drop + toeY);
    },
    legStepPull(slope, gap = m.legGap) { //how far along the ground line the step centers, steeper slopes pull it up toward the hips so the lower foot can still reach
        return -(gap + 10 * Math.min(1.5, slope * slope)) * slope / Math.sqrt(1 + slope * slope) //not much past 50°, or the feet end up by the hips and the knees go into the ground
    },
    fitLeg(pose, reach, ux, uy) { //keeps the foot a distance from the hip that the leg can bend to, returns that distance, ux and uy point along the ground
        const x = pose.foot.x - pose.hip.x, y = pose.foot.y - pose.hip.y
        const d = Math.sqrt(x * x + y * y)
        if (d >= 15 && d <= reach) return d
        const goal = d < 15 ? 15 : reach //stepping up a steep slope while crouched can reach the hip, stepping down one can be too far away
        const along = x * ux + y * uy
        const room = goal * goal - d * d + along * along //how far along the ground from the hip the foot can be, squared
        if (room > 0 && (d > reach || pose.legLift < 0.1)) { //slide it along the ground so it doesn't lift off
            const move = (along < 0 ? -1 : 1) * Math.sqrt(room) - along
            pose.foot.x += move * ux
            pose.foot.y += move * uy
        } else if (d < 0.001) {
            pose.foot.x = pose.hip.x
            pose.foot.y = pose.hip.y + goal
        } else {
            pose.foot.x = pose.hip.x + x * goal / d
            pose.foot.y = pose.hip.y + y * goal / d
        }
        return goal
    },
    resetLegGround() { //clear smoothed slope and step state between runs
        m.legPhase = 0
        m.legWalkLast = m.walk_cycle
        m.legSlope = m.legSlopeGoal = 0
        m.legGap = m.legGapGoal = 0
        m.isLegEdgeLeft = m.isLegEdgeRight = false
        m.legEdgeShift = 0
        m.legStrideScale = 1
        m.legLift = 1
        m.legTuck = 0
        m.isLegLine = false
        m.legGroundCycle = -1
    },
    findTouchedEdge(lowest) { //the steep slope the player's body touches in the air, past about 66° the body's lower corner holds the narrower jump sensor off it
        if (m.down(player.velocity) < -5) return null //jumping past it, pushing into a steep slope creeps up it at about 3
        for (const { isActive, isSensor, collision } of engine.pairs.list) {
            if (!isActive || isSensor) continue
            const who = collision.bodyA === playerBody ? collision.bodyB : collision.bodyB === playerBody ? collision.bodyA : null
            if (!who || !(who.isStatic || body.includes(who.parent))) continue
            const edge = m.findGroundEdge(who, lowest)
            if (edge && Math.abs(edge.slope) > m.steepSlope) return edge
        }
        return null
    },
    findGroundEdge(ground, lowest) { //the walkable edge of the ground closest to the player's feet, or null if too steep, underside, or wedged in a notch
        //the edge of the ground closest to the player's feet, measured from the ground itself, the player's own pointed bottom or flat side can touch a steep slope first
        //the result is in the player's own directions
        const v = ground.vertices
        const px = m.side(jumpSensor.position), py = m.down(jumpSensor.position)
        const center = ground.position && { x: m.side(ground.position), y: m.down(ground.position) }
        const maxSlope = 4.5 //steeper than about 77° is a wall
        let best = Infinity, bestSlope = 0, bestX = 0, bestY = 0, bestI = 0, bestIsFloor = false
        for (let i = 0, len = v.length; i < len; i++) {
            const a = v[i], b = v[(i + 1) % len]
            const ax = m.side(a), ay = m.down(a)
            const dx = m.side(b) - ax, dy = m.down(b) - ay
            const lenSq = dx * dx + dy * dy
            if (lenSq === 0) continue
            const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
            const cx = ax + t * dx, cy = ay + t * dy
            const ex = cx - px, ey = cy - py
            const dist = ex * ex + ey * ey
            //outward normal points up when the edge runs right on top of the body (clockwise winding in Matter, checked against its center)
            const sign = !center || dx * (center.y - ay) - dy * (center.x - ax) >= 0 ? 1 : -1
            const isFloor = sign * dx > 0 && Math.abs(dy) <= (t > 0 && t < 1 ? maxSlope : m.steepSlope) * Math.abs(dx) //at the end of a steep slope they stand flat, like on the tip of a spike
            if (dist < best - 1e-6 || (Math.abs(dist - best) <= 1e-6 && isFloor && !bestIsFloor)) {
                best = dist
                bestIsFloor = isFloor
                if (isFloor) {
                    bestSlope = dy / dx
                    bestX = cx
                    bestY = cy
                    bestI = i
                }
            }
        }
        if (!bestIsFloor) return null
        //wedged in a notch between two slopes, ground just below the downhill corner of the body, the feet stand flat across it
        const probe = Math.abs(bestSlope) > 0.5 && m.toWorld(m.side(player.position) + Math.sign(bestSlope) * 22 * player.scale, lowest + 4)
        if (probe && (Matter.Query.point(map, probe).length || Matter.Query.point(body, probe).length)) return null
        return { ground, slope: bestSlope, x: bestX, y: bestY, index: bestI, maxSlope }
    },
    updateLegGround() { //once a cycle: the step phase, and the ground under the player, its slope, height, and where it ends, so the feet step along it
        if (m.legGroundCycle === m.cycle) return
        m.legGroundCycle = m.cycle
        let lowest = -Infinity //the body's lowest corner, its bounds stretch in the direction it moves
        for (const vertex of playerBody.vertices) lowest = Math.max(lowest, m.down(vertex)) //all in the player's own directions
        const edge = !m.onGround ? m.findTouchedEdge(lowest) : m.standingOn?.vertices ? m.findGroundEdge(m.standingOn, lowest) : null
        m.isLegGround = m.onGround || edge !== null
        //the step phase moves so a planted foot covers the ground the body moved, a stride is 4.4 * stepSize across, short slow steps go faster so feet don't slide
        const walked = (m.walk_cycle - m.legWalkLast) / player.scale //smaller legs take more steps, anything that changes walk_cycle still moves the legs
        m.legWalkLast = m.walk_cycle
        let step = walked * Math.min(0.12, Math.PI * Math.sqrt(1 + m.legSlope * m.legSlope) / (4.4 * m.stepSize * m.legStrideScale + 0.001)) //at full speed this is about the old 0.034
        const walkDir = m.walkDirection()
        const isScramble = edge !== null && walkDir * edge.slope < -m.steepSlope //pushing up a slope too steep to climb, the feet keep stepping and slipping even if the body doesn't move
        if (isScramble) step = walkDir * m.flipLegs * Math.max(0.25, walkDir * m.flipLegs * step)
        if (walkDir) {
            m.legPhase += Math.max(-0.41, Math.min(0.41, step)) //no faster than the old steps at speed 12, so legs don't flail running up steep slopes
            m.legLift += 0.4 * (1 - m.legLift)
        } else { //sliding down a slope or skidding to a stop, the feet stay apart on the ground instead of stepping
            m.legPhase += 0.25 * (Math.PI * Math.round(m.legPhase / Math.PI) - m.legPhase) //one foot in front, one behind
            m.legLift *= 0.75
        }
        const stride = Math.max(isScramble ? 7.5 : 0, 7 * Math.sqrt(Math.min(walkDir ? 9 : 4, Math.abs(m.Vx))) * m.isLegGround) //a fast slide doesn't spread the feet as far as a run
        m.stepSize = 0.64 * m.stepSize + 0.36 * stride //once per cycle, at the original two-legged skin's rate
        const playerX = m.side(player.position)
        if (edge) {
            m.isLegEdgeLeft = m.isLegEdgeRight = false
            m.legSlopeGoal = edge.slope
            m.legLineX = edge.x
            m.legLineY = edge.y
            m.isLegLine = true
            //the steps stay on this edge when the ground ends past either of its corners, at a ledge or the top of a peak
            const v = edge.ground.vertices
            const count = v.length
            for (let end = 0; end < 2; end++) {
                const at = i => ({ x: m.side(v[i % count]), y: m.down(v[i % count]) })
                const corner = at(edge.index + end), inner = at(edge.index + 1 - end) //this end, and the other end back along the ground
                if (Math.abs(corner.x - playerX) > 80 * player.scale) continue //too far for a step to reach
                const beyond = at(end ? edge.index + 2 : edge.index - 1 + count) //the next corner past it
                const dir = Math.sign(corner.x - inner.x) //the side the ground ends on
                const nx = beyond.x - corner.x, ny = beyond.y - corner.y
                const fall = (corner.y - inner.y) / Math.abs(corner.x - inner.x) //how fast the ground goes down toward the corner
                if (dir * nx > 0 && Math.abs(ny) <= edge.maxSlope * Math.abs(nx) && ny / Math.abs(nx) - fall < 0.5) continue //more ground past the corner, not dropping away much faster
                const past = m.toWorld(corner.x + dir * 8, corner.y + 8) //other ground right past the corner is a seam between two pieces, not a ledge
                const isOther = b => b !== edge.ground && b !== edge.ground.parent //only made near a corner, not every cycle
                if (Matter.Query.point(map, past).some(isOther) || Matter.Query.point(body, past).some(isOther)) continue
                if (dir > 0) {
                    m.isLegEdgeRight = true
                    m.legEdgeRightX = corner.x
                } else {
                    m.isLegEdgeLeft = true
                    m.legEdgeLeftX = corner.x
                }
            }
        } else if (m.onGround || m.cycle - m.lastOnGroundCycle > 8 || m.down(player.velocity) < 0 || m.isLegEdgeLeft || m.isLegEdgeRight) { //stand flat, but short hops walking down a slope keep the slope, so the legs don't flatten between steps, jumps and stepping off a ledge don't
            m.legSlopeGoal = 0
            m.isLegLine = false
            m.isLegEdgeLeft = m.isLegEdgeRight = false
        }
        if (m.isLegLine) {
            //how far the ground's line, under the player's center, is below their lowest point, on a steep slope the player's side touches it, so it runs well below their feet
            //measured from m.pos, which is a physics step behind the body, the player is drawn there, walking down a slope the body has already dropped a few pixels further
            const bottom = lowest - m.down(playerBody.position) + m.yOff * player.scale //the player's lowest point below m.pos, m.pos.y is set to playerBody.position.y - m.yOff * player.scale
            m.legGapGoal = Math.max(-100, Math.min(100, (m.legLineY + (m.side(m.pos) - m.legLineX) * m.legSlopeGoal - m.down(m.pos) - bottom) / player.scale)) //legs are drawn scaled by player.scale
        } else {
            m.legGapGoal = 0
        }
        m.legSlope = 0.8 * m.legSlope + 0.2 * m.legSlopeGoal
        m.legGap = 0.7 * m.legGap + 0.3 * m.legGapGoal
        let edgeShift = 0, strideScale = 1
        if (m.isLegEdgeLeft || m.isLegEdgeRight) { //near where the ground ends, the step moves back onto the ground's side of the corner
            const slope = m.legSlope * m.flipLegs, len = Math.sqrt(1 + slope * slope)
            const center = m.side(m.pos) + m.flipLegs * player.scale * m.legStepPull(slope) / len //where calcLeg centers the step, in the world
            const margin = (4 + 0.5 * m.stepSize) * player.scale
            if (m.isLegEdgeRight && center > m.legEdgeRightX - margin) edgeShift = m.legEdgeRightX - margin - center
            if (m.isLegEdgeLeft && center < m.legEdgeLeftX + margin) edgeShift = m.legEdgeLeftX + margin - center
            //and the steps get shorter, so the front foot doesn't swing out past the corner
            const stepCenter = center + edgeShift
            const room = Math.min(m.isLegEdgeRight ? m.legEdgeRightX - stepCenter : Infinity, m.isLegEdgeLeft ? stepCenter - m.legEdgeLeftX : Infinity) //space left before the corner
            const reach = 2.2 * m.stepSize * player.scale / len //how far a full step swings out, across
            if (room < reach) strideScale = Math.max(0.3, room / reach)
            edgeShift /= player.scale //in leg units, kept facing the world so turning around doesn't flip it
        }
        m.legEdgeShift = 0.7 * m.legEdgeShift + 0.3 * edgeShift
        m.legStrideScale = 0.7 * m.legStrideScale + 0.3 * strideScale
        m.updateLegTuck()
    },
    legTuck: 0, //0 to 1, how far the feet are pulled in while the body turns to stand another way
    legTuckAngle: 0, //player.angle last cycle
    updateLegTuck() {
        const turned = Math.abs(m.wrapAngle(player.angle - m.legTuckAngle))
        m.legTuckAngle = player.angle
        const isLanding = Math.abs(m.wrapAngle(m.standAngle - player.angle)) < 4.5 * m.turnSpeed //reach out for the ground a little before the turn ends
        const goal = m.onGround || isLanding ? 0 : Math.min(1, turned / m.turnSpeed)
        m.legTuck += (goal > m.legTuck ? 0.55 : 0.42) * (goal - m.legTuck)
        if (m.legTuck < 0.01) m.legTuck = 0
    },
    calcLeg(cycle_offset, offset, pose = m) { //sets pose.hip, knee, and foot, historyBoss supplies its own pose
        if (pose === m) m.updateLegGround()
        pose.hip.x = 12 + offset;
        pose.hip.y = 24 + offset;
        const stepAngle = pose.legPhase + cycle_offset;
        //the ground is a line through the slope, legs are drawn mirrored when facing left
        const slope = pose.legSlope * pose.flipLegs
        const base = pose.yOff + m.height //where the feet stand on flat ground
        const groundY = base + pose.legGap //the ground line under the player's center
        //the step centers on the spot of the ground line closest to where the feet stand on flat ground, and swings along the line, so on a steep slope it moves over onto the slope
        const len = Math.sqrt(1 + slope * slope)
        const ux = 1 / len, uy = slope / len //along the ground
        const toBase = m.legStepPull(slope, pose.legGap) + pose.legEdgeShift * pose.flipLegs / ux //near where the ground ends, legEdgeShift moves it back
        const along = 2.2 * pose.stepSize * pose.legStrideScale * Math.cos(stepAngle) //shorter near where the ground ends
        const lift = 1.2 * pose.stepSize * pose.legLift * Math.sin(stepAngle) //negative lifts the foot off the ground
        pose.foot.x = (toBase + along) * ux - lift * uy + offset; //the ground's normal is (uy, -ux)
        pose.foot.y = groundY + (toBase + along) * uy + lift * ux + offset;
        const Ymax = groundY + pose.foot.x * slope; //the ground under this foot
        if (pose.foot.y > Ymax) pose.foot.y = Ymax;

        if (pose.legTuck > 0) { //one foot pulls in later and reaches out sooner than the other
            const first = Math.cos(cycle_offset)
            const tuck = Math.pow(pose.legTuck, 1.2 + 0.6 * first)
            pose.foot.x += tuck * (pose.hip.x - 4 + 10 * first - pose.foot.x)
            pose.foot.y += tuck * (pose.hip.y + 32 - 6 * first - pose.foot.y)
        }

        const d = m.fitLeg(pose, 0.99 * (m.legLength1 + m.legLength2), ux, uy)
        //calculate knee position as intersection of circle from hip and foot
        const l = (m.legLength1 * m.legLength1 - m.legLength2 * m.legLength2 + d * d) / (2 * d);
        const h = Math.sqrt(m.legLength1 * m.legLength1 - l * l);
        pose.knee.x = (l / d) * (pose.foot.x - pose.hip.x) - (h / d) * (pose.foot.y - pose.hip.y) + pose.hip.x + offset;
        pose.knee.y = (l / d) * (pose.foot.y - pose.hip.y) + (h / d) * (pose.foot.x - pose.hip.x) + pose.hip.y;
    },
    draw() { },
    isAltSkin: false,
    resetSkin() {
        if (m.skin.isPolarDefense) {
            m.damageReduction /= 0.4
            m.skin.isPolarDefense = false
        }
        simulation.isAutoZoom = true;
        m.hardLandCDScale = 1
        m.yOffWhen.jump = 70
        m.yOffWhen.stand = 49
        m.yOffWhen.crouch = 22
        m.isAltSkin = false
        m.coyoteCycles = 8 + 120 * tech.isCoyote
        m.hardLanding = 130
        m.squirrelFx = 1;
        m.squirrelJump = 1;
        m.ledgeCoyote = 0 //nothing is grabbing a wall now, before setFireCD() checks for it
        m.isStuckToWall = false
        if (player) player.stickyBlock = null
        engine.ngSelectPairs = null
        m.velocitySmooth = { x: 0, y: 0 }
        requestAnimationFrame(() => { m.setMovement() })
        m.color = {
            hue: 0,
            sat: 0,
            light: 100,
        }
        m.setFillColors();
        m.draw = m.skin.defaultDraw
        m.drawLeg = m.skin.defaultDrawLegs
        b.setFireCD();
    },
    skin: {
        defaultDraw() {
            ctx.fillStyle = m.fillColor;
            m.walk_cycle += m.flipLegs * m.Vx;
            ctx.save();
            ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
            ctx.translate(m.pos.x, m.pos.y);
            ctx.scale(player.scale, player.scale)
            m.calcLeg(Math.PI, -3);
            m.drawLeg("#4a4a4a");
            m.calcLeg(0, 0);
            m.drawLeg("#333");
            ctx.rotate(m.angle);
            ctx.beginPath();
            ctx.arc(0, 0, 30, 0, 2 * Math.PI);
            ctx.fillStyle = m.bodyGradient
            ctx.fill();
            ctx.arc(15, 0, 4, 0, 2 * Math.PI);
            ctx.strokeStyle = "#333";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
            m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
            powerUps.boost.draw()
        },
        defaultDrawLegs(stroke) {
            // if (simulation.mouseInGame.x > m.pos.x) {
            if (m.isFacingRight()) {
                m.flipLegs = 1;
            } else {
                m.flipLegs = -1;
            }
            ctx.save();
            m.faceLegs(); //leg lines
            ctx.beginPath();
            ctx.moveTo(m.hip.x, m.hip.y);
            ctx.lineTo(m.knee.x, m.knee.y);
            ctx.lineTo(m.foot.x, m.foot.y);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 5;
            ctx.stroke();

            //toe lines
            ctx.beginPath();
            ctx.moveTo(m.foot.x, m.foot.y);
            if (m.isLegGround) {
                m.drawToes(14, 5) //toes lie along a slope
            } else {
                ctx.lineTo(m.foot.x - 12, m.foot.y + 8);
                ctx.moveTo(m.foot.x, m.foot.y);
                ctx.lineTo(m.foot.x + 12, m.foot.y + 8);
            }
            ctx.lineWidth = 4;
            ctx.stroke();

            //hip joint
            ctx.beginPath();
            ctx.arc(m.hip.x, m.hip.y, 9, 0, 2 * Math.PI);
            //knee joint
            ctx.moveTo(m.knee.x + 5, m.knee.y);
            ctx.arc(m.knee.x, m.knee.y, 5, 0, 2 * Math.PI);
            //foot joint
            ctx.moveTo(m.foot.x + 4, m.foot.y + 1);
            ctx.arc(m.foot.x, m.foot.y + 1, 4, 0, 2 * Math.PI);
            ctx.fillStyle = m.fillColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        },
        none() {
            m.isAltSkin = true
        },
        favicon() { //used to render the favicon, not actually in game
            m.yOffWhen.jump = 70
            m.yOffWhen.stand = 49
            m.yOffWhen.crouch = 22
            m.isAltSkin = false

            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 10}%)`
            let grd = ctx.createLinearGradient(-30, 0, 30, 0);
            grd.addColorStop(0, m.fillColorDark);
            grd.addColorStop(1, m.fillColor);
            m.bodyGradient = grd

            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                // m.calcLeg(Math.PI, -3);
                // m.drawLeg("#4a4a4a");
                // m.calcLeg(0, 0);
                // m.drawLeg("#333");
                // ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(12, 0, 4.5, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 4.5;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
        },
        egg() {
            m.isAltSkin = true
            m.yOffWhen.stand = 52
            m.yOffWhen.jump = 72
            m.squirrelJump = 1.15;
            m.setMovement()

            m.draw = function () {
                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 39
                    const mag = 14 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);

                    // const time = (powerUps.boost.endCycle - m.cycle) / powerUps.boost.duration
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    ctx.fillStyle = `rgba(0,0,0,${0.04 + 0.3 * time})`
                    ctx.fill()
                    // ctx.strokeStyle = "#333"
                    // ctx.lineWidth = 1
                    // ctx.stroke();
                    ctx.restore();
                }

                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -1.25);
                m.drawLeg("#606060");
                m.calcLeg(0, 0);
                m.drawLeg("#444");

                ctx.rotate(m.angle);
                ctx.beginPath();
                // ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.ellipse(0, 0, 0.9 * 31, 1.05 * 31, 0, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                // ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.ellipse(15, 0, 0.8 * 4, 1.1 * 4, 0, 0, 2 * Math.PI);

                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.75 + m.yOffGoal * 0.25; //smoothly move leg height towards height goal
            }
            m.drawLeg = function (stroke) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                const hip = { x: m.hip.x - 5, y: m.hip.y + 5 }
                const sub = Vector.sub(m.knee, hip)
                const off = Vector.mult(Vector.rotate(Vector.normalise(sub), Math.PI / 2), 8)
                const kneeBraceHigh = Vector.add(hip, off)
                const kneeBraceLow = Vector.add(kneeBraceHigh, Vector.mult(sub, 0.9))
                const foot = { x: m.foot.x - 10, y: m.foot.y - 15 }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(hip.x, hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(foot.x, foot.y);
                //extra upper leg brace
                ctx.moveTo(kneeBraceHigh.x, kneeBraceHigh.y);
                ctx.lineTo(kneeBraceLow.x, kneeBraceLow.y);
                ctx.lineTo(m.knee.x, m.knee.y);

                ctx.strokeStyle = stroke;
                ctx.lineWidth = 3;
                ctx.stroke();
                //foot
                ctx.beginPath();
                ctx.moveTo(foot.x, foot.y);
                const slope = m.legSlope * m.flipLegs, cos = 1 / Math.sqrt(1 + slope * slope), sin = slope * cos //the shoe turns to lie along a slope, the ankle stays put
                ctx.quadraticCurveTo(m.foot.x - 30 * cos - 12 * sin, m.foot.y - 30 * sin + 12 * cos, m.foot.x + 13 * cos - 3 * sin, m.foot.y + 13 * sin + 3 * cos);
                ctx.lineWidth = 1.5;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y - 2, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 3, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 3, 0, 2 * Math.PI);
                //knee brace
                // ctx.moveTo(kneeBraceHigh.x + 4, kneeBraceHigh.y);
                // ctx.arc(kneeBraceHigh.x, kneeBraceHigh.y, 4, 0, 2 * Math.PI);
                ctx.moveTo(kneeBraceLow.x + 2.5, kneeBraceLow.y);
                ctx.arc(kneeBraceLow.x, kneeBraceLow.y, 2.5, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(foot.x + 2.5, foot.y);
                ctx.arc(foot.x, foot.y, 2.5, 0, 2 * Math.PI);
                ctx.fillStyle = "#f6f6f6"//m.fillColor;
                ctx.fill();
                ctx.lineWidth = 1;
                // ctx.strokeStyle = "#333"
                ctx.stroke();
                ctx.restore();
            }
        },
        mech() {
            m.isAltSkin = true
            m.yOffWhen.stand = 52
            m.yOffWhen.jump = 72
            m.coyoteCycles = 12 //+ 120 * tech.isCoyote
            m.hardLandCDScale = 0.5
            m.hardLanding = 250
            m.squirrelFx = 1.4;
            // m.squirrelJump = 1.17;
            m.setMovement()

            m.ledgeCoyote = 0
            let wasGrabbing = false
            m.draw = function () {
                const ledgeJump = function (xForce) {
                    if (input.up &&
                        m.buttonCD_jump + 20 < m.cycle &&
                        !m.onGround
                    ) {
                        m.buttonCD_jump = m.cycle; //can't jump again until 20 cycles pass
                        //if head is clear don't do xForce
                        const isBlocked = Matter.Query.rayAny(map, m.near(-sensorWidth, -25 * player.scale), m.near(sensorWidth, -25 * player.scale))
                        m.setForce(isBlocked ? xForce * m.jumpForce : m.side(player.force), -1.1 * m.jumpForce) //player jump force
                        Matter.Body.setVelocity(player, { x: 0, y: 0 });//zero player y-velocity for consistent jumps
                        m.yOffGoal = m.yOffWhen.jump;
                    }
                }

                const sensorWidth = 25 * player.scale
                // if (input.right) {
                //     // console.log(Matter.Query.collides(player, [...map, ...body]))
                //     console.log(Matter.Query.ray([...map, ...body], { x: m.pos.x + sensorWidth, y: m.pos.y + 50 }, { x: m.pos.x + sensorWidth, y: m.pos.y + 95 }))
                //     ctx.beginPath()
                //     ctx.moveTo(m.pos.x + sensorWidth, m.pos.y + 50);
                //     ctx.lineTo(m.pos.x + sensorWidth, m.pos.y + 95);
                //     ctx.strokeStyle = "red";
                //     ctx.lineWidth = 3;
                //     ctx.stroke();
                // }
                // [...map, ...body]
                // console.log(player.velocity.y)
                const dir = m.walkDirection()
                if (dir < 0 &&
                    !m.onGround &&
                    m.down(player.velocity) > -10 &&
                    m.cycle > m.lastOnGroundCycle + 10 &&
                    m.buttonCD_jump + 20 < m.cycle &&
                    Matter.Query.rayAny(map, m.near(-sensorWidth, 50 * player.scale), m.near(-sensorWidth, 95 * player.scale))
                ) {
                    m.ledgeCoyote = -20
                    m.setVelocity(0, 0.65 * m.down(player.velocity))
                    m.addGravity(-1); //undo gravity to prevent slipping
                    m.yOffGoal = m.yOffWhen.stand;
                    ledgeJump(0.4)
                } else if (dir > 0 &&
                    !m.onGround &&
                    m.down(player.velocity) > -10 &&
                    m.cycle > m.lastOnGroundCycle + 10 &&
                    m.buttonCD_jump + 20 < m.cycle &&
                    Matter.Query.rayAny(map, m.near(sensorWidth, 50 * player.scale), m.near(sensorWidth, 95 * player.scale))
                ) {
                    m.ledgeCoyote = 20
                    m.setVelocity(0, 0.65 * m.down(player.velocity))
                    m.addGravity(-1); //undo gravity to prevent slipping
                    m.yOffGoal = m.yOffWhen.stand;
                    ledgeJump(-0.4)
                } else if (m.ledgeCoyote > 0) {
                    m.ledgeCoyote--
                    ledgeJump(-0.8)
                    if (!m.onGround) m.yOffGoal = m.yOffWhen.jump;
                } else if (m.ledgeCoyote < 0) {
                    m.ledgeCoyote++
                    ledgeJump(0.8)
                    if (!m.onGround) m.yOffGoal = m.yOffWhen.jump;
                }


                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -1.25);
                m.drawLeg("#606060");
                m.calcLeg(0, 0);
                m.drawLeg("#444");

                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.75 + m.yOffGoal * 0.25; //smoothly move leg height towards height goal

                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.95), Vector.mult(player.velocity, 0.05))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 39
                    const mag = 17 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);
                    const time = Math.min(0.8, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)
                    const c = Math.ceil(240 + 15 * Math.random())
                    ctx.fillStyle = `rgba(${c},${c},${c},${time})`
                    ctx.fill()
                    // ctx.strokeStyle = "#333"
                    // ctx.lineWidth = 1
                    // ctx.stroke();
                    ctx.restore();
                }

                if (tech.grabEnergyCount && m.ledgeCoyote !== 0) {
                    m.addEnergy(0.01 * level.isReducedRegen * tech.grabEnergyCount)
                    if (!(simulation.cycle % 12)) simulation.energyGenGraphic()
                }
                if ((m.ledgeCoyote !== 0) !== wasGrabbing) { //pseudoelasticity fire rate changes while wall grabbing
                    wasGrabbing = !wasGrabbing
                    if (tech.isGrabFireRate) b.setFireCD()
                }
            }
            m.drawLeg = function (stroke) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                const hip = { x: m.hip.x - 5, y: m.hip.y + 5 }
                const sub = Vector.sub(m.knee, hip)
                const off = Vector.mult(Vector.rotate(Vector.normalise(sub), Math.PI / 2), 8)
                const kneeBraceHigh = Vector.add(hip, off)
                const kneeBraceLow = Vector.add(kneeBraceHigh, Vector.mult(sub, 0.9))
                const foot = { x: m.foot.x - 10, y: m.foot.y - 15 }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(hip.x, hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(foot.x, foot.y);
                //extra upper leg brace
                ctx.moveTo(kneeBraceHigh.x, kneeBraceHigh.y);
                ctx.lineTo(kneeBraceLow.x, kneeBraceLow.y);
                ctx.lineTo(m.knee.x, m.knee.y);

                ctx.strokeStyle = stroke;
                ctx.lineWidth = 3;
                ctx.stroke();
                //foot
                ctx.beginPath();
                ctx.moveTo(foot.x, foot.y);
                const slope = m.legSlope * m.flipLegs, cos = 1 / Math.sqrt(1 + slope * slope), sin = slope * cos //the shoe turns to lie along a slope, the ankle stays put
                ctx.quadraticCurveTo(m.foot.x - 30 * cos - 12 * sin, m.foot.y - 30 * sin + 12 * cos, m.foot.x + 13 * cos - 3 * sin, m.foot.y + 13 * sin + 3 * cos);
                // m.lastOnGroundCycle + m.coyoteCycles > m.cycle

                ctx.lineWidth = 1.5
                ctx.stroke();
                if (tech.isGrabFireRate && m.ledgeCoyote !== 0) {
                    ctx.lineWidth = 14
                    ctx.strokeStyle = "rgba(50, 0, 100, 0.2)"
                    ctx.stroke()
                }
                // if (m.coyoteCycles > 30 && !m.onGround) {
                //     ctx.lineWidth = 0.2 * Math.max(0, Math.min(3 * (m.cycle - m.lastOnGroundCycle), Math.min(120, m.lastOnGroundCycle + m.coyoteCycles - m.cycle)))
                //     ctx.strokeStyle = "rgba(255, 255, 0, 0.3)"
                //     ctx.stroke()
                // }
                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y - 1, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 3, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 3, 0, 2 * Math.PI);
                //knee brace
                // ctx.moveTo(kneeBraceHigh.x + 4, kneeBraceHigh.y);
                // ctx.arc(kneeBraceHigh.x, kneeBraceHigh.y, 4, 0, 2 * Math.PI);
                ctx.moveTo(kneeBraceLow.x + 2.5, kneeBraceLow.y);
                ctx.arc(kneeBraceLow.x, kneeBraceLow.y, 2.5, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(foot.x + 2.5, foot.y);
                ctx.arc(foot.x, foot.y, 2.5, 0, 2 * Math.PI);
                ctx.fillStyle = m.fillColor;
                ctx.fill();
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.restore();
            }
        },
        adhesion() { //sticks to the map, down switches between sticky and not
            m.isAltSkin = true
            m.isSticky = true
            m.squirrelFx = 1.4;
            m.setMovement()
            m.color = {
                hue: 0,
                sat: 0,
                light: 100,
            }
            m.setFillColors()
            const legs = [
                { phase: 0, hipX: -18.5, hipY: 22.4, footOffset: -24, L1: 52, L2: 43, kneeDir: 1 },
                { phase: Math.PI, hipX: -6.8, hipY: 28.2, footOffset: -8, L1: 46, L2: 38, kneeDir: 1 },
                { phase: Math.PI * 0.5, hipX: 6.8, hipY: 28.2, footOffset: 8, L1: 46, L2: 38, kneeDir: -1 },
                { phase: Math.PI * 1.5, hipX: 18.5, hipY: 22.4, footOffset: 24, L1: 52, L2: 43, kneeDir: -1 },
            ]
            const scale = 2 / 3 //legs are two-thirds as thick as the base skin
            const stroke = "#333"
            const calcSpiderLeg = (cfg) => {
                m.updateLegGround()
                m.hip.x = cfg.hipX
                m.hip.y = cfg.hipY
                const stepAngle = m.legPhase + cfg.phase
                const slope = m.legSlope * m.flipLegs
                const base = m.yOff + m.height
                const groundY = base + m.legGap
                const len = Math.sqrt(1 + slope * slope)
                const ux = 1 / len, uy = slope / len
                const toBase = m.legStepPull(slope) + m.legEdgeShift * m.flipLegs / ux
                const along = cfg.footOffset + 1.25 * m.stepSize * m.legStrideScale * Math.cos(stepAngle)
                const lift = 1.05 * m.stepSize * m.legLift * Math.sin(stepAngle)
                m.foot.x = (toBase + along) * ux - lift * uy
                m.foot.y = groundY + (toBase + along) * uy + lift * ux
                const Ymax = groundY + m.foot.x * slope
                if (m.foot.y > Ymax) m.foot.y = Ymax
                if (m.legTuck > 0) {
                    const first = Math.cos(cfg.phase)
                    const tuck = Math.pow(m.legTuck, 1.2 + 0.6 * first)
                    m.foot.x += tuck * (m.hip.x + 8 * first - m.foot.x)
                    m.foot.y += tuck * (m.hip.y + 30 - 5 * first - m.foot.y)
                }
                const d = m.fitLeg(m, 0.99 * (cfg.L1 + cfg.L2), ux, uy)
                const l = (cfg.L1 * cfg.L1 - cfg.L2 * cfg.L2 + d * d) / (2 * d)
                const h = Math.sqrt(Math.max(0, cfg.L1 * cfg.L1 - l * l))
                m.knee.x = (l / d) * (m.foot.x - m.hip.x) - cfg.kneeDir * (h / d) * (m.foot.y - m.hip.y) + m.hip.x
                m.knee.y = (l / d) * (m.foot.y - m.hip.y) + cfg.kneeDir * (h / d) * (m.foot.x - m.hip.x) + m.hip.y
            }
            const drawSpiderLeg = () => {
                ctx.save()
                m.faceLegs()
                //base-skin style leg lines at two-thirds thickness
                ctx.beginPath()
                ctx.moveTo(m.hip.x, m.hip.y)
                ctx.lineTo(m.knee.x, m.knee.y)
                ctx.lineTo(m.foot.x, m.foot.y)
                ctx.strokeStyle = stroke
                ctx.lineWidth = 5 * scale
                ctx.stroke()

                //traditional two-toe lines aligned along the surface slope
                //steeper drop when sticky is off so bare toes reach the ground without the oval pads
                const fx = m.foot.x, fy = m.foot.y
                const slope = m.isLegGround ? m.legSlope * m.flipLegs : 0
                const cos = 1 / Math.sqrt(1 + slope * slope), sin = slope * cos
                const toeLen = (m.isLegGround ? 14 : 12) * scale
                const drop = m.isSticky ? (m.isLegGround ? 2.6 : 5.2) : (m.isLegGround ? 5.2 : 7.5)
                const leftX = fx - toeLen * cos - drop * sin, leftY = fy - toeLen * sin + drop * cos
                const rightX = fx + toeLen * cos - drop * sin, rightY = fy + toeLen * sin + drop * cos
                ctx.beginPath()
                ctx.moveTo(leftX, leftY)
                ctx.lineTo(fx, fy)
                ctx.lineTo(rightX, rightY)
                ctx.lineWidth = 4 * scale
                ctx.stroke()

                //two blue-green oval adhesion pads (one on each toe) when sticky
                if (m.isSticky) {
                    const angle = Math.atan2(sin, cos)
                    ctx.fillStyle = "#26bfb3"
                    ctx.lineWidth = 1.5
                    for (const [tx, ty] of [[leftX, leftY], [rightX, rightY]]) {
                        ctx.beginPath()
                        ctx.ellipse(tx, ty, 5.2, 3.2, angle, 0, 2 * Math.PI)
                        ctx.fill()
                        ctx.stroke()
                    }
                }

                //hip, knee, and foot joints in base-skin white-with-dark-outline style
                ctx.beginPath()
                ctx.arc(m.hip.x, m.hip.y, 9 * scale, 0, 2 * Math.PI)
                ctx.moveTo(m.knee.x + 5 * scale, m.knee.y)
                ctx.arc(m.knee.x, m.knee.y, 5 * scale, 0, 2 * Math.PI)
                ctx.moveTo(fx + 4 * scale, fy + scale)
                ctx.arc(fx, fy + scale, 4 * scale, 0, 2 * Math.PI)
                ctx.fillStyle = m.fillColor
                ctx.fill()
                ctx.lineWidth = 2 * scale
                ctx.stroke()
                ctx.restore()
            }
            //glow on the surface they're stuck to, the map draws over the half that's inside a wall
            const glowRadius = 190
            const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius)
            glowGradient.addColorStop(0, "rgba(38,191,179,1)")
            glowGradient.addColorStop(0.35, "rgba(38,191,179,0.75)")
            glowGradient.addColorStop(1, "rgba(38,191,179,0)")
            const glowLayers = [[64, 0.1], [52, 0.12], [40, 0.15], [28, 0.2], [17, 0.3], [8, 0.5]] //width and alpha
            const glow = { alpha: 0, x: 0, y: 0, eyeX: 0, eyeY: 0, who: null, map: null } //center on the surface, and where the player was
            const drawSurfaceGlow = () => {
                if (glow.map !== map) { //clear stale surface from the last level
                    glow.alpha = 0
                    glow.who = null
                    glow.map = map
                }
                const spot = sticky.who && sticky.closest(sticky.who, player.position)
                if (spot) {
                    const x = -spot.distance * Math.sin(spot.angle), y = spot.distance * Math.cos(spot.angle) //from the player to the surface
                    const ease = glow.alpha < 0.05 ? 1 : 0.3 //slide between surfaces in a corner
                    glow.x = player.position.x + (1 - ease) * (glow.x - glow.eyeX) + ease * x
                    glow.y = player.position.y + (1 - ease) * (glow.y - glow.eyeY) + ease * y
                    glow.eyeX = player.position.x
                    glow.eyeY = player.position.y
                    glow.who = sticky.who
                }
                glow.alpha += 0.15 * ((sticky.who && glow.who ? 1 : 0) - glow.alpha)
                if (glow.alpha < 0.02 || !glow.who) return
                const scale = player.scale
                const radius = glowRadius * scale
                const wrap = 60 * scale //how far past an outside corner a side starts to light up
                ctx.save()
                ctx.translate(glow.x, glow.y)
                ctx.scale(scale, scale)
                ctx.beginPath()
                const addEdges = v => {
                    for (let i = 0, len = v.length; i < len; i++) {
                        const a = v[i], b = v[(i + 1) % len]
                        const dx = b.x - a.x, dy = b.y - a.y
                        const length = Math.sqrt(dx * dx + dy * dy)
                        if (length === 0) continue
                        const front = ((glow.eyeX - a.x) * dy - (glow.eyeY - a.y) * dx) / length //how far the player is in front of this side
                        if (front <= -wrap) continue //the far side of a wall
                        let ax = a.x - glow.x, ay = a.y - glow.y, bx = b.x - glow.x, by = b.y - glow.y
                        if (front < 0) { //creep around the corner
                            const t = Math.min(1, radius * (1 + front / wrap) / length)
                            if (ax * ax + ay * ay < bx * bx + by * by) {
                                bx = ax + t * dx
                                by = ay + t * dy
                            } else {
                                ax = bx - t * dx
                                ay = by - t * dy
                            }
                        }
                        ctx.moveTo(ax / scale, ay / scale)
                        ctx.lineTo(bx / scale, by / scale)
                    }
                }
                for (const piece of m.playerMap()) {
                    const { min, max } = piece.bounds
                    if (min.x < glow.x + radius && max.x > glow.x - radius && min.y < glow.y + radius && max.y > glow.y - radius) addEdges(piece.vertices)
                }
                const glowParent = glow.who.parent || glow.who
                if (!map.includes(glowParent) && (body.includes(glowParent) || (typeof composite !== "undefined" && composite.includes(glowParent)))) addEdges(glow.who.vertices) //a block or platform
                ctx.strokeStyle = glowGradient
                ctx.lineCap = "round"
                for (const [width, alpha] of glowLayers) {
                    ctx.globalAlpha = alpha * glow.alpha
                    ctx.lineWidth = width
                    ctx.stroke()
                }
                ctx.restore()
            }
            m.draw = function () {
                drawSurfaceGlow()
                m.flipLegs = m.isFacingRight() ? 1 : -1
                m.walk_cycle += m.flipLegs * m.Vx
                ctx.save()
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y)
                ctx.scale(player.scale, player.scale)
                const charge = tech.triboCharge
                let lastX, lastY
                if (charge) {
                    ctx.beginPath()
                    ctx.arc(0, 0, 36, -Math.PI / 2, 2 * Math.PI * charge - Math.PI / 2)
                    ctx.strokeStyle = "#00bcd4"
                    ctx.lineWidth = 8
                    ctx.stroke()
                }
                for (const cfg of legs) {
                    calcSpiderLeg(cfg)
                    drawSpiderLeg()
                    if (charge) { //sparks spread between the feet as charge builds
                        const { x, y } = m.foot
                        if (lastX !== undefined && Math.random() < charge) {
                            ctx.save()
                            m.faceLegs()
                            ctx.beginPath()
                            ctx.moveTo(lastX, lastY)
                            for (let i = 1; i < 5; i++) ctx.lineTo(lastX + (x - lastX) * i / 5, lastY + (y - lastY) * i / 5 - Math.random() * 16)
                            ctx.lineTo(x, y)
                            ctx.strokeStyle = "#00cfea"
                            ctx.lineWidth = 3
                            ctx.stroke()
                            ctx.restore()
                        }
                        lastX = x
                        lastY = y
                    }
                }

                //traditional base-skin head and connected eye circle
                ctx.rotate(m.angle)
                ctx.beginPath()
                ctx.arc(0, 0, 30, 0, 2 * Math.PI)
                ctx.fillStyle = m.isSticky ? m.bodyGradient : m.fillColor //plain white shows sticky is off
                ctx.fill()
                ctx.arc(15, 0, 4, 0, 2 * Math.PI)
                ctx.strokeStyle = stroke
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.restore()
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15
                powerUps.boost.draw()
            }
            simulation.removeEphemera("adhesion", true)
            const sticky = m.skin.makeSticky()
            simulation.ephemera.push(sticky)
        },
        makeSticky() { //runs every cycle, also while time skips, it turns the player with m.standOn() like a gravity zone does
            const zero = { x: 0, y: 0 }
            const canStick = who => { //check eligibility without changing the missed-block cooldown
                if (!who || !m.isSticky || !m.alive || m.isShipMode) return false
                if (typeof autopilot !== "undefined" && autopilot.isOn && !input.movementKeys.size) return false
                if (who.mob || who.isSensor || (m.isHolding && who === m.holdingTarget) || !(who.collisionFilter.category & (cat.body | cat.map))) return false
                return who.mass >= m.defaultMass && Matter.Detector.canCollide(playerBody.collisionFilter, who.collisionFilter)
            }
            const isBlock = (who, isHit = false) => { //blocks and platforms adhesion can walk over without pushing them, isHit when they're colliding
                if (!canStick(who)) return false
                if (who.isStatic || adhesion.who?.parent === who) return true //once they're on, only a jolt knocks them off, see do()
                if (who === adhesion.missed && m.cycle < adhesion.missedCycle + 15) return false
                const surface = adhesion.bodyVelocity(who)
                if (Math.abs(who.angularVelocity) < 0.15 && Math.hypot(player.velocity.x - surface.x, player.velocity.y - surface.y) < 15) return true
                if (isHit) adhesion.miss(who) //the hit evens out their speeds, so don't grab it on the rebound
                return false
            }
            if (player) player.stickyBlock = isBlock
            engine.ngSelectPairs = this.stickyResolver(canStick)
            const adhesion = {
                name: "adhesion",
                who: null, //the map piece, block, or platform the player is stuck to
                surface: zero, //how fast it moved last cycle
                missed: null, //a block that hit too fast to grab, or knocked them off, and when
                missedCycle: 0,
                standAngle: 0, //its surface's angle, read by m.standGravity()
                isCrawling: false, //was already on a surface last cycle
                foot: 72.57, //from the player's center to the bottom of their feet
                isDownHeld: false,
                jumpCycle: 0, //the last jump
                offCycle: 0, //when they last jumped or got pulled off, and the angle of the surface it was from
                offAngle: 0,
                pullCycles: 0, //how long they've been pulled off the surface
                isJumpHeld: false, //still holding the jump that got them up here
                near: [], //map pieces, blocks, and platforms they could touch
                facing: 1, //the last way they walked
                isLowAhead: false, //only a crouched player fits ahead, read by m.checkHeadClear()
                anchorBody: null, //moving or spinning block the player is planted on while standing still
                anchorX: 0, //player.position in anchorBody local coordinates
                anchorY: 0,
                anchorScale: 1,
                isBlock,
                terrain() { //map plus walkable blocks and platforms, used by m.turnBody() and m.checkHeadClear()
                    const list = m.playerMap()
                    if (!m.isSticky || !m.alive || m.isShipMode) return list
                    let extra = null
                    const add = items => {
                        for (let i = 0; i < items.length; i++) {
                            if (isBlock(items[i])) {
                                if (!extra) extra = list.slice()
                                extra.push(items[i])
                            }
                        }
                    }
                    if (body.length) add(body)
                    if (typeof composite !== "undefined" && composite.length) add(composite)
                    return extra || list
                },
                do() {
                    if (input.down && !this.isDownHeld && !input.field) m.isSticky = !m.isSticky //once per press, some fields use down too
                    this.isDownHeld = input.down
                    const isAutopilot = typeof autopilot !== "undefined" && autopilot.isOn && !input.movementKeys.size //it only knows how to walk upright
                    //Only a jump spends charge, even with wall walking switched off. Boosts reset the cooldown to zero.
                    const jumped = this.jumpCycle !== m.buttonCD_jump
                    if (jumped && m.buttonCD_jump === m.cycle && tech.triboCharge && m.alive) this.discharge()
                    if (!m.isSticky || !m.alive || m.isShipMode || isAutopilot) return this.letGo()
                    if (player && player.stickyBlock !== isBlock) player.stickyBlock = isBlock
                    if (jumped) {
                        this.jumpCycle = m.buttonCD_jump
                        return this.dropOff()
                    }
                    if (input.field && input.down) return this.letGo() //down with a field lets out rope or sinks
                    //Swinging and falling change a block's velocity by less than 4 a cycle, explosions and crashes by 7 to 40.
                    const moving = this.bodyVelocity(this.who)
                    const jolt = this.who === null ? 0 : Math.hypot(moving.x - this.surface.x, moving.y - this.surface.y)
                    if (jolt > 10) {
                        this.miss(this.who.parent)
                        return this.dropOff()
                    }
                    const spot = this.findSurface(jolt)
                    if (!spot) return this.letGo()
                    //something like a grappling hook pulls them off the surface, floating with negative mass isn't enough
                    const pull = -m.down(player.force)
                    const isPulled = pull > 1.5 * player.mass * simulation.g
                    if (this.who !== null) {
                        this.pullCycles = isPulled ? this.pullCycles + 1 : 0
                        const surface = this.surfaceVelocity(this.who)
                        const side = m.side(player.velocity), baseSide = m.moverSide() + m.side(surface), baseDown = m.down(surface)
                        const relSide = side - baseSide, up = baseDown - m.down(player.velocity)
                        const kick = m.down(this.surface) - m.down(player.velocity) //only the player's own change, not the block's
                        if (this.pullCycles > 2 || (kick > 10 && kick > 0.5 * Math.abs(relSide))) return this.dropOff()
                        if (!m.isTurning() && !(input.field && m.fieldMode === 10)) { //let the grappling hook reel them in
                            const dir = m.walkDirection()
                            if (tech.isTriboelectric && m.isStuckToWall && dir && tech.triboCharge < 1 && this.chargeCycle !== m.cycle) {
                                this.chargeCycle = m.cycle
                                tech.triboCharge = Math.min(1, tech.triboCharge + Math.abs(relSide) / 900)
                            }
                            let speed = side
                            if (!dir) speed = baseSide //stop immediately relative to the surface
                            else if (dir * relSide < 0) speed = baseSide + 0.25 * relSide //absorb kicks against movement or away from the surface
                            if (speed !== side || up > 0) m.setVelocity(speed, up > 0 ? baseDown - 0.25 * up : m.down(player.velocity))
                            if (this.pullCycles === 1) m.addForce(0, 0.75 * pull) //soften recoil, let a sustained pull take over
                        }
                    }
                    const turn = m.wrapAngle(spot.angle - m.standAngle)
                    this.isCrawling = this.who !== null
                    //grabbing a wall or ceiling with jump held doesn't jump right back off, it takes a new press
                    if (!this.isCrawling) this.isJumpHeld = input.up && Math.abs(spot.angle) > 0.8
                    if (this.isJumpHeld) {
                        this.isJumpHeld = input.up
                        this.jumpCycle = m.buttonCD_jump = input.up ? m.cycle : m.cycle - 21
                    }
                    this.who = spot.who
                    this.surface = this.bodyVelocity(this.who)
                    if (Math.abs(turn) > 0.001) this.standAngle = Math.abs(spot.angle) < 0.001 ? 0 : spot.angle
                    else this.standAngle = m.standAngle
                    m.standOn(this)
                    this.setGrab(Math.abs(this.standAngle) > 0.8) //walls and ceilings, not floors or slopes
                    this.isLowAhead = this.findLowCeiling()
                    if (this.isLowAhead) m.doCrouch() //down switches sticky off, so they can't crouch themselves
                    if (tech.grabEnergyCount && m.isStuckToWall) {
                        m.addEnergy(0.01 * level.isReducedRegen * tech.grabEnergyCount)
                        if (!(simulation.cycle % 12)) simulation.energyGenGraphic()
                    }
                    //keep planted on the exact spot of a moving or spinning block when standing still
                    const parent = this.who?.parent
                    if (parent && (parent.isSpinner || parent.isRotor) && !parent.isStatic && !m.isTimeDilated) { //real downward gravity torque (conservative, so spinners swing like a seesaw/pendulum instead of gaining free energy from rotated adhesion gravity)
                        const gPull = typeof level !== "undefined" && level.pullOn ? level.pullOn(parent) : { x: 0, y: 1 }
                        const weight = player.mass * simulation.g
                        parent.torque += (player.position.x - parent.position.x) * gPull.y * weight - (player.position.y - parent.position.y) * gPull.x * weight
                    }
                    const dir = m.walkDirection()
                    if (parent && !parent.isStatic && !(parent.surfaceSpeed && Matter.Resolver.ngIsBelt(parent, Math.sin(this.standAngle), -Math.cos(this.standAngle))) && !dir && spot.isFlat && !isPulled && !m.isTurning() && Math.abs(turn) <= m.turnSpeed && !(input.field && m.fieldMode === 10)) {
                        const bc = Math.cos(parent.angle), bs = Math.sin(parent.angle)
                        if (this.anchorBody === parent && this.anchorScale === player.scale) {
                            const targetX = parent.position.x + this.anchorX * bc - this.anchorY * bs
                            const targetY = parent.position.y + this.anchorX * bs + this.anchorY * bc
                            const from = { x: player.position.x, y: player.position.y }
                            const terrain = m.playerMap()
                            const depth = Math.max(6, m.mapDepth(terrain))
                            Matter.Body.setPosition(player, { x: targetX, y: targetY })
                            if (m.mapDepth(terrain) > depth || Matter.Query.segmentAny(terrain, from, player.position)) {
                                Matter.Body.setPosition(player, from)
                                const dx = from.x - parent.position.x, dy = from.y - parent.position.y
                                this.anchorX = dx * bc + dy * bs
                                this.anchorY = -dx * bs + dy * bc
                            }
                        } else {
                            this.anchorBody = parent
                            this.anchorScale = player.scale
                            const dx = player.position.x - parent.position.x, dy = player.position.y - parent.position.y
                            this.anchorX = dx * bc + dy * bs
                            this.anchorY = -dx * bs + dy * bc
                        }
                        Matter.Body.setVelocity(player, this.surfaceVelocity(this.who))
                    } else {
                        this.anchorBody = null
                        //hold on around outside corners, gravity is too weak to bend a fast player around one
                        const gap = spot.distance - this.foot * player.scale
                        if (this.isCrawling && !isPulled && !m.isTurning() && Math.abs(turn) <= m.turnSpeed && (this.standAngle !== m.standAngle || (gap > 1 && !m.onGround))) {
                            const surface = this.surfaceVelocity(this.who)
                            const relSide = dir ? m.side(player.velocity) - m.moverSide() - m.side(surface) : 0
                            const relDown = m.down(player.velocity) - m.down(surface)
                            const cos = Math.cos(this.standAngle), sin = Math.sin(this.standAngle)
                            const side = surface.x * cos + surface.y * sin + m.moverX * cos + m.moverY * sin + relSide
                            const baseDown = surface.y * cos - surface.x * sin
                            const down = baseDown + (gap > 1 ? Math.max(relDown, Math.min(10, 0.3 * gap)) : Math.max(0, relDown))
                            Matter.Body.setVelocity(player, { x: side * cos - down * sin, y: down * cos + side * sin })
                        }
                    }
                },
                surfaceVelocity(who) { //how fast the spot under the player's feet moves, a belt goes toward their right
                    const velocity = this.bodyVelocity(who)
                    const speed = who?.parent.surfaceSpeed
                    const cos = Math.cos(this.standAngle), sin = Math.sin(this.standAngle)
                    if (!speed || !Matter.Resolver.ngIsBelt(who.parent, sin, -cos)) return velocity
                    return { x: velocity.x + speed * cos, y: velocity.y + speed * sin }
                },
                bodyVelocity(who) { //one-cycle rigid-body displacement of a moving or spinning block at the player's center, or zero on static map
                    const parent = who?.parent
                    if (!parent || parent.isStatic) return zero
                    const rx = player.position.x - parent.position.x
                    const ry = player.position.y - parent.position.y
                    const cos = Math.cos(parent.angularVelocity), sin = Math.sin(parent.angularVelocity)
                    return { x: parent.velocity.x + rx * cos - ry * sin - rx, y: parent.velocity.y + rx * sin + ry * cos - ry }
                },
                discharge() {
                    const charge = tech.triboCharge
                    tech.triboCharge = 0
                    const radius = 150 + 500 * charge
                    const from = { x: player.position.x, y: player.position.y }
                    const targets = []
                    for (const who of mob) {
                        if (!who.alive || who.isBadTarget || who.isInvulnerable || who.isShielded) continue
                        const dx = who.position.x - from.x, dy = who.position.y - from.y
                        if (dx * dx + dy * dy < (radius + who.radius) ** 2 && !Matter.Query.segmentAny(map, from, who.position)) targets.push(who)
                    }
                    //Choose all targets first so breaking a shield doesn't also hit its owner.
                    for (const who of targets) who.damage(18 * charge)
                    if (simulation.isTimeSkipping || !m.alive) return
                    const arcs = new Path2D()
                    for (const who of targets) {
                        const dx = who.position.x - from.x, dy = who.position.y - from.y
                        arcs.moveTo(from.x, from.y)
                        for (let i = 1; i < 12; i++) {
                            const jitter = 0.09 * (Math.random() - 0.5)
                            arcs.lineTo(from.x + dx * i / 12 - dy * jitter, from.y + dy * i / 12 + dx * jitter)
                        }
                        arcs.lineTo(who.position.x, who.position.y)
                    }
                    const startMap = map
                    simulation.ephemera.push({
                        count: 8,
                        do() {
                            if (!this.count || map !== startMap || !tech.isTriboelectric || !tech.isAdhesion || !m.alive) return simulation.removeEphemera(this)
                            ctx.save()
                            ctx.globalAlpha *= this.count-- / 8
                            ctx.beginPath()
                            ctx.arc(from.x, from.y, radius, 0, 2 * Math.PI)
                            ctx.fillStyle = "rgba(0,210,255,0.08)"
                            ctx.fill()
                            ctx.strokeStyle = "rgba(0,190,230,0.35)"
                            ctx.lineWidth = 2
                            ctx.stroke()
                            ctx.lineWidth = 12
                            ctx.stroke(arcs)
                            ctx.lineWidth = 3
                            ctx.strokeStyle = "#edffff"
                            ctx.stroke(arcs)
                            ctx.restore()
                        }
                    })
                },
                setGrab(isGrabbing) {
                    if (m.isStuckToWall === isGrabbing) return
                    m.isStuckToWall = isGrabbing
                    if (tech.isGrabFireRate) b.setFireCD()
                },
                findLowCeiling() { //is there a gap ahead that's too low to stand in, but tall enough to crouch in
                    this.facing = m.walkDirection() || this.facing
                    if (input.up || !m.onGround || m.isTurning()) return false
                    const scale = player.scale
                    const x = m.side(player.position), y = m.down(player.position) //all in the player's own directions
                    const ahead = x + this.facing * (40 * scale + 1.5 * Math.abs(m.side(player.velocity)))
                    const top = y - 54 * scale, crouchTop = y - 19 * scale //their head standing and crouched
                    return (m.isMapBetween(x, top, ahead, top, this.near) || m.isMapBetween(ahead, top, ahead, crouchTop, this.near)) &&
                        !m.isMapBetween(ahead, crouchTop, ahead, y + 40 * scale, this.near)
                },
                letGo() {
                    this.setGrab(false)
                    this.isLowAhead = false
                    this.who = null
                    this.anchorBody = null
                    this.pullCycles = 0
                    this.isCrawling = this.isJumpHeld = false
                    if (m.standSource === this) m.standSource = null //m.standGravity() stands them back up
                },
                miss(who) {
                    this.missed = who
                    this.missedCycle = m.cycle
                },
                dropOff() { //let go, and don't grab the same surface again right away
                    this.offCycle = m.cycle
                    this.offAngle = m.standAngle
                    this.letGo()
                },
                findSurface(jolt = 0) { //the map, block, or platform surface to stand on, { who, angle, distance, isFlat }, or null
                    const center = player.position
                    const reach = (this.foot + 25) * player.scale + jolt //the player hasn't caught up with the block yet
                    const isStuck = this.who !== null
                    const bounds = { min: { x: center.x - reach, y: center.y - reach }, max: { x: center.x + reach, y: center.y + reach } }
                    this.near = Matter.Query.region(m.playerMap(), bounds)
                        .filter(piece => !piece.isSensor && Matter.Detector.canCollide(playerBody.collisionFilter, piece.collisionFilter))
                    if (body.length) {
                        for (const piece of Matter.Query.region(body, bounds)) {
                            if (isBlock(piece)) this.near.push(piece)
                        }
                    }
                    if (typeof composite !== "undefined" && composite.length) {
                        for (const piece of Matter.Query.region(composite, bounds)) {
                            if (isBlock(piece)) this.near.push(piece)
                        }
                    }
                    const spots = []
                    for (const piece of this.near) {
                        for (let i = piece.parts.length > 1 ? 1 : 0; i < piece.parts.length; i++) {
                            const spot = this.closest(piece.parts[i], center)
                            if (spot && spot.distance < reach) spots.push(spot)
                        }
                    }
                    let best = null
                    if (isStuck) { //stay on the same surface, or one that carries on from it
                        for (const spot of spots) {
                            if ((spot.who === this.who || Math.abs(m.wrapAngle(spot.angle - this.standAngle)) < 0.5) && (!best || spot.distance < best.distance)) best = spot
                        }
                        if (m.isTurning()) return best
                    }
                    const isLeaving = m.cycle < this.offCycle + 15
                    for (const spot of spots) {
                        if (best && spot.distance > best.distance - 3) continue
                        if (isStuck && Math.abs(m.wrapAngle(spot.angle - this.standAngle)) > 2.4) continue //bumping their head doesn't flip them over
                        if (isLeaving && Math.abs(m.wrapAngle(spot.angle - this.offAngle)) < 0.8) continue
                        if (this.isTouching(spot)) best = spot
                    }
                    return best
                },
                isTouching(spot) {
                    if (Matter.Collision.collides(playerBody, spot.who) || Matter.Collision.collides(playerHead, spot.who)) return true
                    if (!spot.isFlat) return false
                    //a slow bump already bounced apart by now, so a pixel or two away from a flat side counts too
                    const x = Math.sin(spot.angle), y = -Math.cos(spot.angle) //out from the surface
                    let closest = Infinity
                    for (const part of [playerBody, playerHead]) for (const v of part.vertices) closest = Math.min(closest, (v.x - player.position.x) * x + (v.y - player.position.y) * y)
                    return spot.distance + closest < 2
                },
                closest(who, point) { //the closest spot on a map piece, and the angle that stands the player on it
                    const v = who.vertices
                    let best = Infinity, x = 0, y = 0, isFlat = false
                    for (let i = 0, len = v.length; i < len; i++) {
                        const a = v[i], b = v[(i + 1) % len]
                        const dx = b.x - a.x, dy = b.y - a.y
                        const length2 = dx * dx + dy * dy
                        const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length2))
                        const ox = point.x - a.x - t * dx, oy = point.y - a.y - t * dy //out from the surface to the player
                        const d = ox * ox + oy * oy
                        if (d < best) {
                            best = d
                            x = ox
                            y = oy
                            isFlat = t > 0 && t < 1 //not a corner
                        }
                    }
                    if (best === 0 || Matter.Vertices.contains(v, point)) return null //the player's center is inside it
                    return { who, angle: Math.atan2(x, -y), distance: Math.sqrt(best), isFlat }
                },
            }
            return adhesion
        },
        stickyResolver(canStick) { //one-way player-block collisions, so walking on blocks or spinners never shoves or tips them
            const resolver = Matter.Resolver
            const local = [], regular = [], parents = new Map()
            const root = who => { //union-find with path compression
                while (parents.has(who)) {
                    const parent = parents.get(who)
                    if (parents.has(parent)) parents.set(who, parents.get(parent))
                    who = parent
                }
                return who
            }
            const playerContacts = [], stickyPairs = [], otherPairs = [], savedBlocks = []
            const stickyBlockFor = pair => {
                const { parentA, parentB } = pair.collision
                const block = parentA === player ? parentB : parentA
                return !block.isStatic && player.stickyBlock(block, true) ? block : null
            }
            const solveWithSticky = (solve, timeScale, freezeMass) => {
                //Impact speed can change during the solve. Only repartition the stack if the player's contacts change.
                let count = 0, changed = false
                for (let i = 0; i < playerContacts.length; i++) {
                    const pair = playerContacts[i]
                    if (!stickyBlockFor(pair)) continue
                    if (stickyPairs[count] !== pair) changed = true
                    stickyPairs[count++] = pair
                }
                if (count !== stickyPairs.length) changed = true
                stickyPairs.length = count
                if (!count) return solve.call(resolver, local, timeScale)
                if (changed) {
                    otherPairs.length = 0
                    for (let i = 0, j = 0; i < local.length; i++) {
                        if (local[i] === stickyPairs[j]) j++
                        else otherPairs.push(local[i])
                    }
                }
                if (otherPairs.length) solve.call(resolver, otherPairs, timeScale)
                //Only the player sees an immovable surface. Other impacts above still push the block.
                let saved = 0
                try {
                    for (let i = 0; i < stickyPairs.length; i++) {
                        const block = stickyBlockFor(stickyPairs[i])
                        if (!block) continue //already frozen for another part of the player, or hit too fast
                        const entry = savedBlocks[saved] ??= {}
                        saved++
                        entry.block = block
                        block.isStatic = true
                        if (freezeMass) {
                            entry.invMass = block.inverseMass
                            entry.invInertia = block.inverseInertia
                            block.inverseMass = 0
                            block.inverseInertia = 0
                        }
                    }
                    solve.call(resolver, stickyPairs, timeScale)
                } finally {
                    for (let i = 0; i < saved; i++) {
                        const entry = savedBlocks[i]
                        entry.block.isStatic = false
                        if (freezeMass) {
                            entry.block.inverseMass = entry.invMass
                            entry.block.inverseInertia = entry.invInertia
                        }
                        entry.block = null
                    }
                }
            }
            const solver = {
                regular, local,
                solvePositions(timeScale, iterations) {
                    resolver.preSolvePosition(local)
                    for (let i = 0; i < playerContacts.length; i++) {
                        const block = stickyBlockFor(playerContacts[i])
                        if (block) block.totalContacts = Math.max(0, block.totalContacts - playerContacts[i].activeContacts.length)
                    }
                    for (let i = 0; i < iterations; i++) solveWithSticky(resolver.solvePosition, timeScale, false)
                },
                preSolveVelocity() {
                    solveWithSticky(resolver.preSolveVelocity, undefined, true)
                },
                solveVelocity(timeScale) { //Matter solves joints after each iteration, including contacts in this group
                    solveWithSticky(resolver.solveVelocity, timeScale, true)
                },
                endVelocities() {
                    playerContacts.length = stickyPairs.length = otherPairs.length = 0
                    local.length = regular.length = 0
                }
            }
            return pairs => {
                if (!m.isSticky || !player?.stickyBlock) return null
                for (let i = 0; i < pairs.length; i++) {
                    const pair = pairs[i]
                    if (!pair.isActive || pair.isSensor) continue
                    const { parentA, parentB } = pair.collision
                    const other = parentA === player ? parentB : parentB === player ? parentA : null
                    if (other && !other.isStatic && canStick(other)) playerContacts.push(pair)
                }
                if (!playerContacts.length) return null
                //Keep moving bodies connected by contacts in one solver, including sensors (they count toward totalContacts).
                //A shared static floor can't transfer impulses. Constraints run separately on the whole world.
                for (let i = 0; i < pairs.length; i++) {
                    const { parentA, parentB } = pairs[i].collision
                    if (parentA.isStatic || parentB.isStatic) continue
                    const a = root(parentA), b = root(parentB)
                    if (a !== b) parents.set(a, b)
                }
                const group = root(player)
                for (let i = 0; i < pairs.length; i++) {
                    const { parentA, parentB } = pairs[i].collision
                    if (root(parentA.isStatic ? parentB : parentA) === group) local.push(pairs[i])
                    else regular.push(pairs[i])
                }
                parents.clear()
                return solver
            }
        },
        isPolarDefense: false,
        updatePolarDefense() {
            const isActive = !!(tech.isHyperpolarisation && tech.isDamageCooldown && m.lastKillCycle + tech.damageCooldownTime > m.cycle)
            if (isActive !== m.skin.isPolarDefense) {
                if (isActive) {
                    m.damageReduction *= 0.4
                } else {
                    m.damageReduction /= 0.4
                }
                m.skin.isPolarDefense = isActive
            }
        },
        polar() {
            m.isAltSkin = true
            // m.setFillColors();
            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 35}%)`
            let grd = ctx.createLinearGradient(-30, 0, 30, 0);
            grd.addColorStop(0, m.fillColorDark);
            grd.addColorStop(0.7, m.fillColor);
            // grd.addColorStop(1, m.fillColor);
            m.bodyGradient = grd

            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);

                const diff = (m.lastKillCycle - m.cycle + tech.damageCooldownTime) / tech.damageCooldownTime
                const color = diff < 0 ? "#fff" : "#aaa"
                const hue = 220 + 20 * Math.sin(0.01 * m.cycle)
                const colorInverse = diff < 0 ? `hsl(${hue}, 80%, 40%)` : "#fff"
                m.drawLeg(color, colorInverse);
                m.calcLeg(0, 0);
                m.drawLeg(color, colorInverse);

                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = color
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(15, 0)
                ctx.lineTo(28, 0)
                ctx.strokeStyle = colorInverse;
                ctx.lineWidth = 4;
                ctx.stroke();
                ctx.restore();

                ctx.beginPath();
                ctx.ellipse(m.pos.x, m.pos.y, 24 * player.scale, 18 * player.scale, 3.14 * Math.random(), 0, 2 * Math.PI)
                ctx.fillStyle = diff < 0 ? `hsl(${hue}, 80%, 40%)` : `rgba(255,255,255,${Math.min(Math.max(0, diff + 0.3), 1)})`
                ctx.fill();

                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke, circles) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 5;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 3;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 5, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 5, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 5, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 5, 0, 2 * Math.PI);
                ctx.fillStyle = circles;
                ctx.fill();
                // ctx.lineWidth = 2;
                // ctx.stroke();
                ctx.restore();
            }
        },
        baseScale() { //the player's size before scale invariance
            return (tech.isSquareCube ? 0.5 : 1) * (tech.isAdhesion ? 0.6 : 1)
        },
        updateScale(previousBase = m.skin.baseScale()) {
            if (tech.isScaleInvariance) m.skin.scaleInvariance(player.scale < previousBase) //keep the selected size when the base changes
            else m.skin.resetScale()
        },
        setPlayerScale(scale) { //resize the player's body without changing its mass
            if (m.isShipMode) return //the ship has its own body
            const mass = player.mass
            Matter.Body.scale(player, scale / player.scale, scale / player.scale);
            Matter.Body.setMass(player, mass);
            Matter.Body.setInertia(player, Infinity);
            player.scale = scale
            m.turnSpeed = 0.29 / Math.min(1, scale) //small players go around corners in fewer cycles
        },
        moveFloor(down) { //moves the player's two floor contact vertices, they might be standing on a wall
            const angle = player.angle
            for (const i of [2, 5]) {
                playerBody.vertices[i].x -= down * Math.sin(angle)
                playerBody.vertices[i].y += down * Math.cos(angle)
            }
        },
        floorDrop: 0, //how far scale invariance lowered two floor contact vertices (at scale 2) so the player walks over bumps
        setFloorDrop(drop) { //leaves the player at scale 2, where the vertex change is done
            m.skin.setPlayerScale(2)
            m.skin.moveFloor(m.skin.floorDrop - drop)
            m.skin.floorDrop = drop
        },
        resetScale() { //back to the size without scale invariance, with the floor vertices for that size
            const base = m.skin.baseScale()
            const drop = base < 1 ? 20 : 0 //small players need it to walk over bumps too
            if (player.scale === base && m.skin.floorDrop === drop) return
            m.skin.setFloorDrop(drop)
            m.skin.setPlayerScale(base)
            if (m.fieldMode !== 3) m.holdingMassScale = 0.5
        },
        scaleInvariance(startSmall = tech.isBijection) { //press down to switch between small and big, bijection makes big 3x size instead of 2x
            m.skin.resetScale()
            m.isAltSkin = true
            //tall and wide: room needed to grow, headRoom and floorRoom: distance from the ceiling or floor that shifts the player before growing
            const size = tech.isBijection ?
                { big: 3, move: 1.06, tall: 300, wide: 120, headRoom: 70, floorRoom: 140, floorShift: 150, lift: 40 } :
                { big: 2, move: 1.05, tall: 200, wide: 100, headRoom: 50, floorRoom: 100, floorShift: 100, lift: 20 }
            const base = m.skin.baseScale() //tech: square-cube law and adhesion make every size smaller
            for (const name of ["tall", "wide", "headRoom", "floorRoom", "floorShift", "lift"]) size[name] *= base
            m.skin.setFloorDrop(20) //increase angle of the floor connection to allow smoothly walking over bumps
            //different scales can sometimes have trouble with jumps so it's a bit faster and higher jumping
            m.squirrelJump = size.move;
            m.squirrelFx = size.move;
            m.setMovement()

            const setSize = (scale) => {
                m.skin.setPlayerScale(scale * base)
                if (m.fieldMode !== 3) { //big players can hold heavy blocks
                    m.holdingMassScale = scale > 1 ? 0.01 : 0.5
                    if (m.isHolding) m.definePlayerMass(m.holdingMass(m.holdingTarget))
                }
            }
            setSize(startSmall ? 0.5 : size.big)
            let isDownHeld = false //switch once per press of down
            m.draw = function drawScale() {
                if (!isDownHeld && input.down && !simulation.paused && !simulation.isChoosing) {
                    isDownHeld = true
                    if (player.scale > base) {
                        setSize(0.5)
                    } else {
                        //find the distance to the left, right, up, down before hitting a wall
                        const room = (side, down) => {
                            const far = Vector.add(player.position, m.toWorld(side, down))
                            const hit = vertexCollision(player.position, far, [map, body])
                            return Vector.magnitude(Vector.sub({ x: hit.x ?? far.x, y: hit.y ?? far.y }, player.position))
                        }
                        const shift = (side, down) => Matter.Body.setPosition(player, Vector.add(player.position, m.toWorld(side, down)))
                        const up = room(0, -size.tall)
                        const down = room(0, size.tall)
                        const left = room(-size.wide, 0)
                        const right = room(size.wide, 0)
                        if (right + left >= 100 * base && up + down >= size.tall) { //only grow if there is room
                            //most of this left/right setPosition is to prevent clipping into walls and using that to wall jump
                            if (left < size.wide / 2) {
                                shift(size.wide / 2 - left, 0)
                            } else if (right < size.wide / 2) {
                                shift(right - size.wide / 2, 0)
                            }
                            if (up < size.headRoom) shift(0, 100 * base - up)
                            if (down < size.floorRoom && up > down) {
                                shift(0, down - size.floorShift)
                            } else {
                                shift(0, -size.lift)
                            }
                            simulation.nextStep(() => {
                                if (m.draw === drawScale) setSize(size.big) //the skin may have changed
                            })
                        }
                    }
                }
                if (!input.down) isDownHeld = false

                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx
                ctx.save();
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
        },
        strokeGap() {
            m.isAltSkin = true
            m.yOffWhen.stand = 52
            m.yOffWhen.jump = 72
            m.coyoteCycles = 11 + 120 * tech.isCoyote
            m.squirrelJump = 1.15;
            m.squirrelFx = 1.28;
            m.setMovement()


            m.draw = function () {

                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 40
                    const mag = 9 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);

                    // const time = (powerUps.boost.endCycle - m.cycle) / powerUps.boost.duration
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    // ctx.fillStyle = `rgba(255,0,200,${0.4 * time})`
                    // ctx.fill()
                    // ctx.strokeStyle = "#f09"

                    ctx.fillStyle = `rgba(255,255,255,${0.3 + time})`;
                    ctx.fill()
                    ctx.strokeStyle = "#446"
                    ctx.lineWidth = 0.2 + 4 * time
                    // ctx.lineWidth = 1
                    ctx.stroke();
                    ctx.restore();
                }

                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                if (input.fire) ctx.translate((simulation.cycle % 2) * 8, 0);
                m.calcLeg(Math.PI, -1.25);
                m.drawLeg("#606080");
                m.calcLeg(0, 0);
                m.drawLeg("#446");

                if (m.coyoteCycles > 30 && !m.onGround && !(m.cycle % 6) && (m.lastOnGroundCycle + m.coyoteCycles - m.cycle) > 0) {
                    b.isoWave360Solo(m.near(0, 145 * player.scale), 11 * Math.sqrt(tech.bulletsLastLonger))
                }


                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                // ctx.arc(0, 0, 30, m.angle + 1, m.angle - 1);
                ctx.fillStyle = "#fff"//m.bodyGradient
                ctx.fill();
                ctx.beginPath();
                const arc = 0.7 + 0.17 * Math.sin(m.cycle * 0.012)
                ctx.arc(0, 0, 30, -arc, arc, true); //- Math.PI / 2
                ctx.strokeStyle = "#446";
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(13, 0)
                ctx.lineTo(20, 0)
                ctx.lineWidth = 5;
                ctx.stroke();

                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 5;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(14, 5);
                } else {
                    ctx.lineTo(m.foot.x - 12, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 12, m.foot.y + 8);
                }
                ctx.lineWidth = 4;
                ctx.stroke();
                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 8, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 4, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 4, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 4, m.foot.y + 1);
                ctx.arc(m.foot.x, m.foot.y + 1, 4, 0, 2 * Math.PI);
                ctx.fillStyle = m.fillColor;
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        },
        eigenstate() {
            m.isAltSkin = true

            m.eigen = {
                count: 0,
                state: 0,
                totalStates: 2, //total number of different states
                isAlive: [],
                deathCount: 0,
                health: [],
                energy: [],
                save(state) {
                    m.eigen.health[state] = m.health
                    m.eigen.energy[state] = m.energy
                },
                reset(isResetStats = true) {//runs at the start of a new level, and when you get this tech the first time
                    if (m.eigen.isAlive[m.eigen.state === 0 ? 1 : 0]) {
                        if (isResetStats) {
                            m.eigen.health = []
                            m.eigen.energy = []
                            for (let i = 0; i < m.eigen.totalStates; i++) {
                                m.eigen.health.push(m.health)
                                m.eigen.energy.push(m.energy)
                            }
                            if (tech.eigenMemory) { //the other state is how you left it, so getting eigenstate again can't heal it
                                m.eigen.state = tech.eigenMemory.state
                                const other = m.eigen.state === 0 ? 1 : 0
                                m.eigen.health[other] = tech.eigenMemory.health
                                m.eigen.energy[other] = tech.eigenMemory.energy
                            }
                        }
                        m.eigen.makeBlock()
                        //add block to player holding
                        //&& !(m.holdingTarget || m.holdingTarget === m.eigen.block)
                        if (m.fieldMode !== 9 && m.fieldMode !== 8) {  //not wormhole field
                            m.holdingTarget = m.eigen.block
                            m.isHolding = true;
                            m.holdingTarget.collisionFilter.category = 0;
                            m.holdingTarget.collisionFilter.mask = 0;
                            m.definePlayerMass(m.holdingMass(m.holdingTarget))
                        }
                    }
                },
                block: null,
                clear() {
                    window.removeEventListener("keydown", this.keyListener);
                    if (this.block) {
                        if (m.holdingTarget === this.block) m.drop()
                        Composite.remove(engine.world, this.block)
                        const index = body.indexOf(this.block)
                        if (index !== -1) body.splice(index, 1)
                        this.block = null
                    }
                },
                makeBlock() {
                    body[body.length] = Matter.Bodies.polygon(m.pos.x, m.pos.y, 0, 30 * player.scale, {
                        friction: 0.9,
                        frictionStatic: 1,
                        frictionAir: 0.001,
                        // density: 0.0001,
                        restitution: 0.4,
                        collisionFilter: {
                            category: cat.body,
                            mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                        },
                        classType: "body",
                        isInvulnerable: true,
                    });
                    m.eigen.block = body[body.length - 1]
                    Composite.add(engine.world, m.eigen.block); //add to world  
                },
                swap() {
                    //record current state so you can return to it
                    m.eigen.save(m.eigen.state);

                    //check for the first alive state and swap to it (repeat for each state)
                    for (let i = 0; i < m.eigen.isAlive.length; i++) {
                        m.eigen.state++
                        if (m.eigen.state >= m.eigen.totalStates) m.eigen.state = 0
                        if (m.eigen.isAlive[m.eigen.state]) {
                            ctx.beginPath();
                            // Matter.Body.setPosition(player, m.eigen.block.position);// Matter.Body.setPosition(player, m.eigen.position[m.eigen.state]);
                            simulation.ephemera.push({
                                from: { x: m.pos.x, y: m.pos.y + 40 },
                                to: m.pos,
                                // to: { x: m.eigen.block.position.x, y: m.eigen.block.position.y },
                                count: 4, //cycles before it self removes
                                do() {
                                    this.count--
                                    if (this.count < 0) simulation.removeEphemera(this)
                                    ctx.beginPath();
                                    ctx.moveTo(this.from.x, this.from.y);
                                    ctx.lineTo(this.to.x, this.to.y);
                                    ctx.lineWidth = 60;
                                    ctx.strokeStyle = 'rgba(160,160,160,0.3)'
                                    ctx.stroke();
                                },
                            })
                            simulation.translatePlayerAndCamera({ x: m.eigen.block.position.x, y: m.eigen.block.position.y - m.eigen.block.circleRadius })

                            const v = {
                                x: player.velocity.x,
                                y: player.velocity.y
                            }
                            Matter.Body.setVelocity(player, m.eigen.block.velocity);
                            m.health = m.eigen.health[m.eigen.state]
                            if (m.health > m.maxHealth) m.health = m.maxHealth
                            m.displayHealth();
                            m.energy = m.eigen.energy[m.eigen.state]
                            const immune = 10
                            if (m.immuneCycle < m.cycle + immune) m.immuneCycle = m.cycle + immune; //player is immune to damage for 10 cycles

                            Composite.remove(engine.world, m.eigen.block)
                            const index = body.indexOf(m.eigen.block)
                            if (index !== -1) body.splice(index, 1)

                            if (m.holdingTarget === m.eigen.block) {
                                m.eigen.makeBlock()
                                m.holdingTarget = m.eigen.block
                                m.isHolding = true;
                                m.holdingTarget.collisionFilter.category = 0; //the new block starts solid, a held block collides with nothing
                                m.holdingTarget.collisionFilter.mask = 0;
                            } else {
                                if (m.holdingTarget) m.drop();
                                m.eigen.makeBlock()
                                Matter.Body.setVelocity(m.eigen.block, v);
                            }
                            break
                        } else {
                            m.eigen.state++
                            if (m.eigen.state >= m.eigen.totalStates) m.eigen.state = 0
                        }
                    }
                },
                drawBlock(state) {
                    if (m.eigen.isAlive[state] && m.eigen.block) {
                        ctx.fillStyle = m.fillColor;
                        ctx.save();
                        ctx.translate(m.eigen.block.position.x, m.eigen.block.position.y);
                        ctx.rotate(m.eigen.block.angle)
                        ctx.scale(m.eigen.block.circleRadius / 30, m.eigen.block.circleRadius / 30)
                        ctx.beginPath();
                        ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                        ctx.fillStyle = 'rgb(160,160,160)'//ctx.fillStyle = m.bodyGradient
                        ctx.fill();
                        ctx.strokeStyle = `#000` //#333
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        if (m.eigen.state === 1) {
                            m.eigen.draw0eye()
                        } else {
                            m.eigen.draw1eye()
                        }
                        ctx.restore();
                        //draw energy bar
                        const range = 60
                        const yOff = m.eigen.block.position.y - 50
                        const height = 10
                        const energy = m.eigen.energy[m.eigen.state === 1 ? 0 : 1]
                        if (energy > m.maxEnergy) { //not sure why 0.05 and not this:  m.fieldRegen * level.isReducedRegen
                            const width = range * (Math.log(energy + 1 - m.maxEnergy) + m.maxEnergy)
                            const xOff = m.eigen.block.position.x - width / 2
                            ctx.fillStyle = m.fieldMeterColor;
                            ctx.fillRect(xOff, yOff, width, height);//range = 60, m.radius = 30 (1/2*60)
                        } else {
                            const xOff = m.eigen.block.position.x - range * m.maxEnergy / 2
                            ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
                            ctx.fillRect(xOff, yOff, range * m.maxEnergy, height);
                            ctx.fillStyle = m.fieldMeterColor; //background
                            ctx.fillRect(xOff, yOff, range * energy, height);
                        }
                        //health bar
                        if (!level.isHideHealth) {
                            const health = m.eigen.health[m.eigen.state === 1 ? 0 : 1]
                            const xOff = m.eigen.block.position.x - range * m.maxHealth / 2
                            ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
                            ctx.fillRect(xOff, yOff - 15, range * m.maxHealth, height);
                            ctx.fillStyle = "rgb(9, 245, 166)"; //background
                            ctx.fillRect(xOff, yOff - 15, range * health, height);
                        }

                        //fire 360 wave from eigen block
                        if (tech.isNormalMode && m.eigen.count > 0) {
                            if (!(simulation.cycle % 60)) {
                                b.isoWave360Solo(m.eigen.block.position, 48 * Math.sqrt(tech.bulletsLastLonger))
                                b.isoWave360Solo(m.pos, 48 * Math.sqrt(tech.bulletsLastLonger))
                            }
                        }
                    }
                },
                draw0eye() {
                    ctx.beginPath();
                    ctx.arc(18, 0, 7, 0, 2 * Math.PI);
                    ctx.fillStyle = '#fff'
                    ctx.fill()
                    ctx.strokeStyle = "#000";
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                },
                draw1eye() {
                    ctx.beginPath();
                    ctx.moveTo(23, 0);
                    ctx.lineTo(9, 0);

                    ctx.lineWidth = 8;
                    ctx.strokeStyle = "#000";
                    ctx.stroke();

                    ctx.lineWidth = 5;
                    ctx.strokeStyle = "#fff";
                    ctx.stroke();
                },
                draw() {
                    m.walk_cycle += m.flipLegs * m.Vx;
                    ctx.save();
                    ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.calcLeg(Math.PI, -3);
                    ctx.fillStyle = 'rgb(160,160,160)'
                    m.eigen.drawLeg("#222");
                    m.calcLeg(0, 0);
                    m.eigen.drawLeg("#000");

                    //check if close to other state
                    const range = 900
                    if (Vector.magnitude(Vector.sub(m.pos, m.eigen.block.position)) < range) {
                        if (m.eigen.count < 61) m.eigen.count += 2
                    } else {
                        m.eigen.count--
                        if (m.eigen.count < 0) {
                            m.eigen.count = 0
                        }
                    }
                    if (m.eigen.count > 0) {
                        const t = m.cycle * 0.0373// 0.06
                        const maxNodes = 4
                        const nodes = 2 + maxNodes - Math.floor(t / Math.PI) % maxNodes
                        // if(!(m.cycle % 60))
                        // const nodes = Math.floor(3 + 4 * Math.random())
                        const amplitude = (nodes === 1 ? 0 : 6 * Math.sin(t))
                        if (localSettings.isHideHUD) {
                            ctx.beginPath();
                            ctx.arc(0, 0, 40, 0, 2 * Math.PI);
                            ctx.strokeStyle = "rgba(169, 0, 81, 0.63)";//"rgba(0,0,0,0.7)";//"rgba(255,255,255,0.7)";//"rgba(255,0,100,0.7)";
                            ctx.lineWidth = 10
                            ctx.stroke();
                        } else {
                            this.drawSine(36 * m.eigen.count / 62, amplitude, nodes);
                        }
                    }

                    ctx.rotate(m.angle);
                    ctx.beginPath();
                    ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                    ctx.fillStyle = 'rgb(160,160,160)'
                    ctx.fill();
                    ctx.strokeStyle = "#000";
                    ctx.lineWidth = 1.5;
                    ctx.stroke();

                    if (m.eigen.state === 0) {
                        m.eigen.draw0eye()
                    } else {
                        m.eigen.draw1eye()
                    }

                    ctx.restore();
                    m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                    powerUps.boost.draw()
                    // if (tech.isEntanglement && !m.isHolding && input.down && input.field) {
                    //     //cap velocity
                    //     const unit = Vector.normalise(Vector.sub(m.pos, m.eigen.block.position))
                    //     Matter.Body.setVelocity(m.eigen.block, Vector.mult(unit, 20));
                    //     m.holdingTarget = m.eigen.block
                    //     m.pickUp();
                    // }
                },
                drawLeg(stroke) {
                    // if (simulation.mouseInGame.x > m.pos.x) {
                    if (m.isFacingRight()) {
                        m.flipLegs = 1;
                    } else {
                        m.flipLegs = -1;
                    }
                    ctx.save();
                    m.faceLegs(); //leg lines
                    ctx.beginPath();
                    ctx.moveTo(m.hip.x, m.hip.y);
                    ctx.lineTo(m.knee.x, m.knee.y);
                    ctx.lineTo(m.foot.x, m.foot.y);
                    ctx.strokeStyle = stroke;
                    ctx.lineWidth = 3;
                    ctx.stroke();

                    //toe lines
                    ctx.beginPath();
                    if (m.isLegGround) {
                        m.drawToes(13, 5, 2);
                    } else {
                        ctx.moveTo(m.foot.x, m.foot.y);
                        ctx.lineTo(m.foot.x - 12, m.foot.y + 8);
                        ctx.moveTo(m.foot.x, m.foot.y);
                        ctx.lineTo(m.foot.x + 12, m.foot.y + 8);
                    }
                    ctx.lineWidth = 2.5;
                    ctx.stroke();

                    //hip joint
                    ctx.beginPath();
                    ctx.arc(m.hip.x, m.hip.y, 7, 0, 2 * Math.PI);
                    //knee joint
                    ctx.moveTo(m.knee.x + 3.5, m.knee.y);
                    ctx.arc(m.knee.x, m.knee.y, 3.5, 0, 2 * Math.PI);
                    //foot joint
                    ctx.moveTo(m.foot.x + 3, m.foot.y + 1);
                    ctx.arc(m.foot.x, m.foot.y + 1, 3, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.restore();
                },
                drawSine(radius, amplitude, cycles) {
                    // if (cycles < 3) radius *= 0.5
                    // console.log(amplitude, cycles)
                    const segments = cycles * 2; // One segment per half-cycle (peak to trough)
                    const angleStep = (Math.PI * 2) / segments;

                    // The "Magic Constant" for circular approximation is ~0.55228.
                    // We scale this based on the angle of our segments.
                    const tangentFactor = (4 / 3) * Math.tan(angleStep / 4);

                    ctx.beginPath();
                    ctx.rotate(m.cycle * 0.001)
                    for (let i = 0; i <= segments; i++) {
                        const angle = i * angleStep;
                        // Alternate between adding and subtracting amplitude
                        const currR = radius + (i % 2 === 0 ? -amplitude : amplitude);

                        const x = currR * Math.cos(angle);
                        const y = currR * Math.sin(angle);

                        if (i === 0) {
                            ctx.moveTo(x, y);
                        } else {
                            // Previous point data
                            const prevAngle = (i - 1) * angleStep;
                            const prevR = radius + ((i - 1) % 2 === 0 ? -amplitude : amplitude);
                            const prevX = prevR * Math.cos(prevAngle);
                            const prevY = prevR * Math.sin(prevAngle);

                            // Control Point 1 (outgoing from previous anchor)
                            // We move perpendicular to the radius at the previous point
                            const cp1x = prevX - (prevR * Math.sin(prevAngle) * tangentFactor);
                            const cp1y = prevY + (prevR * Math.cos(prevAngle) * tangentFactor);

                            // Control Point 2 (incoming to current anchor)
                            // We move perpendicular to the radius at the current point
                            const cp2x = x + (currR * Math.sin(angle) * tangentFactor);
                            const cp2y = y - (currR * Math.cos(angle) * tangentFactor);

                            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y);
                        }
                    }
                    // ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                    ctx.fillStyle = `rgba(255,50,140,1)`// `rgb(70,70,70)`//`rgba(255,50,140,0.3)`
                    ctx.fill();
                    ctx.strokeStyle = "#000"//`rgba(255,50,140,1)`//
                    ctx.lineWidth = 1.5
                    ctx.stroke();

                    ctx.rotate(-m.cycle * 0.001)
                },
                keyLog: [null, null, null],
                keyLogCycle: [0, 0, 0],
                keyListener(event) {
                    if (event.repeat || simulation.paused) return; //prevent holding button down

                    const sub = m.cycle - m.eigen.keyLogCycle[m.eigen.keyLogCycle.length - 1]
                    // console.log(sub, m.eigen.keyLogCycle)
                    if (sub < 35 || m.eigen.keyLogCycle[m.eigen.keyLogCycle.length - 1] === 0) {
                        m.eigen.keyLogCycle.shift() //remove first element
                        m.eigen.keyLogCycle.push(m.cycle) //add new key to end
                        m.eigen.keyLog.shift() //remove first element
                        m.eigen.keyLog.push(event.code) //add new key to end
                    } else {
                        m.eigen.keyLog = [null, null, event.code]
                        m.eigen.keyLogCycle = [0, 0, m.cycle]
                    }

                    const patternA = ["ArrowDown", "ArrowDown", "ArrowDown"]
                    const patternB = [input.key.down, input.key.down, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.eigen.keyLog, patternA) || arraysEqual(m.eigen.keyLog, patternB)) {
                        m.eigen.keyLog = [null, null, null]
                        m.eigen.keyLogCycle = [0, 0, 0]
                        m.eigen.swap()
                    }
                }
            }

            window.addEventListener("keydown", m.eigen.keyListener);

            m.drop()
            m.eigen.isAlive = []
            for (let i = 0; i < m.eigen.totalStates; i++) m.eigen.isAlive.push(true)
            m.eigen.reset();

            m.draw = function () {
                //draw next state
                let nextState = m.eigen.state + 1
                if (nextState >= m.eigen.totalStates) nextState = 0
                m.eigen.drawBlock(nextState)
                m.eigen.draw()
            }
        },
        energy() {
            m.isAltSkin = true
            m.squirrelFx = 1.22;
            m.squirrelJump = 1.1;
            m.setMovement()

            m.color = {
                hue: 184,
                sat: 100,
                light: 85,
            }
            m.setFillColors();
            m.draw = function () {
                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 40
                    const mag = 10 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);

                    // const time = (powerUps.boost.endCycle - m.cycle) / powerUps.boost.duration
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    ctx.fillStyle = `hsla(184,100%,70%,${0.1 + 1.5 * time})`
                    ctx.fill()
                    ctx.strokeStyle = "#035"//"hsl(184,100%,70%)"
                    ctx.lineWidth = 0.2 + 3 * time
                    ctx.stroke();
                    ctx.restore();
                }

                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                // ctx.translate(m.pos.x, m.pos.y);
                // if (m.immuneCycle < m.cycle) {
                //     ctx.translate(m.pos.x, m.pos.y);
                // } else {
                //     ctx.translate(m.pos.x + (simulation.cycle % 2 ? -3 : 3), m.pos.y);
                // }
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#456");
                m.calcLeg(0, 0);
                m.drawLeg("#345");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.strokeStyle = "rgba(0,255,255,0.25)";
                ctx.lineWidth = 15;
                ctx.stroke();
                ctx.fillStyle = 'hsl(184,100%,85%)' //m.fillColor; //"#9ff" //m.bodyGradient
                ctx.fill();

                ctx.beginPath();
                ctx.arc(17, 0, 5.5, 0, 2 * Math.PI);
                ctx.fillStyle = "#357"
                ctx.fill();
                ctx.restore();

                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 5;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 3;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 10, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 6, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 6, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 5, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y + 1, 5, 0, 2 * Math.PI);
                ctx.strokeStyle = "rgba(0,255,255,0.25)";
                ctx.lineWidth = 6;
                ctx.stroke();
                ctx.fillStyle = m.fillColor;
                ctx.fill();
                ctx.restore();
            }
        },
        tungsten() {
            m.hardLandCDScale = 2
            m.hardLanding = 60
            // m.coyoteCycles = 0
            m.isAltSkin = true
            m.color = {
                hue: 210,
                sat: 5,
                light: 75,
            }
            // m.setFillColors();
            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 50}%)`
            const grd = ctx.createLinearGradient(-30, -5, 30, 10);
            grd.addColorStop(0, `#e0e0e0`);
            grd.addColorStop(0.3, `#bbb`);
            grd.addColorStop(0.4, `#b3b3b3`);
            grd.addColorStop(0.5, `#c5c5c5`);
            grd.addColorStop(0.65, `#bbb`);
            grd.addColorStop(0.7, `#b3b3b3`);
            grd.addColorStop(0.75, `#bbb`);
            grd.addColorStop(1, `#e0e0e0`);
            // const grdRad = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
            // grdRad.addColorStop(0, `rgba(0,0,0,0.3)`);
            // grdRad.addColorStop(0.5, `rgba(210,210,210,0)`);
            m.bodyGradient = grd

            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(4.2, -3);
                m.drawLeg("#888");
                m.calcLeg(2.1, -1);
                m.drawLeg("#666");
                m.calcLeg(0, 1);
                m.drawLeg("#444");
                ctx.rotate(m.angle);

                const size = 33
                ctx.beginPath();
                ctx.lineTo(size * 1, size * 0)
                ctx.lineTo(size * 0.5, size * 0.866)
                ctx.lineTo(size * -0.5, size * 0.866)
                ctx.lineTo(size * -1, size * 0)
                ctx.lineTo(size * -0.5, size * -0.866)
                ctx.lineTo(size * 0.5, size * -0.866)
                ctx.lineTo(size * 1, size * 0)
                ctx.lineTo(size * 0.5, size * 0)
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 1.5;
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(15, 0, 3, 0, 2 * Math.PI);
                ctx.fillStyle = "#333"
                ctx.fill();

                ctx.restore();
                m.yOff = m.yOff * 0.9 + m.yOffGoal * 0.1; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 4;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                const slope = m.legSlope * m.flipLegs, toeX = 15 / Math.sqrt(1 + slope * slope), toeY = toeX * slope //the foot lies along a slope
                ctx.moveTo(m.foot.x, m.foot.y - 1);
                ctx.lineTo(m.foot.x - toeX, m.foot.y + 5 - toeY);
                ctx.lineTo(m.foot.x + toeX, m.foot.y + 5 + toeY);
                ctx.lineTo(m.foot.x, m.foot.y - 1);
                ctx.lineWidth = 4;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y - 4, 12, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 4, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 4, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 4, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 4, 0, 2 * Math.PI);
                ctx.fillStyle = m.fillColor;
                ctx.fill();
                ctx.lineWidth = 1;
                ctx.strokeStyle = "#222"
                ctx.stroke();
                ctx.restore();
            }

        },
        anodize() {
            m.isAltSkin = true
            m.color = {
                hue: 210,
                sat: 14,
                light: 65,
            }
            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 50}%)`
            const grd = ctx.createRadialGradient(16, 0, 0, 0, 0, 40);
            grd.addColorStop(0, `#c78034`);
            grd.addColorStop(0.04, `#bd5235`);
            grd.addColorStop(0.08, `#ab554d`);
            grd.addColorStop(0.12, `#8f5d8f`);
            grd.addColorStop(0.16, `#4352ab`);
            grd.addColorStop(0.2, `#2058b3`);
            grd.addColorStop(0.24, `#1a6fc4`);
            grd.addColorStop(0.28, `#1b85cf`);
            grd.addColorStop(0.32, `#2d9bd7`);
            grd.addColorStop(0.4, `#d2d7b4`);
            grd.addColorStop(0.44, `#e1cd87`);
            grd.addColorStop(0.48, `#f0b955`);
            grd.addColorStop(0.52, `#ffa050`);
            grd.addColorStop(0.56, `#ff8269`);
            grd.addColorStop(0.6, `#f5697d`);
            grd.addColorStop(0.64, `#e65aaf`);
            grd.addColorStop(0.68, `#d732d7`);
            grd.addColorStop(0.72, `#c846e6`);
            grd.addColorStop(0.76, `#c850fa`);
            grd.addColorStop(0.8, `#878cf0`);
            grd.addColorStop(0.84, `#37beeb`);
            grd.addColorStop(0.88, `#00d2be`);
            grd.addColorStop(0.92, `#00e19b`);
            grd.addColorStop(0.96, `#19f5aa`);
            grd.addColorStop(1, `#aaf5af`);
            m.bodyGradient = grd

            m.draw = function () {
                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 40
                    const mag = 12 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);
                    // const time = (powerUps.boost.endCycle - m.cycle) / powerUps.boost.duration
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    ctx.fillStyle = `hsla(${simulation.cycle},100%,70%,${0.1 + 2 * time})`
                    ctx.fill()
                    ctx.restore();
                }

                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a5a");
                m.calcLeg(0, 0);
                m.drawLeg("#445");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                // ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#222";
                ctx.lineWidth = 2;
                // ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 5;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 4;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 9, 0, 2 * Math.PI);
                ctx.fillStyle = "#222";
                ctx.fill();
                //knee joint
                ctx.beginPath();
                ctx.arc(m.knee.x, m.knee.y, 5, 0, 2 * Math.PI);
                ctx.fill();
                //foot joint
                ctx.beginPath();
                ctx.arc(m.foot.x, m.foot.y, 4, 0, 2 * Math.PI);
                ctx.fill();
                ctx.restore();
            }
        },
        dilate() {
            m.isAltSkin = true
            simulation.isAutoZoom = false;
            m.squirrelFx = 1.28;
            m.setMovement()

            m.draw = function () {
                const amplitude = 8 + 4 * Math.sin(m.cycle * 0.01)
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#456");
                m.calcLeg(0, 0);
                m.drawLeg("#345");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.strokeStyle = "#345";
                ctx.lineWidth = 2;
                ctx.arc(12, 0, amplitude, 0, 2 * Math.PI); //big eye
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(12, 0, amplitude, 0, 2 * Math.PI); //big eye
                // ctx.fillStyle = `hsl(0,0%,${50+50*Math.sin(m.cycle * 0.0075+Math.PI)}%)` //`hsl(${150+50*Math.sin(m.cycle * 0.0075)},100%,50%)`
                // ctx.fill();
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal

                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 39
                    const mag = 6 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);
                    // ctx.fillStyle = `hsla(${simulation.cycle * 0.5},100%,70%,0.4)`
                    // ctx.fill()
                    ctx.strokeStyle = "#345"
                    // const time = (powerUps.boost.endCycle - m.cycle) / powerUps.boost.duration
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    ctx.lineWidth = 0.2 + 4 * time
                    ctx.stroke();
                    ctx.restore();
                }

                //zoom camera in and out
                simulation.setZoom(1800 + 500 * Math.sin(m.cycle * 0.01))
            }
        },
        dilate2() {
            m.isAltSkin = true
            m.squirrelFx = 1.28;
            m.setMovement()

            m.draw = function () {
                const amplitude = Math.sin(m.cycle * 0.01)

                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#456");
                m.calcLeg(0, 0);
                m.drawLeg("#345");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.strokeStyle = "#345";
                ctx.lineWidth = 3 + 3 * Math.sin(m.cycle * 0.01 + Math.PI);
                ctx.stroke();
                // ctx.arc(12, 0, 8 + 4 * amplitude, 0, 2 * Math.PI); //big eye
                ctx.beginPath();
                ctx.arc(12, 0, 8 + 4 * amplitude, 0, 2 * Math.PI); //big eye
                ctx.fillStyle = "#345"
                // ctx.fillStyle = //`hsl(0,0%,${50+50*Math.sin(m.cycle * 0.0075+Math.PI)}%)` //`hsl(${150+50*Math.sin(m.cycle * 0.0075)},100%,50%)`
                // ctx.fillStyle = `hsl(${150 + 100 * amplitude},100%,50%)`
                ctx.fill();
                // ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal

                if (powerUps.boost.endCycle > simulation.cycle) {
                    //gel that acts as if the wind is blowing it when player moves
                    ctx.save();
                    ctx.translate(m.pos.x, m.pos.y);
                    ctx.scale(player.scale, player.scale)
                    m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(player.velocity, 0.2))
                    ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                    ctx.beginPath();
                    const radius = 39
                    const mag = 6 * Vector.magnitude(m.velocitySmooth) + radius
                    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                    ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);
                    // ctx.fillStyle = `hsla(${simulation.cycle * 0.5},100%,70%,0.4)`
                    // ctx.fill()
                    const time = Math.min(0.5, (powerUps.boost.endCycle - simulation.cycle) / powerUps.boost.duration)

                    ctx.strokeStyle = "#345"
                    ctx.lineWidth = 0.2 + 7 * time
                    // ctx.lineWidth = (4 + 3 * Math.sin(m.cycle * 0.01 + Math.PI)) * time;
                    ctx.stroke();
                    ctx.restore();
                }

                simulation.setZoom(1800 + 500 * amplitude)
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 6 + 2 * Math.sin(m.cycle * 0.01 + Math.PI);
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 4;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 7, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 7, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 6, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 6, 0, 2 * Math.PI);
                ctx.fillStyle = "#345";
                ctx.fill();
                ctx.lineWidth = 3 + 3 * Math.sin(m.cycle * 0.01 + Math.PI);
                ctx.stroke();
                ctx.restore();
            }
        },
        CPT() {
            m.isAltSkin = true

            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 35}%)`
            let grd = ctx.createLinearGradient(-20, 0, 15, 0);
            grd.addColorStop(0, m.fillColorDark);
            grd.addColorStop(1, m.fillColor);
            // grd.addColorStop(1, m.fillColor);
            m.bodyGradient = grd
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#eee");
                m.calcLeg(0, 0);
                m.drawLeg("#fff");

                ctx.rotate(0.024 * simulation.cycle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.energy > 0.85 * Math.min(1, m.maxEnergy) ? m.bodyGradient : "#fff"
                ctx.fill();
                ctx.restore();

                ctx.beginPath();
                ctx.arc(m.pos.x + 15 * player.scale * Math.cos(m.angle), m.pos.y + 15 * player.scale * Math.sin(m.angle), 5 * player.scale, 0, 2 * Math.PI);
                ctx.fillStyle = "#000"
                ctx.fill();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 5;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 3;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 5, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 5, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 5, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 5, 0, 2 * Math.PI);
                ctx.fillStyle = "#000";
                ctx.fill();
                // ctx.lineWidth = 2;
                // ctx.stroke();
                ctx.restore();
            }
        },
        verlet() {
            m.isAltSkin = true
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -2);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");

                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                const rate = 0.09
                ctx.strokeStyle = "#000";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, 0, rate * (simulation.cycle + 0) % 30, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, rate * (simulation.cycle + 15 / rate) % 30, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.stroke();

                ctx.globalCompositeOperation = "difference";
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(21, 0, 8, 0, 2 * Math.PI);
                ctx.fillStyle = input.fire ? "#0ff" : input.field ? "#d30" : `#fff`
                ctx.fill();
                ctx.restore();

                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 1;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                const footDrop = m.isLegGround ? 5 : 10
                m.drawToes(15, footDrop);
                ctx.lineWidth = 1;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 9, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 5, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 3, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 5, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 4, 0, 2 * Math.PI);
                ctx.fillStyle = "#000";
                ctx.fill();
                // ctx.lineWidth = 2;
                // ctx.stroke();
                ctx.restore();
            }
        },
        stubs() {
            m.isAltSkin = true
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#555");
                m.calcLeg(0, 0);
                m.drawLeg("#333");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y + 5);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 6;
                ctx.stroke();
                ctx.restore();
            }
        },
        Sleipnir() {
            m.isAltSkin = true
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                for (let i = 0; i < 16; i++) {
                    m.calcLeg(Math.PI * i / 8, -3 * i / 16)
                    m.drawLeg("#444")
                }
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
        },
        diegesis() {
            m.isAltSkin = true
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;

                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");
                ctx.rotate(m.angle - (m.fireCDcycle !== Infinity ? m.flipLegs * 0.25 * Math.pow(Math.max(m.fireCDcycle - m.cycle, 0), 0.5) : 0));

                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
        },
        cat() {
            m.isAltSkin = true
            m.coyoteCycles = 12
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                ctx.rotate(player.angle);
                if (!m.isFacingRight()) {
                    ctx.scale(1, -1);
                    ctx.rotate(Math.PI);
                }
                ctx.beginPath();
                ctx.moveTo(-30, 0);
                ctx.bezierCurveTo(-65, -75,
                    -5, 150 + (5 * Math.sin(simulation.cycle / 10)),
                    -70 + (10 * Math.sin(simulation.cycle / 10)), 0 + (10 * Math.sin(simulation.cycle / 10)));
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 4;
                ctx.stroke();

                if (!m.isFacingRight()) {
                    ctx.scale(1, -1);
                    ctx.rotate(0 - Math.PI);
                }
                ctx.rotate(-player.angle);
                m.calcLeg(0, 0);
                m.drawLeg("#333");

                ctx.rotate(m.angle);
                if (!m.isFacingRight()) ctx.scale(1, -1);
                ctx.beginPath();
                ctx.moveTo(5, -30);
                ctx.lineTo(20, -40);
                ctx.lineTo(20, -20);
                ctx.lineWidth = 2;
                ctx.fillStyle = "#f3f";
                ctx.fill();
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.stroke();
                ctx.moveTo(19, 0);
                ctx.arc(15, 0, 4, Math.PI, 2 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(24.3, 6, 5, Math.PI * 2, Math.PI);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(30, 6);
                ctx.lineTo(32, 0);
                ctx.lineTo(26, 0);
                ctx.lineTo(30, 6);
                ctx.fillStyle = "#f3f";
                ctx.fill();
                ctx.stroke();

                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
        },
        pareidolia() {
            m.isAltSkin = true
            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                if (!m.isFacingRight()) ctx.scale(1, -1); //here is the flip
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(2, -6, 7, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(25, -6, 7, 0.25 * Math.PI, 1.6 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(2, -10, 9, 1.25 * Math.PI, 1.75 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(25, -10, 9, 1.25 * Math.PI, 1.4 * Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(18, 13, 10, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient;
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(18, 13, 6, 0, 2 * Math.PI);
                ctx.fillStyle = "#555";
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(3, -6, 3, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(26, -6, 3, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15;
                powerUps.boost.draw()
            }
        },
        hexagon() {
            m.isAltSkin = true

            m.fillColor = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light}%)`
            m.fillColorDark = `hsl(${m.color.hue},${m.color.sat}%,${m.color.light - 35}%)`
            let grd = ctx.createLinearGradient(-30, 0, 30, 0);
            grd.addColorStop(0, m.fillColorDark);
            grd.addColorStop(0.7, m.fillColor);
            // grd.addColorStop(1, m.fillColor);
            m.bodyGradient = grd

            m.draw = function () {
                ctx.fillStyle = m.fillColor;
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");
                ctx.rotate(m.angle);

                const size = 32
                ctx.beginPath();
                ctx.lineTo(size * 1, size * 0)
                ctx.lineTo(size * 0.5, size * 0.866)
                ctx.lineTo(size * -0.5, size * 0.866)
                ctx.lineTo(size * -1, size * 0)
                ctx.lineTo(size * -0.5, size * -0.866)
                ctx.lineTo(size * 0.5, size * -0.866)
                ctx.lineTo(size * 1, size * 0)
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }
            m.drawLeg = function (stroke) {
                // if (simulation.mouseInGame.x > m.pos.x) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs(); //leg lines
                ctx.beginPath();
                ctx.moveTo(m.hip.x, m.hip.y);
                ctx.lineTo(m.knee.x, m.knee.y);
                ctx.lineTo(m.foot.x, m.foot.y);
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 6;
                ctx.stroke();

                //toe lines
                ctx.beginPath();
                ctx.moveTo(m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    m.drawToes(15, 5);
                } else {
                    ctx.lineTo(m.foot.x - 13, m.foot.y + 8);
                    ctx.moveTo(m.foot.x, m.foot.y);
                    ctx.lineTo(m.foot.x + 13, m.foot.y + 8);
                }
                ctx.lineWidth = 3;
                ctx.stroke();

                //hip joint
                ctx.beginPath();
                ctx.arc(m.hip.x, m.hip.y, 11, 0, 2 * Math.PI);
                //knee joint
                ctx.moveTo(m.knee.x + 5, m.knee.y);
                ctx.arc(m.knee.x, m.knee.y, 5, 0, 2 * Math.PI);
                //foot joint
                ctx.moveTo(m.foot.x + 5, m.foot.y);
                ctx.arc(m.foot.x, m.foot.y, 5, 0, 2 * Math.PI);
                ctx.fillStyle = "#000";
                ctx.fill();
                // ctx.lineWidth = 2;
                // ctx.stroke();
                ctx.restore();
            }
        },
        pixelated() {
            m.isAltSkin = true
            const P = 5 //pixel size in world units (12x12 head = 112 pixels, exact 60px diameter)
            const outerHalf = [2, 4, 5, 5, 6, 6, 6, 6, 5, 5, 4, 2]
            const innerHalf = [2, 4, 4, 5, 5, 5, 5, 4, 4, 2]

            //pre-bake static head silhouette and interior into Path2D scanlines once
            const headOuter = new Path2D()
            for (let i = 0; i < outerHalf.length; i++) {
                headOuter.rect(-outerHalf[i] * P, (i - 6) * P, outerHalf[i] * 2 * P, P)
            }
            const headInner = new Path2D()
            for (let i = 0; i < innerHalf.length; i++) {
                headInner.rect(-innerHalf[i] * P, (i - 5) * P, innerHalf[i] * 2 * P, P)
            }

            const addShadedBand = (threshold, cosA, sinA) => {
                ctx.beginPath()
                for (let i = 0; i < innerHalf.length; i++) {
                    const gy = i - 5
                    const half = innerHalf[i]
                    const cy = gy + 0.5
                    if (Math.abs(cosA) < 1e-4) {
                        if (cy * sinA < threshold) ctx.rect(-half * P, gy * P, half * 2 * P, P)
                    } else {
                        const limit = (threshold - cy * sinA) / cosA - 0.5
                        if (cosA > 0) {
                            const end = Math.min(half, Math.ceil(limit))
                            if (end > -half) ctx.rect(-half * P, gy * P, (end + half) * P, P)
                        } else {
                            const start = Math.max(-half, Math.floor(limit) + 1)
                            if (half > start) ctx.rect(start * P, gy * P, (half - start) * P, P)
                        }
                    }
                }
                ctx.fill()
            }

            const addPixelLine = (x0, y0, x1, y1) => {
                let gx0 = Math.floor(x0 / P)
                let gy0 = Math.floor(y0 / P)
                const gx1 = Math.floor(x1 / P)
                const gy1 = Math.floor(y1 / P)
                const dx = Math.abs(gx1 - gx0)
                const dy = Math.abs(gy1 - gy0)
                const sx = gx0 < gx1 ? 1 : -1
                const sy = gy0 < gy1 ? 1 : -1
                let err = dx - dy
                for (let steps = 0; steps < 64; steps++) {
                    ctx.rect(gx0 * P, gy0 * P, P, P)
                    if (gx0 === gx1 && gy0 === gy1) break
                    const e2 = err * 2
                    if (e2 > -dy) {
                        err -= dy
                        gx0 += sx
                    }
                    if (e2 < dx) {
                        err += dx
                        gy0 += sy
                    }
                }
            }

            m.draw = function () {
                m.walk_cycle += m.flipLegs * m.Vx;
                ctx.save();
                const alpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.globalAlpha = alpha
                ctx.translate(m.pos.x, m.pos.y);
                ctx.scale(player.scale, player.scale)
                m.calcLeg(Math.PI, -3);
                m.drawLeg("#4a4a4a");
                m.calcLeg(0, 0);
                m.drawLeg("#333");

                //pixelated head locked to axis-aligned grid
                ctx.fillStyle = "#333";
                ctx.fill(headOuter);
                ctx.fillStyle = m.fillColor;
                ctx.fill(headInner);

                //3-tone stepped shading following aim direction
                const cosA = Math.cos(m.angle)
                const sinA = Math.sin(m.angle)
                ctx.fillStyle = m.fillColorDark;
                ctx.globalAlpha = alpha * 0.45;
                addShadedBand(1.2, cosA, sinA);
                ctx.globalAlpha = alpha;
                addShadedBand(-1.0, cosA, sinA);

                //2x2 pixel eye snapped to the grid
                const ex = (Math.round(15 * cosA / P) - 1) * P
                const ey = (Math.round(15 * sinA / P) - 1) * P
                ctx.fillStyle = "#333";
                ctx.fillRect(ex, ey, P * 2, P * 2);

                ctx.restore();
                m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15; //smoothly move leg height towards height goal
                powerUps.boost.draw()
            }

            m.drawLeg = function (stroke) {
                if (m.isFacingRight()) {
                    m.flipLegs = 1;
                } else {
                    m.flipLegs = -1;
                }
                ctx.save();
                m.faceLegs();

                //batch leg lines, toes, and joint outlines into a single fill
                ctx.beginPath();
                addPixelLine(m.hip.x, m.hip.y, m.knee.x, m.knee.y);
                addPixelLine(m.knee.x, m.knee.y, m.foot.x, m.foot.y);
                if (m.isLegGround) {
                    const slope = m.legSlope * m.flipLegs
                    const toeX = 14 / Math.sqrt(1 + slope * slope)
                    const toeY = toeX * slope
                    addPixelLine(m.foot.x, m.foot.y, m.foot.x - toeX, m.foot.y + 5 - toeY);
                    addPixelLine(m.foot.x, m.foot.y, m.foot.x + toeX, m.foot.y + 5 + toeY);
                } else {
                    addPixelLine(m.foot.x, m.foot.y, m.foot.x - 12, m.foot.y + 8);
                    addPixelLine(m.foot.x, m.foot.y, m.foot.x + 12, m.foot.y + 8);
                }

                //joints spoofed with single rects: hip 3x3, knee 2x2, foot 2x2
                const hx = Math.floor(m.hip.x / P)
                const hy = Math.floor(m.hip.y / P)
                const kx = Math.round(m.knee.x / P) - 1
                const ky = Math.round(m.knee.y / P) - 1
                const fx = Math.round(m.foot.x / P) - 1
                const fy = Math.round((m.foot.y + 1) / P) - 1
                ctx.rect((hx - 1) * P, (hy - 1) * P, P * 3, P * 3);
                ctx.rect(kx * P, ky * P, P * 2, P * 2);
                ctx.rect(fx * P, fy * P, P * 2, P * 2);
                ctx.fillStyle = stroke;
                ctx.fill();

                //joint centers in one batched fill
                ctx.beginPath();
                ctx.rect(hx * P, hy * P, P, P);
                ctx.rect(kx * P, ky * P, P, P);
                ctx.rect(fx * P, fy * P, P, P);
                ctx.fillStyle = m.fillColor;
                ctx.fill();

                ctx.restore();
            }
        },
    },
    // *********************************************
    // **************** fields *********************
    // *********************************************
    closest: {
        dist: 1000,
        index: 0
    },
    isHolding: false,
    isCloak: false,
    throwCharge: 0,
    fireCDcycle: 0,
    fieldCDcycle: 0,
    fieldMode: 0, //basic field mode before upgrades
    maxEnergy: 1, //can be increased by a tech
    holdingTarget: null,
    holdingConstraint: null,
    holdingConstraintStuck: 0,
    timeSkipLastCycle: 0,
    coupling: 0,
    // these values are set on reset by setHoldDefaults()
    fieldFx: 1,
    fieldJump: 1,
    blockingRecoil: 4,
    grabPowerUpRange2: 0,
    isFieldActive: false,
    fieldRange: 155,
    fieldShieldingScale: 1,
    fieldDamage: 1,
    isSneakAttack: false,
    lastHit: 0, //stores value of last damage player took above a threshold, in m.damage
    damageSource: null, //the mob hurting the player right now, set while mobs run their code and touch the player, see m.deathSummary()
    sneakAttackCycle: 0,
    enterCloakCycle: 0,
    duplicateChance: 0,
    energy: 0,
    fieldRegen: 0.001,
    fieldFire: false,
    fieldHarmReduction: 1,
    holdingMassScale: 0,
    hole: {
        isOn: false,
        isReady: false,
        pos1: { x: 0, y: 0 },
        pos2: { x: 0, y: 0 },
    },
    fieldArc: 0,
    fieldDrawRadius: 0, //negative mass zero-g range, cloaking field size
    fieldThreshold: 0,
    calculateFieldThreshold() {
        m.fieldThreshold = Math.cos((m.fieldArc) * Math.PI)
    },
    setHoldDefaults() {
        if (tech.isNeutronium && m.fieldMode !== 3) { //not negative mass field
            const removed = tech.removeTech("neutronium") //neutronum can get player stuck so it has to be removed if player has wrong field
            if (removed) powerUps.directSpawn(m.pos.x, m.pos.y, "tech");
        }
        if (m.energy < m.maxEnergy && !tech.isNoEnergyRegen) m.energy = m.maxEnergy;
        m.fieldMeterColor = "#0cf"
        m.fieldShieldingScale = 1;
        m.fieldBlockCD = 10;
        m.fieldDamage = 1
        m.fieldHarmReduction = 1;
        m.isSneakAttack = false
        m.fieldDrawRadius = 0
        if (m.plasmaBall) { //plasma ball is removed with the field
            Matter.Composite.remove(engine.world, m.plasmaBall);
            m.plasmaBall = null
        }
        m.duplicateChance = 0
        m.grabPowerUpRange2 = 200000;
        m.blockingRecoil = 4;
        m.fieldRange = 155;
        m.fieldFire = false;
        m.fieldCDcycle = 0;
        if (m.isCloak) b.setBotsIntangible(false) //boson composite, switching fields while cloaked
        m.isCloak = false;
        player.collisionFilter.mask = cat.body | cat.map | cat.mob | cat.mobBullet | cat.mobShield
        m.airSpeedLimit = 25
        m.fieldFx = 1
        m.FxAir = 0.016
        m.fieldJump = 1
        m.setFieldRegen();
        m.setMovement();
        m.drop();
        m.holdingMassScale = 0.5;
        m.fieldArc = 0.2; //run calculateFieldThreshold after setting fieldArc, used for powerUp grab and mobPush with lookingAt(mob)
        m.calculateFieldThreshold(); //run calculateFieldThreshold after setting fieldArc, used for powerUp grab and mobPush with lookingAt(mob)
        m.isTimeDilated = true;
        m.wakeCheck();
        m.setMaxEnergy(false);
        m.setMaxHealth(false);
        m.couplingChange()
        m.hole = {
            isOn: false,
            isReady: false,
            pos1: { x: 0, y: 0 },
            pos2: { x: 0, y: 0 },
        }
    },
    setMaxEnergy(isMessage = true) {
        m.maxEnergy = (tech.isMaxEnergyTech ? 0.5 : 1) + tech.bonusEnergy + tech.healMaxEnergyBonus + tech.harmonicEnergy + 3 * tech.isGroundState + 1.5 * (m.fieldMode === 1) + (m.fieldMode === 0) * 0.01 * m.coupling + (m.fieldMode === 1) * 0.05 * m.coupling + tech.isStandingWaveExpand
        m.maxEnergy *= m.fieldUpgrades[1].energyHealthRatio / tech.inverseFireRate
        if (level.isReducedEnergy) m.maxEnergy *= (simulation.difficultyOptions.isStrongerConstraints) ? 0.3 : 0.55
        if (tech.isNoEnergyRegen && m.maxEnergy < 50) m.maxEnergy = 50
        if (isMessage) simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='energy' data-help='energy'>maxEnergy</span> <span class='color-symbol'>=</span> ${(m.maxEnergy.toFixed(2))}`)
    },
    fieldMeterColor: "#0cf",
    meterY() { //top of the health and energy bars by the player's head, under it on a ceiling, so they don't cover their legs
        return m.pos.y + (m.standCos < -0.01 ? 40 : -50)
    },
    drawRegenEnergy(bgColor = "rgba(0, 0, 0, 0.4)", range = 60) {
        const yOff = m.meterY()
        const height = 10
        if (m.energy > m.maxEnergy) { //not sure why 0.05 and not this:  m.fieldRegen * level.isReducedRegen
            const width = range * (Math.log(m.energy + 1 - m.maxEnergy) + m.maxEnergy)
            const xOff = m.pos.x - width / 2
            ctx.fillStyle = m.fieldMeterColor;
            ctx.fillRect(xOff, yOff, width, height);//range = 60, m.radius = 30 (1/2*60)
        } else { //
            const xOff = m.pos.x - range * m.maxEnergy / 2
            ctx.fillStyle = bgColor;
            ctx.fillRect(xOff, yOff, range * m.maxEnergy, height);
            ctx.fillStyle = m.fieldMeterColor; //background
            ctx.fillRect(xOff, yOff, range * m.energy, height);

            m.regenEnergy(); //only regen if below max
        }

        // const yOff = m.pos.y - 50
        // const height = 10
        // if (m.energy > m.maxEnergy) { //not sure why 0.05 and not this:  m.fieldRegen * level.isReducedRegen
        //     //draw full normal energy bar
        //     let xOff = m.pos.x - range * m.maxEnergy / 2
        //     ctx.fillStyle = m.fieldMeterColor;
        //     ctx.fillRect(xOff, yOff, range * m.maxEnergy, height);

        //     ctx.strokeStyle = "#000"
        //     ctx.moveTo()
        //     //draw energy bar beyond that
        //     const width = range * (Math.log(m.energy + 1 - m.maxEnergy) + m.maxEnergy)
        //     xOff = m.pos.x - width / 2
        //     ctx.fillStyle = m.fieldMeterColor + "8";
        //     ctx.fillRect(xOff, yOff, width, height);//range = 60, m.radius = 30 (1/2*60)
        // } else { //
        //     const xOff = m.pos.x - range * m.maxEnergy / 2
        //     ctx.fillStyle = bgColor; //background
        //     ctx.fillRect(xOff, yOff, range * m.maxEnergy, height);
        //     ctx.fillStyle = m.fieldMeterColor;
        //     ctx.fillRect(xOff, yOff, range * m.energy, height);

        //     m.regenEnergy(); //only regen if below max
        // }


        // if (m.energy < m.maxEnergy) {
        //     m.regenEnergy();
        //     ctx.fillStyle = bgColor;
        //     const xOff = m.pos.x - m.radius * m.maxEnergy
        //     const yOff = m.pos.y - 50
        //     ctx.fillRect(xOff, yOff, range * m.maxEnergy, 10);
        //     ctx.fillStyle = m.fieldMeterColor;
        //     ctx.fillRect(xOff, yOff, range * m.energy, 10);
        // } else if (m.energy > m.maxEnergy + 0.05) {
        //     ctx.fillStyle = bgColor;
        //     const xOff = m.pos.x - m.radius * m.energy
        //     const yOff = m.pos.y - 50
        //     ctx.fillStyle = m.fieldMeterColor;
        //     ctx.fillRect(xOff, yOff, range * m.energy, 10);
        // }
    },
    drawRegenEnergyCloaking: function () {
        if (m.energy < m.maxEnergy) { // replaces m.drawRegenEnergy() with custom code
            m.regenEnergy();
            const xOff = m.pos.x - m.radius * m.maxEnergy
            const yOff = m.meterY()
            ctx.fillStyle = "rgba(0, 0, 0, 0.2)" //
            ctx.fillRect(xOff, yOff, 60 * m.maxEnergy, 10);
            ctx.fillStyle = "#fff" //m.cycle > m.lastKillCycle + 300 ? "#000" : "#fff" //"#fff";
            ctx.fillRect(xOff, yOff, 60 * m.energy, 10);
            ctx.beginPath()
            ctx.rect(xOff, yOff, 60 * m.maxEnergy, 10);
            ctx.strokeStyle = m.fieldMeterColor;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    },
    setFieldRegen() {
        if (m.fieldMode === 0) {
            m.fieldRegen = 0.001  //6 energy per second for field emitter
            m.fieldRegen += 0.00002667 * m.coupling
        } else if (m.fieldMode === 6) {
            m.fieldRegen = 0.002  //12 energy per second for time dilation
        } else if (m.fieldMode === 2) {
            m.fieldRegen = 0.000833 //5 energy per second perfect dia
        } else if (m.fieldMode === 4) {
            m.fieldRegen = 0.002 //12 energy per second molecular assembler
            m.fieldRegen += 0.0001667 * m.coupling
        } else if (m.fieldMode === 5) {
            m.fieldRegen = m.fieldUpgrades[5].isHighPower ? 0.0005 : 0.001667 //10 energy per second  plasma torch, 3 with its secret combo
        } else if (m.fieldMode === 8) {
            m.fieldRegen = 0.001667 //10 energy per second pilot wave
        } else if (m.fieldMode === 9) {
            m.fieldRegen = 0.001334 //8 energy per second wormhole
        } else if (m.fieldMode === 10) {
            m.fieldRegen = 0.0015 //9 energy per second grappling hook
        } else if (m.fieldMode === 11) {
            m.fieldRegen = 0.001334 //8 energy per second portal
        } else {
            m.fieldRegen = 0.001 //6 energy per second
        }
        if (tech.isTimeCrystals) {
            m.fieldRegen *= 2.5
        } else if (tech.isGroundState) {
            m.fieldRegen *= 0.66
        }
    },
    addEnergy(amount) {
        if (m.immuneCycle < m.cycle && !m.isTimeDilated && !tech.isNoEnergyRegen) m.energy += amount;
    },
    regenEnergy() { //used in drawRegenEnergy  // rewritten by some tech
        if (m.fieldCDcycle < m.cycle) m.addEnergy(m.fieldRegen * level.isReducedRegen);
        if (m.energy < 0) m.energy = 0
    },
    regenEnergyDefault() {
        if (m.fieldCDcycle < m.cycle) m.addEnergy(m.fieldRegen * level.isReducedRegen);
        if (m.energy < 0) m.energy = 0
    },
    lookingAt(who) {
        //calculate a vector from body to player and make it length 1
        const diff = Vector.normalise(Vector.sub(who.position, m.pos));
        //make a vector for the player's direction of length 1
        const dir = { x: Math.cos(m.angle), y: Math.sin(m.angle) };
        //the dot product of diff and dir will return how much over lap between the vectors
        if (Vector.dot(dir, diff) > m.fieldThreshold) {
            return true;
        }
        return false;
    },
    isBlockConstrained(who) {
        if (!who) return false;
        if (who.ngIsJointed) return true; //Matter.Joint
        if (typeof cons !== "undefined") {
            for (let i = 0, len = cons.length; i < len; i++) {
                if (cons[i].bodyA === who || cons[i].bodyB === who) return true;
            }
        }
        if (typeof consBB !== "undefined") {
            for (let i = 0, len = consBB.length; i < len; i++) {
                if (consBB[i].bodyA === who || consBB[i].bodyB === who) return true;
            }
        }
        return false;
    },
    isHoldingConstraintBroken() { //the held constrained block is gone, out of energy, or too far, like after a teleport
        return !body.includes(m.holdingTarget) || m.energy <= 0 || Vector.magnitude(Vector.sub(m.holdingTarget.position, player.position)) > m.holdingConstraint.length + 250
    },
    releaseHoldingConstraint() {
        if (m.holdingConstraint) {
            Matter.Composite.remove(engine.world, m.holdingConstraint);
            m.holdingConstraint = null;
        }
        m.holdingConstraintStuck = 0;
    },
    pullBlockBack(block) { //a held block can be past a thin wall, returns true if it was, and puts it on the player's side, call after its collisionFilter is set
        if (Vector.magnitude(Vector.sub(block.position, m.pos)) > 150 * Math.max(1, player.scale)) return false //left behind, like by a teleport
        const doors = body.filter(who => (who.isStatic || who.ngIsJointed) && who !== block && Matter.Detector.canCollide(block.collisionFilter, who.collisionFilter))
        if (!(block.collisionFilter.mask & cat.map && Matter.Query.rayAny(map, block.position, m.pos)) && !Matter.Query.rayAny(doors, block.position, m.pos)) return false
        return b.moveBeforeWall(block, doors)
    },
    drop() {
        const isCarried = m.isHolding && !m.holdingConstraint
        m.releaseHoldingConstraint();
        if (m.isHolding) {
            m.fieldCDcycle = m.cycle + 15;
            m.isHolding = false;
            m.throwCharge = 0;
            m.definePlayerMass()
        }
        if (m.holdingTarget) {
            if (!m.holdingTarget.isStatic) {
                m.holdingTarget.collisionFilter.category = cat.body;
                m.holdingTarget.collisionFilter.mask = m.blockMask(m.holdingTarget)
                if (isCarried && m.pullBlockBack(m.holdingTarget)) { //it overlaps the player now, so it can't hit them until it's away from them
                    m.holdingTarget.collisionFilter.mask &= ~cat.player
                    m.solidifyThrownBlock(m.holdingTarget)
                }
            }
            m.holdingTarget = null;
        }
    },
    holdingMass(who) { //player mass while holding a block, blocks count as 0.7x their mass so carrying them isn't as slow
        return m.defaultMass + 0.7 * who.mass * m.holdingMassScale
    },
    definePlayerMass(mass = m.defaultMass) {
        Matter.Body.setMass(player, mass);
        //reduce air and ground move forces
        m.setMovement()
        //make player stand a bit lower when holding heavy masses
        m.yOffWhen.stand = Math.max(m.yOffWhen.crouch, Math.min(49, 49 - (mass - 5) * 6))
        if (m.onGround && !m.crouch) m.yOffGoal = m.yOffWhen.stand;
    },
    drawHold(target, stroke = true) {
        if (target) {
            const eye = 15 * player.scale;
            const len = target.vertices.length - 1;
            ctx.fillStyle = "rgba(110,170,200," + (0.2 + 0.4 * Math.random()) + ")";
            ctx.lineWidth = 1;
            ctx.strokeStyle = "#000";
            ctx.beginPath();
            ctx.moveTo(
                m.pos.x + eye * Math.cos(m.angle),
                m.pos.y + eye * Math.sin(m.angle)
            );
            ctx.lineTo(target.vertices[len].x, target.vertices[len].y);
            ctx.lineTo(target.vertices[0].x, target.vertices[0].y);
            ctx.fill();
            if (stroke) ctx.stroke();
            for (let i = 0; i < len; i++) {
                ctx.beginPath();
                ctx.moveTo(
                    m.pos.x + eye * Math.cos(m.angle),
                    m.pos.y + eye * Math.sin(m.angle)
                );
                ctx.lineTo(target.vertices[i].x, target.vertices[i].y);
                ctx.lineTo(target.vertices[i + 1].x, target.vertices[i + 1].y);
                ctx.fill();
                if (stroke) ctx.stroke();
            }
        }
    },
    holding() {
        if (m.fireCDcycle < m.cycle) m.fireCDcycle = m.cycle - 1
        if (m.holdingTarget) {
            m.energy -= m.fieldRegen;
            if (m.energy < 0) m.energy = 0;
            // The block was drawn before holding moves it; retain that pose for the charge overlay.
            const vertices = m.holdingTarget.vertices;
            let chargeVertices = m.holdingTarget.throwChargeVertices;
            if (!chargeVertices || chargeVertices.length !== vertices.length) {
                chargeVertices = m.holdingTarget.throwChargeVertices = vertices.map(v => ({ x: v.x, y: v.y }));
            } else {
                for (let i = 0; i < vertices.length; i++) {
                    chargeVertices[i].x = vertices[i].x;
                    chargeVertices[i].y = vertices[i].y;
                }
            }
            if (m.holdingConstraint) {
                if (m.isHoldingConstraintBroken()) {
                    m.drop();
                    return;
                }
                if (Matter.Query.rayAny(map, m.holdingTarget.position, m.pos)) {
                    m.holdingConstraintStuck++;
                    if (m.holdingConstraintStuck > 15) {
                        m.drop();
                        return;
                    }
                } else {
                    m.holdingConstraintStuck = 0;
                }
                //keep the player mostly centered beneath the block while hanging, and swing both together on left/right, in the player's own directions
                if (!m.onGround) {
                    const dx = m.side(m.holdingTarget.position) - m.side(player.position);
                    const dvx = m.side(m.holdingTarget.velocity) - m.side(player.velocity);
                    const centerForce = Math.max(-0.02, Math.min(0.02, dx * 0.00025 + dvx * 0.004));
                    const accel = m.walkDirection() * 0.002;
                    m.addForce(centerForce + player.mass * accel, 0)
                    const pull = m.toWorld(m.holdingTarget.mass * accel - centerForce, 0)
                    m.holdingTarget.force.x += pull.x
                    m.holdingTarget.force.y += pull.y
                }
                return;
            }
            const r = 30 + 40 * player.scale
            Matter.Body.setPosition(m.holdingTarget, { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) });
            Matter.Body.setVelocity(m.holdingTarget, player.velocity);
            Matter.Body.rotate(m.holdingTarget, 0.01 / m.holdingTarget.mass); //gently spin the block

            //check for block collisions with mobs and push the mobs
            const collide = Matter.Query.collides(m.holdingTarget, mob)
            if (m.fieldCDcycle < m.cycle && collide.length) {
                let push = function (who) {
                    let fieldBlockCost // similar code to m.pushMobsFacing()
                    fieldBlockCost = (0.025 + Math.sqrt(who.mass) * Vector.magnitude(Vector.sub(who.velocity, player.velocity)) * 0.002) * m.fieldShieldingScale
                    if (who.isShielded) fieldBlockCost *= 2; //shielded mobs take more energy to block
                    m.energy -= fieldBlockCost

                    who.locatePlayer();
                    const unit = Vector.normalise(Vector.sub(player.position, who.position))
                    const massRoot = Math.sqrt(Math.min(12, Math.max(0.15, who.mass))); // masses above 12 can start to overcome the push back
                    Matter.Body.setVelocity(who, { x: player.velocity.x - (15 * unit.x) / massRoot, y: player.velocity.y - (15 * unit.y) / massRoot });
                    if (who.isUnstable) {
                        if (m.fieldCDcycle < m.cycle + 30) m.fieldCDcycle = m.cycle + 10
                        who.death();
                    }
                    const playerPushScale = m.blockingRecoil * massRoot * (5 / player.mass)
                    if (m.crouch) {
                        Matter.Body.setVelocity(player, { x: player.velocity.x + 0.1 * unit.x * playerPushScale, y: player.velocity.y + 0.1 * unit.y * playerPushScale });
                    } else {
                        Matter.Body.setVelocity(player, { x: player.velocity.x + unit.x * playerPushScale, y: player.velocity.y + unit.y * playerPushScale });
                    }
                }

                for (let i = 0; i < collide.length; i++) {
                    if (collide[i].bodyA.alive && !collide[i].bodyA.isUnblockable) {
                        push(collide[i].bodyA);
                    } else if (collide[i].bodyB.alive && !collide[i].bodyB.isUnblockable) {
                        push(collide[i].bodyB);
                    }
                }
                if (m.energy < m.minEnergyToDeflect) {
                    m.energy = 0;
                    m.fieldCDcycle = m.cycle + Math.max(m.fieldBlockCD, 60);
                    m.drop()
                } else {
                    m.fieldCDcycle = m.cycle + 10;
                }
            }
        } else {
            m.isHolding = false
        }
    },
    throwBlock() { },
    throwSpeed(charge, mass) { //block throw speed, also used for the trajectory preview
        return tech.isPrinter ? 5 + 80 * charge * Math.min(0.85, 0.8 / Math.pow(mass, 0.1)) : 80 * charge * Math.min(0.85, 0.8 / Math.pow(mass, 0.25))
    },
    blockMask(block, mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet) { //a block's mask after it's held, limited by its own collisionMask, like a level editor block set to skip the player
        if (block.collisionMask === undefined) return mask
        return arguments.length > 1 ? mask & block.collisionMask : block.collisionMask
    },
    solidifyThrownBlock(block) { //thrown blocks don't hit you until they are 100 away, or farther if you're big
        let wait = 12 //game cycles before the first check
        simulation.ephemera.push({
            do() {
                if (!body.includes(block) || block.isStatic) {
                    simulation.removeEphemera(this)
                    return
                }
                if (--wait > 0) return
                const dx = block.position.x - player.position.x;
                const dy = block.position.y - player.position.y;
                if (dx * dx + dy * dy > 10000 * Math.max(1, player.scale * player.scale) && !(m.isHolding && block === m.holdingTarget)) {
                    block.collisionFilter.category = cat.body; //make solid
                    block.collisionFilter.mask = m.blockMask(block); //can hit player now
                    simulation.removeEphemera(this)
                } else {
                    wait = 3
                }
            }
        })
    },
    growThrownBlock(block) { //thrown blocks grow up to 3x mass
        const massLimit = Math.min(20, block.mass * 3)
        simulation.ephemera.push({
            do() {
                if (!body.includes(block) || block.isImmutable || block.isStatic || block.mass >= massLimit) {
                    simulation.removeEphemera(this)
                } else {
                    Matter.Body.scale(block, 1.04, 1.04);
                }
            }
        })
    },
    groupThrowGather() { //while charging a throw, pull nearby blocks in and hold them up
        const range = 810000
        for (let i = 0; i < body.length; i++) {
            if (body[i].isStatic || body[i].isLevelPart) continue
            const sub = Vector.sub(m.pos, body[i].position)
            const dist2 = Vector.magnitudeSquared(sub)
            if (dist2 < range) {
                body[i].force.y -= body[i].mass * (simulation.g * 1.01); //remove a bit more then standard gravity
                if (dist2 > 40000) {
                    const f = Vector.mult(Vector.normalise(sub), 0.0008 * body[i].mass)
                    body[i].force.x += f.x
                    body[i].force.y += f.y
                    Matter.Body.setVelocity(body[i], { x: 0.96 * body[i].velocity.x, y: 0.96 * body[i].velocity.y });
                }
            }
        }
    },
    groupThrowRelease(exclude, charge) { //throw all nearby blocks along aim direction
        const range = 810000
        for (let i = 0; i < body.length; i++) {
            if (body[i] !== exclude && !body[i].isStatic && !body[i].isLevelPart) {
                const dist2 = Vector.magnitudeSquared(Vector.sub(m.pos, body[i].position))
                if (dist2 < range) {
                    const blockSpeed = 90 * charge * Math.min(0.85, 0.8 / Math.pow(body[i].mass, 0.25)) * Math.pow((range - dist2) / range, 0.2)
                    Matter.Body.setVelocity(body[i], {
                        x: body[i].velocity.x * 0.5 + Math.cos(m.angle) * blockSpeed,
                        y: body[i].velocity.y * 0.5 + Math.sin(m.angle) * blockSpeed
                    });
                    if (tech.isBlockAttract) b.magnetizeBlock(body[i])
                }
            }
        }
    },
    drawThrowCharge(vertices, throwCharge, mass, speedScale = 1, predictCharge = Math.min(throwCharge / 5, 1), inheritVelScale = 0) {
        const eye = 15 * player.scale;
        const x = m.pos.x + eye * Math.cos(m.angle);
        const y = m.pos.y + eye * Math.sin(m.angle);
        const len = vertices.length - 1;
        // Reveal the throw-charge shape inside an expanding circle.
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, throwCharge * throwCharge * throwCharge, 0, 2 * Math.PI);
        ctx.clip();
        ctx.fillStyle = "rgba(255,50,150,0.3)";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(vertices[len].x, vertices[len].y);
        ctx.lineTo(vertices[0].x, vertices[0].y);
        ctx.fill();
        for (let i = 0; i < len; i++) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(vertices[i].x, vertices[i].y);
            ctx.lineTo(vertices[i + 1].x, vertices[i + 1].y);
            ctx.fill();
        }
        ctx.restore();
        //trajectory prediction
        const cycles = 30
        const speed = m.throwSpeed(predictCharge, mass) * speedScale
        const v = {
            x: player.velocity.x * inheritVelScale + speed * Math.cos(m.angle),
            y: player.velocity.y * inheritVelScale + speed * Math.sin(m.angle)
        }
        ctx.beginPath()
        for (let i = 1, len = 10; i < len + 1; i++) {
            const time = cycles * i / len
            ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + 0.34 * time * time)
        }
        ctx.strokeStyle = "rgba(68, 68, 68, 0.15)" //color.map
        ctx.lineWidth = 2
        ctx.stroke()
    },
    throwBlockDefault() {
        if (m.holdingTarget) {
            if (input.field) {
                if (m.energy > 0.001) {
                    if (m.fireCDcycle < m.cycle) m.fireCDcycle = m.cycle
                    if ((tech.isCapacitor || tech.isThrowBlocks) && m.throwCharge < 4) m.throwCharge = 4
                    const chargeMass = m.holdingConstraint ? player.mass : m.holdingTarget.mass
                    m.throwCharge += 0.5 / chargeMass / b.fireCDscale
                    if (m.throwCharge < 6) m.energy -= 0.001 / b.fireCDscale; // m.throwCharge caps at 5 

                    //trajectory path prediction
                    const eye = 15 * player.scale;
                    if (tech.isTokamak && !m.holdingConstraint) {
                        //draw charge            
                        const x = m.pos.x + eye * Math.cos(m.angle);
                        const y = m.pos.y + eye * Math.sin(m.angle);
                        const vertices = m.holdingTarget.throwChargeVertices || m.holdingTarget.vertices;
                        const len = vertices.length - 1;
                        const opacity = m.throwCharge > 4 ? 0.65 : m.throwCharge * 0.06
                        ctx.fillStyle = `rgba(255,0,255,${opacity})`;
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(vertices[len].x, vertices[len].y);
                        ctx.lineTo(vertices[0].x, vertices[0].y);
                        ctx.fill();
                        for (let i = 0; i < len; i++) {
                            ctx.beginPath();
                            ctx.moveTo(x, y);
                            ctx.lineTo(vertices[i].x, vertices[i].y);
                            ctx.lineTo(vertices[i + 1].x, vertices[i + 1].y);
                            ctx.fill();
                        }
                        if (tech.isTokamakFly && m.throwCharge > 4 && m.energy > 0.01) {
                            m.addGravity(-0.55); //add some reduced gravity
                            // const mass = (player.mass + 10) / 3 * simulation.g //this makes it so you fly slower with larger blocks
                            let isDrain = false
                            const thrust = player.mass * simulation.g * Math.pow(5 / player.mass, 0.1)
                            if (input.down) {
                                isDrain = true
                                m.addForce(0, 0.91 * thrust);
                            } else if (input.up) {
                                isDrain = true
                                m.addForce(0, -0.91 * thrust)
                            }
                            if (!m.onGround) {
                                if (input.left || input.right) {
                                    isDrain = true
                                    m.addForce((input.left ? -0.41 : 0.41) * thrust, 0)
                                }
                                if (isDrain) m.energy -= 0.0014;
                            }

                        }
                        if (tech.isGroupThrow) m.groupThrowGather()
                    } else {
                        if (tech.isGroupThrow && !m.holdingConstraint) m.groupThrowGather()
                        const vertices = m.holdingTarget.throwChargeVertices || m.holdingTarget.vertices;
                        if (m.holdingConstraint) {
                            m.drawThrowCharge(vertices, m.throwCharge, player.mass, 0.65, undefined, 0.7);
                        } else {
                            m.drawThrowCharge(vertices, m.throwCharge, m.holdingTarget.mass);
                        }
                    }
                } else {
                    m.drop()
                }
            } else if (m.throwCharge > 0) { //Matter.Query.region(mob, player.bounds)
                if (m.holdingTarget.isPrinted) m.holdingTarget.isPrinted = undefined
                //throw the body
                m.fieldCDcycle = m.cycle + 20;
                m.fireCDcycle = m.cycle + 20;
                m.isHolding = false;

                if (tech.isEntanglement && m.eigen.block && m.holdingTarget === m.eigen.block && m.throwCharge > 4) {
                    simulation.ephemera.push({
                        count: 300, //cycles before it self removes
                        target: null,
                        endCheck() {
                            this.count--
                            if (this.count < 0 || !m.eigen.block) {
                                simulation.removeEphemera(this)
                                this.do = () => { }

                                // simulation.ephemera.push({
                                //     count: 30, //cycles before it self removes
                                //     where: { x: m.eigen.block.position.x, y: m.eigen.block.position.y },
                                //     do() {

                                //         b.isoWave360Solo(this.where, 250 * Math.sqrt(tech.bulletsLastLonger), 30)//where, end = 500 * Math.sqrt(tech.bulletsLastLonger), speed = 1.6 * tech.waveBeamSpeed, cd = 0

                                //         this.count--
                                //         if (this.count < 0) {
                                //             simulation.removeEphemera(this)
                                //         }
                                //     },
                                // })
                            }
                        },
                        do() {
                            this.endCheck()
                            //find someone to lock onto
                            let closeDist = Infinity;
                            const futurePos = Vector.add(m.eigen.block.position, Vector.mult(m.eigen.block.velocity, 50)) //look for closest target to where the missile will be in 30 cycles
                            for (let i = 0, len = mob.length; i < len; ++i) {
                                if (
                                    mob[i].alive && !mob[i].isBadTarget &&
                                    !Matter.Query.rayAny(map, m.eigen.block.position, mob[i].position) &&
                                    !mob[i].isInvulnerable
                                ) {
                                    const futureDist = Vector.magnitude(Vector.sub(futurePos, mob[i].position));
                                    if (futureDist < closeDist) {
                                        closeDist = futureDist;
                                        this.target = mob[i];
                                        this.do = this.lockedDo
                                    }
                                }
                            }
                        },
                        lockedDo() {
                            this.endCheck()
                            if (Matter.Query.collides(m.eigen.block, [this.target]).length || !this.target.alive) {
                                this.count = 0;
                                simulation.ephemera.push({
                                    count: 5, //cycles before it self removes
                                    do() {
                                        this.count--
                                        if (this.count < 0) {
                                            simulation.removeEphemera(this)
                                        }
                                        for (let i = 0, len = 8; i < len; i++) {
                                            let where = Vector.add(m.eigen.block.position, Vector.mult(m.eigen.block.velocity, 6 * i / len))
                                            b.isoWave360Solo(where, 24 * Math.sqrt(tech.bulletsLastLonger))//where, end = 500 * Math.sqrt(tech.bulletsLastLonger), speed = 1.6 * tech.waveBeamSpeed, cd = 0
                                        }
                                    },
                                })

                            }

                            const futureDist = Vector.magnitude(Vector.sub(m.eigen.block.position, this.target.position));
                            if (futureDist < 500) {
                                for (let i = 0, len = 6; i < len; i++) {
                                    let where = Vector.add(m.eigen.block.position, Vector.mult(m.eigen.block.velocity, 6 * i / len))
                                    b.isoWave360Solo(where, 24 * Math.sqrt(tech.bulletsLastLonger))//where, end = 500 * Math.sqrt(tech.bulletsLastLonger), speed = 1.6 * tech.waveBeamSpeed, cd = 0
                                }
                            }

                            const THRUST = 0.005 + 0.0006 * m.eigen.block.speed
                            m.eigen.block.force = Vector.mult(Vector.normalise(Vector.sub(m.eigen.block.position, this.target.position)), -m.eigen.block.mass * THRUST)
                            m.eigen.block.force.y -= simulation.g * m.eigen.block.mass
                            Matter.Body.setVelocity(m.eigen.block, Vector.mult(m.eigen.block.velocity, 0.94 - 0.002 * m.eigen.block.speed));

                            ctx.save();
                            ctx.translate(m.eigen.block.position.x, m.eigen.block.position.y);
                            m.velocitySmooth = Vector.add(Vector.mult(m.velocitySmooth, 0.8), Vector.mult(m.eigen.block.velocity, 0.2))
                            ctx.rotate(Math.atan2(m.velocitySmooth.y, m.velocitySmooth.x))
                            ctx.beginPath();
                            const radius = 40
                            const mag = 8 * Vector.magnitude(m.velocitySmooth) + radius
                            ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
                            ctx.bezierCurveTo(-radius, radius, -radius, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                            ctx.bezierCurveTo(-radius, 0, -radius, -radius, 0, -radius);
                            ctx.fillStyle = "#888888a5"
                            ctx.fill()
                            // ctx.strokeStyle = "#999"
                            // ctx.lineWidth = 3
                            // ctx.stroke();
                            ctx.restore();
                        }
                    })





                }

                if (m.holdingConstraint) { //fling player off constrained block
                    m.releaseHoldingConstraint();
                    m.holdingTarget.collisionFilter.category = cat.body;
                    m.holdingTarget.collisionFilter.mask = m.blockMask(m.holdingTarget, cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet);
                    m.solidifyThrownBlock(m.holdingTarget);

                    const charge = Math.min(m.throwCharge / 5, 1);
                    const speed = 0.65 * m.throwSpeed(charge, player.mass);
                    m.throwCharge = 0;
                    m.throwCycle = m.cycle + 180;

                    Matter.Body.setVelocity(player, {
                        x: player.velocity.x * 0.7 + Math.cos(m.angle) * speed,
                        y: player.velocity.y * 0.7 + Math.sin(m.angle) * speed
                    });
                    const blockKick = speed * Math.min(1, player.mass / Math.max(1, m.holdingTarget.mass));
                    Matter.Body.setVelocity(m.holdingTarget, {
                        x: m.holdingTarget.velocity.x - Math.cos(m.angle) * blockKick,
                        y: m.holdingTarget.velocity.y - Math.sin(m.angle) * blockKick
                    });
                    m.definePlayerMass();
                    m.holdingTarget.onThrow?.();
                } else if (tech.isTokamak && m.throwCharge > 4 && !m.holdingTarget.isInvulnerable && !m.holdingTarget.isImmutable) { //remove the block body and pulse  in the direction you are facing
                    //m.throwCharge > 5 seems to be when the field full colors in a block you are holding
                    m.throwCycle = m.cycle + 180 //used to detect if a block was thrown in the last 3 seconds
                    m.addEnergy(0.25 * Math.sqrt(m.holdingTarget.mass) * Math.min(5, m.throwCharge) * level.isReducedRegen)
                    for (let i = 0; i < 6; i++) simulation.energyGenGraphic()
                    m.throwCharge = 0;
                    m.definePlayerMass() //return to normal player mass
                    //remove block before pulse, so it doesn't get in the way
                    for (let i = 0; i < body.length; i++) {
                        if (body[i] === m.holdingTarget) {
                            if (body[i].isInvulnerable && tech.isEigenstate && m.eigen.isAlive[m.eigen.state] && body[i] === m.eigen.block) {
                                m.eigen.isAlive[m.eigen.state] = false
                                m.eigen.swap()
                                Matter.Composite.remove(engine.world, body[i]);
                                body.splice(i, 1);
                                m.isHolding = false
                            } else {
                                Matter.Composite.remove(engine.world, body[i]);
                                body.splice(i, 1);
                            }
                        }
                    }
                    b.pulse(60 * Math.pow(m.holdingTarget.mass, 0.25), m.angle)
                    if (tech.isTokamakHeal && tech.tokamakHealCount < 5 && m.holdingTarget) {
                        tech.tokamakHealCount++
                        let massScale = Math.min(65 * Math.sqrt(m.maxHealth), 14 * Math.pow(m.holdingTarget.mass, 0.4))
                        if (powerUps.healGiveMaxEnergy) {
                            powerUps.spawn(m.pos.x, m.pos.y, "Casimir", true);
                        } else {
                            powerUps.spawn(m.pos.x, m.pos.y, "heal", true, massScale * (simulation.healScale ** 0.25) * Math.sqrt(tech.largerHeals * (tech.isHalfHeals ? 0.5 : 1)))  //    spawn(x, y, target, moving = true, mode = null, size = powerUps[target].size()) {
                        }
                    }
                    if (tech.isGroupThrow) {
                        const range = 810000
                        for (let i = body.length - 1; i > 0; i--) {
                            if (body[i] && body[i] !== m.holdingTarget) {
                                const dist2 = Vector.magnitudeSquared(Vector.sub(m.pos, body[i].position))
                                if (dist2 < range && !body[i].isInvulnerable && !body[i].isNotHoldable && !body[i].isImmutable && !body[i].isStatic) {
                                    const where = { x: body[i].position.x, y: body[i].position.y }
                                    const dmg = 60 * Math.pow(body[i].mass, 0.25)
                                    Matter.Composite.remove(engine.world, body[i]);
                                    body.splice(i, 1);
                                    b.pulse(dmg, m.angle, where) //    pulse(charge, angle = m.angle, where = m.pos) {
                                }
                            }
                        }
                    }

                } else { //normal throw
                    //bullet-like collisions
                    m.holdingTarget.collisionFilter.category = cat.bullet
                    m.holdingTarget.collisionFilter.mask = m.blockMask(m.holdingTarget, cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield);
                    if (tech.isBlockRestitution && !m.holdingTarget.isImmutable) {
                        m.holdingTarget.restitution = 0.999 //extra bouncy
                        m.holdingTarget.friction = m.holdingTarget.frictionStatic = m.holdingTarget.frictionAir = 0.001
                    }
                    m.solidifyThrownBlock(m.holdingTarget)

                    const charge = Math.min(m.throwCharge / 5, 1)
                    let speed = m.throwSpeed(charge, m.holdingTarget.mass)

                    if (m.pullBlockBack(m.holdingTarget)) {
                        speed = 0 //it was past a wall, so it just drops
                    } else if (Matter.Query.collides(m.holdingTarget, map).length !== 0) {
                        speed *= 0.7 //drop speed by 30% if touching map
                    }
                    m.throwCharge = 0;
                    m.throwCycle = m.cycle + 180 //used to detect if a block was thrown in the last 3 seconds
                    Matter.Body.setVelocity(m.holdingTarget, {
                        x: player.velocity.x * 0.5 + Math.cos(m.angle) * speed,
                        y: player.velocity.y * 0.5 + Math.sin(m.angle) * speed
                    });
                    Matter.Body.setVelocity(player, {
                        x: player.velocity.x - Math.cos(m.angle) * speed / (m.crouch ? 30 : 10) * Math.sqrt(m.holdingTarget.mass),
                        y: player.velocity.y - Math.sin(m.angle) * speed / 30 * Math.sqrt(m.holdingTarget.mass)
                    });
                    m.definePlayerMass() //return to normal player mass

                    if (tech.isStaticBlock && !m.holdingTarget.isImmutable) m.holdingTarget.isStatic = true
                    if (tech.isAddBlockMass && !m.holdingTarget.isInvulnerable && !m.holdingTarget.isImmutable) m.growThrownBlock(m.holdingTarget)
                    m.holdingTarget.onThrow?.()
                    if (tech.isBlockAttract) b.magnetizeBlock(m.holdingTarget)
                    if (tech.isGroupThrow) m.groupThrowRelease(m.holdingTarget, charge)
                }
            }
        } else {
            m.isHolding = false
        }
    },
    throwSelf() {
        if (m.holdingTarget) {
            if (input.field) {
                if (m.energy > 0.001) {
                    if (m.fireCDcycle < m.cycle) m.fireCDcycle = m.cycle
                    if (tech.isCapacitor && m.throwCharge < 4) m.throwCharge = 4
                    m.throwCharge += 0.5 / m.holdingTarget.mass / b.fireCDscale
                    if (m.throwCharge < 6) m.energy -= 0.001 / b.fireCDscale; // m.throwCharge caps at 5

                    //trajectory path prediction
                    //draw charge
                    let eye = 15 * player.scale;
                    const x = m.pos.x + eye * Math.cos(m.angle);
                    const y = m.pos.y + eye * Math.sin(m.angle);
                    const len = m.holdingTarget.vertices.length - 1;
                    const edge = m.throwCharge * m.throwCharge * m.throwCharge;
                    const grd = ctx.createRadialGradient(x, y, edge, x, y, edge + 5);
                    grd.addColorStop(0, "rgba(255,50,150,0.3)");
                    grd.addColorStop(1, "transparent");
                    ctx.fillStyle = grd;
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(m.holdingTarget.vertices[len].x, m.holdingTarget.vertices[len].y);
                    ctx.lineTo(m.holdingTarget.vertices[0].x, m.holdingTarget.vertices[0].y);
                    ctx.fill();
                    for (let i = 0; i < len; i++) {
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(m.holdingTarget.vertices[i].x, m.holdingTarget.vertices[i].y);
                        ctx.lineTo(m.holdingTarget.vertices[i + 1].x, m.holdingTarget.vertices[i + 1].y);
                        ctx.fill();
                    }
                    //trajectory prediction
                    const cycles = 30
                    const charge = Math.min(m.throwCharge / 5, 1)
                    const speed = m.throwSpeed(charge, m.holdingTarget.mass)
                    const v = { x: speed * Math.cos(m.angle), y: speed * Math.sin(m.angle) }
                    ctx.beginPath()
                    for (let i = 1, len = 10; i < len + 1; i++) {
                        const time = cycles * i / len
                        ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + 0.34 * time * time)
                    }
                    ctx.strokeStyle = "rgba(68, 68, 68, 0.15)" //color.map
                    ctx.lineWidth = 2
                    ctx.stroke()

                } else {
                    m.drop()
                }
            } else if (m.throwCharge > 0) { //Matter.Query.region(mob, player.bounds)
                if (m.holdingTarget.isPrinted) m.holdingTarget.isPrinted = undefined
                //throw the body
                m.fieldCDcycle = m.cycle + 20;
                m.fireCDcycle = m.cycle + 20;

                m.releaseHoldingConstraint();
                m.isHolding = false;
                //bullet-like collisions
                m.holdingTarget.collisionFilter.category = cat.bullet
                m.holdingTarget.collisionFilter.mask = m.blockMask(m.holdingTarget, cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield);
                if (tech.isBlockRestitution && !m.holdingTarget.isImmutable) {
                    m.holdingTarget.restitution = 0.999 //extra bouncy
                    m.holdingTarget.friction = m.holdingTarget.frictionStatic = m.holdingTarget.frictionAir = 0.001
                }
                m.solidifyThrownBlock(m.holdingTarget)
                m.pullBlockBack(m.holdingTarget)

                const charge = Math.min(m.throwCharge / 5, 1)
                const speed = m.throwSpeed(charge, m.holdingTarget.mass)


                m.throwCharge = 0;
                m.throwCycle = m.cycle + 180 //used to detect if a block was thrown in the last 3 seconds
                Matter.Body.setVelocity(m.holdingTarget, {
                    x: Math.cos(m.angle) * speed / (m.crouch ? 30 : 10) * Math.sqrt(m.holdingTarget.mass),
                    y: player.velocity.y - Math.sin(m.angle) * speed / 30 * Math.sqrt(m.holdingTarget.mass)
                });
                Matter.Body.setVelocity(player, {
                    x: player.velocity.x - player.velocity.x * 0.5 + Math.cos(m.angle) * speed,
                    y: player.velocity.y - player.velocity.y * 0.5 + Math.sin(m.angle) * speed
                });
                m.definePlayerMass() //return to normal player mass

                if (tech.isAddBlockMass && !m.holdingTarget.isInvulnerable && !m.holdingTarget.isImmutable) m.growThrownBlock(m.holdingTarget)
                if (tech.isBlockAttract) b.magnetizeBlock(m.holdingTarget)
                m.holdingTarget.onThrow?.()

            }
        } else {
            m.isHolding = false
        }
    },
    drawField() {
        if (m.holdingTarget) {
            ctx.fillStyle = "rgba(110,170,200," + (m.energy * (0.05 + 0.05 * Math.random())) + ")";
            ctx.strokeStyle = "rgba(110, 200, 235, " + (0.3 + 0.08 * Math.random()) + ")" //"#9bd" //"rgba(110, 200, 235, " + (0.5 + 0.1 * Math.random()) + ")"
        } else {
            ctx.fillStyle = "rgba(110,170,200," + (0.02 + m.energy * (0.15 + 0.15 * Math.random())) + ")";
            ctx.strokeStyle = "rgba(110, 200, 235, " + (0.6 + 0.2 * Math.random()) + ")" //"#9bd" //"rgba(110, 200, 235, " + (0.5 + 0.1 * Math.random()) + ")"
        }
        const range = m.fieldRange
        ctx.beginPath();
        ctx.arc(m.pos.x, m.pos.y, range, m.angle - Math.PI * m.fieldArc, m.angle + Math.PI * m.fieldArc, false);
        ctx.lineWidth = 2;
        ctx.stroke();
        let eye = 13 * player.scale;
        let aMag = 0.75 * Math.PI * m.fieldArc
        let a = m.angle + aMag
        let cp1x = m.pos.x + 0.6 * range * Math.cos(a)
        let cp1y = m.pos.y + 0.6 * range * Math.sin(a)
        ctx.quadraticCurveTo(cp1x, cp1y, m.pos.x + eye * Math.cos(m.angle), m.pos.y + eye * Math.sin(m.angle))
        a = m.angle - aMag
        cp1x = m.pos.x + 0.6 * range * Math.cos(a)
        cp1y = m.pos.y + 0.6 * range * Math.sin(a)
        ctx.quadraticCurveTo(cp1x, cp1y, m.pos.x + 1 * range * Math.cos(m.angle - Math.PI * m.fieldArc), m.pos.y + 1 * range * Math.sin(m.angle - Math.PI * m.fieldArc))
        ctx.fill();
        //draw random lines in field for cool effect
        let offAngle = m.angle + 1.7 * Math.PI * m.fieldArc * (Math.random() - 0.5);
        ctx.beginPath();
        eye = 15 * player.scale;
        ctx.moveTo(m.pos.x + eye * Math.cos(m.angle), m.pos.y + eye * Math.sin(m.angle));
        ctx.lineTo(m.pos.x + range * Math.cos(offAngle), m.pos.y + range * Math.sin(offAngle));
        ctx.strokeStyle = "rgba(120,170,255,0.6)";
        ctx.lineWidth = 1;
        ctx.stroke();
    },
    grabPowerUp() { //look for power ups to grab with field, only in the direction you are looking
        if (m.fireCDcycle < m.cycle) m.fireCDcycle = m.cycle - 1
        m.pullPowerUps(0.04, 5000, true)
    },
    grabPowerUpEasy() { //look for power ups to grab with field, in every direction
        m.pullPowerUps(0.05, 20000, false)
    },
    pullPowerUps(pull, collectRange2, isAimed) { //float power ups towards you, and collect them when they are close
        for (let i = 0, len = powerUp.length; i < len; ++i) {
            if (powerUp[i].cycle < 10 || !powerUps.canCollect(powerUp[i]) || (tech.isEnergyNoAmmo && powerUp[i].name === "ammo")) continue
            const dxP = m.pos.x - powerUp[i].position.x;
            const dyP = m.pos.y - powerUp[i].position.y;
            const dist2 = dxP * dxP + dyP * dyP + 10;
            if (
                dist2 < m.grabPowerUpRange2 &&
                (!isAimed || m.lookingAt(powerUp[i]) || dist2 < 10000) && //aimed fields also grab power ups very close to you
                !Matter.Query.rayAny(map, powerUp[i].position, m.pos)
            ) {
                if (!tech.isHealAttract || powerUp[i].name !== "heal") { //if you have accretion heals are already pulled in a different way
                    powerUp[i].force.x += pull * (dxP / Math.sqrt(dist2)) * powerUp[i].mass;
                    powerUp[i].force.y += pull * (dyP / Math.sqrt(dist2)) * powerUp[i].mass - powerUp[i].mass * simulation.g; //negate gravity
                    Matter.Body.setVelocity(powerUp[i], { x: powerUp[i].velocity.x * 0.11, y: powerUp[i].velocity.y * 0.11 }); //extra friction
                }
                if ( //use power up if it is close enough
                    dist2 < collectRange2 &&
                    !simulation.isChoosing &&
                    !simulation.paused &&
                    (powerUp[i].name !== "heal" || m.maxHealth - m.health > 0.01 || tech.isOverHeal)
                ) {
                    powerUps.onPickUp(powerUp[i]);
                    Matter.Body.setVelocity(player, { //player knock back, after grabbing power up
                        x: player.velocity.x + powerUp[i].velocity.x / player.mass * 4 * powerUp[i].mass,
                        y: player.velocity.y + powerUp[i].velocity.y / player.mass * 4 * powerUp[i].mass
                    });
                    powerUp[i].effect();
                    Matter.Composite.remove(engine.world, powerUp[i]);
                    powerUp.splice(i, 1);
                    return; //because the array order is messed up after splice
                }
            }
        }
    },
    minEnergyToDeflect: 0.05,
    bulletsToBlocks(who) {
        if (who.isMobBullet && !who.isInvulnerable && who.mass < 10 && body.length < mobs.maxMobBody) {
            // spawn block
            body[body.length] = Matter.Bodies.polygon(who.position.x, who.position.y, who.vertices.length, who.radius, {
                friction: 0.05,
                frictionAir: 0.001,
                collisionFilter: {
                    category: cat.bullet,
                    mask: cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield
                },
                classType: "body",
                isPrinted: true,
                radius: 10, //used to grow and warp the shape of the block
                density: 0.002, //double density for 2x damage
            });
            const block = body[body.length - 1]
            Composite.add(engine.world, block); //add to world
            //reverse velocity and make sure it's above 40
            const unit = Vector.mult(Vector.normalise(who.velocity), -Math.max(40, who.speed))
            Matter.Body.setVelocity(block, unit);

            simulation.ephemera.push({
                count: 120, //cycles before it self removes
                do() {
                    this.count--
                    if (this.count < 0) {
                        simulation.removeEphemera(this)
                        Matter.Composite.remove(engine.world, block);
                        //find block
                        for (let i = 0; i < body.length; i++) {
                            if (body[i] === block) {
                                body.splice(i, 1);
                                break
                            }
                        }

                    }
                },
            })
            //remove mob bullet
            Matter.Composite.remove(engine.world, who); //remove from physics early to avoid collisions with block
            who.alive = false
        }
    },
    pushMass(who, fieldBlockCost = (0.025 + Math.sqrt(who.mass) * Vector.magnitude(Vector.sub(who.velocity, player.velocity)) * 0.002) * m.fieldShieldingScale) {
        if (m.energy > m.minEnergyToDeflect) { //shield needs at least some of the cost to block
            if (who.isShielded) fieldBlockCost *= 2; //shielded mobs take more energy to block
            m.energy -= fieldBlockCost
            if (m.energy < m.minEnergyToDeflect) {
                m.energy = 0;
                m.fieldCDcycle = m.cycle + Math.max(m.fieldBlockCD, 60);
                if (tech.isLaserField) {
                    simulation.ephemera.push({
                        count: 20 + Math.floor(m.maxEnergy * 30 * 0.0018 / tech.laserDrain), //how many cycles the ephemera lasts, scales with max energy
                        do() {
                            this.count--
                            if (this.count < 0) simulation.removeEphemera(this)
                            if (tech.isLaserLens) b.guns[11].lens() //once per cycle, it sets lensDamage for all the lasers
                            for (let i = 0, num = 12; i < num; i++) { //draw random lasers
                                const angle = 6.28 * i / num + m.cycle * 0.04
                                if (tech.isLaserLens) {
                                    b.laser({ x: m.pos.x + 30 * Math.cos(angle), y: m.pos.y + 30 * Math.sin(angle) }, { x: m.pos.x + 3000 * Math.cos(angle), y: m.pos.y + 3000 * Math.sin(angle) }, tech.laserDamage * 2.5 * b.guns[11].lensDamage)//dmg = tech.laserDamage, reflections = tech.laserReflections, isThickBeam = false, push = 1
                                } else {
                                    b.laser({ x: m.pos.x + 30 * Math.cos(angle), y: m.pos.y + 30 * Math.sin(angle) }, { x: m.pos.x + 3000 * Math.cos(angle), y: m.pos.y + 3000 * Math.sin(angle) }, tech.laserDamage * 2.5)//dmg = tech.laserDamage, reflections = tech.laserReflections, isThickBeam = false, push = 1
                                }

                            }
                        },
                    })
                }
            } else {
                m.fieldCDcycle = m.cycle + m.fieldBlockCD;
            }
            if (!who.isInvulnerable && (m.coupling && m.fieldMode === 0) && b.shotCount() < 200) { //for field emitter iceIX, 2% chance per coupling, +1 ice IX for every 50 coupling
                for (let i = 0, len = Math.ceil(0.02 * m.coupling); i < len; i++) {
                    if (0.02 * m.coupling - i > Math.random()) {
                        const sub = Vector.mult(Vector.normalise(Vector.sub(who.position, m.pos)), (m.fieldRange * m.harmonicRadius) * (0.4 + 0.3 * Math.random())) //m.harmonicRadius should be 1 unless you are standing wave expansion
                        const rad = Vector.rotate(sub, Math.random() - 0.5)
                        const angle = Math.atan2(sub.y, sub.x)
                        b.iceIX(4 + 4 * Math.random(), angle + 3 * (Math.random() - 0.5), Vector.add(m.pos, rad))
                    }
                }
            }
            m.bulletsToBlocks(who)//if deflecting a mob bullet, convert the bullet to a short lived block and fire it
            const unit = Vector.normalise(Vector.sub(player.position, who.position))
            if (tech.deflectDmg) {
                m.deflectDamage(who, m.pos, unit)
            } else {
                if (!who.drawBody) m.drawHold(who); //drawBody means its hitbox isn't what it looks like
            }
            if (tech.stunField) mobs.statusStun(who, tech.stunField)
            //knock backs
            const massRoot = Math.sqrt(Math.min(12, Math.max(0.15, who.mass))); // masses above 12 can start to overcome the push back
            const pushSpeed = 15 / massRoot
            const pushNeeded = pushSpeed - Vector.dot(Vector.sub(player.velocity, who.velocity), unit) //only push until the mob and player are moving apart at pushSpeed, a mob stays in range for many deflects and each one would stack more speed on both
            if (pushNeeded > 0) {
                Matter.Body.setVelocity(who, Vector.sub(who.velocity, Vector.mult(unit, pushNeeded))) //only along the line to the player, so the mob doesn't get dragged along with the player
                const recoil = Math.min(1, pushNeeded / pushSpeed) * (m.crouch ? 0.1 : 1) * m.blockingRecoil * massRoot
                Matter.Body.setVelocity(player, Vector.add(player.velocity, Vector.mult(unit, recoil)));
            }
            if (who.isUnstable) {
                if (m.fieldCDcycle < m.cycle + 30) m.fieldCDcycle = m.cycle + 10
                who.death();
            }
        }
    },
    deflectDamage(who, from, unit) { //bremsstrahlung and cherenkov radiation, unit points from the mob to the field
        Matter.Body.setVelocity(who, { x: 0.5 * who.velocity.x, y: 0.5 * who.velocity.y });
        if (who.isShielded) {
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].id === who.shieldID) mob[i].damage(tech.deflectDmg * (tech.isBlockRadiation ? 6 : 2), true)
            }
        } else if (tech.isBlockRadiation) {
            if (who.isMobBullet) {
                who.damage(tech.deflectDmg * 3, true)
            } else {
                mobs.statusDoT(who, tech.deflectDmg * 0.42, 180) //6 ticks over 3 seconds, about 2.5x total
            }
        } else {
            who.damage(tech.deflectDmg, true)
        }
        const step = 40
        ctx.beginPath(); //draw electricity
        for (let i = 0, len = 0.5 * tech.deflectDmg; i < len; i++) {
            let x = from.x - 20 * unit.x;
            let y = from.y - 20 * unit.y;
            ctx.moveTo(x, y);
            for (let j = 0; j < 8; j++) {
                x += step * (-unit.x + 1.5 * (Math.random() - 0.5))
                y += step * (-unit.y + 1.5 * (Math.random() - 0.5))
                ctx.lineTo(x, y);
            }
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#f0f";
        ctx.stroke();
    },
    pushMobsFacing() { // find mobs in range and in direction looking
        for (let i = 0, len = mob.length; i < len; ++i) {
            if (
                Vector.magnitude(Vector.sub(mob[i].position, m.pos)) - mob[i].radius < m.fieldRange &&
                m.lookingAt(mob[i]) &&
                !mob[i].isUnblockable &&
                !Matter.Query.rayAny(map, mob[i].position, m.pos)
            ) {
                mob[i].locatePlayer();
                m.pushMass(mob[i]);

                if (tech.deflectEnergy && !mob[i].isInvulnerable && !mob[i].isShielded) {
                    m.addEnergy(tech.deflectEnergy * level.isReducedRegen)
                    simulation.energyGenGraphic()
                    simulation.energyGenGraphic()
                }
            }
        }
    },
    lookForBlock() { //find body to pickup
        const reach = 80 + 70 * Math.max(1, player.scale)
        const preferred = typeof autopilot !== "undefined" && autopilot.isOn ? autopilot.blockClear?.block : null
        const grabbing = {
            targetIndex: null,
            targetRange: reach,
            // lookingAt: false //false to pick up object in range, but not looking at
        };
        for (let i = 0, len = body.length; i < len; ++i) { //closest block you are looking at and can see
            if (body[i].isNotHoldable) continue
            const isPreferred = body[i] === preferred
            const dist = Vector.magnitude(Vector.sub(body[i].position, m.pos));
            if (dist < (isPreferred ? reach : grabbing.targetRange) + 30 && m.lookingAt(body[i]) && !Matter.Query.rayAny(map, body[i].position, m.pos)) {
                grabbing.targetRange = dist;
                grabbing.targetIndex = i;
                if (isPreferred) break;
            }
        }
        // set pick up target for when mouse is released
        if (body[grabbing.targetIndex]) {
            m.holdingTarget = body[grabbing.targetIndex];
            ctx.beginPath(); //draw on each valid body
            let vertices = m.holdingTarget.vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1; j < vertices.length; j += 1) {
                ctx.lineTo(vertices[j].x, vertices[j].y);
            }
            ctx.lineTo(vertices[0].x, vertices[0].y);
            ctx.fillStyle = "rgba(190,215,230," + (0.3 + 0.7 * Math.random()) + ")";
            ctx.fill();

            ctx.globalAlpha = 0.2;
            m.drawHold(m.holdingTarget);
            ctx.globalAlpha = 1;
        } else {
            m.holdingTarget = null;
        }
    },
    pickUp() {
        m.releaseHoldingConstraint();
        //triggers when a hold target exits and field button is released
        m.holdingTarget.onPickUp?.()
        m.isHolding = true;
        if (!m.holdingTarget.isNotHoldable && !m.holdingTarget.isInvulnerable) lastTouchedBlock = m.holdingTarget
        if (m.isBlockConstrained(m.holdingTarget)) {
            const dist = Vector.magnitude(Vector.sub(m.holdingTarget.position, player.position));
            const length = Math.max(45 * player.scale, Math.min(dist, 40 + 60 * player.scale));
            m.holdingConstraint = Constraint.create({
                bodyA: player,
                bodyB: m.holdingTarget,
                length,
                stiffness: 0.7,
                damping: 0.1
            });
            Composite.add(engine.world, m.holdingConstraint);
            m.holdingTarget.collisionFilter.category = cat.body;
            m.holdingTarget.collisionFilter.mask = m.blockMask(m.holdingTarget, cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet);
            return;
        }
        //conserve momentum when player mass changes
        const totalMomentum = Vector.add(Vector.mult(player.velocity, player.mass), Vector.mult(m.holdingTarget.velocity, m.holdingTarget.mass))
        Matter.Body.setVelocity(player, Vector.mult(totalMomentum, 1 / (m.defaultMass + m.holdingTarget.mass)));

        m.definePlayerMass(m.holdingMass(m.holdingTarget))
        //make block collide with nothing
        m.holdingTarget.collisionFilter.category = 0;
        m.holdingTarget.collisionFilter.mask = 0;
    },
    wakeCheck() {
        if (m.isTimeDilated) {
            m.isTimeDilated = false;

            function wake(who) {
                for (let i = 0, len = who.length; i < len; ++i) {
                    Matter.Sleeping.set(who[i], false)
                    if (who[i].storeVelocity) {
                        Matter.Body.setVelocity(who[i], { x: who[i].storeVelocity.x, y: who[i].storeVelocity.y })
                        Matter.Body.setAngularVelocity(who[i], who[i].storeAngularVelocity)
                    }
                }
            }
            // if (tech.isFreezeMobs) {
            //     for (let i = 0, len = mob.length; i < len; ++i) {
            //         const ICE_DRAIN = 0.0005
            //         if (m.energy > ICE_DRAIN) m.energy -= ICE_DRAIN;
            //         Matter.Sleeping.set(mob[i], false)
            //         mobs.statusSlow(mob[i], 60)
            //     }
            // } else {
            //     wake(mob);
            // }
            wake(mob);
            wake(body);
            wake(bullet);
        }
    },
    hold() { },
    couplingDescription(couple = m.coupling) {
        switch (m.fieldMode) {
            case 0: //field emitter
                return `<strong>all</strong> applicable effects`
            case 1: //standing wave
                // return `<span style = 'font-size:95%;'><strong>deflecting</strong> condenses +${couple.toFixed(1)} <strong class='color-s' data-help='slow'>ice IX</strong></span>`
                return `+${(couple * 5).toFixed(0)} max <strong class='energy' data-help='energy'>energy</strong>`
            case 2: //perfect diamagnetism
                return `<span style = 'font-size:95%;'><strong>deflecting</strong> condenses ${(0.1 * couple).toFixed(2)} <strong class='color-s' data-help='slow'>ice IX</strong></span>`
            // return `<span style = 'font-size:89%;'><strong>invulnerable</strong> <strong>+${2*couple}</strong> seconds post collision</span>`
            case 3: //negative mass
                return `<strong>${(0.977 ** couple).toFixed(3)}x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
            case 4: //assembler
                return `<strong>+${(1 * couple).toFixed(1)}</strong> <strong class='energy' data-help='energy'>energy</strong> per second`
            case 5: //plasma
                return `<strong>${(1 + 0.02 * couple).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong>`
            case 6: //time dilation
                return `<strong>${(1 + 0.05 * couple).toFixed(2)}x</strong> longer <strong style='letter-spacing: 2px;'>stopped time</strong>` //<strong>movement</strong>, <strong>jumping</strong>, and 
            case 7: //cloaking
                // return `<strong>${(1 + 3.3 * couple).toFixed(3)}x</strong> ambush <strong class='color-d' data-help='damage'>damage</strong>`
                return `<strong>${(1 + 0.06 * couple).toFixed(3)}x</strong> ambush <strong class='color-d' data-help='damage'>damage</strong>`
            case 8: //pilot wave
                return `<strong>${(1 + 0.05 * couple).toFixed(2)}x</strong> <strong class='block' data-help='block'>block</strong> collision <strong class='color-d' data-help='damage'>damage</strong>`
            case 9: //wormhole
                return `<span style = 'font-size:89%;'>after eating <strong class='block' data-help='block'>blocks</strong> <strong>+${(3 * couple).toFixed(0)}</strong> <strong class='energy' data-help='energy'>energy</strong></span>`
            case 10: //grappling hook
                return `<span style="opacity: 1;">${powerUps.orb.ammo(1)}</span> give ${(5 * couple).toFixed(0)}% more ammo`
            case 11: //portal
                return `<span style = 'font-size:89%;'>after going through a ${m.fieldUpgrades[11].text()} <strong>+${couple.toFixed(0)}</strong> <strong class='energy' data-help='energy'>energy</strong></span>`
        }
    },
    couplingChange(change = 0) {
        if (change > 0 && level.onLevel !== -1 && m.coupling < 50) simulation.inGameConsole(`<div class="coupling-circle"></div> m.coupling <span class='color-symbol'>+=</span> ${change}`, 60); //level.onLevel !== -1  means not on lore level
        m.coupling += change
        if (m.coupling < 0) {
            //look for coupling power ups on this level and remove them to prevent exploiting tech ejections
            for (let i = powerUp.length - 1; i > -1; i--) {
                if (powerUp[i].name === "coupling") {
                    Matter.Composite.remove(engine.world, powerUp[i]);
                    powerUp.splice(i, 1);
                    m.coupling += 1
                    if (!(m.coupling < 0)) break
                }
            }
            m.coupling = 0 //can't go negative
        }
        m.setMaxEnergy(false);
        // m.setMaxHealth();
        m.setFieldRegen()
        mobs.setMobSpawnHealth();
        powerUps.setPowerUpMode();

        // if ((m.fieldMode === 0 || m.fieldMode === 9) && !build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.4);
    },
    setField(index) {
        // console.log("field mode: ", index)
        window.removeEventListener("keydown", m.fieldEvent);
        if (m.fieldUpgrades[8].collider) {
            Matter.Composite.remove(engine.world, m.fieldUpgrades[8].collider);
            m.fieldUpgrades[8].collider = null
        }
        m.fieldUpgrades[11].clear() //remove portals

        if (isNaN(index)) { //find index by name
            let found = false
            for (let i = 0; i < m.fieldUpgrades.length; i++) {
                if (index === m.fieldUpgrades[i].name) {
                    index = i;
                    found = true;
                    break;
                }
            }
            if (!found) return //if you can't find the field don't give a field to avoid game crash
        }
        m.fieldUpgrades[m.fieldMode].onExit?.()
        m.fieldMode = index;
        document.getElementById("field").innerHTML = m.fieldUpgrades[index].name
        m.setHoldDefaults();
        m.fieldUpgrades[index].effect();
        b.setFireCD() //time dilation's faster fire rate only applies while it's the field
        b.setFireMethod() //the portal field uses the fire button
        simulation.inGameConsole(`<span class='color-var'>m</span>.setField("<strong class='color-text'>${m.fieldUpgrades[m.fieldMode].name}</strong>")<br>input.key.field<span class='color-symbol'>:</span> ["<span class='color-text'>MouseRight</span>"]`);
        if (m.fieldMode === 1) simulation.inGameConsole(`m<span class='color-symbol'>.</span>fieldUpgrades<span class='color-symbol'>[1]</span>energyHealthRatio <span class='color-symbol'>=</span> ${m.fieldUpgrades[1].energyHealthRatio} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">←←↓→→↓</em>`);
        if (m.fieldMode === 2) simulation.inGameConsole(`m<span class='color-symbol'>.</span>fieldPosition<span class='color-symbol'>+=</span>10 &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">← → ← → ↧</em>`);
        if (m.fieldMode === 3) simulation.inGameConsole(`body<span class='color-symbol'>[i].</span>force <span class='color-symbol'>=</span> push &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">←↑→↑↑</em>`);
        if (m.fieldMode === 4) simulation.inGameConsole(`simulation<span class='color-symbol'>.</span>molecularMode <span class='color-symbol'>=</span> ${m.fieldUpgrades[4].modeText()} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">↓→↓←↑↑↓</em>`);
        if (m.fieldMode === 5) simulation.inGameConsole(`m<span class='color-symbol'>.</span>fieldUpgrades<span class='color-symbol'>[5].</span>isHighPower <span class='color-symbol'>=</span> ${m.fieldUpgrades[5].isHighPower} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">←↓→→↓</em>`);
        if (m.fieldMode === 6) simulation.inGameConsole(`m<span class='color-symbol'>.</span>history<span class='color-symbol'>[(</span>m<span class='color-symbol'>.</span>cycle<span class='color-symbol'>-</span>200<span class='color-symbol'>)</span><span class='color-symbol'>%</span>600<span class='color-symbol'>]</span> <em style="float: right;font-family: monospace;font-size: 0.9rem;color: #055;">←↓→↑←↓→↑</em>`);
        if (m.fieldMode === 7) simulation.inGameConsole(`<strong>4</strong><span class='color-symbol'>→</span><strong>5.5x</strong> <strong class='color-cloaked' data-help='cloaking'>decloaking</strong> <strong class='color-d' data-help='damage'>damage</strong> <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">↑↓←↓→</em>`);
        if (m.fieldMode === 8) simulation.inGameConsole(`Composite<span class='color-symbol'>.</span>add<span class='color-symbol'>(</span>engine.world<span class='color-symbol'>,</span> block<span class='color-symbol'>)</span> <em style ="float: right; font-family: monospace;font-size:1rem;color:#055;">↓↓→↓←↓↓</em>`);
        if (m.fieldMode === 9) simulation.inGameConsole(`simulation<span class='color-symbol'>.</span>setPosition<span class='color-symbol'>({</span>x<span class='color-symbol'>:</span>0<span class='color-symbol'>,</span> y<span class='color-symbol'>:</span>0<span class='color-symbol'>})</span> <em style ="float: right; font-family: monospace;font-size:1rem;color:#055;">↓↓↓↑↓</em>`);
        if (m.fieldMode === 11) simulation.inGameConsole(`portals<span class='color-symbol'>.</span>isViewOn <span class='color-symbol'>=</span> ${m.fieldUpgrades[11].isPreview} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">↑↓↑↓↑</em>`);
        if (m.fieldMode === 10) simulation.inGameConsole(`Matter<span class='color-symbol'>.</span>Body<span class='color-symbol'>.</span>setPosition<span class='color-symbol'>(</span>player<span class='color-symbol'>,{</span>x<span class='color-symbol'>:</span>0<span class='color-symbol'>,</span>y<span class='color-symbol'>:</span>0<span class='color-symbol'>})</span> <em style ="float: right; font-family: monospace;font-size:1rem;color:#055;">↑↑↓↓</em>`);
    },
    fieldEvent: null,
    fieldUpgrades: [
        {
            name: "field emitter",
            descriptionFunction() {
                return `<em>initial field</em><br>use <strong class='energy' data-help='energy'>energy</strong> to <strong>deflect</strong> mobs and <strong>throw</strong> <strong class='block' data-help='block'>blocks</strong>
        <br><strong>6</strong> <strong class='energy' data-help='energy'>energy</strong> per second`
            }, //            <br><strong>100</strong> max <strong class='energy' data-help='energy'>energy</strong>
            effect: () => {
                m.hold = function () {
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if ((input.field && m.fieldCDcycle < m.cycle)) { //not hold but field button is pressed
                        if (m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                        if (m.energy > m.minEnergyToDeflect) {
                            m.drawField();
                            m.pushMobsFacing();
                        }
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                        m.pickUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                    }
                    m.drawRegenEnergy()
                }
            }
        },
        {
            name: "standing wave",
            descriptionFunction() {
                return `<strong>3</strong> oscillating <strong>shields</strong> are permanently active
            <br><strong>+150</strong> max <strong class='energy' data-help='energy'>energy</strong>
            <br><strong>6</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">←←↓→→↓</em>`
            },
            keyLog: [null, null, null, null, null, null],
            energyHealthRatio: 1,
            drainCD: 0,
            blockAround(radius) { //360 block, only the first deflect every 15 cycles costs energy
                for (let i = 0, len = mob.length; i < len; ++i) {
                    if (Vector.magnitude(Vector.sub(mob[i].position, m.pos)) - mob[i].radius < radius && !mob[i].isUnblockable) {
                        mob[i].locatePlayer();
                        if (this.drainCD > m.cycle) {
                            m.pushMass(mob[i], 0);
                        } else {
                            m.pushMass(mob[i]);
                            this.drainCD = m.cycle + 15
                        }
                    }
                }
            },
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[m.fieldMode].keyLog.shift() //remove first element
                    m.fieldUpgrades[m.fieldMode].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowDown"]
                    const patternB = [input.key.left, input.key.left, input.key.down, input.key.right, input.key.right, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[m.fieldMode].keyLog, patternA) || arraysEqual(m.fieldUpgrades[m.fieldMode].keyLog, patternB)) {


                        // m.maxHealth = m.health = 1//10000000
                        // m.displayHealth();
                        // m.immuneCycle = Infinity //you can't take damage
                        // m.maxEnergy = m.energy = 10000000

                        if (m.fieldUpgrades[1].energyHealthRatio === 1) {
                            m.fieldUpgrades[1].energyHealthRatio = 2
                        } else if (m.fieldUpgrades[1].energyHealthRatio === 2) {
                            m.fieldUpgrades[1].energyHealthRatio = 0.5
                        } else {
                            m.fieldUpgrades[1].energyHealthRatio = 1
                        }
                        m.setMaxEnergy()
                        m.setMaxHealth()
                        m.displayHealth()
                        simulation.inGameConsole(`m<span class='color-symbol'>.</span>fieldUpgrades<span class='color-symbol'>[1]</span>energyHealthRatio <span class='color-symbol'>=</span> ${m.fieldUpgrades[1].energyHealthRatio} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">←←↓→→↓</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);


                m.fieldBlockCD = 0;
                m.blockingRecoil = 1 //4 is normal
                m.fieldRange = 185
                m.fieldShieldingScale = 1.6 * Math.pow(0.5, (tech.harmonics - 2))
                // m.fieldHarmReduction = 0.66; //33% reduction

                m.harmonic3Phase = () => { //normal standard 3 different 2-d circles
                    const fieldRange1 = (0.75 + 0.3 * Math.sin(m.cycle / 23)) * m.fieldRange * m.harmonicRadius
                    const fieldRange2 = (0.68 + 0.37 * Math.sin(m.cycle / 37)) * m.fieldRange * m.harmonicRadius
                    const fieldRange3 = (0.7 + 0.35 * Math.sin(m.cycle / 47)) * m.fieldRange * m.harmonicRadius
                    const netFieldRange = Math.max(fieldRange1, fieldRange2, fieldRange3)
                    ctx.fillStyle = "rgba(110,170,200," + Math.min(0.45, (0.05 + 0.6 * m.energy * (0.1 + 0.11 * Math.random()))) + ")";
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, fieldRange1, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, fieldRange2, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, fieldRange3, 0, 2 * Math.PI);
                    ctx.fill();
                    m.fieldUpgrades[1].blockAround(netFieldRange)
                }
                m.harmonicRadius = 1 //for smoothing function when player holds mouse (for harmonicAtomic)
                m.harmonicAtomic = () => { //several ellipses spinning about different axises
                    const rotation = simulation.cycle * 0.0031
                    const phase = simulation.cycle * 0.023
                    const radius = m.fieldRange * m.harmonicRadius
                    ctx.lineWidth = 1;
                    ctx.strokeStyle = "rgba(110,170,200,0.8)"
                    ctx.fillStyle = "rgba(110,170,200," + Math.min(0.5, 0.6 * m.energy * (0.11 + 0.1 * Math.random()) * (3 / tech.harmonics)) + ")";
                    // ctx.fillStyle = "rgba(110,170,200," + Math.min(0.7, m.energy * (0.22 - 0.01 * tech.harmonics) * (0.5 + 0.5 * Math.random())) + ")";
                    for (let i = 0; i < tech.harmonics; i++) {
                        ctx.beginPath();
                        ctx.ellipse(m.pos.x, m.pos.y, radius * Math.abs(Math.sin(phase + i / tech.harmonics * Math.PI)), radius, rotation + i / tech.harmonics * Math.PI, 0, 2 * Math.PI);
                        ctx.fill();
                        ctx.stroke();
                    }
                    m.fieldUpgrades[1].blockAround(radius)
                }
                if (tech.harmonics === 2) {
                    m.harmonicShield = m.harmonic3Phase
                } else {
                    m.harmonicShield = m.harmonicAtomic
                }
                m.hold = function () {
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if ((input.field) && m.fieldCDcycle < m.cycle) { //not hold but field button is pressed
                        if (m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                        m.pickUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                    }
                    if (m.energy > m.minEnergyToDeflect && m.fieldCDcycle < m.cycle) {
                        if (tech.isStandingWaveExpand) {
                            if (input.field) {
                                // const oldHarmonicRadius = m.harmonicRadius
                                m.harmonicRadius = 0.99 * m.harmonicRadius + 0.01 * 4
                                // m.energy -= 0.1 * (m.harmonicRadius - oldHarmonicRadius)
                            } else {
                                m.harmonicRadius = 0.994 * m.harmonicRadius + 0.006
                            }
                        }
                        if (!simulation.isTimeSkipping) m.harmonicShield()
                    }
                    m.drawRegenEnergy()
                }
            }
        },
        {
            name: "perfect diamagnetism",
            descriptionFunction() {
                return `<strong>deflecting</strong> does not drain <strong class='energy' data-help='energy'>energy</strong><br><strong>shield</strong> persists while inactive<br><strong>5</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">← → ← → ↧</em>`
            },
            membraneRange(stacks) { return 185 * 1.48 ** stacks },
            membraneArc(stacks) { return 0.35 + stacks * 11 / 360 },
            rayScale(stacks) { return [1, 1.5, 2.5, 5][Math.min(stacks, 3)] },
            keyLog: [null, null, null, null, null],
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[m.fieldMode].keyLog.shift() //remove first element
                    m.fieldUpgrades[m.fieldMode].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "ArrowDown"]
                    const patternB = [input.key.left, input.key.right, input.key.left, input.key.right, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[m.fieldMode].keyLog, patternA) || arraysEqual(m.fieldUpgrades[m.fieldMode].keyLog, patternB)) {
                        simulation.ephemera.push({
                            do() {
                                //check if touching map
                                const a = 0.5  //reduces arc to put collision line in middle of field
                                const upper = {
                                    x: m.fieldPosition.x + m.fieldRange * Math.cos(m.fieldAngle + a * Math.PI * m.fieldArc),
                                    y: m.fieldPosition.y + m.fieldRange * Math.sin(m.fieldAngle + a * Math.PI * m.fieldArc)
                                }
                                const lower = {
                                    x: m.fieldPosition.x + m.fieldRange * Math.cos(m.fieldAngle - a * Math.PI * m.fieldArc),
                                    y: m.fieldPosition.y + m.fieldRange * Math.sin(m.fieldAngle - a * Math.PI * m.fieldArc)
                                }
                                // ctx.beginPath();
                                // ctx.moveTo(upper.x, upper.y);
                                // ctx.lineTo(lower.x, lower.y);
                                // ctx.lineWidth = 1;
                                // ctx.strokeStyle = "#f0f";
                                // ctx.stroke();
                                if (!input.down || Matter.Query.rayAny(tech.isRay ? map.filter(who => !who.isRay) : map, upper, lower, 35)) simulation.removeEphemera(this) //tech: ray's own line isn't in the way
                                m.fieldPosition.x += 10 * Math.cos(m.fieldAngle) //moved in place, so tech: ray still knows the player placed this field
                                m.fieldPosition.y += 10 * Math.sin(m.fieldAngle)
                            },
                        })


                    }
                }
                window.addEventListener("keydown", m.fieldEvent);


                m.fieldMeterColor = "#48f" //"#0c5"
                m.fieldShieldingScale = 0;
                m.fieldBlockCD = 3;
                m.grabPowerUpRange2 = 10000000
                m.fieldPosition = { x: m.pos.x, y: m.pos.y }
                m.fieldAngle = m.angle
                //versions of the field, tech picks which one is used in version()
                //draw(where, angle, isAttached) draws the field and remembers its shape
                //touch(position, radius) checks if a circle is touching the field, and returns null or how it gets pushed:
                //unit points from the circle to the field, dist is how far outside the field the circle's center is, contact is where electricity starts, ice() is where ice IX forms
                const versions = {
                    membrane: { //the default, the field squishes against the map, ray casts find how far it can reach in each direction
                        //Meissner effect shares these size rules with its description
                        range: m.fieldUpgrades[2].membraneRange,
                        arc: m.fieldUpgrades[2].membraneArc, //fraction of a full turn the field spans
                        hover(stacks) { return 0.5 + 0.16 * stacks }, //upward push while falling with the field on, in units of gravity
                        gap: 3, //the map pushes the field this far away from it
                        rounding: 0.4, //radians, how far around the map the field curves
                        softness: 4, //each field line follows a smoothed copy of the edge, deeper lines are smoother, in points along the edge
                        lines: 5, //field lines behind the edge, each one closer to the player
                        pointStep: 0.03, //radians between points along the edge
                        rayStep: 0.05, //radians between rays, the rounding smooths out the space between them
                        draw(where, angle, isAttached, widen = 1) { //widen stretches the field sideways while the tip and ends stay put, so the center moves behind where and the field gets flatter
                            const depth = m.fieldRange * (1 - Math.cos(Math.PI * m.fieldArc)) //from the straight line between the ends out to the tip
                            const halfWidth = widen * m.fieldRange * Math.sin(Math.PI * m.fieldArc)
                            const range = (halfWidth * halfWidth + depth * depth) / (2 * depth) //radius of the circle through the tip and both ends
                            const halfArc = Math.atan2(halfWidth, range - depth)
                            const back = range - m.fieldRange
                            where = { x: where.x - back * Math.cos(angle), y: where.y - back * Math.sin(angle) }
                            const count = Math.ceil(2 * halfArc / this.pointStep) //points along the edge
                            const step = 2 * halfArc / count
                            const cos = Math.cos(angle)
                            const sin = Math.sin(angle)
                            const reach = range + this.gap
                            const nearby = [] //map close enough to touch the field
                            for (let i = 0, len = map.length; i < len; i++) {
                                const bounds = map[i].bounds
                                if (bounds.max.x > where.x - reach && bounds.min.x < where.x + reach && bounds.max.y > where.y - reach && bounds.min.y < where.y + reach) nearby.push(map[i])
                            }

                            //each point on the edge reaches as far as it can, then curves smoothly around anything closer nearby
                            const edge = new Array(count + 1).fill(range) //radius of each point along the outer edge of the field
                            if (nearby.length) {
                                const dent = (a) => { //cast a ray at angle a, relative to the field's angle, and dent the edge points around it if it hits the map
                                    const best = vertexCollision(where, { x: where.x + reach * Math.cos(angle + a), y: where.y + reach * Math.sin(angle + a) }, [nearby])
                                    if (!best.who) return
                                    const depth = range - Math.max(0, Math.sqrt(best.dist2) - this.gap)
                                    const first = Math.max(0, Math.ceil((a - this.rounding + halfArc) / step))
                                    const last = Math.min(count, Math.floor((a + this.rounding + halfArc) / step))
                                    for (let i = first; i <= last; i++) {
                                        const da = (-halfArc + i * step - a) / this.rounding
                                        const bump = (1 - da * da) * (1 - da * da) //1 at the ray, smoothly down to 0 at rounding
                                        const d = range - depth * bump
                                        if (d < edge[i]) edge[i] = d
                                    }
                                }
                                const rays = Math.ceil((2 * halfArc + 2 * this.rounding) / this.rayStep) //map just past the edges of the field still bends it
                                for (let i = 0; i <= rays; i++) dent(-halfArc - this.rounding + i * (2 * halfArc + 2 * this.rounding) / rays)
                                for (let i = 0, len = nearby.length; i < len; i++) { //rays just to each side of corners, so the field moves smoothly around them
                                    const vertices = nearby[i].vertices
                                    for (let j = 0, vLen = vertices.length; j < vLen; j++) {
                                        const dx = vertices[j].x - where.x
                                        const dy = vertices[j].y - where.y
                                        if (dx * dx + dy * dy > reach * reach) continue
                                        const a = Math.atan2(dy * cos - dx * sin, dx * cos + dy * sin) //the corner's angle, relative to the field's angle
                                        if (Math.abs(a) < halfArc + this.rounding) {
                                            dent(a - 0.001)
                                            dent(a + 0.001)
                                        }
                                    }
                                }
                            }

                            //draw
                            const dirX = [] //direction from the center to each point along the edge
                            const dirY = []
                            const turnCos = Math.cos(step)
                            const turnSin = Math.sin(step)
                            dirX[0] = Math.cos(angle - halfArc)
                            dirY[0] = Math.sin(angle - halfArc)
                            for (let i = 1; i <= count; i++) { //each point turns the last one by a step
                                dirX[i] = dirX[i - 1] * turnCos - dirY[i - 1] * turnSin
                                dirY[i] = dirY[i - 1] * turnCos + dirX[i - 1] * turnSin
                            }
                            const total = [0] //running total of the edge, for smoothing
                            for (let i = 0; i <= count; i++) total[i + 1] = total[i] + edge[i]
                            const smooth = (i, w) => { //average of the edge within w points of i, past the ends counts as the end point
                                const lo = i - w
                                const hi = i + w
                                let sum = total[Math.min(count, hi) + 1] - total[Math.max(0, lo)]
                                if (lo < 0) sum -= lo * edge[0]
                                if (hi > count) sum += (hi - count) * edge[count]
                                return sum / (2 * w + 1)
                            }
                            const chord = [] //how far out the straight line between the two ends of the field is in each direction, as a fraction of the edge
                            for (let i = 0; i <= count; i++) chord[i] = Math.cos(halfArc) / Math.cos(-halfArc + i * step)
                            const isDim = isAttached && m.holdingTarget //dimmer when a block is in reach
                            if (tech.isFloatEnergy) { //tech: Hall effect, overlapping faded fills like the railgun charging, so you can see you have it
                                ctx.fillStyle = `rgba(50, 0, 140, ${isDim ? 0.03 + 0.01 * Math.random() : 0.065 + 0.01 * Math.random()})` //a slight flicker, like the edge of the lines
                                for (let k = 1; k <= this.lines; k++) { //each fill reaches in from the edge to a field line, so they all overlap at the edge
                                    const f = k / (this.lines + 1)
                                    ctx.beginPath();
                                    for (let i = 0; i <= count; i++) ctx.lineTo(where.x + edge[i] * dirX[i], where.y + edge[i] * dirY[i])
                                    for (let i = count; i >= 0; i--) {
                                        const r = Math.min(edge[i], smooth(i, k * this.softness) * (1 - f + f * chord[i]))
                                        ctx.lineTo(where.x + r * dirX[i], where.y + r * dirY[i])
                                    }
                                    ctx.fill();
                                }
                                return
                            }
                            const color = "0, 115, 239"//"91, 158, 230"//"110,180,255"
                            // "rgb(0, 115, 239)"
                            ctx.lineWidth = 2;
                            for (let k = 1; k <= this.lines; k++) { //field lines, they all meet at the ends of the field like lines between two poles
                                const f = k / (this.lines + 1) //0 at the edge, 1 at the straight line between the ends
                                ctx.beginPath();
                                for (let i = 0; i <= count; i++) {
                                    const r = Math.min(edge[i], smooth(i, k * this.softness) * (1 - f + f * chord[i]))
                                    ctx.lineTo(where.x + r * dirX[i], where.y + r * dirY[i])
                                }
                                // console.log(f)
                                ctx.strokeStyle = `rgba(${color}, ${(isDim ? 0.25 : 0.55) * (1 - 0.9 * f)})`
                                ctx.stroke();
                            }
                            ctx.lineWidth = 4; //the edge
                            ctx.strokeStyle = `rgba(${color}, ${isDim ? 0.35 + 0.05 * Math.random() : 0.4 + 0.5 * Math.random()})`
                            ctx.beginPath();
                            for (let i = 0; i <= count; i++) ctx.lineTo(where.x + edge[i] * dirX[i], where.y + edge[i] * dirY[i])
                            ctx.stroke();
                        },
                        touch(position, radius) { //the whole circle the field could reach, without the dents
                            const sub = Vector.sub(position, m.fieldPosition)
                            const out = Vector.normalise(sub)
                            const dist = Vector.magnitude(sub) - m.fieldRange
                            if (dist > radius || Vector.dot({ x: Math.cos(m.fieldAngle), y: Math.sin(m.fieldAngle) }, out) <= m.fieldThreshold || Matter.Query.rayAny(map, position, m.fieldPosition)) return null
                            return {
                                unit: Vector.neg(out),
                                dist,
                                contact: m.fieldPosition,
                                ice() {
                                    const angle = m.fieldAngle + 4 * m.fieldArc * (Math.random() - 0.5)
                                    const r = m.fieldRange * (0.6 + 0.3 * Math.random())
                                    return { angle, position: Vector.add(m.fieldPosition, { x: r * Math.cos(angle), y: r * Math.sin(angle) }) }
                                }
                            }
                        },
                    },
                    ray: { //tech: ray, a straight line in front of the eye that stops flush against the map
                        lengthScale: m.fieldUpgrades[2].rayScale, //Meissner effect's total length for each stack count
                        farther: 0.2, //only this part of the extra length moves the line farther from the eye, the rest makes it span a wider arc
                        base: null,
                        shape(stacks) { //distance from the eye to the middle of the line, and half the line's length
                            if (!this.base) { //without tech the line is as wide as rays spread across a 0.35 arc would reach on average, and far enough away that evenly spaced spots on it average 180 from the eye
                                const n = this.rays
                                const halfArc = Math.PI * 0.35
                                let spread = 0 //half the line's length compared to its distance from the eye
                                let even = 0
                                for (let i = 0; i < n; i++) {
                                    const u = 2 * i / (n - 1) - 1 //-1 to 1 along the line
                                    spread += Math.abs(Math.tan(halfArc * u))
                                    even += Math.abs(u)
                                }
                                spread /= even
                                let sum = 0
                                for (let i = 0; i < n; i++) sum += Math.hypot(1, spread * (2 * i / (n - 1) - 1))
                                const distance = 180 * n / sum
                                this.base = { distance, halfLength: distance * spread }
                            }
                            const length = this.lengthScale(stacks)
                            return { distance: this.base.distance * (1 + this.farther * (length - 1)), halfLength: this.base.halfLength * length }
                        },
                        range(stacks) { //average distance from the eye to spots along the line
                            const { distance, halfLength } = this.shape(stacks)
                            let sum = 0
                            for (let i = 0; i < this.rays; i++) sum += Math.hypot(distance, halfLength * (2 * i / (this.rays - 1) - 1))
                            return sum / this.rays
                        },
                        arc(stacks) { //fraction of a full turn the line spans, seen from the eye, a longer line spans a wider arc
                            const { distance, halfLength } = this.shape(stacks)
                            const base = this.shape(0)
                            return 0.35 + (Math.atan2(halfLength, distance) - Math.atan2(base.halfLength, base.distance)) / Math.PI
                        },
                        hover() { return 0 }, //the line doesn't float
                        rays: 15, //spots along the line the eye checks to see which parts of the line it can see
                        growTime: 10, //cycles for the line to shoot out after the field button is pressed
                        growth: 1, //how far out the line has shot while the field button is down, 0 to 1
                        growCycle: 0,
                        drawCycle: 0, //touch() only uses the line if it was drawn this cycle
                        pieces: [], //the straight pieces of the line drawn this cycle, { a, b } are the ends
                        origin: null, //the eye the line was drawn from
                        reach: 0, //distance from the eye to the ends of the line
                        solid: [], //the map without the line's own walls, for line of sight
                        lineWidth: 3,
                        band: 17, //width of the faded band on the eye's side of the line left behind after releasing the field, the band and the line are a wall you can stand on
                        walls: [], //map bodies under the line left behind, they collide with the player, bullets, and lasers, down lets the player through, see passThrough()
                        wallKey: "", //where the walls were made, so they are only remade when the line moves
                        wallMap: null, //levels that rebuild the map replace the map array, which removes the walls
                        wallCycle: 0,
                        wallWatcher: null,
                        placed: null, //m.fieldPosition when the player last released the field, only a line the player placed is left behind, not one placed by a new level or a new field
                        front: null, //{ point, out } a spot on the line left behind, and out of the line, away from the eye
                        passing: false, //the player is going through the line, the walls leave cat.player out of their masks
                        dropCycle: 0, //the player pressed down near the line, they go through it until this cycle
                        setPassing(isPassing) {
                            m.isPassingRay = isPassing //the player's stuck checks skip the line while going through it
                            if (this.passing === isPassing) return
                            this.passing = isPassing
                            for (const who of this.walls) {
                                if (isPassing) who.collisionFilter.mask &= ~cat.player
                                else who.collisionFilter.mask |= cat.player
                            }
                        },
                        passThrough() { //the line left behind is solid on both sides, pressing down near it lets the player through from either side
                            if (input.down) this.dropCycle = m.cycle + 15 //a tap of down is enough to fall through, even a little before reaching the line
                            if (!this.walls.length || !this.front) return this.setPassing(false)
                            const margin = 5 + player.speed //touching, or will be next cycle
                            const b = player.bounds
                            if (!this.walls.some(who => b.min.x < who.bounds.max.x + margin && b.max.x > who.bounds.min.x - margin && b.min.y < who.bounds.max.y + margin && b.max.y > who.bounds.min.y - margin)) return this.setPassing(false)
                            let isThrough = this.dropCycle > m.cycle
                            if (!isThrough && this.passing) { //keeps going through until all of the player is out of the line, so it doesn't close on the player
                                const { point, out } = this.front
                                let min = Infinity, max = -Infinity //how far the player's nearest and farthest points are out of the line
                                for (const v of player.vertices) {
                                    const d = (v.x - point.x) * out.x + (v.y - point.y) * out.y
                                    if (d < min) min = d
                                    if (d > max) max = d
                                }
                                isThrough = max > -this.band - 1 && min < this.lineWidth / 2 + 1 //the walls go from the far edge of the line back through the band
                            }
                            this.setPassing(isThrough)
                        },
                        setWalls(pieces, eye) {
                            this.wallCycle = m.cycle
                            if (this.wallMap !== map) { //the old walls went with the old map
                                this.wallMap = map
                                this.walls = []
                                this.wallKey = ""
                                this.setPassing(false)
                            }
                            if (pieces.length) {
                                const { a, b } = pieces[0]
                                const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
                                const normal = { x: (a.y - b.y) / length, y: (b.x - a.x) / length }
                                const sign = (eye.x - a.x) * normal.x + (eye.y - a.y) * normal.y > 0 ? -1 : 1 //away from the eye
                                this.front = { point: { x: a.x, y: a.y }, out: { x: sign * normal.x, y: sign * normal.y } }
                            }
                            let key = ""
                            for (const { a, b } of pieces) key += `${Math.round(a.x)},${Math.round(a.y)},${Math.round(b.x)},${Math.round(b.y)} `
                            if (key === this.wallKey) return
                            this.clearWalls()
                            this.wallKey = key
                            for (const { a, b } of pieces) {
                                const dx = b.x - a.x
                                const dy = b.y - a.y
                                const length = Math.sqrt(dx * dx + dy * dy)
                                if (length < 1) continue
                                const thickness = this.band + this.lineWidth / 2 //from the far edge of the line to the inside edge of the band
                                const shift = (eye.x - a.x) * dy - (eye.y - a.y) * dx > 0 ? 0.5 * (this.band - this.lineWidth / 2) / length : -0.5 * (this.band - this.lineWidth / 2) / length //toward the eye
                                const who = Bodies.rectangle((a.x + b.x) / 2 + dy * shift, (a.y + b.y) / 2 - dx * shift, length, thickness, {
                                    angle: Math.atan2(dy, dx),
                                    isStatic: true,
                                    collisionFilter: { category: cat.map, mask: (this.passing ? 0 : cat.player) | cat.bullet | cat.mobBullet }, //lasers find it in map, mobs and blocks pass through
                                    isRay: true,
                                })
                                if (!this.passing && Matter.Query.collides(who, [playerBody, playerHead]).some(hit => hit.depth > 15)) { //never make a wall inside the player, try again next cycle, standing on it or the line moving into the player a little is fine
                                    this.wallKey = ""
                                    continue
                                }
                                Composite.add(engine.world, who)
                                map.push(who)
                                this.walls.push(who)
                            }
                            if (!simulation.ephemera.includes(this.wallWatcher)) {
                                const ray = this
                                this.wallWatcher = { //removes the walls when the line isn't left behind anymore, like after switching fields
                                    name: "ray walls",
                                    do() {
                                        if (ray.wallCycle < m.cycle - 1) {
                                            ray.clearWalls()
                                            ray.setPassing(false)
                                            simulation.removeEphemera(this)
                                        }
                                    },
                                }
                                simulation.ephemera.push(this.wallWatcher)
                            }
                        },
                        clearWalls() {
                            for (const who of this.walls) {
                                Composite.remove(engine.world, who)
                                const index = map.indexOf(who)
                                if (index !== -1) map.splice(index, 1)
                            }
                            this.walls = []
                            this.wallKey = ""
                        },
                        draw(center, angle, isAttached) {
                            if (!isAttached && this.placed !== m.fieldPosition) { //nothing is left behind until the player places a line, so every line you see is solid
                                this.clearWalls()
                                this.setPassing(false)
                                return
                            }
                            const cos = Math.cos(angle)
                            const sin = Math.sin(angle)
                            const eye = 15 * player.scale
                            const where = { x: center.x + eye * cos, y: center.y + eye * sin } //everything comes out of the player's eye
                            const n = this.rays
                            if (isAttached) { //the line shoots out when the field button is pressed
                                if (this.growCycle !== m.cycle - 1) this.growth = 0
                                this.growCycle = m.cycle
                                this.growth = Math.min(1, this.growth + 1 / this.growTime)
                            }
                            const growth = isAttached ? this.growth : 1 //the field left behind after releasing is always full size
                            const { distance, halfLength } = this.shape(tech.meissnerCount)
                            const spread = halfLength / distance //half the line's length compared to its distance from the eye
                            const lineDist = distance * growth //distance from the eye to the line
                            const reach = lineDist * Math.hypot(1, spread) //distance from the eye to the ends of the line
                            const nearby = [] //map close enough to touch the field
                            for (let i = 0, len = map.length; i < len; i++) {
                                const bounds = map[i].bounds
                                if (bounds.max.x > where.x - reach && bounds.min.x < where.x + reach && bounds.max.y > where.y - reach && bounds.min.y < where.y + reach && !map[i].isRay) nearby.push(map[i])
                            }
                            const start = { x: where.x + lineDist * (cos + spread * sin), y: where.y + lineDist * (sin - spread * cos) } //the ends of the line
                            const end = { x: where.x + lineDist * (cos - spread * sin), y: where.y + lineDist * (sin + spread * cos) }
                            const dx = end.x - start.x
                            const dy = end.y - start.y
                            const at = (t) => ({ x: start.x + t * dx, y: start.y + t * dy }) //t is 0 to 1 along the line

                            //cut the line where it goes in and out of the map
                            const cuts = [0]
                            if (nearby.length) {
                                const step = 0.5 / Math.sqrt(dx * dx + dy * dy) //half a px, to start the next cast just past the last one
                                for (let t = 0, k = 0; t < 1 && k < 30; k++) {
                                    const best = vertexCollision(at(t), end, [nearby])
                                    if (!best.who) break
                                    t = ((best.x - start.x) * dx + (best.y - start.y) * dy) / (dx * dx + dy * dy)
                                    cuts.push(t)
                                    t += step
                                }
                            }
                            cuts.push(1)
                            //a stretch of the line outside the map is drawn if the eye can see a spot on it
                            const pieces = []
                            for (let k = 0; k < cuts.length - 1; k++) {
                                const a = cuts[k]
                                const b = cuts[k + 1]
                                if (nearby.length && Matter.Query.point(nearby, at((a + b) / 2)).length) continue //inside the map
                                for (let i = Math.ceil(a * (n - 1)); i <= b * (n - 1); i++) {
                                    if (!nearby.length || !vertexCollision(where, at(i / (n - 1)), [nearby]).who) {
                                        pieces.push({ a: at(a), b: at(b) })
                                        break
                                    }
                                }
                            }
                            if (isAttached) {
                                this.clearWalls()
                                this.setPassing(false)
                                this.placed = m.fieldPosition
                            } else {
                                this.setWalls(pieces, where)
                                this.passThrough()
                            }
                            this.drawCycle = m.cycle
                            this.pieces = pieces
                            this.origin = where
                            this.reach = reach
                            this.solid = this.walls.length ? map.filter(who => !who.isRay) : map

                            //draw
                            const color = m.fieldMeterColor //the line matches the energy bar
                            const fromEye = (p) => { //the edge of the eye, on the way to p
                                const sx = p.x - where.x
                                const sy = p.y - where.y
                                const scale = 4 * player.scale / Math.sqrt(sx * sx + sy * sy)
                                return { x: where.x + sx * scale, y: where.y + sy * scale }
                            }
                            for (const { a, b } of pieces) {
                                ctx.beginPath();
                                if (isAttached) { //while the field button is down, fill from the eye out to the line
                                    const first = fromEye(a)
                                    const last = fromEye(b)
                                    ctx.moveTo(first.x, first.y)
                                    ctx.lineTo(a.x, a.y)
                                    ctx.lineTo(b.x, b.y)
                                    ctx.lineTo(last.x, last.y)
                                    ctx.fillStyle = "rgba(91, 151, 255, 0.12)"
                                } else { //a faded band on the inside of the line of the field left behind, so the solid edge faces the way the field pushes
                                    const length = Math.hypot(b.x - a.x, b.y - a.y)
                                    const sign = (where.x - a.x) * (a.y - b.y) + (where.y - a.y) * (b.x - a.x) > 0 ? this.band / length : -this.band / length //toward the eye
                                    const nx = (a.y - b.y) * sign
                                    const ny = (b.x - a.x) * sign
                                    ctx.moveTo(a.x, a.y)
                                    ctx.lineTo(b.x, b.y)
                                    ctx.lineTo(b.x + nx, b.y + ny)
                                    ctx.lineTo(a.x + nx, a.y + ny)
                                    ctx.fillStyle = "rgba(116, 167, 255, 0.25)"
                                }
                                ctx.fill();
                            }
                            ctx.beginPath(); //the line
                            for (const { a, b } of pieces) {
                                ctx.moveTo(a.x, a.y)
                                ctx.lineTo(b.x, b.y)
                            }
                            ctx.strokeStyle = color
                            ctx.globalAlpha = isAttached && m.holdingTarget ? 0.35 + 0.05 * Math.random() : 0.4 + 0.5 * Math.random() //same flicker as the original field, dimmer when a block is in reach
                            ctx.lineWidth = this.lineWidth;
                            ctx.stroke();
                            ctx.globalAlpha = 1
                        },
                        touch(position, radius) { //each piece of the line checks for a circle in the wedge between the eye and the piece, touching the piece or inside it
                            if (this.drawCycle !== m.cycle) return null
                            const o = this.origin
                            const x = position.x - o.x
                            const y = position.y - o.y
                            if (x * x + y * y > (this.reach + radius) * (this.reach + radius)) return null //too far away to touch the line
                            for (const { a: p, b: q } of this.pieces) {
                                const px = p.x - o.x
                                const py = p.y - o.y
                                const qx = q.x - o.x
                                const qy = q.y - o.y
                                const turn = px * qy - py * qx
                                if (Math.abs(turn) < 1e-6) continue
                                if ((px * y - py * x) * turn < 0 || (x * qy - y * qx) * turn < 0) continue //not between this edge's rays
                                const ex = q.x - p.x
                                const ey = q.y - p.y
                                const length = Math.sqrt(ex * ex + ey * ey)
                                const sign = ey * px - ex * py > 0 ? 1 : -1
                                const nx = sign * ey / length //normal pointing out, the way the edge pushes
                                const ny = -sign * ex / length
                                const dist = (position.x - p.x) * nx + (position.y - p.y) * ny //how far outside the edge, negative is inside
                                if (dist > radius) continue
                                const t = Math.max(0, Math.min(1, ((position.x - p.x) * ex + (position.y - p.y) * ey) / (length * length)))
                                const contact = { x: p.x + t * ex, y: p.y + t * ey } //closest point on the edge
                                if (Matter.Query.rayAny(this.solid, position, { x: contact.x - nx, y: contact.y - ny })) continue
                                return {
                                    unit: { x: -nx, y: -ny },
                                    contact,
                                    dist,
                                    ice() { //along the edge, flying out
                                        const s = 0.2 + 0.6 * Math.random()
                                        return {
                                            angle: Math.atan2(ny, nx) + 1.4 * (Math.random() - 0.5),
                                            position: { x: p.x + s * ex - 10 * nx, y: p.y + s * ey - 10 * ny }
                                        }
                                    }
                                }
                            }
                            return null
                        },
                    },
                }
                const version = () => tech.isRay ? versions.ray : versions.membrane
                let floatWiden = 0 //how much wider the field is drawn while floating, eases toward its target so the width changes smoothly
                m.fieldUpgrades[2].rayLength = (stacks) => 2 * versions.ray.shape(stacks).halfLength //for tech: Meissner effect's description
                m.fieldUpgrades[2].rayWalls = () => versions.ray.walls //for mob lasers that don't check the map
                m.perfectPush = (isFree = false) => {
                    if (m.fieldCDcycle < m.cycle) {
                        const current = version()
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            const hit = !mob[i].isUnblockable && current.touch(mob[i].position, mob[i].radius)
                            if (hit) {
                                mob[i].locatePlayer();
                                const unit = hit.unit
                                m.fieldCDcycle = m.cycle + m.fieldBlockCD + (mob[i].isShielded ? 10 : 0);
                                if (!mob[i].isInvulnerable && b.shotCount() < 250) { //0.1 ice IX per coupling
                                    for (let i = 0, len = Math.ceil(0.1 * m.coupling); i < len; i++) {
                                        if (0.1 * m.coupling - i > Math.random()) {
                                            const ice = hit.ice()
                                            b.iceIX(6 + 6 * Math.random(), ice.angle, ice.position)
                                        }
                                    }
                                }
                                if (tech.deflectDmg) { //electricity
                                    m.deflectDamage(mob[i], hit.contact, unit)
                                } else if (!mob[i].drawBody) { //drawBody means its hitbox isn't what it looks like
                                    ctx.lineWidth = 2; //when blocking draw this graphic
                                    ctx.fillStyle = `rgba(110,150,220, ${0.2 + 0.4 * Math.random()})`
                                    ctx.strokeStyle = "#000";
                                    const len = mob[i].vertices.length - 1;
                                    const mag = mob[i].radius
                                    ctx.beginPath();
                                    ctx.moveTo(mob[i].vertices[len].x + mag * (Math.random() - 0.5), mob[i].vertices[len].y + mag * (Math.random() - 0.5))
                                    for (let j = 0; j < len; j++) {
                                        ctx.lineTo(mob[i].vertices[j].x + mag * (Math.random() - 0.5), mob[i].vertices[j].y + mag * (Math.random() - 0.5));
                                    }
                                    ctx.lineTo(mob[i].vertices[len].x + mag * (Math.random() - 0.5), mob[i].vertices[len].y + mag * (Math.random() - 0.5))
                                    ctx.fill();
                                    ctx.stroke();
                                }
                                m.bulletsToBlocks(mob[i])
                                if (tech.stunField) mobs.statusStun(mob[i], tech.stunField)
                                //mob knock backs
                                const massRoot = Math.sqrt(Math.max(1, mob[i].mass));
                                Matter.Body.setVelocity(mob[i], {
                                    x: player.velocity.x - (30 * unit.x) / massRoot,
                                    y: player.velocity.y - (30 * unit.y) / massRoot
                                });
                                if (mob[i].isUnstable) {
                                    if (m.fieldCDcycle < m.cycle + 10) m.fieldCDcycle = m.cycle + 6
                                    mob[i].death();
                                }
                                if (!isFree) { //player knock backs
                                    if (mob[i].isDropPowerUp && player.speed < 12) {
                                        const massRootCap = Math.sqrt(Math.min(10, Math.max(0.2, mob[i].mass)));
                                        Matter.Body.setVelocity(player, {
                                            x: 0.9 * player.velocity.x + 0.6 * unit.x * massRootCap,
                                            y: 0.9 * player.velocity.y + 0.6 * unit.y * massRootCap
                                        });
                                    }
                                }
                            }
                        }

                        //deflect player with tech
                        if (isFree && tech.isPerfectBrake && !tech.isRay) { //tech: ray's line doesn't push the player, standing on it jumps higher instead, see m.jump()
                            const hit = current.touch(m.pos, 30)
                            if (hit && hit.dist > -130) { //only near the edge of the field
                                m.fieldCDcycle = m.cycle + m.fieldBlockCD
                                const launch = Vector.add(Vector.mult(hit.unit, -30), player.velocity) //launch the way the field pushes
                                Matter.Body.setVelocity(player, Vector.mult(Vector.normalise(launch), Math.max(40, player.speed)));
                            }

                            //deflect blocks
                            // for (let i = 0, len = body.length; i < len; ++i) {
                            //     if (
                            //         Vector.magnitude(Vector.sub(body[i].position, m.fieldPosition)) < m.fieldRange &&
                            //         Vector.dot({ x: Math.cos(m.fieldAngle), y: Math.sin(m.fieldAngle) }, Vector.normalise(Vector.sub(body[i].position, m.fieldPosition))) > m.fieldThreshold &&
                            //         Matter.Query.ray(map, body[i].position, m.fieldPosition).length === 0
                            //     ) {
                            //         // const unit = Vector.normalise(Vector.sub(m.fieldPosition, body[i].position))
                            //         // m.fieldCDcycle = m.cycle + m.fieldBlockCD
                            //         // if (isFree) {
                            //         // ctx.lineWidth = 2; //when blocking draw this graphic
                            //         // ctx.fillStyle = `rgba(110,150,220, ${0.2 + 0.4 * Math.random()})`
                            //         // ctx.strokeStyle = "#000";
                            //         // const len = body[i].vertices.length - 1;
                            //         // const mag = body[i].radius
                            //         // ctx.beginPath();
                            //         // ctx.moveTo(body[i].vertices[len].x + mag * (Math.random() - 0.5), body[i].vertices[len].y + mag * (Math.random() - 0.5))
                            //         // for (let j = 0; j < len; j++) {
                            //         //     ctx.lineTo(body[i].vertices[j].x + mag * (Math.random() - 0.5), body[i].vertices[j].y + mag * (Math.random() - 0.5));
                            //         // }
                            //         // ctx.lineTo(body[i].vertices[len].x + mag * (Math.random() - 0.5), body[i].vertices[len].y + mag * (Math.random() - 0.5))
                            //         // ctx.fill();
                            //         // ctx.stroke();

                            //         Matter.Body.setVelocity(body[i], { x: 20 * Math.cos(m.fieldAngle), y: 20 * Math.sin(m.fieldAngle) });
                            //         // console.log(body[i])
                            //         // }
                            //     }
                            // }

                        }
                    }
                }
                m.hold = function () {
                    const current = version()
                    const hover = current.hover(tech.meissnerCount)
                    m.fieldRange = current.range(tech.meissnerCount)
                    m.fieldArc = current.arc(tech.meissnerCount) //run calculateFieldThreshold after setting fieldArc, used for powerUp grab and mobPush with lookingAt(mob)
                    const isFloating = hover && !m.isHolding && input.field && m.down(player.velocity) > 1
                    floatWiden += 0.1 * ((isFloating ? -0.2 * Math.sin(m.lookAngle()) : 0) - floatWiden) //floating draws the field 20% wider pointed up and 20% narrower pointed down
                    m.calculateFieldThreshold();
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if (input.field) { //not hold but field button is pressed
                        //float while field is on
                        const angleReduction = 0.5 + 0.7 * (Math.PI / 2 - Math.min(Math.PI / 2, Math.abs(m.lookAngle() + Math.PI / 2)))

                        if (m.down(player.velocity) > 1) {
                            if (hover) {
                                m.addGravity(-angleReduction * hover);
                                const pushX = 0.0007 * angleReduction * player.mass
                                const vx = m.side(player.velocity)
                                if (vx > 0.5) {
                                    m.addForce(pushX, 0)
                                } else if (vx < -0.5) {
                                    m.addForce(-pushX, 0)
                                }
                                m.setVelocity(m.side(player.velocity), 0.98 * m.down(player.velocity));
                            }
                            if (tech.isFloatEnergy) {
                                m.addEnergy(12 * m.fieldRegen * level.isReducedRegen);
                                if (!(simulation.cycle % 6)) simulation.energyGenGraphic()
                            }
                        }

                        if (m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                        m.fieldPosition = { x: m.pos.x, y: m.pos.y }
                        m.fieldAngle = m.angle

                        current.draw(m.pos, m.angle, true, 1 + floatWiden) //draw field attached to player
                        m.perfectPush();

                        if (tech.isThrowBlocks && input.down) {
                            let target = { index: null, dist: Infinity };
                            for (let i = 0, len = body.length; i < len; ++i) {
                                //check if looking at
                                if (
                                    !body[i].isNotHoldable &&
                                    Vector.dot({ x: Math.cos(m.fieldAngle), y: Math.sin(m.fieldAngle) }, Vector.normalise(Vector.sub(body[i].position, m.pos))) > 0.97 &&
                                    !Matter.Query.rayAny(map, body[i].position, m.pos)
                                ) {
                                    const dist = Vector.magnitude(Vector.sub(body[i].position, m.pos))
                                    //if block is close hold it
                                    if (dist < (m.fieldRange + m.onGround * 300) || (m.eigen && body[i] === m.eigen.block)) {
                                        m.holdingTarget = body[i];
                                        m.pickUp();
                                        m.throwCharge = 4//pre charge so player can throw immediately

                                        if (tech.isReel) {
                                            const regen = Math.min(0.003 * m.holdingTarget.speed * m.holdingTarget.mass, 1) * level.isReducedRegen
                                            m.addEnergy(regen)
                                            for (let i = 0; i < 2; i++)simulation.energyGenGraphic()
                                        }
                                        break
                                    } else if ((dist < target.dist && body[i].mass > 1 && !body[i].isStatic)) {
                                        target = {
                                            who: body[i],
                                            dist: dist
                                        }
                                    }
                                }
                            }

                            //pull blocks
                            if (target.who) {
                                const massCapped = Math.min(7, target.who.mass)
                                let attract = Vector.mult(Vector.normalise(Vector.sub(m.pos, target.who.position)), 0.04 * massCapped)
                                target.who.force.x += attract.x;
                                target.who.force.y += attract.y - massCapped * simulation.g; //negate gravity
                                Matter.Body.setVelocity(target.who, Vector.mult(target.who.velocity, 0.8));

                                ctx.beginPath();
                                let vertices = target.who.vertices;
                                ctx.moveTo(vertices[0].x, vertices[0].y);
                                for (let j = 1; j < vertices.length; j++) {
                                    ctx.lineTo(vertices[j].x, vertices[j].y);
                                }
                                ctx.lineTo(vertices[0].x, vertices[0].y);
                                ctx.fillStyle = "rgb(112, 219, 255)"
                                ctx.fill();
                            }

                        }
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                        m.pickUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        if (!input.field) { //&& tech.isFieldFree
                            current.draw(m.fieldPosition, m.fieldAngle, false, 1 + floatWiden) //draw field free of player
                            m.perfectPush(true);
                        }
                    }
                    // m.drawRegenEnergy()
                    m.drawRegenEnergy("rgba(0,0,0,0.2)")
                    if (tech.isPerfectBrake) { //cap mob speed around player
                        const energy = m.energy > 1 ? 1 + 0.4 * Math.log(2.5 * m.energy - 1.5) : m.energy //diminishing returns above 100 energy, 1000 to 1100 energy adds about 10 radius
                        const range = 100 + 250 * energy
                        for (let i = 0; i < mob.length; i++) {
                            const distance = Vector.magnitude(Vector.sub(m.pos, mob[i].position))
                            if (distance < range) {
                                const cap = mob[i].isShielded ? 8 : 4
                                if (mob[i].speed > cap && Vector.dot(mob[i].velocity, Vector.sub(m.pos, mob[i].position)) > 0) { // if velocity is directed towards player
                                    Matter.Body.setVelocity(mob[i], Vector.mult(Vector.normalise(mob[i].velocity), cap)); //set velocity to cap, but keep the direction
                                }
                            }
                        }
                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, range, 0, 2 * Math.PI);
                        ctx.fillStyle = "hsla(200,50%,61%,0.08)";
                        ctx.fill();
                    }
                }
            }
        },
        {
            name: "negative mass",
            descriptionFunction() {
                return `use <strong class='energy' data-help='energy'>energy</strong> to nullify &nbsp;<strong style='letter-spacing: 7px;'>gravity</strong><br><strong>0.5x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br><strong>6</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">←↑→↑↑</em>`
            },
            keyLog: [null, null, null, null, null],
            //lift: player's upward force, in units of gravity
            //radius: size the zero-g field grows toward, also the range for negative pressure
            //mag: upward force on blocks and power ups in range, in units of gravity
            //cost: energy used per cycle, times tech.negativeMassCost
            flight: {
                normal: {
                    airSpeedLimit: 80,
                    FxAir: 0.005,
                    down: { lift: 0.5, radius: 400, mag: 0.7, cost: 0 },
                    up: { lift: 1.45, radius: 850, mag: 1.38, cost: 5 },
                    drift: { lift: 1.07, radius: 650, mag: 1.06, cost: 1 }, //slow upward drift
                },
                inertialMass: {
                    airSpeedLimit: 200,
                    FxAir: 0.01,
                    down: { lift: -0.5, radius: 500, mag: 0, cost: 0 },
                    up: { lift: 2.25, radius: 1100, mag: 1.8, cost: 5 },
                    drift: { lift: 1.07, radius: 800, mag: 1.06, cost: 1 },
                },
            },
            flightMode() {
                return tech.isFlyFaster ? this.flight.inertialMass : this.flight.normal
            },
            range() { //field size while drifting, used by negative pressure even when the field is off
                return this.flightMode().drift.radius
            },
            drawRange(x, y, radius) { //zero-G range
                ctx.beginPath();
                ctx.arc(x, y, radius, 0, 2 * Math.PI);
                ctx.fillStyle = "#f5f5ff";
                ctx.globalCompositeOperation = "difference";
                ctx.fill();
                ctx.globalCompositeOperation = "source-over";
            },
            warmUp() { //see simulation.warmShaders
                m.draw() //the range is drawn after other things in the same frame, which is a different shader than drawing it first
                this.drawRange(m.pos.x, m.pos.y, 400)
            },
            zeroG(who, range, mag) { //lift nearby objects, and move them horizontally with the same force as the player
                const range2 = range * range
                for (let i = 0, len = who.length; i < len; ++i) {
                    const dx = who[i].position.x - m.pos.x
                    const dy = who[i].position.y - m.pos.y
                    if (dx * dx + dy * dy < range2) {
                        const pull = level.pullOn(who[i])
                        const push = (input.left ? -1 : input.right ? 1 : 0) * m.FxAir * who[i].mass / 10 //toward the player's own left or right
                        who[i].force.x += push * m.standCos - pull.x * who[i].mass * simulation.g * mag
                        who[i].force.y += push * m.standSin - pull.y * who[i].mass * simulation.g * mag
                    }
                }
            },
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[3].keyLog.shift() //remove first element
                    m.fieldUpgrades[3].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowUp", "ArrowUp"]
                    const patternB = [input.key.left, input.key.up, input.key.right, input.key.up, input.key.up]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    const drain = tech.negativeMassCost ? 0.13 : 0
                    if (input.field && m.energy > drain && (arraysEqual(m.fieldUpgrades[3].keyLog, patternA) || arraysEqual(m.fieldUpgrades[3].keyLog, patternB))) {
                        m.energy -= drain
                        simulation.ephemera.push({ //pull nearby blocks toward the player and hold them up for 1 second
                            count: 60,
                            range: 1700,
                            do() {
                                this.count--
                                if (this.count < 0) simulation.removeEphemera(this)
                                for (let i = 0, len = body.length; i < len; ++i) {
                                    const sub = Vector.sub(body[i].position, m.pos);
                                    const dist = Vector.magnitude(sub);
                                    if (dist < this.range) {
                                        const push = Vector.mult(Vector.normalise(sub), 0.012 * dist / 1000 * body[i].mass)
                                        const pull = level.pullOn(body[i])
                                        body[i].force.x -= push.x + 1.1 * pull.x * body[i].mass * simulation.g
                                        body[i].force.y -= push.y + 1.1 * pull.y * body[i].mass * simulation.g
                                        Matter.Body.setVelocity(body[i], { x: body[i].velocity.x * 0.9, y: body[i].velocity.y * 0.9 });
                                    }
                                }
                            },
                        })
                        simulation.inGameConsole(`body<span class='color-symbol'>[i].</span>force <span class='color-symbol'>=</span> push &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #055;">←↑→↑↑</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldFire = true;
                m.holdingMassScale = 0.01; //can hold heavier blocks with lower cost to jumping
                m.fieldMeterColor = "#333"
                m.fieldHarmReduction = 0.5;

                m.hold = function () {
                    m.airSpeedLimit = 25 //5 * player.mass
                    m.FxAir = 0.016
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if (input.field) { //push away
                        if (m.energy > m.fieldRegen && tech.negativeMassCost > 0) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                        if (m.energy > 0 && m.fieldCDcycle < m.cycle) {
                            const field = m.fieldUpgrades[3]
                            const flight = field.flightMode()
                            const mode = input.down ? flight.down : input.up ? flight.up : flight.drift
                            //control horizontal acceleration
                            m.airSpeedLimit = flight.airSpeedLimit
                            m.FxAir = flight.FxAir
                            //control vertical acceleration
                            m.energy -= mode.cost * tech.negativeMassCost
                            m.fieldDrawRadius = m.fieldDrawRadius * 0.97 + mode.radius * 0.03
                            m.addGravity(-mode.lift)
                            field.zeroG(powerUp, m.fieldDrawRadius, mode.mag)
                            field.zeroG(body, m.fieldDrawRadius, mode.mag)
                            if (m.energy < 0) {
                                m.fieldCDcycle = m.cycle + 120;
                                m.energy = 0;
                            }
                            //add extra friction
                            Matter.Body.setVelocity(player, { x: player.velocity.x * 0.99, y: player.velocity.y * 0.98 });
                            if (!simulation.isTimeSkipping) field.drawRange(m.pos.x, m.pos.y, m.fieldDrawRadius)
                        } else {
                            m.fieldDrawRadius = 0 //out of energy
                        }
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                        m.pickUp();
                        m.fieldDrawRadius = 0
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        m.fieldDrawRadius = 0
                    }
                    m.drawRegenEnergy("rgba(0,0,0,0.2)")
                }
            }
        },
        {
            name: "molecular assembler",
            modeName(tag = "strong") { //0 spores, 1 missiles, 2 ice IX, 3 drones, 4 needles, 5 random (molecular machine)
                const open = [`<${tag} class='spore' data-help='spore' style='letter-spacing: 2px;'>spores`, `<${tag}>missiles`, `<${tag} class='color-s' data-help='slow'>ice IX`, `<${tag}>drones`, `<${tag}>needles`, `<${tag}>random bullets`]
                return `${open[simulation.molecularMode]}</${tag}>`
            },
            modeText() {
                return this.modeName()
            },
            nextMode() {
                if (tech.isMolecularMachine) return //molecular machine locks the random mode
                simulation.molecularMode = (simulation.molecularMode + 1) % 5
            },
            descriptionFunction() {
                return `use <strong class='energy' data-help='energy'>energy</strong> to <strong>deflect</strong> mobs<br>excess <strong class='energy' data-help='energy'>energy</strong> used to <strong class='color-print'>print</strong> ${this.modeName()}<br><strong>12</strong> <strong class='energy' data-help='energy'>energy</strong> per second <em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">↓→↓←↑↑↓</em>`
            },
            endoThermic(drain) {
                if (tech.isEndothermic) {
                    const len = 10 * drain
                    if (Math.random() < len) {
                        for (let i = 0; i < len; i++) {
                            b.iceIX(1)
                        }
                    }
                }
            },
            costScale: 1, //molecular machine prints at 0.5x cost
            spend(drain) { //use energy to print, returns false if there isn't enough energy
                drain *= this.costScale
                if (m.energy > drain) {
                    m.energy -= drain
                    this.endoThermic(drain)
                    return true
                }
                return false
            },
            print() { //spend excess energy on the current molecular mode
                if (simulation.molecularMode === 5) { //molecular machine, a random bullet type at half cost
                    this.costScale = 0.5
                    this.printMode(this.randomMode())
                    this.costScale = 1
                } else {
                    this.printMode(simulation.molecularMode)
                }
            },
            printCost(mode, needles = mode === 4 ? b.followingNeedleSlot() : null) { //energy for one print of a mode, before costScale
                switch (mode) {
                    case 0: return tech.isSporeFlea || tech.isSporeWorm ? 0.2 : 0.3 //a flea or worm, or 3 spores
                    case 1: return 0.33 //missiles
                    case 2: return 0.04 //ice IX
                    case 3: return tech.isDroneRadioactive ? 0.9 : 0.5 * tech.droneEnergyReduction //drones
                    case 4: return needles.count < 36 ? 0.06 * (1 + Math.pow(2, 2.2 * Math.floor(needles.slot / 9))) : Infinity //needles, each row of 9 hovering needles costs more
                }
            },
            randomMode() { //molecular machine, cheaper bullets are printed more often so each type gets about the same energy
                const weights = [0, 1, 2, 3, 4].map(mode => 1 / this.printCost(mode))
                let pick = Math.random() * weights.reduce((sum, weight) => sum + weight, 0)
                let fallback = 0
                for (let mode = 0; mode < 5; mode++) {
                    if (weights[mode] > 0) fallback = mode
                    pick -= weights[mode]
                    if (pick < 0) return mode
                }
                return fallback
            },
            printMode(mode) {
                const r = 30 * player.scale
                const aim = { x: Math.cos(m.angle), y: Math.sin(m.angle) }
                switch (mode) {
                    case 0: //spores
                        if (tech.isSporeFlea) {
                            if (this.spend(this.printCost(0))) {
                                const speed = m.crouch ? 20 + 8 * Math.random() : 10 + 3 * Math.random()
                                b.flea(Vector.add(m.pos, Vector.mult(aim, 35 * player.scale)), Vector.mult(aim, speed))
                            }
                        } else if (tech.isSporeWorm) {
                            if (this.spend(this.printCost(0))) {
                                b.worm(Vector.add(m.pos, Vector.mult(aim, 35 * player.scale)))
                                Matter.Body.setVelocity(bullet[bullet.length - 1], Vector.mult(aim, 2 + Math.random()));
                            }
                        } else {
                            for (let i = 0; i < 3; i++) {
                                if (m.energy <= 0.3 * this.costScale || !this.spend(this.printCost(0) / 3)) break
                                const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random())
                                b.spore(Vector.add(m.pos, Vector.mult(unit, 25)), Vector.mult(unit, 10))
                            }
                        }
                        break
                    case 1: //missiles
                        if (this.spend(this.printCost(1))) {
                            if (tech.isMissileSide) {
                                const side = Vector.perp(aim)
                                b.missile(Vector.add(m.pos, Vector.mult(side, r)), m.angle + Math.PI / 2, 15)
                                b.missile(Vector.sub(m.pos, Vector.mult(side, r)), m.angle - Math.PI / 2, 15)
                            } else {
                                const push = Vector.mult(Vector.perp(aim), 0.08)
                                b.missile(Vector.add(m.pos, Vector.mult(aim, r)), m.angle, -15)
                                bullet[bullet.length - 1].force.x += push.x * (Math.random() - 0.5)
                                bullet[bullet.length - 1].force.y += 0.005 + push.y * (Math.random() - 0.5)
                            }
                        }
                        break
                    case 2: //ice IX
                        if (this.spend(this.printCost(2))) b.iceIX(1)
                        break
                    case 3: //drones
                        if (this.spend(this.printCost(3))) {
                            if (tech.isDroneRadioactive) {
                                b.droneRadioactive({
                                    x: m.pos.x + r * aim.x + 10 * (Math.random() - 0.5),
                                    y: m.pos.y + r * aim.y + 10 * (Math.random() - 0.5)
                                }, 25)
                            } else {
                                b.drone()
                            }
                        }
                        break
                    case 4: { //needles, 36 at most, spend() fails on their Infinity cost when full
                        const needles = b.followingNeedleSlot()
                        if (this.spend(this.printCost(4, needles))) b.followingNeedle(undefined, needles.slot)
                        break
                    }
                }
            },
            keyLog: [null, null, null, null, null, null, null],
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[4].keyLog.shift() //remove first element
                    m.fieldUpgrades[4].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowDown", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "ArrowUp", "ArrowDown"]
                    const patternB = [input.key.down, input.key.right, input.key.down, input.key.left, input.key.up, input.key.up, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[4].keyLog, patternA) || arraysEqual(m.fieldUpgrades[4].keyLog, patternB)) {
                        m.fieldUpgrades[4].nextMode()
                        simulation.inGameConsole(`simulation<span class='color-symbol'>.</span>molecularMode <span class='color-symbol'>=</span> ${simulation.molecularMode} // ${m.fieldUpgrades[4].modeName("em")} &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">↓→↓←↑↑↓</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldMeterColor = "#ff0"
                m.hold = function () {
                    if (m.energy > m.maxEnergy - 0.02 && m.fieldCDcycle < m.cycle && !input.field && (m.cycle % 2)) m.fieldUpgrades[4].print()
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        if (tech.isPrinter && input.field) m.growPrintedBlock()
                        m.throwBlock();
                    } else if ((input.field && m.fieldCDcycle < m.cycle)) { //not hold but field button is pressed
                        if (m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                        if (tech.isPrinter && input.down) {
                            m.printBlock();
                        } else if (m.energy > m.minEnergyToDeflect) {
                            m.drawField();
                            m.pushMobsFacing();
                        }
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                        m.pickUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                    }
                    m.drawRegenEnergy()
                }
            }
        },
        {
            name: "plasma torch",
            descriptionFunction() {
                const isBall = tech.isPlasmaBall && m.plasmaBall
                const energy = `<strong class='energy' data-help='energy'>energy</strong>`
                const drain = isBall ? m.plasmaBall.drain * (tech.isCapacitor ? 2 : 1) : b.extruder.drain //per cycle while streaming or charging
                const cost = Number((6000 * drain).toFixed(1)) //fieldOn() also cancels the 10 energy per second regen, so it counts toward the cost
                return `use <strong>${cost}</strong> ${energy} per second to <strong>stream</strong> <strong class='color-plasma' data-help='plasma'>plasma</strong><br><strong>${m.fieldUpgrades[5].isHighPower ? 4 : 2.2}x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>${m.fieldUpgrades[5].isHighPower ? 3 : 10}</strong> ${energy} per second<em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">←↓→→↓</em>`
            },
            keyLog: [null, null, null, null, null],
            isHighPower: false, //secret combo: 4x damage instead of 2.2x, but 3 energy per second regen instead of 10, see m.setFieldRegen()
            fieldOn(isDraining = true) { //used by every plasma mode while the field button is held, isDraining false lets energy regenerate while the stream is out of energy
                if (tech.isPlasmaBoost && powerUps.boost.endCycle < simulation.cycle + 60) powerUps.boost.endCycle = simulation.cycle + 60
                if (isDraining && m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                m.grabPowerUp();
                m.lookForBlock();
            },
            set() {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[5].keyLog.shift() //remove first element
                    m.fieldUpgrades[5].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowDown"]
                    const patternB = [input.key.left, input.key.down, input.key.right, input.key.right, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[5].keyLog, patternA) || arraysEqual(m.fieldUpgrades[5].keyLog, patternB)) {
                        m.fieldUpgrades[5].isHighPower = !m.fieldUpgrades[5].isHighPower //trade energy regen for damage
                        m.fieldDamage = m.fieldUpgrades[5].isHighPower ? 4 : 2.2
                        m.setFieldRegen()
                        const isOn = m.fieldUpgrades[5].isHighPower
                        simulation.inGameConsole(`m<span class='color-symbol'>.</span>fieldUpgrades<span class='color-symbol'>[5].</span>isHighPower <span class='color-symbol'>=</span> ${isOn} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">←↓→→↓</em>
                            <br><span class='color-var'>m</span>.<span class='color-d'>fieldDamage</span> <span class='color-symbol'>=</span> ${m.fieldDamage} <em>//${isOn ? "more damage" : "back to normal damage"}</em>
                            <br><span class='color-var'>m</span>.<span class='energy'>fieldRegen</span> <span class='color-symbol'>=</span> ${Number((6000 * m.fieldRegen).toFixed(1))} <em>//energy per second${isOn ? ", traded away for damage" : ", back to normal regen"}</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                b.extruder.clear()
                m.fieldDamage = m.fieldUpgrades[5].isHighPower ? 4 : 2.2 //secret combo
                if (m.plasmaBall) {
                    Matter.Composite.remove(engine.world, m.plasmaBall);
                    m.plasmaBall = null
                }
                if (tech.isPlasmaBall) {
                    m.plasmaBall = Bodies.circle(m.pos.x + 10 * Math.cos(m.angle), m.pos.y + 10 * Math.sin(m.angle), 1, {
                        isSensor: true,
                        collisionFilter: { category: cat.bullet, mask: 0 },
                        frictionAir: 0,
                        alpha: 0.7,
                        isAttached: false,
                        isOn: false,
                        drain: 0.00144, //energy each cycle while charging
                        flyDrain: 0.375, //a fired ball keeps draining this share of drain each cycle while it's out
                        electronvoltDelay: 180, //electronvolt tech: each mob the ball damages sends 100 energy back at most this often, the stream's is every 60
                        releaseSpeed: 0, //cyclotron tech: a slowed ball speeds back up to this
                        radiusLimit: 10,
                        damage: 0.3864, //each cycle to mobs touching the ball, and its explosion does this each cycle
                        arcDamage: 13.56, //each electric arc does this times damage
                        solitonCycles: 120, //soliton tech: the ball's pulse does this many cycles of its damage, 2 seconds of touching it, so it scales with damage, plasma ring and cyclotron multiply it like the rest
                        growRate: 16, //how fast the ball grows while charging, slower as it gets bigger, capacitor bank tech is 3x
                        pressedGrowth: 1.7, //growth slows by this times pressed, down to 0.5x, so charging over the floor grows about 0.7x as fast
                        squeezeFree: 0.1, //squeezed less than this, the ball grows like normal, more and it shrinks, about 0.1 when a big ball is in a corner
                        squeezeStop: 0.16, //squeezed this much or more, the ball stops growing, its growth fades out from squeezeFree to here
                        squeezeShrink: 0.15, //how fast a squeezed ball shrinks each cycle, times how far squeezed is past squeezeFree, held or fired
                        effectRadius: 10,
                        ring: Array.from({ length: 24 }, (_, i) => ({ x: Math.cos(2 * Math.PI * i / 24), y: Math.sin(2 * Math.PI * i / 24), ux: Math.cos(2 * Math.PI * i / 24), uy: Math.sin(2 * Math.PI * i / 24), vx: 0, vy: 0, fx: 0, fy: 0, mx: 0, my: 0, wx: 0, wy: 0 })), //the ball is a soft body, a ring of points around its center, x, y is from the center, ux, uy is the way to its spot when round, mx, my is the push from mobs this cycle, wx, wy is where it was in the world last cycle
                        ringRadius: 1, //the ball's size the ring was last scaled to
                        near: [], //map bodies close enough for the ring to touch, found each cycle
                        stiffness: 0.03, //how hard each point springs back to its spot when round
                        smoothness: 0.08, //how hard each point is pulled to move like its two neighbors, so dents and bulges are wide curves instead of zigzags and spikes
                        swallow: 0.5, //the ring passes through map that's inside its loop, where the map would push a point out more than this share away from the center
                        maxStretch: 0.8, //a point can't get farther than this times the ball's size from its spot, so it lets go of a corner it's caught on instead of dragging out a long strand
                        pressure: 0.5, //how hard the ball pushes out to keep its area when it's squished
                        damping: 0.95, //share of a point's speed it keeps each cycle
                        ripple: 0.02, //small random kicks keep the ring rippling, each is up to this times the ball's size
                        rippleKicks: 3, //points kicked each cycle
                        mobReach: 0.3, //the ring reaches toward mobs this close to it, times the ball's size
                        mobPull: 0.012, //how hard the ring reaches toward a close mob, times the ball's size, strongest at the mob's edge
                        mobPush: 0.1, //how hard a mob pushes the ring out of itself, times how far in it is, soft so mobs can poke through
                        mobCrowd: 2, //this many mobs on the ring push and pull it at full strength, past that each one is weaker so the total only grows like the square root of the count, so a crowd dents it without wrecking its shape, and slows a fired ball less
                        mobCouple: 0.01, //share of the push and pull between the ring and mobs that moves a fired ball, so it slows and swerves around them
                        mobForce: { x: 0, y: 0 }, //the push and pull between the ring and mobs this cycle
                        ringDamage: 2, //plasma ring tech: all its damage is this times the ball's, touching the ring, arcs, soliton, and explosion, its description says 2x
                        ringWidth: 0.3, //plasma ring tech: how thick the ring is, times the ball's size
                        ringOval: 0.35, //plasma ring tech: how stretched the oval is, its long side is about 1 + this times the ball's size and its short side 1 / that, so it keeps its area
                        ringSpinRate: 0.006, //plasma ring tech: how fast the oval turns each cycle on average, about once every 17 seconds, it speeds up and slows down
                        ringRipple: 0.016, //plasma ring tech: ripple for the ring, its kicks are lumps instead of single points
                        ringRippleSpread: 3, //plasma ring tech: points on each side of a kicked point that get kicked too, less and less further out
                        ringMobSpread: 2, //plasma ring tech: a mob's push and pull on a point is shared with this many points on each side, less and less further out, so the ring bends in wide curves instead of kinks
                        ringSpin: 0, //plasma ring tech: which way the oval points
                        squash: 0, //how far the most squished point is pushed in toward the center by the map, 0 to 1
                        pressed: 0, //how far the map pushes the ring in on average over all its points, 0 to 1, a light touch is near 0
                        squeezed: 0, //share of the ring touching the map from opposite sides, 0 against one surface, high in a space smaller than the ball
                        fill: 1, //share of its area the ring has right now
                        push: { x: 0, y: 0 }, //which way the map pushes the ball, longer the more squished it is
                        pushPower: 3.25, //an attached ball squished against the map pushes the player away from it, up to about this times gravity
                        squashDrag: 0.1, //a fired ball squishing into the map slows down by this share of its speed each cycle, times squash
                        popSquash: 0.55, //a fired ball pops when it's squished this much while it's moving into the map, so it can still slide along the floor
                        bounceSquash: 0.35, //plasma ring tech: a fired ring bounces back once it's squished this much while it's moving into the map
                        bounciness: 0.9, //plasma ring tech: share of its speed into the map a ring keeps when it bounces
                        setPositionToNose() {
                            const r = 27 * player.scale
                            const unit = { x: Math.cos(m.angle), y: Math.sin(m.angle) }
                            Matter.Body.setPosition(this, Vector.add(m.pos, Vector.mult(unit, r + 2 * this.circleRadius)));
                        },
                        fitToMap() { //pull the ball back toward the player until its center is out of the map, so aiming it into the floor squishes it instead
                            const dx = this.position.x - m.pos.x
                            const dy = this.position.y - m.pos.y
                            const d = Math.sqrt(dx * dx + dy * dy)
                            if (d === 0) return
                            let best = 1 //how far along from the player to the center it hits the map
                            for (const who of map) {
                                if (Math.max(m.pos.x, this.position.x) < who.bounds.min.x || Math.min(m.pos.x, this.position.x) > who.bounds.max.x || Math.max(m.pos.y, this.position.y) < who.bounds.min.y || Math.min(m.pos.y, this.position.y) > who.bounds.max.y) continue
                                const v = who.vertices
                                for (let i = 0, len = v.length; i < len; i++) {
                                    const a = v[i]
                                    const b = v[(i + 1) % len]
                                    const ex = b.x - a.x
                                    const ey = b.y - a.y
                                    const den = ey * dx - ex * dy
                                    if (den === 0) continue
                                    const t = (ex * (m.pos.y - a.y) - ey * (m.pos.x - a.x)) / den //along the line from the player
                                    const s = (dx * (m.pos.y - a.y) - dy * (m.pos.x - a.x)) / den //along the edge
                                    if (t > 0 && t < best && s >= 0 && s <= 1) best = t
                                }
                            }
                            if (best < 1) Matter.Body.setPosition(this, { x: m.pos.x + dx / d * Math.max(0, best * d - 2), y: m.pos.y + dy / d * Math.max(0, best * d - 2) })
                        },
                        resetRing(radius) { //a round ring at rest
                            for (let i = 0, n = this.ring.length; i < n; i++) {
                                const p = this.ring[i]
                                p.x = radius * Math.cos(2 * Math.PI * i / n)
                                p.y = radius * Math.sin(2 * Math.PI * i / n)
                                p.vx = p.vy = 0
                                p.wx = this.position.x + p.x
                                p.wy = this.position.y + p.y
                            }
                            this.ringRadius = radius
                        },
                        pushOut(p, cx, cy) { //move a ring point that's in the map back out to its surface, and stop it moving into it
                            for (const who of this.near) {
                                for (let j = who.parts.length === 1 ? 0 : 1; j < who.parts.length; j++) {
                                    const part = who.parts[j]
                                    const x = cx + p.x
                                    const y = cy + p.y
                                    if (!Matter.Bounds.contains(part.bounds, { x, y }) || !Matter.Vertices.contains(part.vertices, { x, y })) continue
                                    //the edge it crossed since last cycle, or if it didn't cross one, like when it was already in, the closest edge
                                    const v = part.vertices
                                    const mx = x - p.wx
                                    const my = y - p.wy
                                    let best = Infinity
                                    let to = null
                                    let edge = 0
                                    if (mx * mx + my * my < this.effectRadius * this.effectRadius) {
                                        for (let i = 0, len = v.length; i < len; i++) {
                                            const a = v[i]
                                            const b = v[(i + 1) % len]
                                            const ex = b.x - a.x
                                            const ey = b.y - a.y
                                            const den = ey * mx - ex * my
                                            if (den === 0) continue
                                            const t = (ex * (p.wy - a.y) - ey * (p.wx - a.x)) / den
                                            const s = (mx * (p.wy - a.y) - my * (p.wx - a.x)) / den
                                            if (t >= 0 && t <= 1 && s >= 0 && s <= 1 && t < best) {
                                                best = t
                                                to = { x: p.wx + t * mx, y: p.wy + t * my }
                                                edge = i
                                            }
                                        }
                                    }
                                    if (!to) {
                                        for (let i = 0, len = v.length; i < len; i++) {
                                            const a = v[i]
                                            const b = v[(i + 1) % len]
                                            const ex = b.x - a.x
                                            const ey = b.y - a.y
                                            const len2 = ex * ex + ey * ey || 1
                                            const s = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / len2))
                                            const d2 = (a.x + s * ex - x) * (a.x + s * ex - x) + (a.y + s * ey - y) * (a.y + s * ey - y)
                                            if (d2 < best) {
                                                best = d2
                                                to = { x: a.x + s * ex, y: a.y + s * ey }
                                                edge = i
                                            }
                                        }
                                    }
                                    if (!to) continue
                                    const a = v[edge]
                                    const b = v[(edge + 1) % v.length]
                                    const len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) || 1
                                    let nx = (b.y - a.y) / len
                                    let ny = (a.x - b.x) / len
                                    if (nx * (to.x - part.position.x) + ny * (to.y - part.position.y) < 0) { //point out of the part
                                        nx = -nx
                                        ny = -ny
                                    }
                                    if (nx * p.ax + ny * p.ay > this.swallow * Math.sqrt(p.ax * p.ax + p.ay * p.ay)) continue //the map pushes this point out away from the center, so it's inside the loop, let the point pass through it instead of wrapping around it and getting caught
                                    p.x = to.x + nx - cx
                                    p.y = to.y + ny - cy
                                    p.isOnMap = true
                                    p.nx = nx //which way the map pushes it
                                    p.ny = ny
                                    const into = p.vx * nx + p.vy * ny
                                    if (into < 0) {
                                        p.vx -= into * nx
                                        p.vy -= into * ny
                                    }
                                    p.vx *= 0.8 //friction
                                    p.vy *= 0.8
                                }
                            }
                        },
                        soften() { //move the ring like a soft body, springs to its round spots plus air pressure, keep it out of the map, and find how squashed it is
                            const R = this.effectRadius
                            const ring = this.ring
                            const n = ring.length
                            const cx = this.position.x
                            const cy = this.position.y
                            if (this.ringRadius !== R) { //the ball grew or shrank, so scale the ring with it, then only the map squishes it
                                const k = R / this.ringRadius
                                for (const p of ring) {
                                    p.x *= k
                                    p.y *= k
                                }
                                this.ringRadius = R
                            }
                            const reach = 1.6 * R + this.speed
                            this.near.length = 0
                            for (const who of map) {
                                if (who.bounds.max.x > cx - reach && who.bounds.min.x < cx + reach && who.bounds.max.y > cy - reach && who.bounds.min.y < cy + reach) this.near.push(who)
                            }
                            if (tech.isPlasmaRing) { //plasma ring tech: each point springs to its spot on a slowly turning oval that breathes a little
                                this.ringSpin += this.ringSpinRate * (1 + 0.6 * Math.sin(0.0107 * simulation.cycle) + 0.35 * Math.sin(0.0283 * simulation.cycle + 1.3)) //two waves that never line up, so it speeds up and slows down without a pattern, never backwards
                                const stretch = 1 + this.ringOval * (0.85 + 0.15 * Math.sin(0.013 * simulation.cycle))
                                const major = R * stretch
                                const minor = R / stretch
                                const cos = Math.cos(this.ringSpin)
                                const sin = Math.sin(this.ringSpin)
                                for (const p of ring) {
                                    p.ax = major * p.ux * cos - minor * p.uy * sin
                                    p.ay = major * p.ux * sin + minor * p.uy * cos
                                }
                            } else {
                                for (const p of ring) { //springs pull each point to its spot when round
                                    p.ax = R * p.ux
                                    p.ay = R * p.uy
                                }
                            }
                            this.feelMobs(ring, cx, cy, R)
                            this.fill = this.springs(ring, R)
                            let squash = 0
                            let pressed = 0
                            let px = 0
                            let py = 0
                            let touching = 0 //points on the map
                            let tx = 0 //which way the map pushes them, added up
                            let ty = 0
                            for (const p of ring) {
                                p.isOnMap = false
                                if (this.near.length) this.pushOut(p, cx, cy)
                                const sx = p.x - p.ax
                                const sy = p.y - p.ay
                                const stretch2 = sx * sx + sy * sy
                                if (stretch2 > this.maxStretch * this.maxStretch * R * R) { //caught on a corner too far from its spot, let go
                                    const k = this.maxStretch * R / Math.sqrt(stretch2)
                                    p.x = p.ax + k * sx
                                    p.y = p.ay + k * sy
                                }
                                p.wx = cx + p.x
                                p.wy = cy + p.y
                                const spot2 = p.ax * p.ax + p.ay * p.ay || 1
                                const crush = p.isOnMap ? Math.max(0, 1 - (p.x * p.ax + p.y * p.ay) / spot2) : 0 //pushed in from its spot toward the center by the map, mobs dent it too but don't pop it or push the player
                                if (p.isOnMap) { //touching the map, count which way it's pushed, however hard
                                    touching++
                                    tx += p.nx
                                    ty += p.ny
                                }
                                if (crush > 0) {
                                    if (crush > squash) squash = crush
                                    pressed += crush
                                    px += crush * p.nx //out of the surface it's on, so pushes from one surface never cancel out, but pushes from opposite sides do
                                    py += crush * p.ny
                                }
                            }
                            this.squash = squash
                            this.pressed = pressed / n
                            this.push.x = px / n
                            this.push.y = py / n
                            this.squeezed = (touching - Math.sqrt(tx * tx + ty * ty)) / n //share of the ring touching the map from opposite sides, 0 on one flat surface, about 0.3 times the share touching in a corner, and the whole share touching in a corridor
                        },
                        feelMobs(ring, cx, cy, R) { //mobs push the ring out of themselves where they touch it, and pull on it a little where they're close, so it wraps around them
                            let fx = 0
                            let fy = 0
                            let felt = 0 //mobs touching or near the ring
                            const band = this.mobReach * R
                            for (const who of mob) {
                                if (!who.alive || (who.isBadTarget && !who.isMobBullet) || who.isInvulnerable) continue
                                const mx = who.position.x - cx //from the ball's center, like the ring
                                const my = who.position.y - cy
                                const reach = who.radius + band
                                const edge = 1.5 * R + reach
                                if (mx * mx + my * my > edge * edge) continue
                                let isFelt = false
                                for (const p of ring) {
                                    const dx = p.x - mx
                                    const dy = p.y - my
                                    const d2 = dx * dx + dy * dy
                                    if (d2 > reach * reach) continue
                                    const d = Math.sqrt(d2) || 1
                                    const f = d < who.radius ? this.mobPush * (who.radius - d) : -this.mobPull * R * (1 - (d - who.radius) / band) //out of the mob, or toward it
                                    p.mx += f * dx / d
                                    p.my += f * dy / d
                                    isFelt = true
                                    fx += f * dx / d
                                    fy += f * dy / d
                                }
                                if (isFelt) felt++
                            }
                            const crowd = felt > this.mobCrowd ? Math.sqrt(this.mobCrowd / felt) : 1 //a crowd shares the push, see mobCrowd
                            this.mobForce.x = crowd * fx
                            this.mobForce.y = crowd * fy
                            if (!felt) return
                            const n = ring.length
                            const spread = tech.isPlasmaRing ? this.ringMobSpread : 0
                            const share = j => 0.5 + 0.5 * Math.cos(Math.PI * j / (spread + 1))
                            let total = 0
                            for (let j = -spread; j <= spread; j++) total += share(j)
                            for (let i = 0; i < n; i++) { //share each point's push with its neighbors, the shares add up to 1, so the total push is the same
                                const p = ring[i]
                                if (!p.mx && !p.my) continue
                                for (let j = -spread; j <= spread; j++) {
                                    const q = ring[(i + j + n) % n]
                                    const k = crowd * share(j) / total
                                    q.vx += k * p.mx
                                    q.vy += k * p.my
                                }
                                p.mx = 0
                                p.my = 0
                            }
                        },
                        springs(ring, size) { //move a ring of points one cycle like a soft body, a spring to each point's spot (ax, ay), air pressure, and small random ripples, returns the share of its spots' area it has
                            const n = ring.length
                            let area = 0
                            let area0 = 0
                            for (let i = 0; i < n; i++) {
                                const p = ring[i]
                                const q = ring[(i + 1) % n]
                                area += p.x * q.y - q.x * p.y
                                area0 += p.ax * q.ay - q.ax * p.ay
                            }
                            const fill = area0 > 0 ? area / area0 : 1
                            const pressure = this.pressure * (1 - fill)
                            for (let i = 0; i < n; i++) {
                                const p = ring[i]
                                const prev = ring[(i - 1 + n) % n]
                                const next = ring[(i + 1) % n]
                                const smoothX = 0.5 * (prev.x - prev.ax + next.x - next.ax) - (p.x - p.ax) //how much further its neighbors are from their spots than it is, so it bends with them but a round ring has none
                                const smoothY = 0.5 * (prev.y - prev.ay + next.y - next.ay) - (p.y - p.ay)
                                p.fx = this.stiffness * (p.ax - p.x) + this.smoothness * smoothX + 0.5 * pressure * (next.y - prev.y) //a spring to its spot, a pull to bend with its neighbors, and pressure out from the ring, as long as the stretch of ring around this point
                                p.fy = this.stiffness * (p.ay - p.y) + this.smoothness * smoothY + 0.5 * pressure * (prev.x - next.x)
                            }
                            const spread = tech.isPlasmaRing ? this.ringRippleSpread : 0 //plasma ring tech: lumpy ripples
                            const ripple = tech.isPlasmaRing ? this.ringRipple : this.ripple
                            for (let k = 0; k < this.rippleKicks; k++) {
                                const at = Math.floor(Math.random() * n)
                                const kick = 2 * ripple * size * (Math.random() - 0.5)
                                for (let j = -spread; j <= spread; j++) { //the kicked point, and its neighbors less and less
                                    const p = ring[(at + j + n) % n]
                                    const share = 0.5 + 0.5 * Math.cos(Math.PI * j / (spread + 1))
                                    p.fx += share * kick * p.ux
                                    p.fy += share * kick * p.uy
                                }
                            }
                            for (const p of ring) {
                                p.vx = (p.vx + p.fx) * this.damping
                                p.vy = (p.vy + p.fy) * this.damping
                                p.x += p.vx
                                p.y += p.vy
                            }
                            return fill
                        },
                        loopPath(points) { //a smooth closed loop through the points
                            const n = points.length
                            ctx.beginPath();
                            ctx.moveTo((points[n - 1].x + points[0].x) / 2, (points[n - 1].y + points[0].y) / 2)
                            for (let i = 0; i < n; i++) {
                                const next = points[(i + 1) % n]
                                ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + next.x) / 2, (points[i].y + next.y) / 2)
                            }
                            ctx.closePath()
                        },
                        drawRing(points, width, alpha) { //plasma ring tech: a glowing loop, a wide faint stroke under a pink one and a wide bright core, it leaves the loop as the path for cyclotron's stroke
                            this.loopPath(points)
                            const flicker = 0.85 + 0.3 * Math.random()
                            alpha += 0.15 * Math.random()
                            const isHighPower = m.fieldUpgrades[5].isHighPower //plasma torch's secret combo: lavender
                            ctx.lineJoin = "round"
                            ctx.strokeStyle = isHighPower ? `rgba(150,120,255,${0.25 * alpha})` : `rgba(255,75,255,${0.25 * alpha})`
                            ctx.lineWidth = 2.2 * width * flicker
                            ctx.stroke();
                            ctx.strokeStyle = isHighPower ? `rgba(190,170,255,${0.7 * alpha})` : `rgba(255,150,255,${0.7 * alpha})`
                            ctx.lineWidth = 1.25 * width * flicker
                            ctx.stroke();
                            ctx.strokeStyle = isHighPower ? `rgba(245,242,255,${alpha})` : `rgba(255,245,255,${alpha})`
                            ctx.lineWidth = 0.7 * width * flicker
                            ctx.stroke();
                        },
                        isOnRing(points, who, halfWidth) { //plasma ring tech: a mob touching the ring's band, its body counts
                            const x = who.position.x
                            const y = who.position.y
                            const reach = halfWidth + who.radius
                            for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                                const a = points[i]
                                const ex = points[j].x - a.x
                                const ey = points[j].y - a.y
                                const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)))
                                const dx = a.x + t * ex - x
                                const dy = a.y + t * ey - y
                                if (dx * dx + dy * dy < reach * reach) return true
                            }
                            return false
                        },
                        drawBlob(points, x, y, alpha) { //the glowing ball in the shape of its ring, used by the ball and its explosion
                            //a radial gradient stretched into an ellipse fitted to the ring, so the glow follows the squished shape in one fill
                            const n = points.length
                            let cx = 0
                            let cy = 0
                            for (const p of points) {
                                cx += p.x
                                cy += p.y
                            }
                            cx /= n
                            cy /= n
                            let xx = 0
                            let yy = 0
                            let xy = 0
                            for (const p of points) {
                                xx += (p.x - cx) * (p.x - cx)
                                yy += (p.y - cy) * (p.y - cy)
                                xy += (p.x - cx) * (p.y - cy)
                            }
                            const mid = (xx + yy) / (2 * n)
                            const spread = Math.sqrt((xx - yy) * (xx - yy) / (4 * n * n) + xy * xy / (n * n))
                            const flicker = 0.99 + 0.02 * Math.random()
                            const major = Math.max(1, flicker * Math.sqrt(2 * (mid + spread))) //points spread evenly around a circle have half its radius squared as their variance
                            const minor = Math.max(1, flicker * Math.sqrt(2 * Math.max(0, mid - spread)))

                            this.loopPath(points)
                            alpha += 0.15 * Math.random()
                            const stop = 0.75 + 0.1 * Math.random()
                            const isHighPower = m.fieldUpgrades[5].isHighPower //plasma torch's secret combo: lavender
                            const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
                            gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
                            gradient.addColorStop(stop, isHighPower ? `rgba(245,242,255,${alpha})` : `rgba(255,245,255,${alpha})`);
                            gradient.addColorStop(stop + 0.1, isHighPower ? `rgba(215,200,255,${alpha})` : `rgba(255,200,255,${alpha})`);
                            gradient.addColorStop(1, isHighPower ? `rgba(150,120,255,${alpha})` : `rgba(255,75,255,${alpha})`); //past the ellipse it stays this color
                            ctx.fillStyle = gradient
                            ctx.save()
                            ctx.translate(cx, cy)
                            ctx.rotate(0.5 * Math.atan2(2 * xy, xx - yy))
                            ctx.scale(major, minor)
                            ctx.fill(); //the path was built before the transform, so only the gradient stretches
                            ctx.restore()
                            ctx.strokeStyle = isHighPower ? `rgba(130,95,255,${alpha})` : `rgba(255,0,230,${alpha})` //a bright edge, and it leaves the outline as the path for cyclotron's stroke
                            ctx.lineWidth = 2
                            ctx.stroke();
                        },
                        fire() {
                            const drain = 0.06
                            if (m.energy > drain) m.energy -= drain
                            this.isAttached = false;
                            const speed = 5 + Math.min(15, 80 / this.mass) //scale speed with mass
                            Matter.Body.setVelocity(this, {
                                x: player.velocity.x * 0.4 + speed * Math.cos(m.angle),
                                y: speed * Math.sin(m.angle)
                            });
                            this.releaseSpeed = Vector.magnitude(this.velocity)
                            m.plasmaBall.setPositionToNose()
                            this.fitToMap()
                        },
                        scale(scale) {
                            if (this.circleRadius > this.radiusLimit) Matter.Body.scale(m.plasmaBall, scale, scale); //shrink fast
                        },
                        isSolitonInReach() { //soliton tech: hold the ring until a mob is close enough for it to reach, returns that mob or null
                            const end = 1.4 * this.effectRadius + 40
                            const band = this.ringWidth * this.effectRadius
                            const points = tech.isPlasmaRing ? this.ring.map(p => ({ x: this.position.x + p.x, y: this.position.y + p.y })) : null
                            for (const who of mob) {
                                if (!who.alive || (who.isBadTarget && !who.isMobBullet) || who.isInvulnerable) continue
                                const d = Vector.magnitude(Vector.sub(this.position, who.position))
                                if (tech.isPlasmaRing) { //plasma ring tech: close to the loop, the wave doesn't reach the middle
                                    if (d < 1.6 * this.effectRadius + band + who.radius && this.isOnRing(points, who, band / 2 + 40)) return who
                                } else if (d < end + who.radius) {
                                    return who
                                }
                            }
                            return null
                        },
                        solitonWaveSpeed: 0.4, //soliton tech with plasma ring tech: ring points the wave moves each cycle, so it goes around the 24 in about a second
                        solitonWaveLength: 4, //soliton tech with plasma ring tech: ring points the wave stretches back from its front
                        solitonWave(dmg, who) { //soliton tech with plasma ring tech: a black wave runs once around the loop counterclockwise, starting next to who, bonus damage to each mob it passes
                            const ball = this
                            const n = this.ring.length
                            let start = 0
                            let best = Infinity
                            for (let i = 0; i < n; i++) {
                                const p = this.ring[i]
                                const dx = this.position.x + p.x - who.position.x
                                const dy = this.position.y + p.y - who.position.y
                                if (dx * dx + dy * dy < best) {
                                    best = dx * dx + dy * dy
                                    start = i
                                }
                            }
                            const hits = []
                            const wave = [] //points along the wave, front first
                            simulation.ephemera.push({
                                isProjectile: true, //b.clearProjectiles() discards it
                                traveled: 0,
                                do() {
                                    this.traveled += ball.solitonWaveSpeed
                                    if (!ball.isOn || this.traveled > n) {
                                        simulation.removeEphemera(this)
                                        return
                                    }
                                    const cx = ball.position.x
                                    const cy = ball.position.y
                                    const front = start - this.traveled //lower index is counterclockwise on screen, since y points down
                                    const length = Math.min(ball.solitonWaveLength, this.traveled) //it grows out of where it started
                                    wave.length = 0
                                    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
                                    for (let k = 0; k <= 8; k++) { //along the ring from the front back to the tail, between ring points
                                        const at = ((front + k * length / 8) % n + n) % n
                                        const i = Math.floor(at)
                                        const t = at - i
                                        const a = ball.ring[i]
                                        const next = ball.ring[(i + 1) % n]
                                        const x = cx + a.x + t * (next.x - a.x)
                                        const y = cy + a.y + t * (next.y - a.y)
                                        wave.push({ x, y })
                                        if (x < minX) minX = x
                                        if (x > maxX) maxX = x
                                        if (y < minY) minY = y
                                        if (y > maxY) maxY = y
                                    }
                                    const band = ball.ringWidth * ball.effectRadius
                                    for (const who of mob) {
                                        if (!who.alive || (who.isBadTarget && !who.isMobBullet) || who.isInvulnerable || hits.includes(who)) continue
                                        const reach = band / 2 + who.radius
                                        const x = who.position.x
                                        const y = who.position.y
                                        if (x < minX - reach || x > maxX + reach || y < minY - reach || y > maxY + reach) continue //too far from this part of the wave
                                        for (let k = 0; k < wave.length - 1; k++) {
                                            const a = wave[k]
                                            const ex = wave[k + 1].x - a.x
                                            const ey = wave[k + 1].y - a.y
                                            const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)))
                                            const dx = a.x + t * ex - x
                                            const dy = a.y + t * ey - y
                                            if (dx * dx + dy * dy < reach * reach) {
                                                hits.push(who)
                                                who.damage(dmg)
                                                break
                                            }
                                        }
                                    }
                                    //a thin fifth of a circle across the ring at the front, bowed a little the way it's going, like a wave front
                                    const ahead = ((front - 0.5) % n + n) % n
                                    const i = Math.floor(ahead)
                                    const a = ball.ring[i]
                                    const next = ball.ring[(i + 1) % n]
                                    const t = ahead - i
                                    const angle = Math.atan2(cy + a.y + t * (next.y - a.y) - wave[0].y, cx + a.x + t * (next.x - a.x) - wave[0].x)
                                    const half = Math.PI / 5 //half the arc's angle, a fifth of a circle
                                    const r = 1.25 * band / (2 * Math.sin(half)) //its ends span the ring's pink stroke
                                    const back = r * Math.cos(half) //its center is this far behind the front, so its ends are across the ring from each other at the front
                                    ctx.beginPath()
                                    ctx.arc(wave[0].x - back * Math.cos(angle), wave[0].y - back * Math.sin(angle), r, angle - half, angle + half)
                                    ctx.lineWidth = Math.max(1.5, 0.04 * band)
                                    ctx.strokeStyle = "rgba(0,0,0,0.85)"
                                    ctx.stroke()
                                },
                            })
                        },
                        soliton(dmg) { //soliton tech: a black ring grows out of the ball over 15 cycles, bonus damage to each mob it reaches
                            const ball = this
                            const start = 0.6 * this.effectRadius
                            const end = 1.4 * this.effectRadius + 40
                            const hits = []
                            simulation.ephemera.push({
                                isProjectile: true, //b.clearProjectiles() discards it
                                count: 0,
                                do() {
                                    this.count++
                                    if (this.count > 15) {
                                        simulation.removeEphemera(this)
                                        return
                                    }
                                    const radius = start + (end - start) * this.count / 15
                                    for (const who of mob) {
                                        if (!who.alive || (who.isBadTarget && !who.isMobBullet) || who.isInvulnerable || hits.includes(who)) continue
                                        if (Vector.magnitude(Vector.sub(ball.position, who.position)) < radius + who.radius) {
                                            hits.push(who)
                                            who.damage(dmg)
                                        }
                                    }
                                    ctx.beginPath()
                                    ctx.arc(ball.position.x, ball.position.y, radius, 0, 2 * Math.PI)
                                    ctx.lineWidth = 6 * (1 - this.count / 18)
                                    ctx.strokeStyle = "#000"
                                    ctx.stroke()
                                },
                            })
                        },
                        reset() {
                            const scale = 1 / this.circleRadius
                            Matter.Body.scale(this, scale, scale); //grow
                            this.alpha = 0.7
                            this.isOn = false
                            this.pressed = 0
                            this.squeezed = 0
                            this.resetRing(2 * this.circleRadius)
                            // this.isAttached = true;
                        },
                        do() {
                            if (this.isOn) {
                                this.effectRadius = 2 * m.plasmaBall.circleRadius * (0.6 + 0.4 * tech.plasmaRangeScale)
                                const solitonTarget = tech.isSoliton && !(this.solitonCycle > simulation.cycle) && this.isSolitonInReach() //skip looking for mobs while the burst is cooling down
                                if (solitonTarget) {
                                    const bonus = b.solitonReady(this, b.solitonCost, 0.01) //each excess energy adds 0.01x
                                    if (bonus) {
                                        const dmg = this.solitonCycles * this.damage * bonus * ((tech.isControlPlasma && !this.isAttached) ? 2 : 1) * (tech.isPlasmaRing ? this.ringDamage : 1) //cyclotron tech, plasma ring tech
                                        if (tech.isPlasmaRing) {
                                            this.solitonWave(dmg, solitonTarget)
                                        } else {
                                            this.soliton(dmg)
                                        }
                                    }
                                }

                                if (this.isAttached) {
                                    this.fitToMap()
                                    this.soften()
                                    if (this.squeezed > this.squeezeFree) this.scale(1 - this.squeezeShrink * (this.squeezed - this.squeezeFree)) //squeezed into a space smaller than the ball, it shrinks to fit
                                    //squished against the map, the ball pushes the player away from it, so charging over the floor floats you up
                                    player.force.x += this.pushPower * this.push.x * player.mass * simulation.g
                                    player.force.y += this.pushPower * this.push.y * player.mass * simulation.g
                                } else {
                                    const previousPosition = { x: this.positionPrev.x, y: this.positionPrev.y } //keep the actual incoming path before forces, drag, or a bounce change velocity
                                    const drain = this.flyDrain * this.drain * (tech.isCapacitor ? 2 : 1) //a light drain while it's out, capacitor bank tech drains 2x while charging, so this too
                                    if (m.energy > drain) m.energy -= drain
                                    this.soften()
                                    if (this.squeezed > this.squeezeFree) this.scale(1 - this.squeezeShrink * (this.squeezed - this.squeezeFree)) //squeezed into a space smaller than the ball, it shrinks to fit
                                    if (this.mobForce.x || this.mobForce.y) Matter.Body.setVelocity(this, { x: this.velocity.x + this.mobCouple * this.mobForce.x, y: this.velocity.y + this.mobCouple * this.mobForce.y }) //the mobs pushing and pulling on the ring push and pull the ball
                                    const push = Vector.magnitude(this.push)
                                    const isRubber = tech.isPlasmaRing //plasma ring tech: it bounces instead of popping
                                    let into = 0 //how much it's moving into the map it's squished against, 0 sliding along it, 1 straight in
                                    if (push > 0 && this.speed > 0) {
                                        into = Math.max(0, -(this.velocity.x * this.push.x + this.velocity.y * this.push.y) / (push * this.speed))
                                        if (!isRubber) Matter.Body.setVelocity(this, Vector.mult(this.velocity, 1 - this.squashDrag * this.squash * into)) //slows down squishing in
                                    }
                                    if (isRubber && this.squash > this.bounceSquash && into > 0) { //bounce off the way the map pushes it, the ring stays squished and springs back as it leaves
                                        const nx = this.push.x / push
                                        const ny = this.push.y / push
                                        const vn = this.velocity.x * nx + this.velocity.y * ny
                                        Matter.Body.setVelocity(this, { x: this.velocity.x - (1 + this.bounciness) * vn * nx, y: this.velocity.y - (1 + this.bounciness) * vn * ny })
                                    }
                                    if ((!isRubber && this.squash > this.popSquash && into > 0.3) || this.squash > 0.9 || Matter.Query.segmentAny(this.near, previousPosition, this.position)) { //squished in too far, or its center reached the map
                                        this.explode()
                                        Matter.Body.setVelocity(this, { x: 0, y: 0 });
                                        this.reset()
                                        return
                                    }
                                }

                                //damage nearby mobs
                                const dmg = this.damage * ((tech.isControlPlasma && !this.isAttached) ? 2 : 1) * (tech.isPlasmaRing ? this.ringDamage : 1) //cyclotron tech, plasma ring tech, for touching and arcs
                                const points = this.ring.map(p => ({ x: this.position.x + p.x, y: this.position.y + p.y })) //the ring in the world
                                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
                                for (const p of points) {
                                    if (p.x < minX) minX = p.x
                                    if (p.x > maxX) maxX = p.x
                                    if (p.y < minY) minY = p.y
                                    if (p.y > maxY) maxY = p.y
                                }
                                const ringBand = this.ringWidth * this.effectRadius //plasma ring tech
                                const arcList = []
                                const dischargeRange = 150 + 1600 * tech.plasmaDischarge + 1.3 * this.effectRadius
                                for (let i = 0, len = mob.length; i < len; i++) {
                                    if (mob[i].alive && (!mob[i].isBadTarget || mob[i].isMobBullet) && !mob[i].isInvulnerable) {
                                        const sub = Vector.magnitude(Vector.sub(this.position, mob[i].position))
                                        const reach = mob[i].radius + (tech.isPlasmaRing ? ringBand / 2 : 0)
                                        const isNear = mob[i].position.x >= minX - reach && mob[i].position.x <= maxX + reach && mob[i].position.y >= minY - reach && mob[i].position.y <= maxY + reach
                                        if (isNear && (tech.isPlasmaRing ? this.isOnRing(points, mob[i], ringBand / 2) : this.isInBlob(points, mob[i]))) { //touch the squished shape, or only its band with plasma ring
                                            mob[i].damage(dmg);
                                            this.electronvolt(mob[i])
                                            if (tech.isPlasmaFreeze) b.coldPlasma(mob[i])
                                            if (mob[i].speed > 5) {
                                                Matter.Body.setVelocity(mob[i], { x: mob[i].velocity.x * 0.6, y: mob[i].velocity.y * 0.6 });
                                            } else {
                                                Matter.Body.setVelocity(mob[i], { x: mob[i].velocity.x * 0.93, y: mob[i].velocity.y * 0.93 });
                                            }
                                        } else if (sub < dischargeRange + mob[i].radius) {
                                            arcList.push(mob[i]) //populate electrical arc list, line of sight is only checked once an arc fires
                                        }
                                    }
                                }
                                let visible = null //arc targets the ball can see
                                for (let i = 0; i < arcList.length; i++) {
                                    if (tech.plasmaDischarge > Math.random()) {
                                        if (!visible) visible = arcList.filter(who => !Matter.Query.segmentAny(map, who.position, this.position))
                                        if (!visible.includes(arcList[i])) continue //a mob behind a wall doesn't add a chance for an arc
                                        const who = visible[Math.floor(Math.random() * visible.length)]
                                        who.damage(dmg * this.arcDamage);
                                        this.electronvolt(who)
                                        if (tech.isPlasmaFreeze) b.coldPlasma(who)
                                        //draw arcs, plasma ring tech: from the closest point of the ring
                                        let from = this.position
                                        if (tech.isPlasmaRing) {
                                            let best = Infinity
                                            for (const p of points) {
                                                const d2 = (p.x - who.position.x) * (p.x - who.position.x) + (p.y - who.position.y) * (p.y - who.position.y)
                                                if (d2 < best) {
                                                    best = d2
                                                    from = p
                                                }
                                            }
                                        }
                                        const sub = Vector.sub(who.position, from)
                                        const unit = Vector.normalise(sub)
                                        let len = 12
                                        const step = Vector.magnitude(sub) / (len + 2)
                                        let x = from.x
                                        let y = from.y
                                        ctx.beginPath();
                                        ctx.moveTo(x, y);
                                        for (let i = 0; i < len; i++) {
                                            x += step * (unit.x + (Math.random() - 0.5))
                                            y += step * (unit.y + (Math.random() - 0.5))
                                            ctx.lineTo(x, y);
                                        }
                                        ctx.lineTo(who.position.x, who.position.y);
                                        ctx.strokeStyle = "#88f";
                                        ctx.lineWidth = 6 + 3 * Math.random();
                                        ctx.stroke();
                                        if (who.damageReduction) {
                                            simulation.drawList.push({
                                                x: who.position.x,
                                                y: who.position.y,
                                                radius: 15,
                                                color: "rgba(150,150,255,0.4)",
                                                time: 15
                                            });
                                        }
                                    }
                                }

                                //graphics
                                if (tech.isPlasmaRing) {
                                    this.drawRing(points, ringBand, this.alpha)
                                } else {
                                    this.drawBlob(points, this.position.x, this.position.y, this.alpha)
                                }
                                if (tech.isControlPlasma) {
                                    if (!this.isAttached) {
                                        //extra stroke to show 2x damage
                                        ctx.strokeStyle = m.fieldUpgrades[5].isHighPower ? "rgb(120,80,255)" : "rgb(255, 0, 212)"; //plasma torch's secret combo: lavender
                                        ctx.lineWidth = Math.max(2, 0.04 * this.effectRadius);
                                        ctx.stroke();
                                    }
                                    //mouse control
                                    const mouseUnit = Vector.normalise(Vector.sub(simulation.mouseInGame, this.position))
                                    let speed = Vector.magnitude(this.velocity) //save current speed
                                    if (!this.isAttached && speed < this.releaseSpeed) speed += 0.01 * (this.releaseSpeed - speed) //a slowed ball eases back up to its release speed over about 5 seconds
                                    const push = Vector.mult(mouseUnit, 0.008 * Math.pow(speed, 1.8)) //roughly optimized to produce similar turing radius for different sizes
                                    Matter.Body.setVelocity(this, Vector.add(push, this.velocity));
                                    const direction = Vector.magnitude(this.velocity) > 0.01 ? Vector.normalise(this.velocity) : mouseUnit //a stopped ball starts back up towards the mouse
                                    Matter.Body.setVelocity(this, Vector.mult(direction, speed)); //keep speed constant
                                }

                                //draw arc from the edge inward in a random walk
                                ctx.beginPath();
                                const edge = this.ring[Math.floor(Math.random() * this.ring.length)]
                                let where = { x: this.position.x + 0.98 * edge.x, y: this.position.y + 0.98 * edge.y }
                                ctx.moveTo(where.x, where.y)
                                const sub = Vector.normalise(Vector.sub(this.position, where))
                                for (let i = 0, len = 7; i < len; i++) {
                                    const step = Vector.rotate(Vector.mult(sub, 17 * Math.random()), 2 * (Math.random() - 0.5))
                                    where = Vector.add(where, step)
                                    ctx.lineTo(where.x, where.y)
                                }
                                ctx.strokeStyle = "#88f";
                                ctx.lineWidth = 0.5 + 2 * Math.random();
                                ctx.stroke();
                            }
                        },
                        electronvolt(who) { //electronvolt tech: a mob the ball, its arcs, or its explosion damages sends 100 energy back, at most every electronvoltDelay cycles for each mob, but not from shields, mob bullets, or mobs that can't be hurt, like the stream
                            if (!tech.isElectronvolt || who.isInvulnerable || who.isShielded || who.shield || who.isMobBullet || who.electronvoltCycle > simulation.cycle) return
                            who.electronvoltCycle = simulation.cycle + this.electronvoltDelay
                            if (!tech.isNoEnergyRegen) {
                                m.energy += 1 //not m.addEnergy(), so it isn't lost while you're immune after a hit
                                simulation.energyGenGraphic()
                            }
                        },
                        isInBlob(points, who) { //a mob's center is inside the shape, or its body reaches over the edge
                            const x = who.position.x
                            const y = who.position.y
                            const r2 = who.radius * who.radius
                            let isInside = false
                            for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                                const a = points[i]
                                const b = points[j]
                                if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) isInside = !isInside //crossings to the right
                                const ex = b.x - a.x
                                const ey = b.y - a.y
                                const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)))
                                const dx = a.x + t * ex - x
                                const dy = a.y + t * ey - y
                                if (dx * dx + dy * dy < r2) return true
                            }
                            return isInside
                        },
                        explode() { //a blast that grows out of the ball's squished shape and stops at the map, damaging mobs inside it, plasma ring tech: it collapses inward instead
                            const ball = this
                            const x = this.position.x
                            const y = this.position.y
                            const R = this.effectRadius //the ball resets right after, so keep its size
                            const fade = 0.05 / tech.bulletsLastLonger //anti-shear topology tech: lasts longer, so it keeps growing
                            const isRing = tech.isPlasmaRing //plasma ring tech: a ring shockwave that shrinks inward, it only burns mobs its band passes over
                            const rate = isRing ? 0.95 : 1.05 //how much it grows each cycle
                            const growth = Math.max(1, Math.pow(rate, 1 / fade)) //how much it grows over its life
                            const ring = this.ring.map(p => { //a copy of the ring that keeps rippling as it grows, each point grows out from the center along its own line, until the map
                                const r = Math.sqrt(p.x * p.x + p.y * p.y) || 1
                                const hit = vertexCollision({ x, y }, { x: x + growth * p.x, y: y + growth * p.y }, [map])
                                return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, fx: 0, fy: 0, ax: p.x, ay: p.y, ux: p.x / r, uy: p.y / r, r, wall: hit.who ? Math.sqrt(hit.dist2) : growth * r }
                            })
                            for (let i = 0, n = ring.length; i < n; i++) { //a ring tangled over itself, like a plasma ring knotted around mobs, collapses as a clean loop instead, its points back in order around the center
                                const p = ring[i]
                                const q = ring[(i + 1) % n]
                                if (p.x * q.y - p.y * q.x < 0) {
                                    ring.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x))
                                    break
                                }
                            }
                            const points = ring.map(() => ({ x, y }))
                            const band = this.ringWidth * R
                            const dmg = this.damage * (tech.isControlPlasma ? 2 : 1) * (isRing ? this.ringDamage : 1) //cyclotron tech: a released ball does 2x damage, and it's always released when it explodes
                            simulation.ephemera.push({
                                isProjectile: true, //b.clearProjectiles() discards it
                                size: 1,
                                alpha: 1,
                                do() {
                                    //grow and fade
                                    this.size *= rate
                                    this.alpha -= fade
                                    if (this.alpha < 0) {
                                        simulation.removeEphemera(this)
                                        return
                                    }
                                    const gap = isRing ? 1.1 * band * this.size : 0 //plasma ring tech: keep the ring's glow off the map, it's drawn over it
                                    const keepOut = p => { //back off the map along its line
                                        const out = p.x * p.ux + p.y * p.uy - Math.max(0, p.wall - gap)
                                        if (out > 0) {
                                            p.x -= out * p.ux
                                            p.y -= out * p.uy
                                        }
                                    }
                                    for (const p of ring) { //grow with it, then only the map and the ripples change its shape
                                        p.x *= rate
                                        p.y *= rate
                                        p.vx *= rate
                                        p.vy *= rate
                                        keepOut(p)
                                        const r = Math.min(Math.max(0, p.wall - gap), p.r * this.size)
                                        p.ax = r * p.ux
                                        p.ay = r * p.uy
                                    }
                                    ball.springs(ring, R * this.size)
                                    let reach = 0
                                    for (let i = 0; i < ring.length; i++) {
                                        const p = ring[i]
                                        keepOut(p)
                                        points[i].x = x + p.x
                                        points[i].y = y + p.y
                                        reach = Math.max(reach, Math.abs(p.x) + Math.abs(p.y))
                                    }
                                    if (isRing) {
                                        ball.drawRing(points, band * this.size, this.alpha)
                                    } else {
                                        ball.drawBlob(points, x, y, this.alpha)
                                    }
                                    //damage mobs inside the blast
                                    for (let i = 0, len = mob.length; i < len; i++) {
                                        if (mob[i].alive && (!mob[i].isBadTarget || mob[i].isMobBullet) && !mob[i].isInvulnerable) {
                                            if (Vector.magnitude(Vector.sub({ x, y }, mob[i].position)) < reach + mob[i].radius && (isRing ? ball.isOnRing(points, mob[i], band * this.size / 2) : ball.isInBlob(points, mob[i]))) {
                                                mob[i].damage(dmg);
                                                ball.electronvolt(mob[i])
                                                if (tech.isPlasmaFreeze) b.coldPlasma(mob[i])
                                            }
                                        }
                                    }
                                },
                            })
                        }
                    });

                    Composite.add(engine.world, m.plasmaBall);
                    m.hold = function () {
                        if (m.isHolding) {
                            m.drawHold(m.holdingTarget);
                            m.holding();
                            m.throwBlock();
                        } else if (input.field) { //not hold but field button is pressed
                            m.fieldUpgrades[5].fieldOn()
                            if (m.fieldCDcycle < m.cycle) {
                                //field is active
                                if (!m.plasmaBall.isAttached) { //return ball to player
                                    if (m.plasmaBall.isOn) {
                                        m.plasmaBall.explode()
                                        m.plasmaBall.reset()
                                    } else {
                                        m.plasmaBall.isAttached = true
                                        m.plasmaBall.isOn = true
                                        m.plasmaBall.alpha = 0.7
                                        m.plasmaBall.setPositionToNose()

                                    }
                                } else if (m.energy > m.plasmaBall.drain) { //charge up when attached
                                    const grow = m.plasmaBall.growRate * Math.max(0.5, 1 - m.plasmaBall.pressedGrowth * m.plasmaBall.pressed) * Math.min(1, Math.max(0, (m.plasmaBall.squeezeStop - m.plasmaBall.squeezed) / (m.plasmaBall.squeezeStop - m.plasmaBall.squeezeFree))) //squished into the map it grows slower, and squeezed into a small space it stops
                                    if (tech.isCapacitor) {
                                        m.energy -= m.plasmaBall.drain * 2;
                                        const scale = 1 + 3 * grow * Math.pow(Math.max(1, m.plasmaBall.circleRadius), -1.8)
                                        Matter.Body.scale(m.plasmaBall, scale, scale); //grow
                                    } else {
                                        m.energy -= m.plasmaBall.drain;
                                        const scale = 1 + grow * Math.pow(Math.max(1, m.plasmaBall.circleRadius), -1.8)
                                        Matter.Body.scale(m.plasmaBall, scale, scale); //grow    
                                    }
                                    if (m.energy > m.maxEnergy) {
                                        m.energy -= m.plasmaBall.drain * 2;
                                        const scale = 1 + grow * Math.pow(Math.max(1, m.plasmaBall.circleRadius), -1.8)
                                        Matter.Body.scale(m.plasmaBall, scale, scale); //grow    
                                    }
                                    m.plasmaBall.setPositionToNose()

                                    //float
                                    const vx = m.side(player.velocity), vy = m.down(player.velocity)
                                    const slowY = (vy > 0) ? Math.max(0.5, 1 - 0.006 * vy * vy) : Math.max(0.997, 1 - 0.001 * Math.abs(vy)) //down : up
                                    m.setVelocity(Math.max(0.95, 1 - 0.002 * Math.abs(vx)) * vx, slowY * vy)
                                    m.addGravity(slowY * vy > 5 ? -0.9 : -0.5) //less gravity when falling fast
                                } else {
                                    m.plasmaBall.fire()
                                }
                            }
                        } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                            m.pickUp();
                            if (m.plasmaBall.isAttached) m.plasmaBall.fire()
                        } else {
                            m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                            if (m.plasmaBall.isAttached) m.plasmaBall.fire()
                        }
                        m.drawRegenEnergy("rgba(0, 0, 0, 0.2)")
                        m.plasmaBall.do()
                    }
                } else { //extrude a wire of plasma
                    m.hold = function () {
                        let isFieldOn = false
                        if (m.isHolding) {
                            m.drawHold(m.holdingTarget);
                            m.holding();
                            m.throwBlock();
                        } else if (input.field && m.fieldCDcycle < m.cycle) { //not hold but field button is pressed
                            m.fieldUpgrades[5].fieldOn(b.extruder.canFire) //still grabs power ups while the stream is out of energy
                            isFieldOn = true
                        } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                            m.pickUp();
                        } else {
                            m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        }
                        m.drawRegenEnergy("rgba(0, 0, 0, 0.2)")
                        b.extruder.do(isFieldOn) //move, fire, and draw the wire
                    }
                }
            },
            effect() {
                m.fieldMeterColor = "#f0f"
                this.set();
            }
        },
        {
            name: "time dilation",
            descriptionFunction() {
                return `use <strong class='energy' data-help='energy'>energy</strong> to <strong style='letter-spacing: 2px;'>stop time</strong><br><strong>1.25x</strong> <strong class="color-speed" data-help="movement">movement</strong> and <strong><span class='color-fire-rate' data-help='fire-rate'>fire rate</span></strong><br><strong>12</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:0.8rem;color:#fff;">←↓→↑←↓→↑</em>`
            },
            keyLog: [null, null, null, null, null, null, null, null],
            isRewindMode: false, //m.fieldUpgrades[6].isRewindMode
            isRewinding: false,
            set() {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[6].keyLog.shift() //remove first element
                    m.fieldUpgrades[6].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp",]
                    const patternB = [input.key.left, input.key.down, input.key.right, input.key.up, input.key.left, input.key.down, input.key.right, input.key.up]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[6].keyLog, patternA) || arraysEqual(m.fieldUpgrades[6].keyLog, patternB)) {
                        const drain = 0.1
                        if (m.energy > drain) {
                            m.energy -= drain

                            m.fieldUpgrades[6].isRewindMode = !m.fieldUpgrades[6].isRewindMode
                            window.removeEventListener("keydown", m.fieldEvent);
                            m.fieldUpgrades[6].set()
                            m.wakeCheck();
                        }
                        simulation.inGameConsole(`m<span class='color-symbol'>.</span>history<span class='color-symbol'>[(</span>m<span class='color-symbol'>.</span>cycle <span class='color-symbol'>-</span> 200<span class='color-symbol'>)</span> <span class='color-symbol'>%</span> 600<span class='color-symbol'>]</span> <em style="float: right;font-family: monospace;font-size: 0.9rem;color: #fff;">←↓→↑←↓→↑</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldMeterColor = "#3fe"
                m.fieldFx = 1.25
                m.setMovement();
                b.setFireCD()
                if (m.fieldUpgrades[6].isRewindMode) {
                    m.rewindCount = 0
                    m.grabPowerUpRange2 = 600000
                    m.fieldUpgrades[6].rewindDrain = 1

                    m.hold = function () {
                        if (input.field) m.grabPowerUp();
                        if (m.isHolding) {
                            m.drawHold(m.holdingTarget);
                            m.holding();
                            m.throwBlock();
                            m.wakeCheck();
                        } else if (input.field && m.fieldCDcycle < m.cycle) { //not hold but field button is pressed
                            const drain = m.fieldUpgrades[6].rewindDrain * 0.002 / (1 + 0.05 * m.coupling)
                            m.fieldUpgrades[6].rewindDrain *= 1.0015
                            if (m.rewindCount === 0) m.lookForBlock();

                            if (!m.holdingTarget) {
                                if (m.energy > drain) {
                                    m.timeStop();
                                } else { //out of energy
                                    m.fieldCDcycle = m.cycle + 120;
                                    m.energy = 0;
                                    m.wakeCheck();
                                }
                                m.fieldUpgrades[6].isRewinding = true
                                m.rewindCount += 2;

                                let history = m.history[(simulation.cycle - m.rewindCount) % 600]
                                if (m.rewindCount > 599 || m.energy < drain) {
                                    m.rewindCount = 0;
                                    m.resetHistory();
                                    if (m.fireCDcycle < m.cycle + 60) m.fieldCDcycle = m.cycle + 60
                                    m.immuneCycle = m.cycle //if you reach the end of the history disable harm immunity
                                } else {
                                    //draw field everywhere
                                    ctx.globalCompositeOperation = "saturation"
                                    ctx.fillStyle = "#ccc";
                                    ctx.fillRect(-100000, -100000, 200000, 200000)
                                    ctx.globalCompositeOperation = "source-over"
                                    m.energy -= drain
                                    if (m.immuneCycle < m.cycle + 5) m.immuneCycle = m.cycle + 5; //player is immune to damage for 5 cycles
                                    Matter.Body.setPosition(player, history.position);
                                    Matter.Body.setVelocity(player, { x: history.velocity.x, y: history.velocity.y });

                                    if (m.health < history.health) {
                                        m.health = history.health
                                        if (m.health > m.maxHealth) m.health = m.maxHealth
                                        m.displayHealth();
                                    }

                                    m.yOff = history.yOff
                                    if (m.yOff < 48) {
                                        m.doCrouch()
                                    } else {
                                        m.undoCrouch()
                                    }

                                    ctx.beginPath();
                                    ctx.moveTo(m.pos.x, m.pos.y)
                                    const percentLeft = m.rewindCount / 600
                                    ctx.arc(m.pos.x, m.pos.y, 30, 3 * Math.PI / 2, 2 * Math.PI * (1 - percentLeft) + 3 * Math.PI / 2);
                                    ctx.lineTo(m.pos.x, m.pos.y)
                                    ctx.fillStyle = `rgba(0,150,150,${percentLeft})`;
                                    ctx.fill()
                                    m.grabPowerUpEasy();
                                }
                            }
                        } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                            m.pickUp();
                            m.rewindCount = 0;
                            m.wakeCheck();
                        } else if (tech.isTimeStop && player.speed < 1 && m.onGround && (b.activeGun === 3 ? input.fire : !input.fire)) {
                            m.timeStop();
                            m.rewindCount = 0;
                        } else {
                            m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                            m.rewindCount = 0;
                            m.wakeCheck();
                        }
                        m.drawRegenEnergy() // this calls  m.regenEnergy(); also
                        if (!(input.field && m.fieldCDcycle < m.cycle)) {
                            if (m.fieldUpgrades[6].rewindDrain > 1) m.fieldUpgrades[6].rewindDrain /= 1.0005
                            if (m.fieldUpgrades[6].isRewinding) {
                                m.fieldUpgrades[6].isRewinding = false
                                m.resetHistory()
                            }
                        }
                    }
                } else {
                    m.grabPowerUpRange2 = 200000
                    m.fieldFire = true;
                    m.isTimeDilated = false;
                    m.hold = function () {
                        if (input.field && !m.isHolding) m.grabPowerUp(); //grab power ups even while out of energy or on cooldown
                        if (m.isHolding) {
                            m.wakeCheck();
                            m.drawHold(m.holdingTarget);
                            m.holding();
                            m.throwBlock();
                        } else if (input.field && m.fieldCDcycle < m.cycle) {
                            const drain = 0.0026 / (1 + 0.05 * m.coupling)
                            if (m.energy > drain) m.energy -= drain
                            m.lookForBlock();
                            if (m.energy > drain) {
                                m.timeStop();
                            } else { //out of energy
                                m.fieldCDcycle = m.cycle + 120;
                                m.energy = 0;
                                m.wakeCheck();
                            }
                        } else if (tech.isTimeStop && player.speed < 1 && m.onGround && (b.activeGun === 3 ? input.fire : !input.fire && m.fireCDcycle < m.cycle)) { //frame-dragging, wave keeps time stopped while firing
                            m.timeStop();
                        } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding, but field button is released
                            m.wakeCheck();
                            m.pickUp();
                        } else {
                            m.wakeCheck();
                            m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        }
                        m.drawRegenEnergy()
                    }
                }
            },
            effect() {
                m.fieldHarmReduction = tech.isTimeStop ? 0.6 : 1 //frame-dragging
                this.set();
            }
        },
        {
            name: "metamaterial cloaking",
            descriptionFunction() {
                return `<strong>0.6x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> and <strong class='color-d' data-help='damage'>damage</strong> while <strong class='color-cloaked' data-help='cloaking'>cloaked</strong><br>after <strong class='color-cloaked' data-help='cloaking'>decloaking</strong> <strong>4x</strong> <strong class='color-d' data-help='damage'>damage</strong> for up to <strong>1.7</strong> s<br><strong>6</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">↑↓←↓→</em>`
            },
            keyLog: [null, null, null, null, null],
            smallFieldRadius: 110,
            cloakRange: 155, //cloak size, separate from m.fieldRange so the deflecting field stays normal size
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[7].keyLog.shift() //remove first element
                    m.fieldUpgrades[7].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowDown", "ArrowRight"]
                    const patternB = [input.key.up, input.key.down, input.key.left, input.key.down, input.key.right]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[7].keyLog, patternA) || arraysEqual(m.fieldUpgrades[7].keyLog, patternB)) {
                        if (m.fieldUpgrades[7].smallFieldRadius === 110) {
                            m.fieldUpgrades[7].smallFieldRadius = 60
                            simulation.inGameConsole(`<strong>4</strong><span class='color-symbol'>→</span><strong>5.5x</strong> <strong class='color-cloaked' data-help='cloaking'>decloaking</strong> <strong class='color-d' data-help='damage'>damage</strong> &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">↑↓←↓→</em>`);
                        } else {
                            m.fieldUpgrades[7].smallFieldRadius = 110
                            simulation.inGameConsole(`<strong>5.5</strong><span class='color-symbol'>→</span><strong>4x</strong> <strong class='color-cloaked' data-help='cloaking'>decloaking</strong> <strong class='color-d' data-help='damage'>damage</strong> &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">↑↓←↓→</em>`);
                        }
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldFire = true;
                m.fieldMeterColor = "#333";
                m.fieldPhase = 0;
                m.isCloak = false
                m.fieldDrawRadius = 0
                m.fieldUpgrades[7].cloakRange = m.fieldRange
                m.isSneakAttack = true;
                m.sneakAttackCycle = 0;
                m.enterCloakCycle = 0;
                m.drawCloak = function () {
                    m.fieldPhase += 0.007
                    const wiggle = 0.15 * Math.sin(m.fieldPhase * 0.5)
                    ctx.beginPath();
                    ctx.ellipse(m.pos.x, m.pos.y, m.fieldDrawRadius * (1 - wiggle), m.fieldDrawRadius * (1 + wiggle), m.fieldPhase, 0, 2 * Math.PI);
                    ctx.fillStyle = "#fff"
                    ctx.globalCompositeOperation = "destination-in";
                    ctx.fill();
                    ctx.globalCompositeOperation = "source-over";
                    ctx.clip();
                }
                m.hold = function () {
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if (input.field && m.fieldCDcycle < m.cycle) { //not hold and field button is pressed
                        if (m.energy > m.fieldRegen) m.energy -= m.fieldRegen
                        m.grabPowerUp();
                        m.lookForBlock();
                        if (m.energy > m.minEnergyToDeflect) { //deflect like the field emitter
                            m.drawField();
                            m.pushMobsFacing();
                        }
                    } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { //holding target exists, and field button is not pressed
                        m.pickUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                    }
                    //not shooting (or using field) enable cloak
                    if (m.energy < 0.05 && m.fireCDcycle < m.cycle && !input.fire) m.fireCDcycle = m.cycle
                    if ((b.activeGun === 3 ? input.fire && !input.field : (m.fireCDcycle + 20 < m.cycle && !input.fire))) { //automatically cloak if not firing
                        if (!m.isCloak) {
                            m.isCloak = true //enter cloak
                            m.fieldHarmReduction = 0.6;
                            m.enterCloakCycle = m.cycle
                            if (tech.isCloakHealLastHit && m.lastHit > 0) {
                                const heal = Math.min(0.75 * m.lastHit, m.energy)
                                m.addHealth(heal); //heal from last hit
                                m.lastHit = 0
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: m.pos.x,
                                    y: m.pos.y,
                                    radius: Math.sqrt(heal) * 200,
                                    color: "rgba(0,255,200,0.6)",
                                    time: 16
                                });
                            }
                            if (tech.isIntangible) b.setBotsIntangible(true)
                        }
                    } else if (m.isCloak) { //exit cloak
                        m.sneakAttackCycle = m.cycle
                        m.isCloak = false
                        m.fieldHarmReduction = 1

                        b.setBotsIntangible(false)
                        if (tech.isCloakStun) { //stun nearby mobs after exiting cloak
                            const stunRange = m.fieldDrawRadius * 1.25
                            for (let i = 0, len = mob.length; i < len; ++i) {
                                if (!mob[i].isBadTarget && Vector.magnitude(Vector.sub(mob[i].position, m.pos)) < stunRange && !Matter.Query.rayAny(map, mob[i].position, m.pos)) {
                                    mobs.statusStun(mob[i], 120)
                                }
                            }
                        }
                    }

                    const field = m.fieldUpgrades[7]
                    if (m.isCloak) {
                        field.cloakRange = field.cloakRange * 0.85 + field.smallFieldRadius
                        m.fieldDrawRadius = field.cloakRange * 1.1
                        m.drawCloak()
                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, 35 * player.scale, 0, 2 * Math.PI);
                        ctx.strokeStyle = "rgba(255,255,255,0.25)";
                        ctx.lineWidth = 10
                        ctx.stroke();
                    } else if (field.cloakRange < 4000) {
                        field.cloakRange += 90
                        m.fieldDrawRadius = field.cloakRange
                        m.drawCloak()
                    }
                    if (tech.isIntangible) {
                        if (m.isCloak) {
                            player.collisionFilter.mask = cat.map
                            let inPlayer = Matter.Query.region(mob, player.bounds)
                            if (inPlayer.length > 0) {
                                for (let i = 0; i < inPlayer.length; i++) {
                                    if (m.energy > 0) {
                                        if (!inPlayer[i].isUnblockable) m.energy -= 0.004 + 0.0005 * simulation.difficultyMode;
                                        if (inPlayer[i].shield) m.energy -= 0.015 + 0.001 * simulation.difficultyMode;
                                    }
                                }
                            }
                        } else {
                            player.collisionFilter.mask = cat.body | cat.map | cat.mob | cat.mobBullet | cat.mobShield //normal collisions
                        }
                    }
                    m.drawRegenEnergyCloaking()
                    //ambush damage lasts 0.66 cycles per cycle spent cloaked, up to 100 cycles
                    const sneakAttackEnd = m.sneakAttackCycle + Math.min(100, 0.66 * (m.cycle - m.enterCloakCycle))
                    if (m.isSneakAttack && sneakAttackEnd > m.cycle) { //show sneak attack status
                        m.fieldDamage = (4 + (m.fieldUpgrades[7].smallFieldRadius === 110 ? 0 : 1.5)) * (1 + 0.06 * m.coupling)
                        const timeLeft = (sneakAttackEnd - m.cycle) * 0.5
                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, 32 * player.scale, 0, 2 * Math.PI);
                        ctx.strokeStyle = "rgba(180,30,70,0.5)";
                        ctx.lineWidth = Math.max(Math.min(10, timeLeft), 3);
                        ctx.stroke();
                    } else {
                        m.fieldDamage = m.isCloak ? 0.6 : 1
                    }
                }
            }
        },
        {
            name: "pilot wave",
            descriptionFunction() {
                return `use <strong class='energy' data-help='energy'>energy</strong> to guide <strong class='block' data-help='block'>blocks</strong><br><div class="circle-grid tech" data-help="orb-tech"></div> <div class="circle-grid gun" data-help="orb-gun"></div> <div class="circle-grid field" data-help="orb-field"></div> have <strong>+3</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><br><strong>10</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">↓↓→↓←↓↓</em>`
            },
            keyLog: [null, null, null, null, null, null, null],
            collider: null,
            fieldMass: 1,
            drain: 1,
            guide(who, spin) { //move a block or bullet with the field, drift it toward the center, and cancel gravity
                Matter.Body.setVelocity(who, this.collider.velocity);
                Matter.Body.setAngularVelocity(who, who.angularVelocity * spin)
                const sub = Vector.sub(m.fieldPosition, who.position)
                const push = Vector.mult(Vector.normalise(sub), 0.0001 * who.mass * Vector.magnitude(sub))
                const pull = level.pullOn(who)
                who.force.x += push.x - pull.x * who.mass * simulation.g
                who.force.y += push.y - pull.y * who.mass * simulation.g
            },
            canGuide(who) { //blocks on a rope or joint can be moved even if they can't be picked up, but not level parts
                return !who.isStatic && (!who.isNotHoldable || (who.ngIsJointed && who.classType === "body"))
            },
            ballRadius(mass) { //hydrostatic equilibrium, about 47 at 10 mass and 102 at 100 mass, so density grows with mass, but starts at a normal block's
                return Math.min(22 * Math.cbrt(mass), Math.sqrt(mass / (0.001 * Math.PI)))
            },
            canMerge(who) { //not level parts, mines, or the block the player is riding
                return !who.isInvulnerable && !who.isImmutable && !who.isKey && !who.isAboutToBeRemoved && who.parts.length === 1 &&
                    who !== m.holdingTarget && !(m.onGround && m.standingOn === who) && !b.isMineBlock(who) && !m.isBlockConstrained(who)
            },
            compress(blocks) { //hydrostatic equilibrium, blocks touching inside the field merge into a ball
                for (let i = 0; i < blocks.length; i++) if (blocks[i].isCompressing) this.press(blocks[i])
                if (m.cycle % 6) return //merge one block at a time
                const group = blocks.filter(this.canMerge)
                for (let i = 0; i < group.length - 1; i++) {
                    const hit = Matter.Query.collides(group[i], group.slice(i + 1))[0]
                    if (!hit) continue
                    const other = hit.bodyA === group[i] ? hit.bodyB : hit.bodyA
                    if (other.mass > group[i].mass) this.merge(other, group[i])
                    else this.merge(group[i], other)
                    return
                }
            },
            merge(ball, who) { //the ball takes the mass of the other block, then press() changes its shape
                Matter.Composite.remove(engine.world, who)
                body.splice(body.indexOf(who), 1)
                m.addEnergy(0.3 * level.isReducedRegen)
                if (lastTouchedBlock === who) lastTouchedBlock = ball
                if (!ball.isBall) { //trace the block's outline with enough vertices to become round
                    ball.isBall = true
                    const outline = []
                    for (let i = 0, sides = 24; i < sides; i++) {
                        const unit = { x: Math.cos(2 * Math.PI * i / sides), y: Math.sin(2 * Math.PI * i / sides) }
                        let reach = Infinity
                        for (let j = 0, len = ball.vertices.length; j < len; j++) { //distance to the closest edge in this direction
                            const v1 = ball.vertices[j]
                            const v2 = ball.vertices[(j + 1) % len]
                            const normal = { x: v2.y - v1.y, y: v1.x - v2.x }
                            const dist = Vector.dot(normal, Vector.sub(v1, ball.position)) / Vector.dot(normal, unit)
                            if (dist > 0 && dist < reach) reach = dist
                        }
                        outline.push(Vector.add(ball.position, Vector.mult(unit, reach)))
                    }
                    this.reshape(ball, outline, ball.mass + who.mass)
                } else {
                    Matter.Body.setMass(ball, ball.mass + who.mass)
                }
                ball.isCompressing = true
                ball.isPrinted = undefined //additive manufacturing can't warp it anymore
                simulation.ephemera.push({
                    count: 12, //cycles before it self removes
                    onLevel: typeof level !== "undefined" ? level.onLevel : 0,
                    do() { //the merged block shrinks into the ball
                        this.count--
                        if (this.count < 0 || (typeof level !== "undefined" && level.onLevel !== this.onLevel)) {
                            simulation.removeEphemera(this)
                            return
                        }
                        const scale = (this.count + 1) / 12
                        ctx.beginPath()
                        for (let i = 0; i < who.vertices.length; i++) {
                            ctx.lineTo(
                                ball.position.x + scale * (who.vertices[i].x - ball.position.x),
                                ball.position.y + scale * (who.vertices[i].y - ball.position.y)
                            )
                        }
                        ctx.closePath()
                        ctx.fillStyle = color.block
                        ctx.fill()
                    },
                })
            },
            press(who) { //push each vertex towards the radius set by the ball's mass
                const goal = this.ballRadius(who.mass)
                const touching = Matter.Query.collides(who, map).filter(hit => hit.supports[0]).map(hit => Vector.normalise(Vector.sub(who.position, hit.supports[0])))
                const isStuck = touching.some(a => touching.some(c => Vector.dot(a, c) < -0.3)) //between two walls, wait for more space to grow
                let isDone = true
                const vertices = who.vertices.map(v => {
                    const sub = Vector.sub(v, who.position)
                    const radius = Vector.magnitude(sub)
                    let change = goal - radius
                    if (Math.abs(change) > 0.5) {
                        isDone = false
                        change = isStuck && change > 0 ? 0 : 0.1 * change
                    }
                    return Vector.add(who.position, Vector.mult(sub, (radius + change) / radius))
                })
                this.reshape(who, vertices, who.mass)
                who.isCompressing = !isDone
            },
            reshape(who, vertices, mass) {
                Matter.Body.setVertices(who, vertices)
                Matter.Body.setMass(who, mass) //setVertices keeps the density, so put the mass back
            },
            effect: () => {
                m.fieldUpgrades[8].collider = Matter.Bodies.polygon(m.pos.x, m.pos.y, 8, 35, {
                    friction: 0,
                    frictionAir: 0.12,
                    collisionFilter: { category: cat.player, mask: cat.map }, //only hits the map, so the field slows down at walls
                    classType: "field",
                    lastSpeed: 0,
                });
                Composite.add(engine.world, m.fieldUpgrades[8].collider); //add to world

                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[8].keyLog.shift() //remove first element
                    m.fieldUpgrades[8].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowDown", "ArrowDown"]
                    const patternB = [input.key.down, input.key.down, input.key.right, input.key.down, input.key.left, input.key.down, input.key.down]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (m.crouch || !(arraysEqual(m.fieldUpgrades[8].keyLog, patternA) || arraysEqual(m.fieldUpgrades[8].keyLog, patternB))) return

                    const width = 90 + Math.floor(30 * Math.random())
                    const height = 11 + Math.floor(7 * Math.random())
                    const yOff = 60
                    const blockRegion = {
                        min: { x: m.pos.x - width, y: m.pos.y + yOff - height },
                        max: { x: m.pos.x + width, y: m.pos.y + yOff + height }
                    }
                    if (!Matter.Query.region(map, blockRegion).length) {
                        //move player up away from block
                        Matter.Body.setPosition(player, { x: player.position.x, y: player.position.y - height })

                        //spawn a block
                        body[body.length] = Matter.Bodies.rectangle(m.pos.x, blockRegion.max.y, width * 2, height * 2, {
                            friction: 0.05,
                            frictionAir: 0.001,
                            collisionFilter: {
                                category: cat.body,
                                mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                            },
                            classType: "body",
                            isPilotWave: true,
                        });
                        Composite.add(engine.world, body[body.length - 1]); //add to world
                        simulation.inGameConsole(`Composite<span class='color-symbol'>.</span>add<span class='color-symbol'>(</span>engine.world<span class='color-symbol'>,</span> block<span class='color-symbol'>)</span> &nbsp; &nbsp; <em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">//↓↓→↓←↓↓</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldMeterColor = "#333"
                m.fieldPhase = 0;
                m.fieldPosition = { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y }
                m.lastFieldPosition = { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y }
                m.fieldOn = false;
                m.fieldFire = true;
                m.fieldRadius = 0;
                m.drop();
                m.hold = function () {
                    let isOn = (tech.isNoPilotCost ? !input.field : input.field)
                    if (tech.isPrinter) {
                        //spawn blocks if field and crouch
                        if (input.field && m.fieldCDcycle < m.cycle && input.down && !m.isHolding) {
                            m.printBlock()
                        }
                        //if holding block grow it
                        if (m.isHolding) {
                            m.drawHold(m.holdingTarget);
                            m.holding();
                            if (input.field) m.growPrintedBlock()
                            m.throwBlock()
                        } else {
                            m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        }
                    }
                    if (isOn) {
                        if (m.fieldCDcycle < m.cycle) {
                            if (!m.fieldOn) { // if field was off, teleport to player
                                m.fieldOn = true;
                                Matter.Body.setPosition(m.fieldUpgrades[8].collider, m.pos);
                                m.fieldPosition.x = m.pos.x
                                m.fieldPosition.y = m.pos.y
                            }
                            const graphicScale = 1.2 //the draw range is a bit bigger then the interaction range
                            //when field is on it smoothly moves towards the mouse
                            const sub = Vector.sub(simulation.mouseInGame, m.fieldUpgrades[8].collider.position)
                            const mag = Vector.magnitude(sub)

                            //adjust speed of field here, and with friction and mass above where the collier is spawned
                            const fieldMassScale = Math.max(1.5, Math.pow(m.fieldUpgrades[8].fieldMass, 0.3)) //how much mass inside the field slows the push and cap
                            const scaledMag = 0.00000017 / fieldMassScale * Math.pow(mag, 2) //having the mag squared makes the effect weaker in close for fine movement
                            let push = Vector.mult(Vector.normalise(sub), scaledMag)
                            const cap = 0.17 / fieldMassScale //acts like a "speed limit"
                            if (Vector.magnitude(push) > cap) push = Vector.mult(Vector.normalise(push), cap)
                            m.fieldUpgrades[8].collider.force = push

                            //check for map collisions
                            if (Matter.Query.rayAny(map, m.fieldPosition, m.fieldUpgrades[8].collider.position)) {
                                Matter.Body.setVelocity(m.fieldUpgrades[8].collider, Vector.mult(m.fieldUpgrades[8].collider.velocity, 0.6))
                                m.fieldRadius *= 0.6
                            }
                            m.fieldPosition.x = m.fieldUpgrades[8].collider.position.x
                            m.fieldPosition.y = m.fieldUpgrades[8].collider.position.y

                            //grab power ups into the field
                            for (let i = 0, len = powerUp.length; i < len; ++i) {
                                if (powerUp[i].cycle < 10 || !powerUps.canCollect(powerUp[i]) || (tech.isEnergyNoAmmo && powerUp[i].name === "ammo")) continue
                                const dxP = m.fieldPosition.x - powerUp[i].position.x;
                                const dyP = m.fieldPosition.y - powerUp[i].position.y;
                                const dist2 = dxP * dxP + dyP * dyP + 200;
                                const graphicRange = graphicScale * m.fieldRadius
                                if (
                                    dist2 < graphicRange * graphicRange &&
                                    !simulation.isChoosing &&
                                    (tech.isOverHeal || powerUp[i].name !== "heal" || m.maxHealth - m.health > 0.01)
                                    && !simulation.paused
                                ) { //use power up if it is close enough
                                    simulation.ephemera.push({
                                        count: 5, //cycles before it self removes
                                        PposX: powerUp[i].position.x,
                                        PposY: powerUp[i].position.y,
                                        size: powerUp[i].size,
                                        color: powerUp[i].color,
                                        do() {
                                            this.count--
                                            if (this.count < 0) simulation.removeEphemera(this)
                                            ctx.beginPath();
                                            ctx.arc(this.PposX, this.PposY, this.size * (this.count + 2) / 7, 0, 2 * Math.PI);
                                            ctx.fillStyle = this.color
                                            ctx.fill();
                                        },
                                    })

                                    powerUps.onPickUp(powerUp[i]);
                                    powerUp[i].effect();
                                    Matter.Composite.remove(engine.world, powerUp[i]);
                                    powerUp.splice(i, 1);
                                    break; //because the array order is messed up after splice
                                }
                            }

                            let radiusGoal, radiusSmooth, drainPassive
                            if (Matter.Query.rayAny(map, m.fieldPosition, player.position)) { //is there something blocking the player's view of the field
                                radiusGoal = 0
                                radiusSmooth = 0.995
                                drainPassive = 1.5 * m.fieldRegen * m.fieldUpgrades[8].drain
                            } else {
                                radiusGoal = Math.max(50, 250 - 2 * m.fieldUpgrades[8].collider.speed)
                                radiusSmooth = 0.97
                                drainPassive = m.fieldRegen * m.fieldUpgrades[8].drain
                            }
                            if (tech.isNoPilotCost) drainPassive = 0
                            m.fieldRadius = m.fieldRadius * radiusSmooth + radiusGoal * (1 - radiusSmooth)

                            //track velocity change for calculating block energy drain
                            const speedChange = Math.max(0, m.fieldUpgrades[8].collider.speed - m.fieldUpgrades[8].collider.lastSpeed)
                            m.fieldUpgrades[8].collider.lastSpeed = m.fieldUpgrades[8].collider.speed

                            if (m.energy >= drainPassive) {
                                m.energy -= drainPassive;
                                m.fieldUpgrades[8].fieldMass = 1
                                const radius2 = m.fieldRadius * m.fieldRadius
                                const guided = tech.isPilotMerge ? [] : null
                                for (let i = 0, len = body.length; i < len; ++i) {
                                    if (Vector.magnitudeSquared(Vector.sub(body[i].position, m.fieldPosition)) < radius2 && m.fieldUpgrades[8].canGuide(body[i])) {
                                        const drainBlock = m.fieldUpgrades[8].drain * speedChange * body[i].mass * 0.000095
                                        if (m.energy > drainBlock) {
                                            m.energy -= drainBlock;
                                            m.fieldUpgrades[8].guide(body[i], 0.8)
                                            m.fieldUpgrades[8].fieldMass += body[i].mass
                                            guided?.push(body[i])
                                            if (m.standingOn === body[i] && m.onGround) {
                                                //try to stop the walk animation
                                                m.walk_cycle -= m.flipLegs * m.Vx
                                                m.stepSize = 0
                                                //extra stability
                                                Matter.Body.setAngularVelocity(body[i], body[i].angularVelocity * 0)
                                                //match velocity upto a change of 10 per cycle
                                                const limit = 10
                                                const vx = m.side(player.velocity)
                                                const deltaV = Math.max(-limit, Math.min(m.side(m.fieldUpgrades[8].collider.velocity) - vx, limit))
                                                m.setVelocity(vx + deltaV, m.down(player.velocity))
                                            }

                                        } else {
                                            m.fieldCDcycle = m.cycle + 60;
                                            m.fieldOn = false
                                            m.fieldRadius = 0
                                            break
                                        }
                                    }
                                }
                                if (guided) m.fieldUpgrades[8].compress(guided)
                                for (let i = 0, len = bullet.length; i < len; ++i) { //slow bullets are guided too, without costing energy
                                    if (!bullet[i].botType && bullet[i].speed < 30 && Vector.magnitudeSquared(Vector.sub(bullet[i].position, m.fieldPosition)) < radius2 && !bullet[i].isNotHoldable && bullet[i].collisionFilter.mask !== 0) {
                                        m.fieldUpgrades[8].guide(bullet[i], 0.99)
                                    }
                                }

                                const rotate = m.cycle * 0.008;
                                m.fieldPhase += 0.2
                                const off1 = 1 + 0.06 * Math.sin(m.fieldPhase);
                                const off2 = 1 - 0.06 * Math.sin(m.fieldPhase);
                                ctx.beginPath();
                                ctx.ellipse(m.fieldPosition.x, m.fieldPosition.y, graphicScale * m.fieldRadius * off1, graphicScale * m.fieldRadius * off2, rotate, 0, 2 * Math.PI);
                                ctx.globalCompositeOperation = "exclusion";
                                ctx.fillStyle = "#fff";
                                ctx.fill();
                                ctx.globalCompositeOperation = "source-over";
                                ctx.beginPath();
                                ctx.ellipse(m.fieldPosition.x, m.fieldPosition.y, graphicScale * m.fieldRadius * off1, graphicScale * m.fieldRadius * off2, rotate, 0, 2 * Math.PI * m.energy / m.maxEnergy);
                                if (radiusGoal || m.cycle % 5) {
                                    ctx.strokeStyle = "#000";
                                } else {
                                    ctx.strokeStyle = "#fff";
                                }
                                ctx.lineWidth = 4;
                                ctx.stroke();

                            } else {
                                m.fieldCDcycle = m.cycle + 60;
                                m.fieldOn = false
                                m.fieldRadius = 0
                            }
                        }
                    } else {
                        m.fieldOn = false
                        m.fieldRadius = 0
                    }
                    //grab power ups normally at player too
                    if (input.field) m.grabPowerUp();
                    m.drawRegenEnergy("rgba(0,0,0,0.2)")
                }
            }
        },
        {
            name: "wormhole",
            energyCost() {
                return (tech.isFreeWormHole ? 0.02 : 0.16) + 0.08 * this.manifoldCount()
            },
            manifoldCount() { //how many manifold boosts are active, each lasts 5 seconds after entering a wormhole
                if (!tech.isNewWormHoleDamage) return 0
                let count = 0
                for (let i = 0; i < tech.manifoldEnds.length; i++) if (tech.manifoldEnds[i] > simulation.cycle) count++
                return count
            },
            holonomyDefense() { //holonomy, 0.975x damage taken per player width (60) from the closer wormhole end, down to 0.1x at about 91 widths
                if (!m.hole?.isOn) return 1
                const dist = Math.min(Vector.magnitude(Vector.sub(m.hole.pos1, m.pos)), Vector.magnitude(Vector.sub(m.hole.pos2, m.pos)))
                return Math.max(0.1, 0.975 ** (dist / 60))
            },
            holonomyProgress() { //parallel transport, 0 at a wormhole end, 1 at holonomy's 0.1x limit
                return (1 - this.holonomyDefense()) / 0.9
            },
            teleportUp(rayResults) { //↓↓↓↑↓ put the player on the highest open ledge the ray hit
                rayResults.sort((a, b) => b.body.position.y - a.body.position.y)
                for (let i = 0, len = Math.min(10, rayResults.length); i < len; i++) {
                    const h = rayResults[i].body.bounds.min.y
                    if (!Matter.Query.rayAny(map, { x: m.pos.x, y: h }, { x: m.pos.x, y: h - 150 }, 50)) {
                        simulation.translatePlayerAndCamera({ x: m.pos.x, y: h - 90 })
                        return true
                    }
                }
                return false
            },
            eatBlock(index, exit) { //a block shrank away inside a wormhole, exit is the end it didn't fall into
                Matter.Composite.remove(engine.world, body[index]);
                body.splice(index, 1);
                m.fieldRange *= 0.8
                if (m.coupling > 0) {
                    m.addEnergy(0.03 * m.coupling * level.isReducedRegen)
                    for (let i = 0, len = Math.min(15, m.coupling / 5); i < len; i++) simulation.energyGenGraphic()
                }
                if (tech.isWormholeWorms) { //transdimensional worms
                    const velocity = Vector.mult(Vector.rotate(m.hole.unit, Math.PI / 2), exit === m.hole.pos2 ? -10 : 10) //out of the exit, away from the other end
                    for (let i = 0, len = 1 + Math.floor(4 * Math.random()); i < len; i++) {
                        b.worm(Vector.add(exit, Vector.rotate({ x: m.fieldRange * 0.4, y: 0 }, 2 * Math.PI * Math.random())))
                        const worm = bullet[bullet.length - 1]
                        worm.isInHole = true //already went through, so geodesics doesn't send it back
                        Matter.Body.setVelocity(worm, velocity);
                    }
                }
                if (tech.isBlockDup && tech.blockDupCount < 0.4) {
                    tech.blockDupCount += 0.02
                    simulation.inGameConsole(`<span class='color-var'>duplicationChance</span><span class='color-symbol'>++</span> <em>//${(tech.blockDupCount * 100).toFixed(0)}% for anyon</em>`);
                }
            },
            radiate(where) { //Hawking radiation, leave a radioactive zone where you entered the wormhole, based on neutron bomb
                simulation.ephemera.push({
                    onLevel: level.onLevel,
                    position: { x: where.x, y: where.y },
                    damageRadius: 100,
                    maxDamageRadius: 350,
                    do() {
                        if (!m.alive || this.onLevel !== level.onLevel) {
                            simulation.removeEphemera(this)
                            return
                        }
                        if (!m.isTimeDilated) { //stay paused with bullets while time is frozen, like invariant
                            this.damageRadius = this.damageRadius * 0.85 + 0.15 * this.maxDamageRadius //smooth radius towards max
                            this.maxDamageRadius -= 1
                            if (this.damageRadius < 15) {
                                simulation.removeEphemera(this)
                                return
                            }
                            //aoe damage to player
                            if (Vector.magnitude(Vector.sub(player.position, this.position)) < this.damageRadius) {
                                const DRAIN = (tech.isRadioactiveResistance ? 0.0025 * 0.2 : 0.0025)
                                if (m.energy > DRAIN) {
                                    if (m.immuneCycle < m.cycle) m.energy -= DRAIN
                                } else {
                                    m.energy = 0;
                                    m.takeDamage((tech.isRadioactiveResistance ? 0.00016 * 0.2 : 0.00016) * tech.radioactiveDamage * spawn.dmgToPlayerByLevelsCleared())
                                }
                            }
                            //aoe damage to mobs
                            const dmg = 0.15 * tech.radioactiveDamage
                            for (let i = 0, len = mob.length; i < len; i++) {
                                if (Vector.magnitude(Vector.sub(mob[i].position, this.position)) < this.damageRadius + mob[i].radius) {
                                    const mobDmg = Matter.Query.rayAny(map, mob[i].position, this.position) ? 0.2 * dmg : dmg //reduce damage if a wall is in the way
                                    mob[i].damage(mob[i].shield ? mobDmg * 3 : mobDmg);
                                    mob[i].locatePlayer();
                                }
                            }
                        }
                        ctx.beginPath();
                        ctx.arc(this.position.x, this.position.y, this.damageRadius, 0, 2 * Math.PI);
                        ctx.globalCompositeOperation = "lighter"
                        ctx.fillStyle = `rgba(25,139,170,${0.2 + 0.06 * Math.random()})`;
                        ctx.fill();
                        ctx.globalCompositeOperation = "source-over"
                    },
                })
            },
            descriptionFunction() {
                return `use <strong>${(100 * this.energyCost()).toFixed(0)}</strong> <strong class='energy' data-help='energy'>energy</strong> to enter a <strong class='color-worm' data-help='wormhole'>wormhole</strong><br><strong>+8%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> <strong>power ups</strong><br><strong>8</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">↓↓↓↑↓</em>`
            },
            keyLog: [null, null, null, null, null],
            effect: function () {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[9].keyLog.shift() //remove first element
                    m.fieldUpgrades[9].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowDown"]
                    const patternB = [input.key.down, input.key.down, input.key.down, input.key.up, input.key.down,]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    const drain = m.fieldUpgrades[9].energyCost()
                    if (m.energy > drain && (arraysEqual(m.fieldUpgrades[9].keyLog, patternA) || arraysEqual(m.fieldUpgrades[9].keyLog, patternB))) {
                        m.energy -= drain
                        const rayResults = Matter.Query.ray(map, m.pos, { x: m.pos.x, y: m.pos.y - 10000 }, 50)
                        let hasTeleported = false
                        if (rayResults.length) { //teleport up to the highest open ledge
                            hasTeleported = m.fieldUpgrades[9].teleportUp(rayResults)
                            if (hasTeleported) simulation.nextStep(() => { Matter.Body.setVelocity(player, { x: 0, y: 0 }); });
                        } else { //nothing above, so check below
                            const rayResultsDown = Matter.Query.ray(map, m.pos, { x: m.pos.x, y: m.pos.y + 10000 }, 50)
                            if (rayResultsDown.length) {
                                hasTeleported = m.fieldUpgrades[9].teleportUp(rayResultsDown)
                                if (hasTeleported) Matter.Body.setVelocity(player, { x: 0, y: 0 });
                            }
                        }
                        if (!hasTeleported) simulation.translatePlayerAndCamera({ x: m.pos.x, y: player.position.y - 20 }) //show failure as a short teleport
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldMeterColor = "#bbf"
                m.duplicateChance = 0.08
                m.fieldRange = 0
                powerUps.setPowerUpMode(); //needed after adjusting duplication chance

                m.hold = function () {
                    if (m.hole.isOn) { //m.hole is reset in m.setHoldDefaults()
                        if (tech.isParallelTransport && m.energy < m.maxEnergy) m.addEnergy(0.05 / 60 * m.maxEnergy * level.isReducedRegen * m.fieldUpgrades[9].holonomyProgress()) //up to 5% max energy per second
                        // draw holes
                        m.fieldRange = 0.97 * m.fieldRange + 0.03 * (50 + 10 * Math.sin(simulation.cycle * 0.025))
                        const semiMajorAxis = m.fieldRange + 30
                        const edge1a = Vector.add(Vector.mult(m.hole.unit, semiMajorAxis), m.hole.pos1)
                        const edge1b = Vector.add(Vector.mult(m.hole.unit, -semiMajorAxis), m.hole.pos1)
                        const edge2a = Vector.add(Vector.mult(m.hole.unit, semiMajorAxis), m.hole.pos2)
                        const edge2b = Vector.add(Vector.mult(m.hole.unit, -semiMajorAxis), m.hole.pos2)
                        ctx.beginPath();
                        ctx.moveTo(edge1a.x, edge1a.y)
                        ctx.bezierCurveTo(m.hole.pos1.x, m.hole.pos1.y, m.hole.pos2.x, m.hole.pos2.y, edge2a.x, edge2a.y);
                        ctx.lineTo(edge2b.x, edge2b.y)
                        ctx.bezierCurveTo(m.hole.pos2.x, m.hole.pos2.y, m.hole.pos1.x, m.hole.pos1.y, edge1b.x, edge1b.y);
                        ctx.fillStyle = `rgba(255,255,255,${200 / m.fieldRange / m.fieldRange})`
                        ctx.fill();
                        ctx.beginPath();
                        ctx.ellipse(m.hole.pos1.x, m.hole.pos1.y, m.fieldRange, semiMajorAxis, m.hole.angle, 0, 2 * Math.PI)
                        ctx.ellipse(m.hole.pos2.x, m.hole.pos2.y, m.fieldRange, semiMajorAxis, m.hole.angle, 0, 2 * Math.PI)
                        ctx.fillStyle = `rgba(255,255,255,${32 / m.fieldRange})`
                        ctx.fill();

                        //suck power ups
                        for (let i = 0, len = powerUp.length; i < len; ++i) {
                            if (!powerUps.canCollect(powerUp[i])) continue
                            //which hole is closer
                            const dxP1 = m.hole.pos1.x - powerUp[i].position.x;
                            const dyP1 = m.hole.pos1.y - powerUp[i].position.y;
                            const dxP2 = m.hole.pos2.x - powerUp[i].position.x;
                            const dyP2 = m.hole.pos2.y - powerUp[i].position.y;
                            let dxP, dyP, dist2
                            if (dxP1 * dxP1 + dyP1 * dyP1 < dxP2 * dxP2 + dyP2 * dyP2) {
                                dxP = dxP1
                                dyP = dyP1
                            } else {
                                dxP = dxP2
                                dyP = dyP2
                            }
                            dist2 = dxP * dxP + dyP * dyP;
                            if (dist2 < 600000) {
                                powerUp[i].force.x += 4 * (dxP / (dist2 + 200)) * powerUp[i].mass; // float towards hole
                                powerUp[i].force.y += 4 * (dyP / (dist2 + 200)) * powerUp[i].mass - powerUp[i].mass * simulation.g; //negate gravity
                                Matter.Body.setVelocity(powerUp[i], { x: powerUp[i].velocity.x * 0.05, y: powerUp[i].velocity.y * 0.05 });
                                if (dist2 < 1000 && !simulation.isChoosing && !simulation.paused) { //use power up if it is close enough
                                    simulation.ephemera.push({
                                        count: 5, //cycles before it self removes
                                        PposX: powerUp[i].position.x,
                                        PposY: powerUp[i].position.y,
                                        size: powerUp[i].size,
                                        color: powerUp[i].color,
                                        do() {
                                            this.count--
                                            if (this.count < 0) simulation.removeEphemera(this)
                                            ctx.beginPath();
                                            ctx.arc(this.PposX, this.PposY, Math.max(1, this.size * (this.count + 1) / 7), 0, 2 * Math.PI);
                                            ctx.fillStyle = this.color
                                            ctx.fill();
                                        },
                                    })

                                    m.fieldRange *= 0.8
                                    powerUps.onPickUp(powerUp[i]);
                                    powerUp[i].effect();
                                    Matter.Composite.remove(engine.world, powerUp[i]);
                                    powerUp.splice(i, 1);
                                    break; //because the array order is messed up after splice
                                }
                            }
                        }
                        //suck and shrink blocks
                        const suckRange = 500
                        const shrinkRange = 100
                        const shrinkScale = 0.97;
                        const slowScale = 0.9
                        for (let i = 0, len = body.length; i < len; i++) {
                            if (!body[i].isNotHoldable && !body[i].isInvulnerable && !body[i].isStatic && !b.isMineBlock(body[i])) {
                                const dist1 = Vector.magnitude(Vector.sub(m.hole.pos1, body[i].position))
                                const dist2 = Vector.magnitude(Vector.sub(m.hole.pos2, body[i].position))
                                const hole = dist1 < dist2 ? m.hole.pos1 : m.hole.pos2 //closer hole
                                const dist = Math.min(dist1, dist2)
                                if (dist < suckRange) {
                                    const pull = Vector.normalise(Vector.sub(hole, body[i].position))
                                    const slow = Vector.mult(body[i].velocity, slowScale)
                                    Matter.Body.setVelocity(body[i], Vector.add(slow, pull));
                                    //shrink
                                    if (!body[i].isImmutable && Vector.magnitude(Vector.sub(hole, body[i].position)) < shrinkRange) {
                                        Matter.Body.scale(body[i], shrinkScale, shrinkScale);
                                        if (body[i].mass < 0.05) {
                                            m.fieldUpgrades[9].eatBlock(i, hole === m.hole.pos1 ? m.hole.pos2 : m.hole.pos1) //worms come out of the opposite end
                                            break
                                        }
                                    }
                                }
                            }
                        }
                        if (tech.isWormHoleBullets) {
                            //teleport bullets
                            for (let i = 0, len = bullet.length; i < len; ++i) { //teleport bullets from hole1 to hole2
                                if (!bullet[i].botType && !bullet[i].isInHole) { //don't teleport bots
                                    if (Vector.magnitude(Vector.sub(m.hole.pos1, bullet[i].position)) < m.fieldRange) { //find if bullet is touching hole1
                                        Matter.Body.setPosition(bullet[i], Vector.add(m.hole.pos2, Vector.sub(m.hole.pos1, bullet[i].position)));
                                        m.fieldRange += 5
                                        bullet[i].isInHole = true
                                    } else if (Vector.magnitude(Vector.sub(m.hole.pos2, bullet[i].position)) < m.fieldRange) { //find if bullet is touching hole1
                                        Matter.Body.setPosition(bullet[i], Vector.add(m.hole.pos1, Vector.sub(m.hole.pos2, bullet[i].position)));
                                        m.fieldRange += 5
                                        bullet[i].isInHole = true
                                    }
                                }
                            }
                            // mobs get pushed away
                            for (let i = 0, len = mob.length; i < len; i++) {
                                if (Vector.magnitude(Vector.sub(m.hole.pos1, mob[i].position)) < 200) {
                                    const pull = Vector.mult(Vector.normalise(Vector.sub(m.hole.pos1, mob[i].position)), -0.07)
                                    Matter.Body.setVelocity(mob[i], Vector.add(mob[i].velocity, pull));
                                }
                                if (Vector.magnitude(Vector.sub(m.hole.pos2, mob[i].position)) < 200) {
                                    const pull = Vector.mult(Vector.normalise(Vector.sub(m.hole.pos2, mob[i].position)), -0.07)
                                    Matter.Body.setVelocity(mob[i], Vector.add(mob[i].velocity, pull));
                                }
                            }
                        }
                    }
                    if (m.fieldCDcycle < m.cycle) {
                        const scale = 40
                        const justPastMouse = Vector.add(Vector.mult(Vector.normalise(Vector.sub(simulation.mouseInGame, m.pos)), 25), simulation.mouseInGame) //used to see if the wormhole will collide with wall
                        const sub = Vector.sub(simulation.mouseInGame, m.pos)
                        const drain = m.fieldUpgrades[9].energyCost()
                        if (input.field) {
                            if (tech.isWormHolePause) { //invariant
                                if (m.immuneCycle < m.cycle + 1) m.immuneCycle = m.cycle + 1; //player is immune to damage for 1 cycle
                                m.freezeTime()
                                m.setVelocity(0, -55 * player.mass * simulation.g) //keep player frozen, undo gravity before it is added
                                player.force.x = 0
                                player.force.y = 0
                            }

                            m.grabPowerUp();
                            const unit = Vector.perp(Vector.normalise(sub))
                            const where = { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }
                            m.fieldRange = 0.97 * m.fieldRange + 0.03 * (50 + 10 * Math.sin(simulation.cycle * 0.025))
                            const edge2a = Vector.add(Vector.mult(unit, 1.5 * m.fieldRange), simulation.mouseInGame)
                            const edge2b = Vector.add(Vector.mult(unit, -1.5 * m.fieldRange), simulation.mouseInGame)
                            //draw possible wormhole
                            ctx.beginPath();
                            ctx.moveTo(where.x, where.y)
                            ctx.bezierCurveTo(where.x, where.y, simulation.mouseInGame.x, simulation.mouseInGame.y, edge2a.x, edge2a.y);
                            ctx.moveTo(where.x, where.y)
                            ctx.bezierCurveTo(where.x, where.y, simulation.mouseInGame.x, simulation.mouseInGame.y, edge2b.x, edge2b.y);

                            if (
                                m.energy > drain &&
                                (tech.isWormholeMapIgnore || !Matter.Query.rayAny(map, m.pos, justPastMouse)) &&
                                !Matter.Query.rayAny(map, { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y - scale }, { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y + scale }, scale)
                            ) {
                                m.hole.isReady = true;
                                ctx.lineWidth = 1
                                ctx.strokeStyle = "#000"
                                ctx.stroke();
                            } else {
                                m.hole.isReady = false;
                                ctx.lineWidth = 1
                                ctx.strokeStyle = "#000"
                                ctx.lineDashOffset = 30 * Math.random()
                                ctx.setLineDash([20, 40]);
                                ctx.stroke();
                                ctx.setLineDash([]);
                            }
                        } else {
                            if (tech.isWormHolePause && m.isTimeDilated) m.wakeCheck();
                            //make new wormhole
                            if (
                                m.hole.isReady && m.energy > drain &&
                                (tech.isWormholeMapIgnore || !Matter.Query.rayAny(map, m.pos, justPastMouse)) &&
                                !Matter.Query.rayAny(map, { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y - scale }, { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y + scale }, scale)
                            ) {
                                m.energy -= drain
                                m.hole.isReady = false;
                                m.fieldRange = 0
                                if (tech.isWormholeMapIgnore) {
                                    simulation.translatePlayerAndCamera(simulation.mouseInGame) //too jerky
                                } else {
                                    Matter.Body.setPosition(player, simulation.mouseInGame);
                                }
                                m.buttonCD_jump = 0 //this might fix a bug with jumping

                                const velocity = Vector.mult(Vector.normalise(sub), 15)
                                Matter.Body.setVelocity(player, { x: velocity.x, y: velocity.y - 5 }); //an extra vertical kick so the player hangs in place longer

                                if (m.immuneCycle < m.cycle + 5) m.immuneCycle = m.cycle + 5; //player is immune to damage for 1/4 seconds 
                                // move bots to player
                                for (let i = 0; i < bullet.length; i++) {
                                    if (bullet[i].botType) {
                                        Matter.Body.setPosition(bullet[i], Vector.add(player.position, {
                                            x: 250 * (Math.random() - 0.5),
                                            y: 250 * (Math.random() - 0.5)
                                        }));
                                        Matter.Body.setVelocity(bullet[i], {
                                            x: 0,
                                            y: 0
                                        });
                                    }
                                }
                                //set holes
                                m.hole.isOn = true;
                                m.hole.pos1.x = m.pos.x
                                m.hole.pos1.y = m.pos.y
                                m.hole.pos2.x = player.position.x
                                m.hole.pos2.y = player.position.y
                                m.hole.angle = Math.atan2(sub.y, sub.x)
                                m.hole.unit = Vector.perp(Vector.normalise(sub))
                                if (tech.isWormholeRadiation) m.fieldUpgrades[9].radiate(m.hole.pos1)
                                if (tech.isNewWormHoleDamage) { //manifold, the boost is stored as an end cycle so it saves with the run
                                    tech.manifoldEnds = tech.manifoldEnds.filter(end => end > simulation.cycle)
                                    tech.manifoldEnds.push(simulation.cycle + 300)
                                    const ringPosition = 1 / 12 + Math.random() * 5 / 6;
                                    // Invert the Bezier's length fraction (3t^2 - 2t^3) once per ring.
                                    const ringT = 0.5 - Math.sin(Math.asin(1 - 2 * ringPosition) / 3);
                                    const ringWidth = 1 - 3 * ringT * (1 - ringT);
                                    simulation.ephemera.push({
                                        count: 300, //cycles before it self removes
                                        do() {
                                            this.count--
                                            if (this.count < 0) {
                                                simulation.removeEphemera(this)
                                            } else if (!simulation.isTimeSkipping && m.alive && m.fieldMode === 9 && m.hole.isOn) {
                                                ctx.save();
                                                ctx.beginPath();
                                                // Match the tube's local half-width as the wormhole animates.
                                                const radius = (m.fieldRange + 30) * ringWidth;
                                                const x = m.hole.pos1.x + (m.hole.pos2.x - m.hole.pos1.x) * ringPosition;
                                                const y = m.hole.pos1.y + (m.hole.pos2.y - m.hole.pos1.y) * ringPosition;
                                                ctx.ellipse(x, y, radius, radius * 0.3, m.hole.angle + Math.PI / 2, 0, 2 * Math.PI);
                                                ctx.strokeStyle = "#555";//"#fff";
                                                // Follow the tube's inverse-square opacity, mapped to 50-100%.
                                                const tubeOpacity = 200 / Math.max(1, m.fieldRange * m.fieldRange);
                                                ctx.globalAlpha = 0.5 + 0.5 * Math.max(0, Math.min(1, (tubeOpacity - 200 / 3600) / (200 / 1600 - 200 / 3600)));
                                                ctx.lineWidth = 1;
                                                ctx.stroke();
                                                ctx.restore();
                                            }
                                        },
                                    })
                                }
                                if (tech.isWormholeDamage || tech.isSpaghettification) {
                                    const hits = Matter.Query.ray(mob, m.pos, simulation.mouseInGame, 100);
                                    // Cosmic string's 420 cycles produce 14 base radiation ticks.
                                    for (let i = 0; i < hits.length; i++) {
                                        const target = hits[i].body;
                                        if (target.alive) {
                                            if (tech.isSpaghettification) {
                                                if (!target.isInvulnerable) target.damage(16 * Vector.magnitude(sub) / 1000);
                                            } else {
                                                mobs.statusDoT(target, 1, 420);
                                                mobs.statusStun(target, 360);
                                            }
                                        }
                                    }
                                }

                            }
                        }
                    }
                    m.drawRegenEnergy()
                }
            },
        },
        {
            name: "grappling hook",
            onExit() {
                for (let i = bullet.length - 1; i >= 0; i--) {
                    const hook = bullet[i]
                    if (!hook.isGrapple) continue
                    hook.onClear()
                    Matter.Composite.remove(engine.world, hook)
                    bullet.splice(i, 1)
                }
            },
            descriptionFunction() {
                return `use <strong class='energy' data-help='energy'>energy</strong> to fire a hook that <strong>pulls</strong> you<br><strong>0.5x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br><strong>9</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">←↓→→↓←</em>`
            },
            keyLog: [null, null, null, null, null, null],
            effect: () => {
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    if (event.repeat) return //holding a key down doesn't count as pressing it again
                    m.fieldUpgrades[10].keyLog.shift() //remove first element
                    m.fieldUpgrades[10].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft"]
                    const patternB = [input.key.left, input.key.down, input.key.right, input.key.right, input.key.down, input.key.left]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (m.fieldCDcycle < m.cycle && m.energy > 0.02 && !m.isHolding && !simulation.paused && !bullet.some(who => who.isSlack) && (arraysEqual(m.fieldUpgrades[10].keyLog, patternA) || arraysEqual(m.fieldUpgrades[10].keyLog, patternB))) {
                        //←↓→→↓← fire a slack line that attaches without pulling until you press field
                        m.energy -= 0.02
                        const r = 40
                        b.grapple({ x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }, m.angle, true)
                        if (m.fieldCDcycle < m.cycle + 20) m.fieldCDcycle = m.cycle + 20
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);

                m.fieldFire = true;
                m.fieldHarmReduction = 0.5;
                m.grabPowerUpRange2 = 300000 //default is 200000

                m.hold = function () {
                    if (m.isHolding) {
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        m.throwBlock();
                    } else if (input.field) {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        if (m.fieldCDcycle < m.cycle && !bullet.some(who => who.isSlack)) { //pressing field with a slack line out pulls you along it instead of firing a new hook
                            if (m.energy > 0.02) m.energy -= 0.02
                            const r = 40
                            b.grapple({ x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }, m.angle)
                            if (m.fieldCDcycle < m.cycle + 20) m.fieldCDcycle = m.cycle + 20
                        }
                        //cap velocity to prevent clipping, maybe...
                        if (player.speed > 100) Matter.Body.setVelocity(player, Vector.mult(Vector.normalise(player.velocity), 100));
                        m.grabPowerUp();
                    } else {
                        m.holdingTarget = null; //clears holding target (this is so you only pick up right after the field button is released and a hold target exists)
                        if (tech.isHookDefense && m.energy > 0.15 && m.fieldCDcycle < m.cycle) {
                            const range = 300
                            for (let i = 0; i < mob.length; i++) {
                                if (!mob[i].isBadTarget &&
                                    !mob[i].isInvulnerable &&
                                    Vector.magnitude(Vector.sub(m.pos, mob[i].position)) < range &&
                                    !Matter.Query.rayAny(map, m.pos, mob[i].position)
                                ) {
                                    m.energy -= 0.1
                                    if (m.fieldCDcycle < m.cycle + 20) m.fieldCDcycle = m.cycle + 20
                                    const angle = Math.atan2(mob[i].position.y - player.position.y, mob[i].position.x - player.position.x);
                                    b.harpoon(m.pos, mob[i], angle, 0.75, true, 20, false) // harpoon(where, target, angle = m.angle, harpoonSize = 1, isReturn = false, totalCycles = 35, isReturnAmmo = true, thrust = 0.1) {
                                    bullet[bullet.length - 1].drain = 0
                                    const maxCount = 6
                                    for (let j = maxCount - 1; j > 0; j--) {
                                        b.harpoon(m.pos, mob[i], angle + j * 2 * Math.PI / maxCount, 0.75, true, 10, false)
                                        bullet[bullet.length - 1].drain = 0
                                    }
                                    break
                                }
                            }
                            ctx.beginPath();
                            ctx.arc(m.pos.x, m.pos.y, range, 0, 2 * Math.PI);
                            ctx.strokeStyle = "#000";
                            ctx.lineWidth = 0.25;
                            ctx.setLineDash([10, 30]);
                            ctx.stroke();
                            ctx.setLineDash([]);
                        }
                    }
                    m.drawRegenEnergy() //
                }
            }
        },
        {
            name: "portal",
            isLoreField: true, //only given on the final lore run, and in experiment mode after testing is unlocked
            portals: null, //the portal pair on this level, see level.surfacePortal()
            isFireHeld: false, //one cyan portal per press of the fire button
            isFieldHeld: false, //one orange portal per press of the field button
            pickUpQueue: [], //power ups that fell into a portal, { who, to } where to is the other portal, used in m.hold
            pressCycle: [null, null], //when fire and field were pressed, a portal is placed when they're let go
            holdCycles: 10, //holding a button this long looks for blocks to pick up instead of only placing a portal
            isPreview: false, //↑↓↑↓↑ turns the views through the portals on and off, see surfacePortal drawViews()
            keyLog: [null, null, null, null, null],
            energyCost() {
                return tech.isFreeWormHole ? 0.02 : 0.1
            },
            size() { //scales the portal width
                return tech.isLargePortal ? 1.5 : tech.isSmallPortal ? 0.8 : 1
            },
            text(isPlural = false) { //the cyan and orange keyword
                return `<strong class='color-portal' data-help='portal'><span>por</span><span>tal${isPlural ? "s" : ""}</span></strong>`
            },
            descriptionFunction() {
                return `use <strong>${(100 * this.energyCost()).toFixed(0)}</strong> <strong class='energy' data-help='energy'>energy</strong> to place ${this.text(true)}<br><strong>0.5x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>, but you can't use ${powerUps.orb.gun()}<br><strong>8</strong> <strong class='energy' data-help='energy'>energy</strong> per second<em style ="float: right; font-family: monospace;font-size:1rem;color:#fff;">↑↓↑↓↑</em>`
            },
            getPortals() { //level.start() clears the portals, so make a new pair when needed
                if (!this.portals || !level.surfacePortals.includes(this.portals)) {
                    this.portals = level.surfacePortal()
                    this.portals.isViewOn = this.isPreview
                    this.portals.onPlayerExit = () => this.playerExit()
                    this.portals.onPowerUpEnter = (who, to) => { if (!this.pickUpQueue.some(item => item.who === who)) this.pickUpQueue.push({ who, to }) }
                    this.pickUpQueue = []
                }
                return this.portals
            },
            cancelPresses() { //forget fire and field presses, so a click on a menu doesn't place a portal
                this.isFireHeld = true
                this.isFieldHeld = true
                this.pressCycle = [null, null]
            },
            clear() { //remove the portals, when switching to another field
                if (this.portals) {
                    const index = level.surfacePortals.indexOf(this.portals)
                    if (index > -1) level.surfacePortals.splice(index, 1)
                    this.portals = null
                }
            },
            fire(portals, index) { //index 0 is the cyan portal and 1 is the orange portal
                const cost = this.energyCost()
                const start = { x: m.pos.x, y: m.pos.y }
                const target = { x: simulation.mouseInGame.x, y: simulation.mouseInGame.y }
                const isPlaced = m.energy > cost && portals.placeAlongRay(index, start, target, this.size())
                const end = portals.ends[index]
                if (isPlaced) m.energy -= cost
                const color = end.color
                const stop = isPlaced ? { x: end.position.x, y: end.position.y } : Vector.add(start, Vector.mult(Vector.normalise(Vector.sub(target, start)), 150))
                simulation.ephemera.push({ //a quick beam to the new portal, or a short dashed beam if it didn't fit
                    count: 10,
                    do() {
                        this.count--
                        if (this.count < 0) simulation.removeEphemera(this)
                        ctx.beginPath()
                        ctx.moveTo(start.x, start.y)
                        ctx.lineTo(stop.x, stop.y)
                        ctx.strokeStyle = isPlaced ? color + `${0.05 * this.count})` : `rgba(0,0,0,${0.03 * this.count})`
                        ctx.lineWidth = isPlaced ? 4 : 2
                        if (!isPlaced) ctx.setLineDash([10, 15])
                        ctx.stroke()
                        ctx.setLineDash([])
                    },
                })
            },
            pickUp({ who, to }) { //use a power up that fell into a portal, like a wormhole does
                if (!powerUps.canCollect(who)) return
                simulation.ephemera.push({
                    count: 5, //cycles before it self removes
                    PposX: who.position.x,
                    PposY: who.position.y,
                    size: who.size,
                    color: who.color,
                    do() {
                        this.count--
                        if (this.count < 0) simulation.removeEphemera(this)
                        ctx.beginPath();
                        ctx.arc(this.PposX, this.PposY, Math.max(1, this.size * (this.count + 1) / 7), 0, 2 * Math.PI);
                        ctx.fillStyle = this.color
                        ctx.fill();
                    },
                })
                powerUps.onPickUp(who);
                const canDuplicate = tech.isPortalDuplicate && !who.isPortalCopy && !who.isPortalProcessed
                if (canDuplicate) who.isPortalProcessed = true //a heal's unused health keeps this spent roll
                who.effect();
                Matter.Composite.remove(engine.world, who);
                const index = powerUp.indexOf(who)
                if (index > -1) powerUp.splice(index, 1);
                if (canDuplicate && Math.random() < 0.33) { //beam splitter, a copy comes out of the other portal
                    const where = Vector.add(to.position, Vector.mult(to.unit, who.size + 10))
                    powerUps.directSpawn(where.x, where.y, who.name, false, who.size, true)
                    const copy = powerUp[powerUp.length - 1]
                    if (copy && copy.name === who.name) {
                        copy.isPortalCopy = true //copies don't make more copies
                        Matter.Body.setVelocity(copy, Vector.add(Vector.mult(to.unit, 8), { x: 2 * (Math.random() - 0.5), y: 2 * (Math.random() - 0.5) }))
                    }
                }
            },
            playerExit() { //after the player comes out of a portal
                if (tech.isSmallPortal && m.immuneCycle < m.cycle + 240) m.immuneCycle = m.cycle + 240 //quantum foam, 4 seconds of invulnerability
                if (m.coupling > 0 && !tech.isNoEnergyRegen) { //coupling
                    m.energy += 0.01 * m.coupling * level.isReducedRegen //not m.addEnergy(), going through a portal makes you briefly immune, which blocks it
                    for (let i = 0, len = Math.min(15, m.coupling / 5); i < len; i++) simulation.energyGenGraphic()
                }
                if (tech.isCloakHealLastHit && m.lastHit > 0) { //patch
                    const heal = Math.min(0.75 * m.lastHit, m.energy)
                    m.addHealth(heal);
                    m.lastHit = 0
                    simulation.drawList.push({ x: player.position.x, y: player.position.y, radius: Math.sqrt(heal) * 200, color: "rgba(0,255,200,0.6)", time: 16 });
                }
                if (tech.isCloakStun) { //dazzler
                    const range = 500
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (!mob[i].isBadTarget && Vector.magnitude(Vector.sub(mob[i].position, player.position)) < range && !Matter.Query.rayAny(map, mob[i].position, player.position)) {
                            mobs.statusStun(mob[i], 120)
                        }
                    }
                    simulation.drawList.push({ x: player.position.x, y: player.position.y, radius: range, color: "rgba(255,255,255,0.2)", time: 8 });
                }
            },
            effect: () => {
                m.fieldMeterColor = "#ff8800"
                m.fieldRange = 0
                m.fieldHarmReduction = 0.5
                m.fieldUpgrades[11].cancelPresses() //a click that picked this field doesn't also place a portal
                //store event function so it can be found and removed in m.setField()
                m.fieldEvent = function (event) {
                    m.fieldUpgrades[11].keyLog.shift() //remove first element
                    m.fieldUpgrades[11].keyLog.push(event.code) //add new key to end
                    const patternA = ["ArrowUp", "ArrowDown", "ArrowUp", "ArrowDown", "ArrowUp"]
                    const patternB = [input.key.up, input.key.down, input.key.up, input.key.down, input.key.up]
                    const arraysEqual = (a, b) => a.length === b.length && a.every((val, i) => val === b[i]);
                    if (arraysEqual(m.fieldUpgrades[11].keyLog, patternA) || arraysEqual(m.fieldUpgrades[11].keyLog, patternB)) {
                        //↑↓↑↓↑ see through the portals
                        const field = m.fieldUpgrades[11]
                        field.keyLog = [null, null, null, null, null] //so ↓↑ doesn't toggle it right back
                        field.isPreview = !field.isPreview
                        if (field.portals) field.portals.isViewOn = field.isPreview
                        simulation.inGameConsole(`portals<span class='color-symbol'>.</span>isViewOn <span class='color-symbol'>=</span> ${field.isPreview} &nbsp; &nbsp; <em style="float: right;font-family: monospace;font-size: 1rem;color: #fff;">↑↓↑↓↑</em>`);
                    }
                }
                window.addEventListener("keydown", m.fieldEvent);
                m.hold = function () {
                    const field = m.fieldUpgrades[11]
                    const portals = field.getPortals()
                    //fire places the cyan portal and field places the orange portal, guns are off, see b.setFireMethod()
                    //a tap places a portal when you let go, holding looks for blocks to pick up, and if there's no block the portal is placed when you let go
                    if (m.isHolding) { //either button charges and throws the block
                        m.drawHold(m.holdingTarget);
                        m.holding();
                        const isField = input.field
                        input.field = input.fire || input.field //m.throwBlock() only checks the field button
                        m.throwBlock();
                        input.field = isField
                        field.pressCycle = [null, null] //buttons used for throwing don't place portals
                    } else {
                        for (let index = 0; index < 2; index++) {
                            const isDown = index === 0 ? input.fire : input.field
                            const wasDown = index === 0 ? field.isFireHeld : field.isFieldHeld
                            if (isDown && !wasDown && m.fieldCDcycle < m.cycle) field.pressCycle[index] = m.cycle
                            if (field.pressCycle[index] === null) continue
                            if (isDown) {
                                if (tech.isWormHolePause) { //invariant, pause time and show where the portal is going
                                    ctx.beginPath()
                                    ctx.moveTo(m.pos.x, m.pos.y)
                                    ctx.lineTo(simulation.mouseInGame.x, simulation.mouseInGame.y)
                                    ctx.strokeStyle = portals.ends[index].color + "0.5)"
                                    ctx.lineWidth = 2
                                    ctx.setLineDash([10, 15])
                                    ctx.stroke()
                                    ctx.setLineDash([])
                                }
                            } else { //let go
                                const isHeld = m.cycle - field.pressCycle[index] >= field.holdCycles
                                field.pressCycle[index] = null
                                if (isHeld && m.holdingTarget) {
                                    m.pickUp()
                                    field.pressCycle = [null, null]
                                    break
                                }
                                field.fire(portals, index)
                            }
                        }
                        const pressed = field.pressCycle.filter(cycle => cycle !== null)
                        if (m.isHolding) {
                            //just picked up a block, keep m.holdingTarget
                        } else if (pressed.length && m.cycle - Math.min(...pressed) >= field.holdCycles) {
                            m.lookForBlock() //highlights the block you'd pick up
                        } else {
                            m.holdingTarget = null
                        }
                    }
                    if (tech.isWormHolePause) {
                        if (!m.isHolding && field.pressCycle.some(cycle => cycle !== null)) { //freeze once even when both portals are being aimed
                            if (m.immuneCycle < m.cycle + 1) m.immuneCycle = m.cycle + 1;
                            m.freezeTime()
                            m.setVelocity(0, -55 * player.mass * simulation.g); //keep player frozen, undo gravity before it is added
                            player.force.x = 0
                            player.force.y = 0
                        } else if (m.isTimeDilated) m.wakeCheck();
                    }
                    field.isFireHeld = input.fire
                    field.isFieldHeld = input.field
                    if (input.fire || input.field) m.grabPowerUp(); //pull in power ups while either button is held, like the wormhole
                    //power ups that fell into a portal, one at a time so choices don't stack up
                    for (let i = field.pickUpQueue.length - 1; i > -1; i--) {
                        if (!powerUp.includes(field.pickUpQueue[i].who)) field.pickUpQueue.splice(i, 1)
                    }
                    if (field.pickUpQueue.length && !simulation.isChoosing && !simulation.paused) field.pickUp(field.pickUpQueue.shift())
                    portals.draw()
                    m.drawRegenEnergy("rgba(0, 166, 187, 0.3)")
                }
            }
        },
    ],
    //************************************************************************************
    //************************************************************************************
    //*************************************  SHIP  ***************************************
    //************************************************************************************
    //************************************************************************************
    isShipMode: false,
    shipMode(thrust = 0.03, drag = 0.99, torque = 1.15, rotationDrag = 0.92) { //  m.shipMode() //thrust = 0.03, drag = 0.99, torque = 1.15, rotationDrag = 0.92
        if (!m.isShipMode) {
            //if wires remove them
            for (let i = 0; i < mob.length; i++) {
                if (!mob[i].freeOfWires) mob[i].freeOfWires = true
            }
            m.isShipMode = true
            // simulation.isCheating = true
            const points = [{
                x: 29.979168754143455,
                y: 4.748337243898336
            },
            {
                x: 27.04503734408824,
                y: 13.7801138209198
            },
            {
                x: 21.462582474874278,
                y: 21.462582475257523
            },
            {
                x: 13.780113820536943,
                y: 27.045037344471485
            },
            {
                x: 4.74833724351507,
                y: 29.979168754526473
            },
            {
                x: -4.748337245049098,
                y: 29.979168754526473
            },
            {
                x: -13.780113822071026,
                y: 27.045037344471485
            },
            {
                x: -21.46258247640829,
                y: 21.462582475257523
            },
            {
                x: -27.045037345621797,
                y: 13.7801138209198
            },
            {
                x: -29.979168755677012,
                y: 4.748337243898336
            },
            {
                x: -29.979168755677012,
                y: -4.7483372446656045
            },
            {
                x: -27.045037345621797,
                y: -13.78011382168726
            },
            {
                x: -21.46258247640829,
                y: -21.462582476024817
            },
            {
                x: -13.780113822071026,
                y: -27.045037345239006
            },
            {
                x: -4.748337245049098,
                y: -29.97916875529422
            },
            {
                x: 4.74833724351507,
                y: -29.97916875529422
            },
            {
                x: 13.780113820536943,
                y: -27.045037345239006
            },
            {
                x: 21.462582474874278,
                y: -21.462582476024817
            },
            {
                x: 27.04503734408824,
                y: -13.78011382168726
            },
            {
                x: 29.979168754143455,
                y: -4.7483372446656045
            }
            ]
            // 
            Matter.Body.setVertices(player, Matter.Vertices.create(points, player))
            player.parts.pop()
            player.parts.pop()
            player.parts.pop()
            player.parts.pop()
            player.scale = 1
            // Matter.Body.setDensity(player, 0.01); //extra dense //normal is 0.001 //makes effective life much larger
            m.defaultMass = 30
            Matter.Body.setMass(player, m.defaultMass);
            player.friction = 0.01
            player.restitution = 0.2
            // player.frictionStatic = 0.1
            // Matter.Body.setInertia(player, Infinity); //disable rotation

            // const circle = Bodies.polygon(player.position.x, player.position.x, 30, 30)
            // player.parts[0] = circle
            // Matter.Body.setVertices(player.parts[0], Matter.Vertices.create(points, player.parts[0]))
            m.spin = 0
            // m.groundControl = () => {}         //disable entering ground
            m.onGround = false
            m.lastOnGroundCycle = 0
            // playerOnGroundCheck = () => {}
            m.airControl = () => { //tank controls
                player.force.y -= player.mass * simulation.g; //undo gravity
                Matter.Body.setVelocity(player, {
                    x: drag * player.velocity.x,
                    y: drag * player.velocity.y
                });
                if (input.up) { //forward thrust
                    player.force.x += thrust * Math.cos(m.angle) * m.squirrelJump
                    player.force.y += thrust * Math.sin(m.angle) * m.squirrelJump
                } else if (input.down) {
                    player.force.x -= 0.6 * thrust * Math.cos(m.angle)
                    player.force.y -= 0.6 * thrust * Math.sin(m.angle)
                }
                //rotation
                Matter.Body.setAngularVelocity(player, player.angularVelocity * rotationDrag)
                if (input.right) {
                    player.torque += torque
                } else if (input.left) {
                    player.torque -= torque
                }
                m.angle += m.spin
                m.angle = player.angle
            }





            // level.exit.drawAndCheck = () => { //fix this
            //     if (
            //         player.position.x > level.exit.x &&
            //         player.position.x < level.exit.x + 100 &&
            //         player.position.y > level.exit.y - 150 &&
            //         player.position.y < level.exit.y + 40
            //     ) {
            //         level.nextLevel()
            //     }
            // }
            m.move = () => {
                m.pos.x = player.position.x;
                m.pos.y = player.position.y;
                m.Vx = player.velocity.x;
                m.Vy = player.velocity.y;

                //tracks the last 10s of player information
                m.recordHistory(simulation.cycle % 600)
            }

            m.look = () => { //disable mouse aiming
                const scale = 0.8;
                m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;

                m.transX += (m.transSmoothX - m.transX) * 0.07;
                m.transY += (m.transSmoothY - m.transY) * 0.07;
            }

            simulation.camera = () => {
                const dx = simulation.mouse.x / window.innerWidth - 0.5 //x distance from mouse to window center scaled by window width
                const dy = simulation.mouse.y / window.innerHeight - 0.5 //y distance from mouse to window center scaled by window height
                const d = Math.max(dx * dx, dy * dy)
                simulation.edgeZoomOutSmooth = (1 + 4 * d * d) * 0.04 + simulation.edgeZoomOutSmooth * 0.96

                ctx.save();
                ctx.translate(canvas.width2, canvas.height2); //center
                ctx.scale(simulation.zoom / simulation.edgeZoomOutSmooth, simulation.zoom / simulation.edgeZoomOutSmooth); //zoom in once centered
                ctx.translate(-canvas.width2 + m.transX, -canvas.height2 + m.transY); //translate
                //calculate in game mouse position by undoing the zoom and translations
                simulation.mouseInGame.x = (simulation.mouse.x - canvas.width2) / simulation.zoom * simulation.edgeZoomOutSmooth + canvas.width2 - m.transX;
                simulation.mouseInGame.y = (simulation.mouse.y - canvas.height2) / simulation.zoom * simulation.edgeZoomOutSmooth + canvas.height2 - m.transY;
            }

            m.draw = () => { //just draw the circle
                ctx.save();
                ctx.globalAlpha = (m.immuneCycle < m.cycle) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
                ctx.translate(player.position.x, player.position.y);
                ctx.rotate(player.angle);

                //thrust
                if (input.up) {
                    const grd2 = ctx.createLinearGradient(0, 0, -150, 0);
                    // grd2.addColorStop(0, 'rgba(255, 255, 155, 0.8)');
                    // grd2.addColorStop(1, 'rgba(255, 200, 0, 0.1)');
                    grd2.addColorStop(0, 'rgba(150, 200, 255, 0.7)');
                    grd2.addColorStop(1, 'rgba(150, 200, 255, 0)');
                    ctx.fillStyle = grd2;
                    ctx.beginPath();
                    ctx.moveTo(-18, -25);
                    //10 * (Math.random() - 0.5), 10 * (Math.random() - 0.5)
                    ctx.lineTo(-18, 25);
                    ctx.lineTo(-50 - 100 * Math.random(), 0);
                    ctx.fill();
                } else if (input.down) {
                    const grd2 = ctx.createLinearGradient(0, 0, 80, 0);
                    grd2.addColorStop(0, 'rgba(150, 200, 255, 0.7)');
                    grd2.addColorStop(1, 'rgba(150, 200, 255, 0)');
                    ctx.fillStyle = grd2;
                    ctx.beginPath();
                    ctx.moveTo(20, -16);
                    //10 * (Math.random() - 0.5), 10 * (Math.random() - 0.5)
                    ctx.lineTo(20, 16);
                    ctx.lineTo(35 + 43 * Math.random(), 0);
                    ctx.fill();
                }

                //body
                ctx.beginPath();
                ctx.arc(0, 0, 30, 0, 2 * Math.PI);
                ctx.fillStyle = m.bodyGradient
                ctx.fill();
                ctx.arc(15, 0, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "#333";
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.restore();
            }

            //fix collisions
            collisionChecks = function (event) {
                const pairs = event.pairs;
                for (let i = 0, j = pairs.length; i != j; i++) {
                    //mob + (player,bullet,body) collisions
                    for (let k = 0; k < mob.length; k++) {
                        if (mob[k].alive && m.alive) {
                            if (pairs[i].bodyA === mob[k]) {
                                collideMob(pairs[i].bodyB);
                                break;
                            } else if (pairs[i].bodyB === mob[k]) {
                                collideMob(pairs[i].bodyA);
                                break;
                            }

                            function collideMob(obj) {
                                //player + mob collision
                                if (
                                    m.immuneCycle < m.cycle &&
                                    // (obj === playerBody || obj === playerHead) &&
                                    (obj === player) &&
                                    !mob[k].isSlowed && !mob[k].isStunned
                                ) {
                                    mob[k].foundPlayer();
                                    let dmg = Math.min(Math.max(0.025 * Math.sqrt(mob[k].mass), 0.05), 0.3) * mob[k].damageScale();
                                    if (m.canRewindDamage(dmg)) { //CPT reversal runs in m.takeDamage, but it stops the rest of the collision code here too
                                        m.takeDamage(dmg);
                                        return
                                    }
                                    m.takeDamage(dmg);
                                    if (tech.isPiezo) {
                                        m.addEnergy(20.48 * level.isReducedRegen);
                                        for (let i = 0; i < 6; i++)simulation.energyGenGraphic()
                                    }
                                    if (tech.isStimulatedEmission) powerUps.ejectTech()
                                    if (mob[k].onHit) mob[k].onHit();
                                    if (m.immuneCycle < m.cycle + m.collisionImmuneCycles) m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage for 30 cycles
                                    if (tech.isExplodeContact) b.explosion(player.position, 300);
                                    //extra kick between player and mob              //this section would be better with forces but they don't work...
                                    let angle = Math.atan2(player.position.y - mob[k].position.y, player.position.x - mob[k].position.x);
                                    Matter.Body.setVelocity(player, {
                                        x: player.velocity.x + 8 * Math.cos(angle),
                                        y: player.velocity.y + 8 * Math.sin(angle)
                                    });
                                    Matter.Body.setVelocity(mob[k], {
                                        x: mob[k].velocity.x - 8 * Math.cos(angle),
                                        y: mob[k].velocity.y - 8 * Math.sin(angle)
                                    });

                                    if (tech.isAnnihilation && !mob[k].shield && !mob[k].isShielded && !mob[k].isBoss && mob[k].isDropPowerUp && m.energy > 0.08 && mob[k].damageReduction > 0) {
                                        m.energy -= 0.08
                                        if (m.immuneCycle === m.cycle + m.collisionImmuneCycles) m.immuneCycle = 0; //player doesn't go immune to collision damage
                                        mob[k].death();
                                        simulation.drawList.push({ //add dmg to draw queue
                                            x: pairs[i].activeContacts[0].vertex.x,
                                            y: pairs[i].activeContacts[0].vertex.y,
                                            radius: dmg * 1000,
                                            color: "rgba(255,0,255,0.2)",
                                            time: simulation.drawTime
                                        });
                                    } else {
                                        simulation.drawList.push({ //add dmg to draw queue
                                            x: pairs[i].activeContacts[0].vertex.x,
                                            y: pairs[i].activeContacts[0].vertex.y,
                                            radius: dmg * 500,
                                            color: simulation.mobDmgColor,
                                            time: simulation.drawTime
                                        });
                                    }
                                    return;
                                    // }
                                }
                                //mob + bullet collisions
                                if (obj.classType === "bullet" && obj.speed > obj.minDmgSpeed) {
                                    obj.beforeDmg(mob[k]); //some bullets do actions when they hits things, like despawn //forces don't seem to work here
                                    let dmg = (obj.dmg + 0.15 * obj.mass * Vector.magnitude(Vector.sub(mob[k].velocity, obj.velocity)))
                                    if (tech.isCrit && mob[k].isStunned) dmg *= 4
                                    mob[k].damage(dmg);
                                    if (mob[k].alive) mob[k].foundPlayer();
                                    if (mob[k].damageReduction) {
                                        simulation.drawList.push({ //add dmg to draw queue
                                            x: pairs[i].activeContacts[0].vertex.x,
                                            y: pairs[i].activeContacts[0].vertex.y,
                                            radius: Math.log(dmg + 1.1) * 40 * mob[k].damageReduction + 3,
                                            color: simulation.playerDmgColor,
                                            time: simulation.drawTime
                                        });
                                    }
                                    return;
                                }
                                //mob + body collisions
                                if (obj.classType === "body" && obj.speed > 6) {
                                    const v = Vector.magnitude(Vector.sub(mob[k].velocity, obj.velocity));
                                    if (v > 9) {
                                        let dmg = tech.blockDamage * v * obj.mass * (tech.isMobBlockFling ? 2 : 1);
                                        if (mob[k].isShielded) dmg *= 0.7
                                        mob[k].damage(dmg, true);
                                        if (tech.isBlockPowerUps && !mob[k].alive && mob[k].isDropPowerUp) {
                                            for (let i = 0, len = tech.isMobDeathRepeat ? 2 : 1; i < len; i++) { //double beta decay rolls buckling twice
                                                if (Math.random() < 0.5) {
                                                    let type = "ammo"
                                                    if (Math.random() < 0.4) {
                                                        type = "heal"
                                                    } else if (Math.random() < 0.4 && !tech.isSuperDeterminism) { // eslint-disable-line no-dupe-else-if
                                                        type = "research"
                                                    }
                                                    powerUps.spawn(mob[k].position.x, mob[k].position.y, type);
                                                }
                                            }
                                            // for (let i = 0, len = Math.ceil(2 * Math.random()); i < len; i++) {}
                                        }

                                        const stunTime = dmg / Math.sqrt(obj.mass)
                                        if (stunTime > 0.5) mobs.statusStun(mob[k], 30 + 60 * Math.sqrt(stunTime))
                                        if (mob[k].alive && mob[k].distanceToPlayer2() < 1000000 && !m.isCloak) mob[k].foundPlayer();
                                        if (tech.fragments && obj.speed > 10 && !obj.hasFragmented) {
                                            obj.hasFragmented = true;
                                            b.targetedNail(obj.position, tech.fragments * 4)
                                        }
                                        if (mob[k].damageReduction) {
                                            simulation.drawList.push({
                                                x: pairs[i].activeContacts[0].vertex.x,
                                                y: pairs[i].activeContacts[0].vertex.y,
                                                radius: Math.log(dmg + 1.1) * 40 * mob[k].damageReduction + 3,
                                                color: simulation.playerDmgColor,
                                                time: simulation.drawTime
                                            });
                                        }
                                        return;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
};
