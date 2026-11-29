"use strict";

//convert text into numbers for seed (kept backward-compatible for strings so saved levelEditorClears hashes stay valid)
Math.hash = s => {
    s = String(s ?? "");
    let h = 9;
    for (let i = 0; i < s.length;) h = Math.imul(h ^ s.charCodeAt(i++), 9 ** 9);
    return h ^ h >>> 9;
};

function nextSeedState(state) {
    return (state + 0x6D2B79F5) >>> 0;
}
function mixSeedState(state) {
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

Math.seededRandom = function (min = 0, max = 1) { // in order to work 'Math.seed' must NOT be undefined
    Math.seed = nextSeedState(Math.seed >>> 0);
    return min + mixSeedState(Math.seed) * (max - min);
};

function seededShuffle(array, random = Math.seededRandom) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        const temporaryValue = array[i];
        array[i] = array[j];
        array[j] = temporaryValue;
    }
    return array;
}

//independent seeded streams, parallel-universe branches, and UI helpers
const seedRng = {
    seed: "",
    previousSeed: "",
    worldCount: 0, //increments on m.switchWorlds() for deterministic parallel-universe branches
    streams: {},
    startingTechPool: null, //cached Map of fresh-run draftable tech name -> frequency for exact seedRng.inspect() forecasts
    levelBossCache: {}, //levelBossInfo() results by level name
    escape(s) { //seeds are typed or pasted text, so show them as text wherever they go into HTML
        return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },
    hash(s) { //unsigned 32-bit FNV-1a + Murmur3 avalanche for seeds and streams
        s = String(s ?? "");
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
            h = Math.imul(h ^ s.charCodeAt(i), 16777619);
        }
        h ^= h >>> 16;
        h = Math.imul(h, 2246822507);
        h ^= h >>> 13;
        h = Math.imul(h, 3266489909);
        return (h ^ (h >>> 16)) >>> 0;
    },
    generateSeed() {
        return String(Math.floor(Math.random() * 90000) + 10000);
    },
    resolveInputSeed() {
        const input = typeof document !== "undefined" ? document.getElementById("seed") : null;
        const typed = input ? String(input.value ?? "").trim() : "";
        if (typed) return typed;
        const placeholder = input ? String(input.placeholder ?? "").trim() : "";
        if (placeholder) return placeholder;
        const fallback = String(Math.initialSeed ?? "").trim();
        if (fallback) return fallback;
        const fresh = seedRng.generateSeed();
        if (input) input.placeholder = fresh;
        return fresh;
    },
    unitFromInts(a, b) { //deterministic float strictly in (0, 1) from two 32-bit ints
        let h = Math.imul((a >>> 0) ^ 0x9E3779B9, 0x85EBCA6B);
        h = Math.imul(h ^ (b >>> 0), 0xC2B2AE35);
        h ^= h >>> 15;
        h = Math.imul(h, 0x2C1B3C6D);
        h ^= h >>> 12;
        return ((h >>> 0) + 0.5) / 4294967296;
    },
    rankWeighted(items, draftSeed, count, getFreq, isRecent) { //order-independent weighted sampling without replacement
        const fresh = [];
        const recent = [];
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const freq = getFreq(item);
            if (!(freq > 0)) continue;
            const key = item._seedKey ?? (item._seedKey = seedRng.hash(item.name));
            const u = seedRng.unitFromInts(draftSeed, key);
            const entry = { item, score: -Math.log(u) / freq, key };
            if (isRecent && isRecent(item)) recent.push(entry);
            else fresh.push(entry);
        }
        const byScore = (a, c) => (a.score - c.score) || (a.key - c.key);
        fresh.sort(byScore);
        const picked = fresh.slice(0, count);
        if (picked.length < count && recent.length) {
            recent.sort(byScore);
            for (let i = 0; i < recent.length && picked.length < count; i++) picked.push(recent[i]);
        }
        return picked.map(entry => entry.item);
    },
    buildLevelRoute(pool, playable, rand, includeEndpoints = true) { //shared level-order & flip builder for populateLevels() and inspect()
        if (!pool.length) return { levels: [], isHorizontalFlipped: false };
        const isHorizontalFlipped = pool.some(name => !playable.includes(name)) ? false : rand() < 0.5;
        let levels = seededShuffle(pool.slice(), rand);
        while (levels.length < 9) { //a small pool repeats, but never the same level twice in a row
            const more = seededShuffle(pool.slice(), rand);
            if (more.length > 1 && more[0] === levels[levels.length - 1]) more.push(more.shift());
            levels = levels.concat(more);
        }
        levels.length = 9;
        const tenthPick = ["interferometer", "factory", "reservoir"];
        levels.splice(6, 0, "reactor");
        levels.push(tenthPick[Math.floor(rand() * tenthPick.length)]);
        if (includeEndpoints) {
            levels.unshift("initial");
            levels.push("subway", "final");
        }
        return { levels, isHorizontalFlipped };
    },
    mobTierOrder(diff = {}) { //shared 14-level tier schedule for setMobTypeSpawnOrder() and inspect()
        if (diff.isMobTier23 === false) return [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2];
        if (diff.isMobTier4) return [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4];
        return [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
    },
    captureStartingTechPool() { //snapshot the fresh-run tech draft pool (name -> frequency) once live state is clean, with powerUps.tech.effect()'s own test
        if (typeof tech === "undefined" || typeof b === "undefined" || typeof m === "undefined") return;
        if (typeof build !== "undefined" && build.isExperimentSelection) return;
        if (b.inventory?.length || m.fieldMode !== 0 || tech.totalCount !== 0) return;
        if (typeof powerUps !== "undefined" && powerUps.research?.count) return;
        const canonical = tech.defaultOrder || tech.tech || [];
        const pool = new Map();
        for (let i = 0; i < canonical.length; i++) {
            const t = canonical[i];
            try {
                if (t.count < t.maxCount && !t.isBanished && t.frequency > 0 && t.allowed()) pool.set(t.name, t.frequency);
            } catch { /* ignore in partial test mocks */ }
        }
        if (pool.size) seedRng.startingTechPool = pool;
    },
    levelBossInfo(name) { //what a level's code says about its boss: random tier boss calls, a boss list of its own, or bosses made just for it
        if (Object.hasOwn(seedRng.levelBossCache, name)) return seedRng.levelBossCache[name];
        const stripComments = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
        const splitArgs = text => {
            const parts = [];
            let depth = 0, quote = "", start = 0;
            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (quote) {
                    if (ch === "\\") i++;
                    else if (ch === quote) quote = "";
                } else if (ch === '"' || ch === "'" || ch === "`") {
                    quote = ch;
                } else if (ch === "(" || ch === "[" || ch === "{") {
                    depth++;
                } else if (ch === ")" || ch === "]" || ch === "}") {
                    if (depth === 0) { parts.push(text.slice(start, i).trim()); return parts; }
                    depth--;
                } else if (ch === "," && depth === 0) {
                    parts.push(text.slice(start, i).trim());
                    start = i + 1;
                }
            }
            parts.push(text.slice(start).trim());
            return parts;
        };
        const hasOptionsList = args => {
            const opt = args[2] || "";
            return opt.startsWith("[") && opt.replace(/\s+/g, "") !== "[]";
        };
        const scanSource = raw => {
            const code = stripComments(raw);
            const bossCalls = [...code.matchAll(/spawn\.randomLevelBoss\(([^;\n]*)/g)].map(match => splitArgs(match[1]));
            return {
                isRandom: bossCalls.some(args => !hasOptionsList(args)),
                hasList: bossCalls.some(args => hasOptionsList(args)),
                own: typeof spawn !== "undefined" ? (spawn.levelBossList || []).filter(boss => code.includes(`spawn.${boss}(`)) : [],
            };
        };
        const local = typeof level !== "undefined" && typeof level.localData === "function" ? level.localData(name) : null;
        if (local && Array.isArray(local.elements)) {
            const ownSet = new Set(typeof spawn !== "undefined" ? (spawn.levelBossList || []) : []);
            const own = [];
            let isRandom = false;
            let hasList = false;
            const codeChunks = [];
            for (const el of local.elements) {
                if (el.type === "boss") isRandom = true;
                else if (el.type === "namedMob" && ownSet.has(el.name) && !own.includes(el.name)) own.push(el.name);
                else if (el.type === "code" && typeof el.code === "string") codeChunks.push(el.code);
                if (el.edited?.text) codeChunks.push(el.edited.text);
            }
            if (typeof local.levelCode === "string" && local.levelCode.trim()) codeChunks.push(local.levelCode);
            if (codeChunks.length) {
                const scanned = scanSource(codeChunks.join("\n"));
                if (scanned.isRandom) isRandom = true;
                if (scanned.hasList) hasList = true;
                for (const boss of scanned.own) if (!own.includes(boss)) own.push(boss);
            }
            return { isKnown: true, isRandom, hasList, own }; //don't cache, local levels can be edited
        }
        const make = typeof level !== "undefined" ? (level.maps?.[name] || (typeof moreLevels !== "undefined" ? moreLevels?.[name] : null)) : null;
        const source = typeof make === "function" ? String(make) : "";
        const scanned = source ? scanSource(source) : { isRandom: true, hasList: false, own: [] };
        const info = {
            isKnown: !!source,
            isRandom: scanned.isRandom,
            hasList: scanned.hasList,
            own: scanned.own,
        };
        if (source) seedRng.levelBossCache[name] = info; //community levels can load later
        return info;
    },
    make(seedText) { //standalone deterministic () => [0, 1) PRNG
        let state = seedRng.hash(seedText);
        return () => {
            state = nextSeedState(state);
            return mixSeedState(state);
        };
    },
    init(seedText) {
        const text = String(seedText ?? "").trim() || seedRng.generateSeed();
        seedRng.seed = text;
        seedRng.worldCount = 0;
        Math.initialSeed = text;
        Math.seed = seedRng.hash(text);
        seedRng.streams = {};
        if (typeof powerUps !== "undefined") powerUps.initDecks?.();
        return text;
    },
    nextWorld() { //derive a deterministic parallel-universe branch for m.switchWorlds()
        seedRng.worldCount++;
        const branch = `${seedRng.seed}#${seedRng.worldCount}`;
        seedRng.streams.realityTech = seedRng.hash(`${seedRng.seed}:world:${seedRng.worldCount}:tech`);
        return {
            world: seedRng.worldCount,
            branch,
            random: seedRng.make(`${seedRng.seed}:world:${seedRng.worldCount}`),
        };
    },
    resetStream(name) {
        seedRng.streams[name] = seedRng.hash(`${seedRng.seed}:${name}`);
    },
    next(name) {
        if (!Object.hasOwn(seedRng.streams, name)) {
            seedRng.streams[name] = seedRng.hash(`${seedRng.seed}:${name}`);
        }
        const next = nextSeedState(seedRng.streams[name] >>> 0);
        seedRng.streams[name] = next;
        return mixSeedState(next);
    },
    stream(name) {
        if (!Object.hasOwn(seedRng.streams, name)) {
            seedRng.streams[name] = seedRng.hash(`${seedRng.seed}:${name}`);
        }
        return () => {
            const next = nextSeedState(seedRng.streams[name] >>> 0);
            seedRng.streams[name] = next;
            return mixSeedState(next);
        };
    },
    int(name, max) {
        return Math.floor(seedRng.next(name) * max);
    },
    pick(name, list) {
        return list[Math.floor(seedRng.next(name) * list.length)];
    },
    shuffle(name, array) {
        return seededShuffle(array, seedRng.stream(name));
    },
    replayPrevious() { //fill the seed input with the previous run's seed in one click
        const prev = String(seedRng.previousSeed ?? "").trim();
        const input = typeof document !== "undefined" ? document.getElementById("seed") : null;
        if (!prev || !input) return;
        input.value = prev;
        input.focus();
    },
    async copySeed(seedText, button) {
        const text = String(seedText ?? seedRng.resolveInputSeed()).trim();
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            if (button) {
                const label = (button.dataset && button.dataset.copyLabel) || button.textContent;
                if (button.dataset && !button.dataset.copyLabel) button.dataset.copyLabel = label;
                button.textContent = "copied";
                setTimeout(() => { if (button.textContent === "copied") button.textContent = label; }, 1200);
            }
        } catch {
            prompt("copy this seed", text);
        }
    },
    state() {
        return {
            seed: seedRng.seed,
            worldCount: seedRng.worldCount,
            streams: { ...seedRng.streams },
            decks: typeof powerUps !== "undefined" && powerUps.deckState ? powerUps.deckState() : null,
        };
    },
    restore(saved) {
        if (!saved || typeof saved !== "object") {
            seedRng.init(Math.initialSeed);
            return;
        }
        seedRng.seed = String(saved.seed ?? Math.initialSeed ?? "");
        seedRng.worldCount = Number.isInteger(saved.worldCount) && saved.worldCount >= 0 ? saved.worldCount : 0;
        seedRng.streams = {};
        if (saved.streams && typeof saved.streams === "object") {
            for (const [key, value] of Object.entries(saved.streams)) {
                if (Number.isFinite(value)) seedRng.streams[key] = value >>> 0;
            }
        }
        if (typeof powerUps !== "undefined") powerUps.initDecks?.(saved.decks);
    },
    forecastLists(seed, diff = {}) { //the shuffled mob and boss tiers and the 14-level mob order spawn.setMobTypeSpawnOrder() makes for a seed
        const tiers = [];
        const bossTiers = [];
        const mobOrder = [];
        const mobTierOrder = [];
        if (typeof spawn !== "undefined" && spawn.tier && spawn.bossTier) {
            const mobRand = seedRng.make(`${seed}:mobs`);
            const bossRand = seedRng.make(`${seed}:bosses`);
            const srcTier = spawn.defaultLists?.tier || spawn.tier;
            const srcBoss = spawn.defaultLists?.bossTier || spawn.bossTier;
            for (let t = 0; t < srcTier.length; t++) tiers.push(srcTier[t].slice());
            for (let t = 0; t < srcBoss.length; t++) bossTiers.push(srcBoss[t].slice());
            for (let t = 1; t <= 4; t++) {
                seededShuffle(tiers[t], mobRand);
                seededShuffle(bossTiers[t], bossRand);
            }
            const tierOrder = seedRng.mobTierOrder(diff);
            for (let i = 0; i < 14; i++) {
                const t = tierOrder[i];
                mobOrder.push(tiers[t][i % tiers[t].length]);
                mobTierOrder.push(t);
            }
        }
        return { tiers, bossTiers, mobOrder, mobTierOrder };
    },
    forecastDecks(seed) { //gun and field draft decks, like powerUps.initDecks()
        const guns = [];
        if (typeof b !== "undefined" && b.guns) {
            const idx = b.guns.map((_, i) => i);
            seededShuffle(idx, seedRng.make(`${seed}:deck:gun`));
            for (const i of idx) guns.push(b.guns[i].name);
        }
        const fields = [];
        if (typeof m !== "undefined" && m.fieldUpgrades) {
            const idx = [];
            for (let i = 1; i < m.fieldUpgrades.length; i++) if (!m.fieldUpgrades[i].isLoreField) idx.push(i);
            seededShuffle(idx, seedRng.make(`${seed}:deck:field`));
            for (const i of idx) fields.push(m.fieldUpgrades[i].name);
        }
        return { guns, fields };
    },
    forecastTechDrafts(seed, draftCount = 5, techChoices = 3, mode = 2) { //starting tech drafts from the fresh-run pool (captured when live state is clean, else estimated from the requirements), and the bot and JUNK decks
        const techDrafts = [];
        const botDeck = [];
        const junkDeck = [];
        if (typeof tech === "undefined") return { techDrafts, botDeck, junkDeck };
        const canonical = tech.defaultOrder || tech.tech || [];
        const basePool = [];
        const knownPool = seedRng.startingTechPool;
        const hasHistory200 = typeof localSettings !== "undefined" && !!localSettings.isAllowed && Array.isArray(localSettings.techHistory) && localSettings.techHistory.length > 200;
        for (let i = 0; i < canonical.length; i++) {
            const t = canonical[i];
            let freq;
            if (knownPool) {
                if (t.name === "instability") {
                    if (!(mode < 6)) continue;
                    freq = knownPool.get(t.name) ?? (t.frequencyDefault || 1);
                } else if (t.name === "archetype" || t.name === "aberration") {
                    if (!hasHistory200) continue;
                    freq = knownPool.get(t.name) ?? (t.frequencyDefault || 1);
                } else {
                    if (!knownPool.has(t.name)) continue;
                    freq = knownPool.get(t.name);
                }
            } else { //no clean snapshot yet, guess from tech.resetAllTech()'s frequencies and the requirements a fresh run meets
                freq = t.isJunk ? 0 : (t.frequencyDefault ? t.frequencyDefault : 1);
                if (freq <= 0 || t.isLore || t.isGunTech || t.isFieldTech || t.isSkinUpgrade) continue;
                const req = String(t.requires ?? "").trim();
                if (/^below difficulty 6$/i.test(req)) {
                    if (!(mode < 6)) continue;
                } else if (/^above 200 tech choices in local storage$/i.test(req)) {
                    if (!hasHistory200) continue;
                } else {
                    const isFreshReq = !req
                        || /^(not |below |no guns$|no bots$|field emitter$|health below 90$|under 70% health|max energy above 50$|at most 1 research$|no research|no other mob death tech$)/i.test(req);
                    if (!isFreshReq || /at least \d+ bots/i.test(req)) continue;
                }
                if (typeof t.allowed === "function" && /research\.count\s*>/.test(String(t.allowed))) continue;
            }
            basePool.push({ name: t.name, freq, _seedKey: t._seedKey ?? (t._seedKey = seedRng.hash(t.name)) });
        }
        let recent = new Set();
        for (let d = 0; d < draftCount && basePool.length; d++) {
            const draftSeed = seedRng.hash(`${seed}:draft:tech:${d}`);
            const picks = seedRng.rankWeighted(basePool, draftSeed, techChoices, entry => entry.freq, entry => recent.has(entry.name));
            const names = picks.map(p => p.name);
            techDrafts.push(names);
            recent = new Set(names);
        }
        const bots = canonical.filter(t => t.isBotTech).map(t => t.name);
        seededShuffle(bots, seedRng.make(`${seed}:deck:bot`));
        botDeck.push(...bots);
        const junks = canonical.filter(t => t.isJunk).map(t => t.name);
        seededShuffle(junks, seedRng.make(`${seed}:deck:junk`));
        junkDeck.push(...junks);
        return { techDrafts, botDeck, junkDeck };
    },
    levelBossText(name, index, tier, diff = {}, mode = 2) { //the kind of boss a route level gets, its exact random boss can't be known before it's built, some levels roll for their own boss as they build
        if (name === "initial") return "";
        if (name === "final") return "finalBoss";
        if (name === "reactor") return "reactor's own";
        if (name === "subway") return "trainBoss, stations";
        const info = seedRng.levelBossInfo(name);
        const kinds = [];
        if (info.isRandom) kinds.push(`next T${Math.min(4, tier)}`);
        if (info.hasList) kinds.push("its own list");
        if (info.own.length) kinds.push(info.own.join("/"));
        if (!kinds.length) return "";
        if (!(mode > 1 || index > 1)) return "none, power ups instead"; //see spawn.randomLevelBoss(), the levels' own bosses check this too
        return kinds.join(" or ") + (diff.isSecondBoss ? " ×2" : "");
    },
    inspect(seedText, options = {}) { //pure, side-effect-free forecast for a fresh run with this seed (never mutates live run state)
        const seed = String(seedText ?? seedRng.seed ?? "").trim() || seedRng.resolveInputSeed();
        const hasDifficulty = typeof powerUps !== "undefined" && powerUps.difficulty?.runOptions && typeof localSettings !== "undefined";
        const diff = options.difficultyOptions || (hasDifficulty ? powerUps.difficulty.runOptions() : null) || (typeof simulation !== "undefined" && simulation.difficultyOptions) || {}; //the next run's options, not what the last run (maybe training) left behind
        const mode = typeof powerUps !== "undefined" && powerUps.difficulty?.mode ? powerUps.difficulty.mode(diff) : 2;

        //1. Levels and horizontal flip
        const pool = (options.levelPool || (typeof level !== "undefined" && level.randomLevelPool ? level.randomLevelPool() : [])).slice();
        const playable = typeof level !== "undefined" && Array.isArray(level.playableLevels) ? level.playableLevels : pool;
        const { levels, isHorizontalFlipped } = seedRng.buildLevelRoute(pool, playable, seedRng.make(`${seed}:levels`), true);

        //2. Constraints
        const baseConstraints = typeof level !== "undefined" ? (level.defaultConstraints || level.constraint || []) : [];
        const constraints = seededShuffle(baseConstraints.map(c => c.description), seedRng.make(`${seed}:constraints`));

        //3. Mobs and bosses for each level in the 14-level route
        const { bossTiers, mobOrder, mobTierOrder } = seedRng.forecastLists(seed, diff);
        const bossNeed = [0, 0, 0, 0, 0]; //the most random bosses each tier's levels can take
        let constraintIdx = 0;
        const route = levels.map((name, i) => {
            const tier = mobTierOrder[Math.min(i, 13)] ?? 0;
            //setMobTypeSpawnOrder() calls setSpawnList() once, and level.start() calls it for each level after initial (initial loads in its own branch),
            //so level i has the mob types that were newest on levels i-1 and i, and the newest one is level i's tier
            const mobs = i === 0
                ? ["starter"]
                : mobOrder.length
                    ? [mobOrder[(i - 1) % mobOrder.length], mobOrder[i % mobOrder.length]].filter(Boolean)
                    : [];
            const boss = seedRng.levelBossText(name, i, tier, diff, mode);
            if (boss.startsWith("next T")) bossNeed[Math.min(4, tier)] += diff.isSecondBoss ? 2 : 1;
            const constraint = (diff.isConstraint && constraints.length && name !== "initial" && name !== "final")
                ? constraints[constraintIdx++ % constraints.length]
                : "";
            return { index: i, name, tier, mobs, bosses: boss ? [boss] : [], constraint };
        });
        const bossQueues = bossNeed.map((need, t) => (bossTiers[t] || []).slice(0, need));

        //4. Gun and field decks, and 5. starting tech drafts
        const { guns, fields } = seedRng.forecastDecks(seed);
        const { techDrafts, botDeck, junkDeck } = seedRng.forecastTechDrafts(seed, options.draftCount ?? 5, options.techChoices ?? 3, mode);

        return {
            seed,
            isHorizontalFlipped,
            guns,
            fields,
            techDrafts,
            botDeck,
            junkDeck,
            route,
            bossTiers,
            bossQueues,
            constraints,
        };
    },
    inspectMap(seedText, options = {}) { //forecast for one map started through level.withSeed(): a level editor test or a training run, null without a seed
        const seed = String(seedText ?? "").trim();
        if (!seed) return null;
        const hasDifficulty = typeof powerUps !== "undefined" && powerUps.difficulty?.normalize && typeof localSettings !== "undefined";
        const isEditor = !!options.isEditor || (typeof levelEditor !== "undefined" && !!levelEditor.isActive);
        const diff = options.difficultyOptions
            || (isEditor
                ? (typeof simulation !== "undefined" && simulation.difficultyOptions)
                : options.isTraining
                    ? (hasDifficulty ? powerUps.difficulty.normalize({}) : {})
                    : (hasDifficulty && powerUps.difficulty.runOptions ? powerUps.difficulty.runOptions() : null)
                      || (typeof simulation !== "undefined" && simulation.difficultyOptions))
            || {};
        const mode = typeof powerUps !== "undefined" && powerUps.difficulty?.mode ? powerUps.difficulty.mode(diff) : 2;
        const { tiers, bossTiers, mobOrder, mobTierOrder } = seedRng.forecastLists(seed, diff);
        const mobTier = Number(options.mobTier) || (options.isTraining ? 1 : 0); //the same default as the editor's test and level.start()
        const depth = Math.max(1, options.depth ?? (options.isTraining ? 1 : 5)); //level.levelsCleared while it's tested
        let tier = mobTier;
        let mobs = [];
        if (mobTier) { //level.applyMobTier() is the first thing built, so it takes the first two numbers of the map's Math.random
            const random = seedRng.make(seed);
            const list = tiers[mobTier] || [];
            if (list.length) mobs = [list[Math.floor(random() * list.length)], list[Math.floor(random() * list.length)]];
        } else if (mobOrder.length) { //level.withSeed() steps spawn.setSpawnList() up to the test depth
            tier = mobTierOrder[Math.min(depth, 13)];
            mobs = [mobOrder[(depth - 1) % mobOrder.length], mobOrder[depth % mobOrder.length]];
        }
        const bossTier = Math.min(4, tier);
        const queue = bossTiers[bossTier] || [];
        const bosses = [];
        if (options.elements) {
            let index = 0;
            for (const spot of options.elements) {
                if (spot.type !== "boss" && !(spot.type === "secondaryBoss" && diff.isSecondBoss)) continue;
                const veto = spot.veto || [];
                const name = spawn.nextAllowedBoss(queue, index, veto);
                if (name) {
                    bosses.push(name);
                    index = (index + 1) % queue.length;
                } else { //the live fallback rolls during construction after other elements consumed random numbers
                    const allowed = queue.filter(boss => !veto.includes(boss));
                    bosses.push(allowed.length === 1 ? allowed[0] : "random fallback");
                }
            }
        } else {
            bosses.push(...queue.slice(0, diff.isSecondBoss ? 2 : 1));
        }
        let startingGun = "";
        if (options.isTraining && !options.loadout && !options.hasLoadout && typeof b !== "undefined" && b.guns?.length) { //level.communityTrainingLoadout() gives a random gun from the seed's loadout stream
            startingGun = b.guns[Math.floor(seedRng.make(`${seed}:loadout`)() * b.guns.length)].name;
        }
        const { guns, fields } = seedRng.forecastDecks(seed);
        const { techDrafts } = seedRng.forecastTechDrafts(seed, options.draftCount ?? 5, options.techChoices ?? 3, mode);
        const ownedGuns = new Set(options.loadout?.guns || []);
        if (startingGun) ownedGuns.add(startingGun);
        return {
            seed, tier, mobs, bossTier, bosses, startingGun, isTraining: !!options.isTraining, depth,
            guns: guns.filter(name => !ownedGuns.has(name)),
            fields: fields.filter(name => name !== options.loadout?.field),
            techDrafts,
        };
    },
    formatDrafts(report) { //the gun, field, and tech draft lines shared by both inspectors
        const lines = [];
        const pairs = (title, list) => {
            if (!list.length) return;
            if (lines.length) lines.push("");
            lines.push(`${title}:`);
            for (let i = 0, n = 1; i < Math.min(list.length, 6); i += 2, n++) lines.push(`  #${n}: ${list.slice(i, i + 2).join(" | ")}`);
        };
        pairs(report.startingGun ? "guns (training runs)" : "guns", report.guns);
        pairs("fields", report.fields);
        if (report.techDrafts.length) {
            if (lines.length) lines.push("");
            lines.push(seedRng.startingTechPool ? "starting tech drafts (base general pool):" : "starting tech drafts (estimated base general pool):");
            report.techDrafts.forEach((picks, i) => lines.push(`  #${i + 1}: ${picks.join(" | ")}`));
        }
        return lines;
    },
    formatInspect(report) { //plain-text summary for popups and copy-to-clipboard
        const lines = seedRng.formatDrafts(report);
        if (report.route.length) {
            if (lines.length) lines.push("");
            lines.push(`levels (with current difficulty & level pool):   flipped: ${report.isHorizontalFlipped ? "yes" : "no"}`);
            for (const r of report.route) {
                const idx = String(r.index).padStart(2, " ");
                const name = r.name.padEnd(15, " ");
                const mobs = `${r.mobs.join(", ")} (T${r.tier})`.padEnd(28, " ");
                const bosses = r.bosses.length ? `boss: ${r.bosses.join(", ")}` : "";
                const cons = r.constraint ? `   [${r.constraint}]` : "";
                lines.push(`  ${idx}  ${name} ${mobs} ${bosses}${cons}`.trimEnd());
            }
        }
        const queues = (report.bossQueues || []).map((list, t) => list.length ? `  T${t}: ${list.join(", ")}` : "").filter(Boolean);
        if (queues.length) {
            lines.push("");
            lines.push("random bosses, in the order each tier's levels get them:");
            lines.push(...queues);
        }
        return lines.join("\n");
    },
    formatMapInspect(report) { //plain-text summary of inspectMap()
        if (!report) return "random";
        const lines = [`this map${report.isTraining ? "" : ` (tested at level ${report.depth})`}:`];
        lines.push(`  mobs: ${report.mobs.join(", ")} (T${report.tier})`);
        if (report.bosses.length) lines.push(`  random boss: ${report.bosses.join(", ")} (T${report.bossTier})`);
        if (report.startingGun) lines.push(`  starting gun: ${report.startingGun} (training runs, with no loadout)`);
        lines.push("", ...seedRng.formatDrafts(report));
        return lines.join("\n");
    },
    isInspectorOpen() {
        const panel = typeof document !== "undefined" ? document.getElementById("seed-inspector") : null;
        if (!panel) return false;
        if (typeof panel.hidePopover === "function") return !!panel.matches?.(":popover-open");
        return panel.style.display === "block";
    },
    closeInspector() {
        const panel = typeof document !== "undefined" ? document.getElementById("seed-inspector") : null;
        if (!panel) return;
        if (typeof panel.hidePopover === "function") { //only the fallback below hides it with display, a closed popover is already hidden
            if (panel.matches?.(":popover-open")) panel.hidePopover();
        } else {
            panel.style.display = "none";
        }
    },
    openInspector(seedText) { //splash-screen settings seed inspector popover
        const panel = typeof document !== "undefined" ? document.getElementById("seed-inspector") : null;
        if (!panel) return;
        if (typeof levelPoolMenu !== "undefined") levelPoolMenu.close?.();
        const escape = seedRng.escape;
        const seedInput = document.getElementById("seed");
        const initial = String((seedText !== undefined && seedText !== null && seedText !== "" ? seedText : seedRng.resolveInputSeed()) ?? "").trim();
        const report = seedRng.inspect(initial);
        const text = seedRng.formatInspect(report);
        panel.innerHTML = `<div class="le-head">
                <span class="le-name">seed inspector</span>
                <span class="le-segment">
                    <button type="button" class="le-button" data-seed-action="copy" title="copy seed and forecast">copy</button>
                    <button type="button" class="le-button" data-seed-action="close">close</button>
                </span>
            </div>
            <div class="le-report">
                <div class="le-row le-seed-bar">
                    <label class="le-seed-label" for="seed-inspector-input">seed</label>
                    <input id="seed-inspector-input" class="le-value le-seed-input" type="text" value="${escape(initial)}" placeholder="${escape(seedInput?.placeholder || initial)}" spellcheck="false" autocomplete="off">
                    <span class="le-segment">
                        <button type="button" class="le-button" data-seed-action="generate" title="generate a new random seed">generate</button>
                        <button type="button" class="le-button" data-seed-action="clear" title="reset to a random seed">clear</button>
                    </span>
                </div>
                <pre class="le-seed-pre">${escape(text)}</pre>
            </div>`;
        const input = panel.querySelector("#seed-inspector-input");
        const pre = panel.querySelector(".le-seed-pre");
        let currentCopy = `seed: ${report.seed}\n\n${text}`;
        const refresh = (rawValue, syncSettings = true) => {
            const trimmed = String(rawValue ?? "").trim();
            if (syncSettings && seedInput) seedInput.value = trimmed;
            const effective = trimmed || seedRng.resolveInputSeed();
            const updated = seedRng.inspect(effective);
            const nextText = seedRng.formatInspect(updated);
            pre.textContent = nextText;
            currentCopy = `seed: ${updated.seed}\n\n${nextText}`;
            return updated.seed;
        };
        input.addEventListener("input", () => {
            refresh(input.value, true);
        });
        panel.onclick = event => {
            const btn = event.target.closest?.("[data-seed-action]");
            if (!btn) return;
            const action = btn.dataset.seedAction;
            if (action === "generate") {
                const next = seedRng.generateSeed();
                input.value = next;
                refresh(next, true);
            } else if (action === "clear") {
                input.value = "";
                if (seedInput) seedInput.value = "";
                const placeholder = seedRng.resolveInputSeed();
                input.placeholder = placeholder;
                refresh("", false);
            } else if (action === "copy") {
                seedRng.copySeed(currentCopy, btn);
            } else if (action === "close") {
                seedRng.closeInspector();
            }
        };
        if (typeof panel.showPopover === "function") {
            panel.style.display = ""; //in case anything hid it the fallback way
            if (!panel.matches?.(":popover-open")) panel.showPopover();
        } else {
            panel.style.display = "block";
        }
    },
};
