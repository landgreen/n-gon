"use strict";
const tech = {
    totalCount: null,
    removeCount: 0,
    aperiodicTiling: 0,
    qubit: 0,
    emptySetCount: 0,
    resetAllTech(resetSpawnOrder = true) {
        if (tech.defaultOrder) tech.tech.splice(0, tech.tech.length, ...tech.defaultOrder);
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            tech.tech[i].isLost = false
            tech.tech[i].isBanished = false
            tech.tech[i].remove();
            tech.tech[i].count = 0
            if (tech.tech[i].isJunk) {
                tech.tech[i].frequency = 0
            } else if (tech.tech[i].frequencyDefault) {
                tech.tech[i].frequency = tech.tech[i].frequencyDefault
            } else {
                tech.tech[i].frequency = 1
            }
            if (tech.tech[i].name === "heals" || tech.tech[i].name === "ammo" || tech.tech[i].name === "research") tech.tech[i].value = tech.tech[i].defaultValue
        }
        m.resetSkin();
        tech.aperiodicTiling = 0;
        tech.removeCount = 0;
        tech.beamSplitter = 0
        tech.pauseEjectTech = 2; //used in paradigm shift
        powerUps.retainList = [] //used in coherence
        lore.techCount = 0;
        tech.duplication = 0;
        tech.emptySetCount = 0;
        tech.eigenMemory = null
        tech.fireRate = 1
        m.damageDone = 1
        m.damageReduction = 1
        powerUps.difficulty.setDamageAndDefense(resetSpawnOrder)
        tech.junkChance = 0;
        tech.extraMaxHealth = 0;
        tech.totalCount = 0;
        simulation.updateTechHUD();
        simulation.updateGunHUD();
    },
    removeTech(index = 'random', isLost = true) {
        if (index === 'random') {
            const have = [] //find which tech you have
            const source = tech.defaultOrder || tech.tech
            for (let i = 0; i < source.length; i++) {
                if (source[i].count > 0 && !source[i].isInstant) have.push(source[i])
            }
            if (have.length) {
                const picked = typeof seedRng !== "undefined" ? seedRng.pick("removeTech", have) : have[Math.floor(Math.random() * have.length)]
                index = tech.tech.indexOf(picked)
                if (index === -1) return 0
            } else {
                return 0 //if none found don't remove any tech
            }
        } else if (isNaN(index)) { //find index by name
            let found = false;
            for (let i = 0; i < tech.tech.length; i++) {
                if (index === tech.tech[i].name) {
                    index = i;
                    found = true;
                    break;
                }
            }
            if (!found) return 0 //if name not found don't remove any tech
        }
        if (tech.tech[index].count === 0) return 0
        const totalRemoved = tech.tech[index].count
        simulation.inGameConsole(`<span class='color-var'>tech</span>.removeTech("<span class='color-text'>${tech.tech[index].name}</span>")`, 360)
        tech.tech[index].remove();
        tech.removeCount += totalRemoved
        tech.tech[index].count = 0;
        if (tech.zeitgeistRemoveName === tech.tech[index].name) tech.zeitgeistRemoveName = null
        if (!tech.tech[index].isInstant) tech.totalCount -= totalRemoved //instant tech never counted toward the total
        // simulation.updateTechHUD();
        if (isLost) tech.tech[index].isLost = true
        simulation.updateTechHUD();
        return totalRemoved //return the total number of tech removed
    },
    junkChance: 0,
    addJunkTechToPool(percent) { //percent is number between 0-1
        tech.junkChance += percent
        if (tech.junkChance < 0.001 || tech.junkChance === undefined) tech.junkChance = 0
        if (tech.junkChance > 1) tech.junkChance = 1
        simulation.inGameConsole(`<strong>+${(100 * percent).toFixed(0)}%</strong> <span class='color-text'>JUNK</span><span class='color-var'>tech</span> chance (${(100 * tech.junkChance).toFixed(0)}% total chance)`)
        // tech.junkChance += (1 - tech.junkChance) * percent
        return percent
    },
    removeJunkTechFromPool(percent) {
        tech.junkChance -= percent
        if (tech.junkChance < 0.001 || tech.junkChance === undefined) tech.junkChance = 0
        if (tech.junkChance > 1) tech.junkChance = 1
    },
    giveTech(index = 'random', isSwap = false) {
        if (index === 'random') {
            let options = [];
            const source = tech.defaultOrder || tech.tech;
            for (let i = 0; i < source.length; i++) {
                if (source[i].count < source[i].maxCount && source[i].allowed() && !source[i].isJunk && !source[i].isLore && !source[i].isBadRandomOption) options.push(source[i].name);
            }
            // give a random tech from the tech I don't have
            if (options.length > 0) {
                const pickName = typeof seedRng !== "undefined" ? seedRng.pick("randomTech", options) : options[Math.floor(Math.random() * options.length)];
                simulation.inGameConsole(`<span class='color-var'>tech</span>.giveTech("<strong class='color-text'>${pickName}</strong>")<em> //random tech</em>`);
                tech.giveTech(pickName)
            }
        } else {
            if (isNaN(index)) { //find index by name
                let found = false;
                for (let i = 0; i < tech.tech.length; i++) {
                    if (index === tech.tech[i].name) {
                        index = i;
                        found = true;
                        break;
                    }
                }
                if (!found) return //if name not found don't give any tech
            }
            if (tech.isMetaAnalysis && tech.tech[index].isJunk) {
                simulation.inGameConsole(`//tech: meta-analysis replaced junk tech with random tech`);
                tech.giveTech('random')
                for (let i = 0; i < 2; i++) powerUps.spawn(m.pos.x + 40 * Math.random(), m.pos.y + 40 * Math.random(), "research");
                return
            }

            if (tech.tech[index].isLost) tech.tech[index].isLost = false; //give specific tech
            if (tech.isBanish && tech.tech[index].isBanished) tech.tech[index].isBanished = false //stops the bug where you can't gets stacks of tech you take with decoherence, I think
            if (tech.isDamageFieldTech && tech.tech[index].isFieldTech) {
                const dmg = 1.3
                m.damageDone *= dmg
                // simulation.inGameConsole(`<strong class='color-d' data-help='damage'>damage</strong> <span class='color-symbol'>*=</span> ${1.05}`)
                simulation.inGameConsole(`<span class='color-var'>tech</span>.<strong class='color-d' data-help='damage'>damage</strong> *= ${dmg} //hidden-variable theory`);
            }
            if (tech.isTechInt && tech.tech[index].isGunTech && !isSwap) {
                const dmg = 1.3
                m.damageDone *= dmg
                simulation.inGameConsole(`<span class='color-var'>tech</span>.<strong class='color-d' data-help='damage'>damage</strong> *= ${dmg} //technical intelligence`);
            }

            // console.log(index, tech.tech[index])

            tech.tech[index].effect(); //give specific tech
            tech.tech[index].count++
            if (!tech.tech[index].isInstant) tech.totalCount++ //used in power up randomization
            if (tech.isWiki) {
                async function getWikipediaIntro(subject) {
                    // const searchEndpoint = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&explaintext&titles=${encodeURIComponent(subject).replace(/' /g, '%27')}&format=json&origin=*`;
                    const searchEndpoint = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(subject).replace(/' /g, '%27')}&limit=1&namespace=0&format=json&origin=*`;
                    try {
                        // Perform a search to get the closest matching title
                        const searchResponse = await fetch(searchEndpoint);
                        const searchData = await searchResponse.json();
                        if (searchData[1].length === 0) throw new Error('No matching pages found');
                        const closestTitle = searchData[1][0];
                        // Use the closest matching title to get the page content
                        const contentEndpoint = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&explaintext&titles=${encodeURIComponent(closestTitle)}&format=json&origin=*`;
                        const contentResponse = await fetch(contentEndpoint);
                        const contentData = await contentResponse.json();
                        const pages = contentData.query.pages;
                        const pageId = Object.keys(pages)[0];
                        return pages[pageId].extract
                    } catch (error) {
                        console.error('Error fetching Wikipedia intro:', error);
                    }
                }
                const subject = tech.tech[index].name
                getWikipediaIntro(subject).then(intro => {
                    let tab = window.open(`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(subject).replace(/' /g, '%27')}&title=Special:Search`, "_blank");
                    if (tab) {
                        let checkInterval = setInterval(() => {
                            if (tab.closed) {
                                clearInterval(checkInterval); // Stop checking once the tab is closed

                                const introArray = intro.split(" ")
                                const wordLimit = 7
                                const wordNumber = Math.ceil(Math.random() * wordLimit)
                                const answer = prompt(`On the wikipedia page for ${subject} what is word ${wordNumber + 1}?`)
                                console.log(introArray[wordNumber]) // eslint-disable-line no-console
                                if (introArray[wordNumber]) {
                                    if (answer && answer.toLowerCase() === introArray[wordNumber].toLowerCase().replace(/[^a-zA-Z]/g, '')) {
                                        powerUps.spawnDelay("research", 4)
                                        simulation.inGameConsole(`correct!`, 360)
                                    } else {
                                        simulation.inGameConsole(`<strong>${answer}</strong> is wrong, it was <strong>${introArray[wordNumber]}</strong>`, 360)
                                    }
                                    let text = `"`
                                    for (let i = 0; i < wordLimit + 3; i++) {
                                        if (i === wordNumber) {
                                            text += `<strong>${introArray[i]}</strong> `
                                        } else {
                                            text += `${introArray[i]} `
                                        }
                                    }
                                    simulation.inGameConsole(text + `..."`, 360)
                                } else {
                                    simulation.inGameConsole(`hmmm  I'm not sure the answer, so I'll say it's correct!`, 360)
                                    powerUps.spawnDelay("research", 3)
                                }
                            }
                        }, 1000); // Check every 1 second
                        setTimeout(() => {
                            tab.close();
                        }, 7000); // Close the tab after 7 seconds
                    }
                });
            }


            //move new tech to the top of the tech list
            if (index > 0 && !build.isExperimentSelection) {
                const [item] = tech.tech.splice(index, 1); // Remove the element from the array
                tech.tech.unshift(item); // Add the element to the front of the array
                //the pause menu clicks eject by index, so redraw it if tech is given while it's open, like from strange loop or martingale
                if (simulation.paused && document.getElementById("pause-grid-right").style.display === "grid") build.generatePauseRight()
            }
            requestAnimationFrame(() => {
                simulation.updateTechHUD();
            })
        }
    },
    setCheating() {
        if (!simulation.isCheating) {
            simulation.isCheating = true;
            document.title = "n-gon: " + level.levelAnnounce();
            lore.techCount = 0;
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isLore) {
                    tech.tech[i].frequency = 0;
                    tech.tech[i].count = 0;
                }
            }
            console.log('cheating') // eslint-disable-line no-console
            sound.tone(250)
            sound.tone(300)
            sound.tone(375)
        }
    },
    giveRandomGunTech(gun) { //gun is an index in b.guns, used by a priori and applied science
        const originalActiveGun = b.activeGun
        b.activeGun = gun //so allowed() checks this gun even if it isn't equipped
        const pool = []
        const source = tech.defaultOrder || tech.tech
        for (let j = 0, len = source.length; j < len; j++) {
            const t = source[j]
            if (t.isGunTech && !t.isJunk && !t.isBadRandomOption && t.count < t.maxCount && t.allowed()) {
                const nameIndex = t.requires.search(b.guns[gun].name)
                const notIndex = t.requires.search(' not ')
                if (nameIndex !== -1 && (notIndex === -1 || notIndex > nameIndex)) pool.push(t.name) //the gun name needs to show up before the word ' not '
            }
        }
        b.activeGun = originalActiveGun
        if (pool.length) {
            const pickName = typeof seedRng !== "undefined" ? seedRng.pick("gunBonusTech", pool) : pool[Math.floor(Math.random() * pool.length)]
            simulation.inGameConsole(`<span class='color-var'>tech</span>.giveTech("<strong class='color-text'>${pickName}</strong>")`, 360)
            tech.giveTech(pickName)
            simulation.boldActiveGunHUD();
        }
    },
    haveGunCheck(name, needActive = true) {
        let i, len
        if (b.activeGun === null || b.activeGun === undefined) return false
        if (build.isExperimentSelection || !needActive) {
            for (i = 0, len = b.inventory.length; i < len; i++) {
                if (b.guns[b.inventory[i]].name === name) return true
            }
            return false
        } else { //must be holding gun, this is the standard while playing
            return b.inventory.length > 0 && b.guns[b.activeGun].name === name
        }

        // if (build.isExperimentSelection || !needActive) {
        //     for (i = 0, len = b.inventory.length; i < len; i++) {
        //         if (b.guns[b.inventory[i]].name === name) return true
        //     }
        //     return false
        // } else { //must be holding gun, this is the standard while playing
        //     return b.inventory.length > 0 && b.guns[b.activeGun].name === name
        // }
    },
    hasMissileSourceCheck() { //the missile gun, missile-bots, or molecular assembler printing missiles
        return tech.haveGunCheck("missiles") || (m.fieldMode === 4 && simulation.molecularMode === 1) || tech.missileBotCount > 0
    },
    hasFoamSourceCheck() { //the foam gun or tech that makes foam from other guns, bots, or mines
        return tech.haveGunCheck("foam") || tech.isFoamBotUpgrade || tech.isFoamShot || tech.isFoamBall || tech.isFoamMine
    },
    hasWaveSourceCheck(includeTransverse = true) { //the wave gun or tech that makes waves from other guns, bots, or skins
        return (tech.haveGunCheck("wave") && (includeTransverse || !tech.isTransverse)) || tech.isSoundBotUpgrade || (tech.isWavePacket && (tech.haveGunCheck("shotgun") || tech.hasExplosiveDamageCheck() || tech.isExplodeMob)) || (!!tech.isFallWave + !!tech.isNormalMode + !!tech.isEntanglement + !!tech.isCoyote > 1)
    },
    hasExplosiveDamageCheck() {
        return tech.hasMissileSourceCheck() || tech.isBoomBotUpgrade || tech.isIncendiary || tech.isPulseLaser || tech.isTokamak || (tech.haveGunCheck("grenades") && !tech.isNeutronBomb)
    },
    damageAdjustments() {
        let dmg = m.damageDone * m.fieldDamage * powerUps.difficulty.damageDone
        if (tech.isShotgunTiming && m.cycle < tech.shotgunTimingEndCycle) dmg *= 2
        if (tech.proportionality !== null) dmg *= tech.proportionality
        if (tech.isEigenstate && m.eigen.count > 0) dmg *= 4
        if (tech.isLaserWire && tech.wire && tech.wire.segments.length) dmg *= 1 + 0.01 * tech.wire.segments.length
        if (level.isNoDamage && (m.cycle - 180 < level.noDamageCycle)) dmg *= (simulation.difficultyOptions.isStrongerConstraints) ? 0.1 : 0.3
        if (tech.maxHealthDamageCount && (m.health === m.maxHealth || (tech.isEnergyHealth && m.energy > m.maxEnergy - 0.01))) dmg *= 1 + tech.maxHealthDamageCount
        if (tech.isHealthDamage) dmg *= 1 + 0.5 * Math.max(0, tech.isEnergyHealth ? m.energy : m.health)
        if (tech.isNoDeath && m.health < 0) dmg *= 3
        if (tech.isNoDefenseSettingDamage && m.defense() === 1) dmg *= 2.5
        if (tech.isImmunityDamage && m.immuneCycle > m.cycle) dmg *= 3
        if (tech.isPowerUpDamage) dmg *= 1 + 0.08 * powerUp.length
        if (tech.isDamageCooldown) dmg *= m.lastKillCycle + tech.damageCooldownTime > m.cycle ? 0.4 : 4
        if (tech.isDivisor && b.activeGun !== undefined && b.activeGun !== null && b.guns[b.activeGun].ammo % 3 === 0) dmg *= 2
        if (tech.offGroundDamageCount && !m.onGround && m.cycle - m.lastOnGroundCycle > 65) dmg *= 1 + 1.5 * tech.offGroundDamageCount
        if (tech.isDilate) dmg *= 1.75 + 1.25 * Math.sin(m.cycle * 0.01)
        if (tech.isGunChoice) dmg *= 1 + 0.4 * b.inventory.length
        if (powerUps.boost.endCycle > simulation.cycle) dmg *= 1 + powerUps.boost.damage
        if (m.coupling && (m.fieldMode === 0 || m.fieldMode === 5)) dmg *= 1 + m.coupling * (m.fieldMode === 0 ? 0.01 : 0.02)
        if (tech.isVerlet) dmg *= 3
        if (tech.isScaleInvariance && player.scale > m.skin.baseScale()) dmg *= tech.isBijection ? 6 : 3
        if (tech.isTechDebt) dmg *= tech.totalCount > 20 ? Math.pow(0.85, tech.totalCount - 20) : 4 - 0.15 * tech.totalCount
        if (tech.isAnthropicDamage && tech.isDeathAvoidedThisLevel) dmg *= 2.71828
        if (tech.isDupDamage) dmg *= 1 + Math.min(1, tech.duplicationChance())
        if (tech.isDamageForGuns) dmg *= 1 + 0.2 * Math.max(0, b.inventory.length)
        if (tech.isNewWormHoleDamage) dmg *= 1.5 ** m.fieldUpgrades[9].manifoldCount()
        if (tech.isOneGun && b.inventory.length < 2) dmg *= 1.3
        if (tech.acidDmgCount && (tech.isEnergyHealth ? m.energy > 1 : m.health > 1)) dmg *= 1 + 0.35 * tech.acidDmgCount;
        if (tech.isRerollDamage) dmg *= 1 + Math.max(0, 0.06 * powerUps.research.count)
        if (tech.isBotDamage) dmg *= 1 + 0.04 * b.totalBots(0.5)
        if (tech.restDamage > 1 && player.speed < 1) dmg *= tech.restDamage
        if (tech.lowEnergyDamageCount) dmg *= 1 + 0.7 * tech.lowEnergyDamageCount * Math.max(0, m.maxEnergy - m.energy)
        if (tech.energyDamage) dmg *= 1 + m.energy * 0.2 * tech.energyDamage;
        if (tech.damageFromBulletCount) dmg *= 1 + bullet.length * 0.01 * tech.damageFromBulletCount
        if (tech.isNoFireDamage && m.cycle > m.lastFireFieldCycle + 120) dmg *= 2
        if (tech.isSpeedDamage) dmg *= 1 + Math.min(2, ((tech.speedAdded + player.speed) * 0.033))//1 + Math.min(1, (tech.speedAdded + player.speed) * 0.0193)
        if (tech.isAxion && tech.isHarmDarkMatter) dmg *= ((tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 4.4 : 3.2) : 2)
        if (tech.isHarmDamage && m.lastHarmCycle + 240 > m.cycle) dmg *= 4;
        if (tech.lastHitDamage && m.lastHit) dmg *= 1 + tech.lastHitDamage * m.lastHit
        if (tech.lowHealthDmgCount) dmg *= 1 + 0.6 * tech.lowHealthDmgCount * Math.max(0, (tech.isEnergyHealth ? m.maxEnergy - m.energy : m.maxHealth - m.health))
        if (tech.isJunkDNA) dmg *= 1 + 2 * (tech.junkChance + level.junkAdded)
        if (tech.isParallelTransport && m.fieldMode === 9) dmg *= 1 + m.fieldUpgrades[9].holonomyProgress()
        if (tech.isDemineralize) {
            //reduce mineral percent based on time since last check
            const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
            tech.mineralLastCheck = simulation.cycle
            tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
            tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);
            dmg *= tech.mineralDamage
        }
        return dmg
    },
    duplicationChance() {
        if (level.isNoDuplicate) return 0
        return Math.min(1, Math.max(0, (tech.isPowerUpsVanish ? 0.14 : 0) + (tech.isStimulatedEmission ? 0.22 : 0) + tech.duplication + tech.duplicateChance + 0.05 * tech.isExtraGunField + m.duplicateChance + tech.fieldDuplicate + 0.08 * tech.isDuplicateMobs + 0.03 * tech.isMassProduction + 0.05 * tech.isHealAttract + tech.cloakDuplication + (tech.isAnthropicTech && tech.isDeathAvoidedThisLevel ? 0.6 : 0) + 0.06 * tech.isDupEnergy + tech.blockDupCount + ((tech.wire && tech.wire.segments.length) ? 0.01 * tech.wire.segments.length : 0) + (tech.isPhosphorescence && tech.phosphorescenceDupEnd > m.cycle ? 0.5 : 0)))
    },
    ensureLuminescenceEphemera() { //shared ephemera for fluorescence and phosphorescence: updates fire CD and draws shrinking power-up colored orbs above the player
        if (simulation.ephemera.some(e => e.name === "luminescence")) return
        simulation.ephemera.push({
            name: "luminescence",
            isFast: false,
            do() {
                const isFast = tech.isFluorescence && tech.fluorescenceFireEnd > m.cycle
                if (isFast !== this.isFast) {
                    this.isFast = isFast
                    b.setFireCD()
                }
                if (!m.alive || localSettings.isHideHUD) return
                const orbs = []
                if (tech.isFluorescence) {
                    if (tech.fluorescenceFireEnd > m.cycle) orbs.push({ end: tech.fluorescenceFireEnd, color: powerUps.ammo.color })
                    if (tech.fluorescenceChoiceEnd > m.cycle) orbs.push({ end: tech.fluorescenceChoiceEnd, color: powerUps.research.color })
                }
                if (tech.isPhosphorescence) {
                    if (tech.phosphorescenceDefenseEnd > m.cycle) orbs.push({ end: tech.phosphorescenceDefenseEnd, color: powerUps.heal.color })
                    if (tech.phosphorescenceDupEnd > m.cycle) orbs.push({ end: tech.phosphorescenceDupEnd, color: tech.phosphorescenceDupColor || powerUps.tech.color })
                }
                if (!orbs.length) return
                const spacing = 24
                const startX = m.pos.x - 0.5 * (orbs.length - 1) * spacing
                const y = m.pos.y - 75
                for (let i = 0; i < orbs.length; i++) {
                    const fraction = Math.min(1, (orbs[i].end - m.cycle) / 120) //full size until the last 2 seconds, then shrinks away
                    const radius = 11 * fraction
                    if (radius > 0.25) {
                        ctx.beginPath()
                        ctx.arc(startX + i * spacing, y, radius, 0, 2 * Math.PI)
                        ctx.fillStyle = orbs[i].color
                        ctx.fill()
                    }
                }
            },
        })
    },
    setTechFrequency(name, frequency) {
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            if (tech.tech[i].name === name) tech.tech[i].frequency = frequency
        }
    },
    setBotTechFrequency(f = 0) {
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            if (tech.tech[i].isBotTech) {
                switch (tech.tech[i].name) {
                    case "dynamo-bot":
                        tech.tech[i].frequency = f
                        break;
                    case "orbital-bot":
                        tech.tech[i].frequency = f
                        break;
                    case "laser-bot":
                        tech.tech[i].frequency = f
                        break;
                    case "boom-bot":
                        tech.tech[i].frequency = f
                        break;
                    case "foam-bot":
                        tech.tech[i].frequency = f
                        break;
                    case "nail-bot":
                        tech.tech[i].frequency = f
                        break;
                }
            }
        }
    },
    isPauseMenu() {
        return simulation.paused && !simulation.isChoosing && !build.isExperimentSelection
    },
    inputHTML: {
        tunableLaser(value) {
            const entry = tech.tech.find(item => item.name === "acousto-optic modulator");
            if (!entry.count || !tech.isPauseMenu() || (value !== "none" && !entry.modes.includes(value))) return;
            entry.setMode(value);
            build.generatePauseRight();
            build.generatePauseLeft();
        },
        rifling(el) {
            if (!tech.isPauseMenu()) return
            const val = Number(el.value);
            tech.rifling = val;
            tech.riflingSpread = val > 1 ? Math.pow(val, 1.4) : Math.pow(val, 3.5)

            const parent = el.parentElement;
            const label1 = parent.querySelector(".rifling-label-1");
            const label2 = parent.querySelector(".rifling-label-2");
            if (label1) label1.innerHTML = val.toFixed(1);
            if (label2) label2.innerHTML = tech.riflingSpread.toFixed(2); //Math.sqrt(val)
        },
        preserve(el) {
            if (!tech.isPauseMenu()) return
            if (tech.preserveHeal > 0) {
                tech.preserveHeal--
                powerUps.spawn(m.pos.x + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "heal");
                // build.generatePauseRight()
                const parent = el.parentElement;
                const label = parent.querySelector("#preserveOrbs");
                if (label) label.innerHTML = tech.preserveHeal > 0 ? powerUps.orb.heal(tech.preserveHeal) : "<em>(empty)</em>"
            }
        },
        reserve(el) {
            if (!tech.isPauseMenu()) return
            if (tech.reserveAmmo > 0) {
                tech.reserveAmmo--
                powerUps.spawn(m.pos.x + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "ammo");
                // build.generatePauseRight()
                const parent = el.parentElement;
                const label = parent.querySelector("#reserveOrbs");
                if (label) label.innerHTML = tech.reserveAmmo > 0 ? powerUps.orb.ammo(tech.reserveAmmo) : "<em>(empty)</em>"
            }
        },
        restartLevel() {
            if (!tech.isPauseMenu() || tech.levelRestarts < 1 || !saveGame.isRewindable()) return
            const name = "Poincaré recurrence"
            const entry = tech.tech.find(item => item.name === name)
            const restarts = tech.levelRestarts - 1
            build.unPauseGrid() //also stops a second click before the checkpoint loads
            saveGame.rewind(() => {
                if (!entry.count) tech.giveTech(name) //chosen after the checkpoint, so pay for it again
                tech.levelRestarts = restarts //set after loading or the checkpoint would give the restart back
                mouseMove.lock()
            })
        },
        inverse(el) {
            if (!tech.isPauseMenu()) return
            const val = Number(el.value);

            tech.inverseFireRate = val;

            // Run your logic
            try {
                if (typeof b !== 'undefined') b.setFireCD();
                if (typeof m !== 'undefined') m.setMaxEnergy(false);
            } catch (e) {
                console.error("Logic error in setFireCD or setMaxEnergy:", e);
            }

            // Find the labels relative to the slider's parent container
            const parent = el.parentElement;
            const fireLabel = parent.querySelector(".fire-label");
            const ammoLabel = parent.querySelector(".ammo-label");

            if (fireLabel) fireLabel.innerHTML = val.toFixed(1);
            if (ammoLabel) ammoLabel.innerHTML = (1 / val).toFixed(2);
        },
        proportionality(el) {
            if (!tech.isPauseMenu()) return
            const val = Number(el.value);
            tech.proportionality = val;

            // Scope the search to the container this slider lives in
            const parent = el.parentElement;
            const damageLabel = parent.querySelector(".prop-damage");
            const reductionLabel = parent.querySelector(".prop-reduction");

            if (damageLabel) {
                damageLabel.innerHTML = val.toFixed(1);
            }
            if (reductionLabel) {
                reductionLabel.innerHTML = Math.pow(val, 1.631).toFixed(2);
            }
        },
        fieldTheory(value) {
            if (!tech.isPauseMenu()) return
            const energy = m.energy //save current energy
            m.setField(Number(value))
            m.energy = energy //return to current energy
            build.generatePauseLeft() //makes the left side of the pause menu refresh
        },
        shotgunShell(value) {
            if (!tech.isPauseMenu()) return
            if (value === "wave packet" && !tech.tech.find(t => t.name === value).canSelect()) return
            const keepWave = value === "wave packet" && tech.isWavePacket //already acquired for explosions while another shot type was active
            //remove current shotgun tech
            if (tech.isNeedles) tech.removeTech("needle gun", false)
            if (tech.isRivets) tech.removeTech("rivet gun", false)
            if (tech.isNailShot) tech.removeTech("nail-shot", false)
            if (tech.isFoamShot) tech.removeTech("foam-shot", false)
            if (tech.isLaserShot) tech.removeTech("photonic crystal", false)
            if (tech.isIceShot) tech.removeTech("ice-shot", false)
            if (tech.isWavePacket && !keepWave) tech.removeTech("wave packet", false)
            if (tech.isSporeFlea) tech.removeTech("siphonaptera", false)
            if (tech.isSporeWorm) tech.removeTech("nematodes", false)

            //add new tech
            if (!keepWave) tech.giveTech(value, true)
            build.generatePauseRight()
            build.generatePauseLeft()
        },
        prototypes(value) {
            if (!tech.isPauseMenu()) return
            //remove current bot upgrade tech
            if (tech.isNailBotUpgrade) tech.removeTech("nail-bot upgrade", false)
            if (tech.isFoamBotUpgrade) tech.removeTech("foam-bot upgrade", false)
            if (tech.isBoomBotUpgrade) tech.removeTech("boom-bot upgrade", false)
            if (tech.isLaserBotUpgrade) tech.removeTech("laser-bot upgrade", false)
            if (tech.isOrbitBotUpgrade) tech.removeTech("orbital-bot upgrade", false)
            if (tech.isDynamoBotUpgrade) tech.removeTech("dynamo-bot upgrade", false)
            if (tech.isSoundBotUpgrade) tech.removeTech("sound-bot upgrade", false)

            //set all upgrades to false to fix a bug I don't understand
            tech.isNailBotUpgrade = false
            tech.isFoamBotUpgrade = false
            tech.isBoomBotUpgrade = false
            tech.isLaserBotUpgrade = false
            tech.isOrbitBotUpgrade = false
            tech.isDynamoBotUpgrade = false
            tech.isSoundBotUpgrade = false

            //add new tech
            tech.giveTech(value)
            build.generatePauseRight()
        },
        nanoparticles(value) {
            if (!tech.isPauseMenu()) return
            tech.nanoparticles = Number(value)
        },
        harpoonMode(value) { //alternator or railgun, the drop down on the harpoon in the pause menu
            if (b.guns[9].modes().length < 2 || !tech.isPauseMenu()) return
            b.guns[9].setMode(value)
            build.generatePauseLeft()
        },
        zeitgeist(value) {
            if (!tech.isPauseMenu()) return
            tech.zeitgeistRemoveName = value
        },
        nonDemolition(value) {
            const entry = tech.tech.find(item => item.name === "localization");
            if (!entry.count || !tech.isPauseMenu() || !["field", "gun", "tech"].includes(value)) return;
            tech.nonDemolition = value
            build.generatePauseRight()
        },
        optimization(value) {
            const entry = tech.tech.find(item => item.name === "optimization");
            if (!entry || !entry.count || !tech.isPauseMenu()) return;
            const oldSkin = tech.tech.find(item => item.isSkin && item.count > 0)
            const newSkin = tech.tech.find(item => item.isSkin && !item.isJunk && item.name === value)
            if ((oldSkin && oldSkin === newSkin) || (!newSkin && value !== "none")) return;
            if (newSkin && !newSkin.allowed(true)) { //check replacement requirements before tearing down the current skin
                simulation.inGameConsole(`<strong>${newSkin.name}</strong> requires: ${newSkin.requires}`)
                build.generatePauseRight()
                return
            }
            //skin tech add or reset health and energy, so keep them the same through the swap
            const health = m.health
            const energy = m.energy
            const wasEnergyHealth = tech.isEnergyHealth
            if (oldSkin) tech.removeTech(oldSkin.name, false)
            const restoredHealth = wasEnergyHealth ? m.health : health
            if (newSkin) tech.giveTech(newSkin.name)
            m.energy = energy
            if (!tech.isEnergyHealth) {
                m.health = Math.min(m.maxHealth, restoredHealth)
                m.displayHealth();
            }
            build.generatePauseRight()
            build.generatePauseLeft()
        },
    },
    nonDemolition: null, //localization: "field", "gun", or "tech" stay the same when switching worlds
    isNonDemolitionKept(t, mode = tech.nonDemolition) { //t is a tech.tech entry
        if (mode === "field") return !!t.isFieldTech
        if (mode === "gun") return !!t.isGunTech
        if (mode === "tech") return !t.isFieldTech && !t.isGunTech
        return false
    },
    tech: [{
        name: "tungsten carbide",
        descriptionFunction() {
            return `<strong>+600</strong> max <strong class='color-h' data-help='health'>health</strong><br>lose <strong>${(28 * m.defense()).toFixed(0)}</strong> to <strong>${(80 * m.defense()).toFixed(0)}</strong> <strong class='color-h' data-help='health'>health</strong> after hard <strong>landings</strong>`
        },
        // description: `<strong>+600</strong> max <strong class='color-h' data-help='health'>health</strong><br>lose up to <strong>~40</strong> <strong class='color-h' data-help='health'>health</strong> after hard <strong>landings</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skin",
        warmUp() { //see simulation.warmShaders
            const immuneCycle = m.immuneCycle
            const walkCycle = m.walk_cycle
            m.immuneCycle = 0
            m.draw()
            m.immuneCycle = Infinity //see-through while immune
            m.draw()
            m.immuneCycle = immuneCycle
            m.walk_cycle = walkCycle
        },
        effect() {
            tech.isFallingDamage = true;
            m.setMaxHealth();
            m.addHealth(6 / simulation.healScale)
            m.skin.tungsten()
        },
        remove() {
            tech.isFallingDamage = false;
            if (this.count) {
                m.setMaxHealth()
                m.resetSkin();
            }
        }
    },
    {
        name: "seismic wave",
        descriptionFunction() {
            return `<strong>tungsten's</strong> hard <strong>landings</strong> generate isotropic<br><strong>phonon</strong> waves that <strong>stun</strong> and <strong class='color-d' data-help='damage'>damage</strong> mobs`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isFallingDamage
        },
        requires: "tungsten carbide",
        effect() {
            tech.isFallWave = true
        },
        remove() {
            tech.isFallWave = false
        }
    },
    {
        name: "nitinol",
        description: `<strong>0.4x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>, <strong>1.4x</strong> <strong class="color-speed" data-help="movement">movement</strong> <span style ='float: right;'><strong>wall grab</strong></span><br>+<strong>0.2</strong> seconds <strong>coyote time</strong> <em style ='float: right;'>(jumping after falling)</em>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skinned",
        effect() {
            m.damageReduction *= 0.4
            tech.isNitinol = true
            m.skin.mech();
            m.setMovement()
        },
        remove() {
            tech.isNitinol = false
            if (this.count) {
                m.damageReduction /= 0.4
                m.resetSkin(); //this runs setMovement()
            }
        }
    },
    {
        name: "shape-memory",
        descriptionFunction() {
            //<em style ='float: right;'>(currently ${m.ledgeCoyote === 0 ? "<strong>not</strong>" : ""} wall grabbing)</em>
            return `generate <strong>60</strong> <strong class='energy' data-help='energy'>energy</strong> per second<br>while <strong>wall grabbing</strong> with <strong>nitinol</strong> or <strong>adhesion</strong>`
        },
        maxCount: 3,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isNitinol || tech.isAdhesion
        },
        requires: "nitinol or adhesion",
        effect() {
            tech.grabEnergyCount++
        },
        remove() {
            tech.grabEnergyCount = 0
        }
    },
    {
        name: "pseudoelasticity",
        descriptionFunction() {
            //<br><em style ='float: right;'>(currently ${m.ledgeCoyote === 0 ? "<strong>not</strong>" : ""} wall grabbing)</em>
            return `<strong>5x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span> while <strong>wall grabbing</strong><br>with <strong>nitinol</strong> or <strong>adhesion</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isNitinol || tech.isAdhesion
        },
        requires: "nitinol or adhesion",
        effect() {
            tech.isGrabFireRate = true
            b.setFireCD();
        },
        remove() {
            tech.isGrabFireRate = false
            if (this.count) b.setFireCD();
        }
    },
    {
        name: "adhesion",
        description: `press <strong>down</strong> to toggle <strong>wall walking</strong><br><strong>0.6x</strong> <strong>size</strong>, <strong>0.6x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>, <strong>1.4x</strong> <strong class="color-speed" data-help="movement">movement</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && !m.isShipMode
        },
        requires: "not skinned, ship mode",
        effect() {
            tech.isAdhesion = true
            m.damageReduction *= 0.6
            m.skin.adhesion()
            m.skin.updateScale()
        },
        remove() {
            tech.isAdhesion = false
            if (this.count) {
                tech.triboCharge = 0
                m.damageReduction /= 0.6
                simulation.removeEphemera("adhesion", true)
                if (m.standSource?.name === "adhesion") m.standSource = null
                m.isSticky = false
                m.resetSkin();
                m.skin.updateScale()
            }
        }
    },
    {
        name: "triboelectric effect",
        descriptionFunction() {
            return `walking on <strong>walls</strong> and <strong>ceilings</strong> builds <strong>charge</strong><br><strong>jump</strong> to <strong class='color-d' data-help='damage'>damage</strong> nearby mobs<em style="float: right;">(${Math.floor(100 * (tech.triboCharge || 0))}%)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isAdhesion
        },
        requires: "adhesion",
        effect() {
            tech.isTriboelectric = true
            tech.triboCharge = 0
        },
        remove() {
            tech.isTriboelectric = false
            tech.triboCharge = 0
        }
    },
    {
        name: "scale invariance",
        descriptionFunction() {
            return `press <strong>down</strong> to scale your <strong>size</strong> between<br><span style ="font-size:80%;"><strong>small</strong> (<strong>${tech.isBijection ? "0.5" : "0.7"}x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>)</span> or <strong>big</strong> (<strong>${tech.isBijection ? "6" : "3"}x</strong> <strong class='color-d' data-help='damage'>damage</strong>)`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skinned",
        effect() {
            tech.isScaleInvariance = true
            m.skin.scaleInvariance();
        },
        remove() {
            if (this.count) {
                m.skin.resetScale()
                m.resetSkin();
            }
            tech.isScaleInvariance = false
        }
    },
    {
        name: "bijection",
        descriptionFunction() {
            return `extend the effect of <span style ="float: right;font-size:75%;"><strong>small</strong> (0.7x to <strong>0.5x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>)</span><br>&nbsp;<strong>scale invariance</strong> <span style ="float: right;"><strong>huge</strong> (3x to <strong>6x</strong> <strong class='color-d' data-help='damage'>damage</strong>)&nbsp; </span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isScaleInvariance
        },
        requires: "scale invariance",
        effect() {
            tech.isBijection = true
            if (tech.isScaleInvariance) m.skin.scaleInvariance() //rebuild the skin with bijection sizes
        },
        remove() {
            tech.isBijection = false
            if (this.count && tech.isScaleInvariance) m.skin.scaleInvariance() //back to normal scale invariance sizes
        }
    },
    {
        name: "Higgs mechanism",
        description: `<strong>3x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>, but you can't <strong class="color-speed" data-help="movement">move</strong> while firing<br><strong>1.25x</strong> <strong class="color-speed" data-help="movement">movement</strong> and <strong>jump</strong> height`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && !m.isShipMode && !tech.isAlwaysFire
        },
        requires: "not skinned, ship mode, automatic",
        effect() {
            tech.isFireMoveLock = true;
            b.setFireCD();
            b.setFireMethod();
            m.skin.strokeGap();
        },
        remove() {
            if (tech.isFireMoveLock) {
                tech.isFireMoveLock = false
                b.setFireCD();
                b.setFireMethod();
                m.resetSkin();
            }
            tech.isFireMoveLock = false
        }
    },
    {
        name: "acoustic levitation",
        description: "<strong>Higgs</strong> generates isotropic <strong>phonon</strong> waves<br>you can <strong>jump</strong> for <strong>+2</strong> seconds after falling",
        maxCount: 3,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isFireMoveLock
        },
        requires: "Higgs mechanism",
        effect() {
            tech.isCoyote = this.count + 1 //number of stacks, skins set m.coyoteCycles from this
            m.coyoteCycles += 120
        },
        remove() {
            tech.isCoyote = false
            if (this.count > 0) {
                m.coyoteCycles = Math.max(5, m.coyoteCycles - 120 * this.count)
                if (tech.isNitinol) m.skin.mech(); //these skins set their own coyote time
                if (tech.isFireMoveLock) m.skin.strokeGap();
            }
        }
    },
    {
        name: "Verlet integration",
        description: "<strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>after mobs <strong>die</strong> advance <strong>time</strong> <strong>0.5</strong> seconds",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skinned",
        effect() {
            tech.isVerlet = true
            m.skin.verlet();
        },
        remove() {
            tech.isVerlet = false
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "barycenter",
        description: "after <strong>Verlet integration</strong> advances <strong>time</strong><br>construct a scrap <strong class='color-bot' data-help='bot'>orbital-bot</strong> that last <strong>20</strong> seconds",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isMobDeathTech: true,
        // isInstant: true,
        isSkinUpgrade: true,
        isBotTech: true,
        allowed() {
            return tech.isVerlet
        },
        requires: "Verlet integration",
        effect() {
            tech.isBarycenter = true
        },
        remove() {
            tech.isBarycenter = false
        }
    },
    {
        name: "Hilbert space",
        description: "<strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>after a <strong>collision</strong> enter an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isAltRealityTech: true,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && !tech.isResearchReality && !tech.isSwitchReality
        },
        requires: "not skinned, Ψ(t) collapse, many-worlds",
        damage: 3,
        effect() {
            m.skin.anodize();
            m.damageDone *= this.damage
            tech.isCollisionRealitySwitch = true;
        },
        remove() {
            tech.isCollisionRealitySwitch = false;
            if (this.count && m.alive) {
                m.damageDone /= this.damage
                m.resetSkin();
            }
        }
    },
    {
        name: "Banach space", //Euclidean space
        //${powerUps.orb.heal(1)}
        description: `when you enter an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong> spawn<br> ${powerUps.orb.boost(1)} ${powerUps.orb.coupling(1)} ${powerUps.orb.ammo(1)} ${powerUps.orb.research(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.qubit(1)} and some random <strong>bullets</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isAltRealityTech: true,
        isSkinUpgrade: true,
        // isInstant: true,
        allowed() {
            return tech.isCollisionRealitySwitch || tech.isSwitchReality
        },
        requires: "Hilbert space, many-worlds",
        effect() {
            tech.isAltRealitySpawn = true
        },
        remove() {
            tech.isAltRealitySpawn = false
        }
    },
    {
        name: "mass-energy equivalence",
        description: `<strong class='energy' data-help='energy'>energy</strong> replaces your <strong class='color-h' data-help='health'>health</strong><br><strong>1.2x</strong> <strong class="color-speed" data-help="movement">movement</strong> and <strong>jump</strong> height`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && !tech.isPiezo && (isReplacingSkin || !tech.isRewindAvoidDeath) && !tech.isAnnihilation && !tech.isNoDeath && !tech.isOverHeal//&& !tech.isAmmoFromHealth && !tech.isRewindGun
        },
        requires: "not piezoelectricity, CPT, annihilation, quantum Zeno effect, quenching",
        effect() {
            tech.massEnergyHealth = m.health //restored when leaving, so swapping skins can't turn energy into health
            m.health = 0
            document.getElementById("health").style.display = "none"
            document.getElementById("health-bg").style.display = "none"
            document.getElementById("dmg").style.backgroundColor = "#0cf";
            tech.isEnergyHealth = true;
            simulation.mobDmgColor = "rgba(0, 255, 255,0.6)" //"#0cf"
            m.displayHealth();
            m.lastCalculatedDefense = 0 //this triggers a redraw of the defense bar
            m.skin.energy();
        },
        remove() {
            if (this.count > 0) {
                tech.isEnergyHealth = false;
                if (!level.isHideHealth) {
                    document.getElementById("health").style.display = "inline"
                    document.getElementById("health-bg").style.display = "inline"
                }
                document.getElementById("dmg").style.backgroundColor = "#f67";
                m.health = Math.min(m.maxHealth, tech.massEnergyHealth ?? 0.1);
                simulation.mobDmgColor = "rgba(255,0,0,0.7)"
                m.displayHealth();
                m.lastCalculatedDefense = 0 //this triggers a redraw of the defense bar
                m.resetSkin();
            }
            tech.isEnergyHealth = false;
        }
    },
    {
        name: "ionization energy",
        descriptionFunction() {
            // return `convert current and future <div class="heal-circle"></div> into <div class="heal-circle" style="background-color: #ff0; border: 0.5px #000 solid;"></div><br><div class="heal-circle" style="background-color: #ff0; border: 0.5px #000 solid;"></div> give <strong>+${15 * tech.largerHeals * (tech.isHalfHeals ? 0.5 : 1)}</strong> max <strong class='energy' data-help='energy'>energy</strong>`
            return `convert future <div class="heal-circle"></div> into ${powerUps.orb.Casimir(1)}<br><em>${powerUps.Casimir.descriptionFunction()}</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 4,
        frequencyDefault: 4,
        isSkinUpgrade: true,
        allowed() {
            return tech.isEnergyHealth
        },
        requires: "mass-energy equivalence",
        effect() {
            powerUps.healGiveMaxEnergy = true; //tech.healMaxEnergyBonus given from heal power up

            for (let i = powerUp.length - 1; i >= 0; i--) { //convert heals already on the map
                if (powerUp[i].name === "heal") {
                    const where = { x: powerUp[i].position.x, y: powerUp[i].position.y }
                    Matter.Composite.remove(engine.world, powerUp[i]);
                    powerUp.splice(i, 1);
                    powerUps.spawn(where.x, where.y, "Casimir");
                }
            }
        },
        remove() {
            powerUps.healGiveMaxEnergy = false;
        }
    },
    {
        name: "depolarization",
        descriptionFunction() {
            return `<strong>4x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but if a mob <strong>dies</strong><br><strong>0.4x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>${(tech.damageCooldownTime / 60).toFixed(1)}</strong> seconds instead`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skinned",
        effect() {
            m.skin.polar();
            tech.isDamageCooldown = true;
        },
        remove() {
            tech.isDamageCooldown = false;
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "repolarization",
        descriptionFunction() {
            return `the <strong class= 'color-d'> damage</strong> from <strong> depolarization</strong> resets<br><strong>1.5</strong> seconds sooner after a mob <strong>dies</strong>`
        },
        maxCount: 2,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isDamageCooldown
        },
        requires: "depolarization",
        effect() {
            tech.damageCooldownTime -= 90 // 240/3
            if (tech.damageCooldownTime < 1) tech.damageCooldownTime = 1
        },
        remove() {
            tech.damageCooldownTime = 240
        }
    },
    {
        name: "hyperpolarisation",
        descriptionFunction() {
            return `for <strong>${(tech.damageCooldownTime / 60).toFixed(1)}</strong> seconds after a mob <strong>dies</strong>,<br><strong>depolarization</strong> gives <strong>0.4x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isDamageCooldown
        },
        requires: "depolarization",
        effect() {
            tech.isHyperpolarisation = true;
            m.skin.updatePolarDefense();
        },
        remove() {
            tech.isHyperpolarisation = false;
            m.skin.updatePolarDefense();
        }
    },
    {
        name: "eigenstate",
        descriptionFunction() {
            return `quickly tap <strong>down</strong> <strong>3</strong> times to swap <strong class='block' data-help='block' style="border-radius: 0.35em;">eigenstates</strong><br><strong>4x</strong> <strong class='color-d' data-help='damage'>damage</strong> if near your other <strong class='block' data-help='block' style="border-radius: 0.35em;">eigenstate</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && !tech.isTransposition
        },
        requires: "not skinned, not exchange operator",
        effect() {
            tech.isEigenstate = true;
            m.skin.eigenstate()
        },
        remove() {
            tech.isEigenstate = false;
            if (this.count) {
                const other = m.eigen.state === 0 ? 1 : 0
                tech.eigenMemory = { state: m.eigen.state, health: m.eigen.health[other], energy: m.eigen.energy[other] }
                m.eigen.clear();
                m.resetSkin();
            }
        }
    },
    {
        name: "entanglement",
        descriptionFunction() {
            return `after <strong>throwing</strong> <strong class='block' data-help='block' style="border-radius: 0.35em;">eigenstate</strong> it seeks out a <strong>mob</strong><br>and generates isotropic <strong>phonon</strong> waves`
            //activate ${powerUps.orb.field()} and <strong>down</strong> to instantly <strong>return</strong> it
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isEigenstate && m.fieldMode !== 9 && m.fieldMode !== 8
        },
        requires: "eigenstate, not wormhole, pilot wave",
        effect() {
            tech.isEntanglement = true;
        },
        remove() {
            tech.isEntanglement = false;
        }
    },
    {
        name: "normal mode",
        descriptionFunction() {
            return `when near your other <strong class='block' data-help='block' style="border-radius: 0.35em;">eigenstate</strong><br>both states generate isotropic <strong>phonon</strong> waves`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isSkinUpgrade: true,
        allowed() {
            return tech.isEigenstate
        },
        requires: "eigenstate",
        effect() {
            tech.isNormalMode = true;
        },
        remove() {
            tech.isNormalMode = false;
        }
    },
    {
        name: "CPT symmetry",
        descriptionFunction() {
            return `after losing <strong class='color-h' data-help='health'>health</strong> use all your <strong class='energy' data-help='energy'>energy</strong><br>to <strong>rewind</strong> time if you have above <strong>${(85 * Math.min(1, m.maxEnergy)).toFixed(0)}</strong> <strong class='energy' data-help='energy'>energy</strong>`
        },
        // (85 * Math.min(100, m.maxEnergy)
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) {
            return (isReplacingSkin || !m.isAltSkin) && m.fieldUpgrades[m.fieldMode].name !== "standing wave" && (isReplacingSkin || !tech.isEnergyHealth)
        },
        requires: "not skinned, standing wave, mass-energy",
        effect() {
            tech.isRewindAvoidDeath = true;
            m.skin.CPT()
        },
        remove() {
            tech.isRewindAvoidDeath = false;
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "causality bots",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Causality' class="link">causality bots</a>`,
        description: "when CPT <strong>rewinds</strong> build scrap <strong class='color-bot' data-help='bot'>bots</strong><br>that protect you for about <strong>9</strong> seconds",
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isSkinUpgrade: true,
        isBotTech: true,
        allowed() {
            return tech.isRewindAvoidDeath
        },
        requires: "CPT",
        effect() {
            tech.rewindBotCount++;
        },
        remove() {
            tech.rewindBotCount = 0;
        }
    },
    {
        name: "causality bombs",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Causality' class="link">causality bombs</a>`,
        description: "when CPT <strong>rewinds</strong> drop several <strong>grenades</strong>", //<br>become <strong>invulnerable</strong> until they <strong class='explode' data-help='explode'>explode</strong>
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isSkinUpgrade: true,
        allowed() {
            return tech.isRewindAvoidDeath
        },
        requires: "CPT",
        effect() {
            tech.isRewindGrenade = true;
        },
        remove() {
            tech.isRewindGrenade = false;
        }
    },
    {
        name: "optimization",
        descriptionFunction() {
            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                const current = tech.tech.find(item => item.isSkin && item.count > 0)
                const skins = tech.tech.filter(item => item.isSkin && !item.isJunk).map(item => item.name).sort((a, b) => a.localeCompare(b))
                menu = `<select aria-label="skin" onclick="event.stopPropagation()" onchange="tech.inputHTML.optimization(this.value)" style="float: right;"><option value="none" ${current ? '' : 'selected'}>none</option>${skins.map(name => `<option value="${name}" ${current && current.name === name ? 'selected' : ''}>${name}</option>`).join('')}</select>`;
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> you can select your ${powerUps.orb.skin()}<br>${menu}`;
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isSkinUpgrade: true,
        isInput: true,
        allowed() {
            return m.isAltSkin
        },
        requires: "skinned",
        effect() { },
        remove() { }
    },
    {
        name: "square-cube law",
        description: `permanently shrink to <strong>0.5x</strong> <strong>size</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !m.isShipMode
        },
        requires: "not ship mode",
        effect() {
            const previousBase = m.skin.baseScale()
            tech.isSquareCube = true
            m.skin.updateScale(previousBase)
        },
        remove() {
            const previousBase = m.skin.baseScale()
            tech.isSquareCube = false
            if (this.count) m.skin.updateScale(previousBase)
        }
    },
    {
        name: "ternary", //"divisor",
        descriptionFunction() {
            return `<strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> while your <strong class='color-ammo'>ammo</strong><br>is evenly <strong>divisible</strong> by <strong>3</strong><em style ="float: right;">(${((b.activeGun !== undefined && b.activeGun !== null && b.guns[b.activeGun].ammo % 3 === 0) ? "2" : "1")}x)</em>` //if (tech.isDivisor && b.activeGun !== undefined && b.activeGun !== null && b.guns[b.activeGun].ammo % 3 === 0) dmg *= 1.9
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => true,
        requires: "",
        // divisible: 3, // + Math.floor(6 * Math.random()),
        effect() {
            tech.isDivisor = true;
        },
        remove() {
            tech.isDivisor = false;
        }
    },
    {
        name: "integrated armament",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Weapon' class="link">integrated armament</a>`,
        description: `<span style='font-size:95%;'><strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but new ${powerUps.orb.gun()} replace<br>current ${powerUps.orb.gun()} and convert your ${powerUps.orb.gunTech()}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return b.inventory.length === 1
        },
        requires: "only 1 gun",
        effect() {
            tech.isOneGun = true;
        },
        remove() {
            tech.isOneGun = false;
        }
    },
    {
        name: "arsenal",
        descriptionFunction() {
            return `for each ${powerUps.orb.gun()} in your inventory<br><strong>1.2x</strong> <strong class='color-d' data-help='damage'>damage</strong> <em style ="float: right;">(${(1 + 0.2 * Math.max(0, b.inventory.length)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => b.inventory.length > 1,
        requires: "at least 2 guns",
        effect() {
            tech.isDamageForGuns = true;
        },
        remove() {
            tech.isDamageForGuns = false;
        }
    },
    {
        name: "salvo",
        descriptionFunction() {
            return `you <strong>fire</strong> all available ${powerUps.orb.gun()} in your <strong>inventory</strong> at once<br><em>(only longest <strong>cooldown</strong> applies)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => b.inventory.length > 1 && !tech.isGunChoice && !tech.isGunCycle && !localSettings.isHideHUD,
        requires: "at least 2 guns, not pigeonhole principle, generalist",
        effect() {
            tech.isSecondShot = true;
        },
        remove() {
            tech.isSecondShot = false;
        }
    },
    {
        name: "active cooling",
        descriptionFunction() {
            return `for each ${powerUps.orb.gun()} in your inventory<br><strong>1.3x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span> <em style ="float: right;">(${((1 + 0.3 * Math.max(0, b.inventory.length))).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => b.inventory.length > 1,
        requires: "at least 2 guns",
        effect() {
            tech.isFireRateForGuns = true;
            b.setFireCD();
        },
        remove() {
            tech.isFireRateForGuns = false;
            b.setFireCD();
        }
    },
    {
        name: "pigeonhole principle",
        descriptionFunction() {
            return `<strong>1.4x</strong> <strong class='color-d' data-help='damage'>damage</strong> per ${powerUps.orb.gun()}, but your active ${powerUps.orb.gun()}<br>cycles each level and you can't <strong>switch</strong>`
        },
        // descriptionFunction() {
        //     let info = ""
        //     if (this.count > 0 && Number.isInteger(tech.buffedGun) && b.inventory.length) {
        //         let gun = b.guns[b.inventory[tech.buffedGun]].name
        //         info = `<br>this level: <strong>${(1.3 * Math.max(0, b.inventory.length)).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong class="highlight">${gun}</strong>`
        //     }
        //     return `<span style = 'font-size:95%;'>a new ${powerUps.orb.gun()} in your inventory is <strong>chosen</strong> each <strong>level</strong><br>if it's equipped, <strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong> per ${powerUps.orb.gun()} in your inventory${info}</span>`
        // },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return b.inventory.length > 1 && !tech.isSecondShot
        },
        requires: "at least 2 guns, not salvo",
        effect() {
            tech.isGunChoice = true
            //switches gun on new level
            //generalist uses the same chosen gun so they match
        },
        remove() {
            tech.isGunChoice = false;
        }
    },
    {
        name: "generalist",
        description: `spawn <strong>7</strong> ${powerUps.orb.gun()}, but your equipped ${powerUps.orb.gun()}<br>cycles each level and you can't <strong>switch</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (b.inventory.length <= b.guns.length - 5) && b.inventory.length > 1 && !tech.isSecondShot
        },
        requires: "at least 2 guns and 5 unclaimed guns, not salvo",
        effect() {
            tech.isGunCycle = true;
            for (let i = 0; i < 7; i++) powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "gun");
        },
        remove() {
            tech.isGunCycle = false; // only set to false if you don't have this tech
        }
    },
    {
        name: "austerity",
        description: `<strong>1.4x</strong> <strong class='color-d' data-help='damage'>damage</strong> on entering a new <strong>level</strong><br>if you don't have a ${powerUps.orb.gun()} in your inventory`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return b.inventory.length === 0
        },
        requires: "no guns",
        effect() {
            tech.isAusterity = true
        },
        remove() {
            tech.isAusterity = false
        }
    },
    {
        name: "amalgamation",
        description: `<span class='color-remove' data-help='remove'>remove</span> your most recent ${powerUps.orb.gun()}<br>and build <strong>3</strong> <strong class='color-bot' data-help='bot'>bots</strong> on entering a new <strong>level</strong>`,
        // description: `each <strong>level</strong> while you have at least 2 ${powerUps.orb.gun()}<br><span class='color-remove' data-help='remove'>remove</span> your most recent ${powerUps.orb.gun()} and build <strong>3</strong> <strong class='color-bot' data-help='bot'>bots</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        allowed() {
            return b.inventory.length
        },
        requires: "at least 1 gun",
        effect() {
            tech.isAmalgam = true
        },
        remove() {
            tech.isAmalgam = false
        }
    },
    {
        name: "sintering",
        description: `<span class='color-remove' data-help='remove'>remove</span> your most recently acquired ${powerUps.orb.gun()} and get<br><strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong>, <strong>0.75x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() {
            return b.inventory.length > 0
        },
        requires: "at least 1 gun",
        effect() {
            if (b.inventory.length > 0) {
                b.removeGun(b.guns[b.inventory[b.inventory.length - 1]].name)

                m.damageDone *= 1.3
                m.damageReduction *= 0.75
            }
        },
        remove() { }
    },
    {
        name: "ad hoc",
        descriptionFunction() {
            return `randomly spawn one of [${powerUps.orb.research()} ${powerUps.orb.heal()} ${powerUps.orb.tech()} ${powerUps.orb.gun()} ${powerUps.orb.field()} ${powerUps.orb.ammo()}]<br>for each ${powerUps.orb.gun()} in your inventory`
        },
        maxCount: 1, //random power up
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() {
            return b.inventory.length > 1
        },
        requires: "at least 2 guns",
        effect() {
            for (let i = 0; i < b.inventory.length; i++) {
                if (Math.random() < 1 / 6) {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "gun");
                } else if (Math.random() < 1 / 5) {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "tech");
                } else if (Math.random() < 1 / 4) {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "field");
                } else if (Math.random() < 1 / 3) {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "heal");
                } else if (Math.random() < 1 / 2) {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "ammo");
                } else {
                    powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "research");
                }
            }
        },
        remove() { }
    },
    {
        name: "applied science",
        description: `get a random ${powerUps.orb.gunTech()}<br>for each ${powerUps.orb.gun()} in your inventory`,
        maxCount: 1,
        count: 0,
        isInstant: true,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return b.inventory.length > 1
        },
        requires: "at least 2 guns",
        effect() {
            simulation.queueAction({ type: "applied science", remaining: b.inventory.length * 30, delay: 30, gunIndex: -1 })
        },
        remove() { }
    },
    {
        name: "supply chain",
        descriptionFunction() {
            return `spawn ${powerUps.orb.gun()} ${powerUps.orb.ammo(10)}`
        },
        maxCount: 9,
        count: 0,
        isInstant: true,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            // let ammoCount = 0 //count ammo
            // if (b.activeGun && b.activeGun !== undefined && b.guns[b.activeGun].have && b.guns[b.activeGun].ammo !== Infinity) {
            //     ammoCount += b.guns[b.activeGun].ammo / b.guns[b.activeGun].ammoPack
            // }
            powerUps.spawnDelay("ammo", 10)
            powerUps.spawn(m.pos.x, m.pos.y, "gun");
        },
        remove() { }
    },
    {
        name: "recursion",
        descriptionFunction() {
            return `the next ${powerUps.orb.tech()} you <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> that can <strong>stack</strong><br>is given <strong>3</strong> times${this.count && tech.isRecursion ? `<em style ="float: right;">(waiting)</em>` : ""}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() {
            return !tech.isRecursion
        },
        requires: "",
        effect() {
            tech.isRecursion = true //used in powerUps.choose
        },
        remove() {
            tech.isRecursion = false
        }
    },
    {
        name: "instanton",
        descriptionFunction() {
            return `${powerUps.orb.tech()} have <strong>+2</strong> ${powerUps.orb.instant()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isInstantChoices = true //used in powerUps.tech.effect
        },
        remove() {
            tech.isInstantChoices = false
        }
    },
    {
        name: "ordnance",
        description: `<strong>2x</strong> <em class='flicker'>chance</em> for ${powerUps.orb.gunTech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>, spawn ${powerUps.orb.gun()}<br><strong>+6%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed: () => tech.junkChance < 1,
        requires: "",
        effect() {
            powerUps.spawn(m.pos.x, m.pos.y, "gun");
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isGunTech) tech.tech[i].frequency *= 2
            }
            this.refundAmount += tech.addJunkTechToPool(0.06)
        },
        refundAmount: 0,
        remove() { }
    },
    {
        name: "cargo",
        description: `spawn ${powerUps.orb.gun()}${powerUps.orb.gun()}<br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return b.inventory.length > 1 && (powerUps.research.count > 1 || build.isExperimentSelection)
        },
        requires: "at least 2 guns",
        effect() {
            powerUps.spawn(m.pos.x - 20, m.pos.y, "gun");
            powerUps.spawn(m.pos.x + 20, m.pos.y, "gun");
            powerUps.research.expend(2)
        },
        remove() { }
    },
    {
        name: "marginal utility",
        chooseGun() {
            const options = []
            for (let i = 0; i < b.guns.length; i++) {
                if (b.guns[i].ammoPack !== Infinity) options.push(i)
            }
            if (!options.length) return
            this.gun = typeof seedRng !== "undefined"
                ? options[seedRng.hash(`${seedRng.seed}:marginalUtility`) % options.length]
                : options[Math.floor(Math.random() * options.length)]
        },
        descriptionFunction() {
            if (this.count === 0) this.chooseGun()
            return `<strong>2x</strong> <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)} for <strong class='color-g'>${b.guns[this.gun].name}</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() { return true },
        requires: "",
        gun: undefined,
        effect() {
            if (typeof seedRng !== "undefined" || this.gun === undefined || b.guns[this.gun].ammoPack === Infinity) this.chooseGun()

            simulation.inGameConsole(`${b.guns[this.gun].ammoPack} → ${2 * b.guns[this.gun].ammoPack} average <strong class='color-ammo'>ammo</strong> per power up for <strong class='color-g'>${b.guns[this.gun].name}</strong>`)
            this.onAmmoPackReset()
            // simulation.inGameConsole(`${(tech.interestRate * 100).toFixed(0)}<span class='color-symbol'>%</span> <span class='color-m'>interest</span> on <span class='color-h' data-help='health'>health</span> <span class='color-symbol'>=</span> ${h > 20 ? h + powerUps.orb.heal(1) : powerUps.orb.heal(h)}`)

            // for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "ammo");
        },
        remove() {
            if (this.count) {
                b.guns[this.gun].ammoPack /= 2
            }
        },
        onAmmoPackReset() { //restore only the owned ammo bonus, without repeating acquisition rewards
            b.guns[this.gun].ammoPack *= 2
        }
    },
    {
        name: "Pareto efficiency",
        descriptionFunction() {
            return `all your ${powerUps.orb.gun()} randomly get<br><strong>4x</strong> or <strong>0.25x</strong> <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return b.inventory.length > 2
        },
        requires: "at least 3 guns",
        effect() {
            let options = []
            for (let i = 0; i < b.inventory.length; i++) options.push(b.inventory[i])
            if (typeof seedRng !== "undefined") seedRng.shuffle("gunShuffle", options);
            else options.sort(() => Math.random() - 0.5);
            for (let i = 0; i < options.length; i++) {
                const index = options[i]
                const scale = (i < options.length / 2) ? 4 : 0.25
                simulation.inGameConsole(`${(b.guns[index].ammoPack).toFixed(1)} <span ${scale < 1 ? 'style="color: #f00;"' : ''}>→</span> ${(b.guns[index].ammoPack * scale).toFixed(1)} average <strong class='color-ammo'>ammo</strong> per power up for <strong class='color-g'>${b.guns[index].name}</strong>`, Infinity)
                b.guns[index].ammoPack *= scale
            }
        },
        remove() { }
    },
    {
        name: "logistics",
        description: `<strong>2x</strong> <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo()}, but<br><strong class='color-ammo'>ammo</strong> is only added to your current ${powerUps.orb.gun()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyNoAmmo
        },
        requires: "not non-renewables",
        effect() {
            tech.isAmmoForGun = true;
        },
        remove() {
            tech.isAmmoForGun = false;
        }
    },
    {
        name: "cache",
        description: `<strong>15x</strong> <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo()}, but<br>you can't <strong>store</strong> additional <strong class='color-ammo'>ammo</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyNoAmmo
        },
        requires: "not non-renewables",
        effect() {
            tech.ammoCap = 15;
            powerUps.ammo.effect()
        },
        remove() {
            tech.ammoCap = 0;
        }
    },
    {
        name: "scarcity",
        description: `${powerUps.orb.ammo()} give <strong>25x</strong> <strong class='color-ammo'>ammo</strong><br>to your ${powerUps.orb.gun()} that have <strong>0</strong> <strong class='color-ammo'>ammo</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyNoAmmo
        },
        requires: "not non-renewables",
        effect() {
            tech.isScarcity = true
        },
        remove() {
            tech.isScarcity = false
        }
    },
    {
        name: "reserve",
        descriptionFunction() {
            let text = `when <span class="color-paused" data-help="pause">PAUSED</span> click<br>`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                text += `to spawn <button class="" onclick="tech.inputHTML.reserve(this)" type="button"><strong class='color-ammo'>ammo</strong></button> <span id="reserveOrbs" style ="float: right;">${tech.reserveAmmo > 0 ? powerUps.orb.ammo(tech.reserveAmmo) : "<em>(empty)</em>"}</span>`
            } else {
                text += `to spawn <span id="reserveOrbs">${powerUps.orb.ammo(16)}</span>`
            }
            return text
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        allowed() { return true },
        requires: "",
        effect() {
            tech.reserveAmmo = 16
        },
        remove() {
            tech.reserveAmmo = 0
        }
    },
    {
        name: "catabolism",
        descriptionFunction() {
            return `if you fire while <strong>out</strong> of <strong class='color-ammo'>ammo</strong><br>spawn ${powerUps.orb.ammo(4)} and ${tech.isEnergyHealth ? "<strong>–4</strong> max <strong class='energy' data-help='energy'>energy</strong>" : "<strong>–2</strong> max <strong class='color-h' data-help='health'>health</strong>"}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyNoAmmo
        },
        requires: "not non-renewables",
        effect() {
            tech.isAmmoFromHealth = true;
        },
        remove() {
            tech.isAmmoFromHealth = false;
        }
    },
    {
        name: "non-renewables",
        descriptionFunction() {
            return `<strong>2.5x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but you can't pickup ${powerUps.orb.ammo()}<br><span class='color-remove' data-help='eject'>eject</span> this if ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} <strong><</strong> <strong>33</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isAmmoFromHealth && !tech.isBoostReplaceAmmo && ((m.health > 0.33 && !tech.isEnergyHealth) || (m.energy > 0.33 && tech.isEnergyHealth))
        },
        requires: "health > 33, not catabolism, quasiparticles",
        damage: 2.5,
        effect() {
            m.damageDone *= this.damage
            tech.isEnergyNoAmmo = true;
            powerUps.ammo.color = "#c1c6c9"//"#abb3b8"// "#535e63"
            for (let i = 0; i < powerUp.length; i++) {
                if (powerUp[i].name === "ammo") powerUp[i].color = powerUps.ammo.color
            }
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage
            tech.isEnergyNoAmmo = false;
            powerUps.ammo.color = "#467"
            for (let i = 0; i < powerUp.length; i++) {
                if (powerUp[i].name === "ammo") powerUp[i].color = powerUps.ammo.color
            }
        }
    },
    {
        name: "desublimated ammunition",
        descriptionFunction() {
            return `if <strong>crouched</strong> alternating shots cost <strong>0</strong> <strong class='color-ammo'>ammo</strong><br><span class='color-remove' data-help='eject'>eject</span> this if ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} <strong><</strong> <strong>33</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => (m.health > 0.33 && !tech.isEnergyHealth) || (m.energy > 0.33 && tech.isEnergyHealth),
        requires: "health > 33",
        effect() {
            tech.crouchAmmoCount = true
        },
        remove() {
            tech.crouchAmmoCount = false;
        }
    },
    {
        name: "gun turret",
        description: "if <strong>crouching</strong><br><strong>0.3x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isTurret = true
        },
        remove() {
            tech.isTurret = false;
        }
    },
    {
        name: "dead reckoning",
        description: `if your <strong class="color-speed" data-help="movement">speed</strong> is 0<br><strong>1.5x</strong> <strong class='color-d' data-help='damage'>damage</strong>`,
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.restDamage += 0.5
        },
        remove() {
            tech.restDamage = 1;
        }
    },
    {
        name: "aerostat",
        descriptionFunction() {
            const damage = (tech.offGroundDamageCount && !m.onGround && (m.cycle - m.lastOnGroundCycle) > 65) ? 1 + 1.5 * tech.offGroundDamageCount : 1
            const infoText = this.count ? `<em style ="float: right;">(${damage.toFixed(1)}x)</em>` : ""
            return `<strong>2.5x</strong> <strong class='color-d' data-help='damage'>damage</strong> while <strong>off</strong> the <strong>ground</strong><br><em>for <strong>></strong> <strong>1</strong> second</em>${infoText}`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.offGroundDamageCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            tech.offGroundDamageCount = 0
        }
    },
    {
        name: "observer effect",
        descriptionFunction() {
            const infoText = this.count ? `<em style ="float: right;">(${(1 + 0.7 * tech.farAwayDmgCount).toFixed(1)}x)</em>` : ""
            return `<strong>1.7x</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs<br>that are <strong>off screen</strong>${infoText}`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.farAwayDmgCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            tech.farAwayDmgCount = 0;
        }
    },
    {
        name: "outlier",
        description: "every <strong>5</strong> seconds, after you fire<br>increase the <strong>mass</strong> of nearby bullets by <strong>3x</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return b.inventory.some(i => b.guns[i].name !== "laser" && b.guns[i].name !== "wave")
        },
        requires: "a gun, not laser or wave",
        effect() {
            simulation.ephemera.push(b.outlierEphemera())
        },
        remove() {
            if (this.count) simulation.removeEphemera("outlier", true)
        }
    },
    {
        name: "microstates",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Microstate_(statistical_mechanics)' class="link">microstates</a>`,
        descriptionFunction() {
            return `<strong>1.01x</strong> <strong class='color-d' data-help='damage'>damage</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span><br>per <strong>bullet</strong> or <strong class='color-bot' data-help='bot'>bot</strong> <em style ="float: right;">(${(1 + bullet.length * 0.01 * (this.count || 1)).toFixed(2)}x)</em>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count > 2 || build.isExperimentSelection
        },
        requires: "",
        effect() {
            tech.damageFromBulletCount++ //stack count, an older save's true counts as 1
            powerUps.research.expend(3)
        },
        remove() {
            tech.damageFromBulletCount = 0
            if (this.count > 0) {
                powerUps.research.changeRerolls(3 * this.count)
            }
        }
    },
    {
        name: "regression",
        description: "bullet <strong>collisions</strong> increase <strong>vulnerability</strong><br>to <strong class='color-d' data-help='damage'>damage</strong> by <strong>1.05x</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isLessDamageReduction = true
        },
        remove() {
            tech.isLessDamageReduction = false
        }
    },
    {
        name: "conchoidal",
        descriptionFunction() {
            return `<strong>1.03x</strong> <strong class='color-d' data-help='damage'>damage</strong> after <strong>killing</strong> a mob<em style ="float: right;">(${(tech.conchoidalDamage).toFixed(2)}x)</em><br>this effect resets after <strong>colliding</strong> with a mob`
        },
        dmg: 1,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isConchoidal = true
            tech.conchoidalDamage = 1
        },
        remove() {
            if (this.count && tech.conchoidalDamage > 1) {
                m.damageDone /= tech.conchoidalDamage
            }
            tech.conchoidalDamage = 1
            tech.isConchoidal = false
        }
    },
    {
        name: "regular tiling",
        descriptionFunction() {
            return `<strong>${this.damage}x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>mobs are <strong class="color-invulnerable" data-help="invulnerability">invulnerable</strong> to your initial attack`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => true,
        requires: "",
        damage: 1.8,
        trackCycles: 0,
        effect() {
            m.damageDone *= this.damage
            tech.aperiodicTiling += 10
            this.trackCycles += 10
        },
        remove() {
            tech.aperiodicTiling -= this.trackCycles
            this.trackCycles = 0
            if (this.count && m.alive) {
                m.damageDone /= this.damage ** this.count
            }
        }
    },
    {
        name: "aperiodic tiling",
        descriptionFunction() {
            return `<strong>${this.damage}x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but mobs are <strong class="color-invulnerable" data-help="invulnerability">invulnerable</strong><br>until <strong>${(this.cycles / 60).toFixed(1)}</strong> seconds after your initial attack `
        },
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed: () => tech.aperiodicTiling, //tech.tech.some(t => t.name === "aperiodic tiling" && t.count > 0)
        requires: "regular tiling",
        damage: 1.8,
        trackCycles: 0,
        cycles: 120,
        effect() {
            m.damageDone *= this.damage
            tech.aperiodicTiling += this.cycles
            this.trackCycles += this.cycles
        },
        remove() {
            tech.aperiodicTiling -= this.trackCycles
            this.trackCycles = 0
            if (this.count && m.alive) {
                m.damageDone /= this.damage ** this.count
            }
        }
    },
    {
        name: "simulated annealing",
        description: "<strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>0.8x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>",
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() { return true },
        requires: "",
        damage: 1.3,
        effect() {
            m.damageDone *= this.damage
            tech.slowFire *= 1.25
            b.setFireCD();
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage ** this.count
            tech.slowFire = 1;
            b.setFireCD();
        }
    },
    {
        name: "combinatorial optimization",
        description: `<strong>1.4x</strong> <strong class='color-d' data-help='damage'>damage</strong><span style="float:right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span><br><strong>0.7x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count > 1 || build.isExperimentSelection
        },
        requires: "",
        damage: 1.4,
        effect() {
            m.damageDone *= this.damage
            tech.slowFireDamage = 1.42
            b.setFireCD();
            powerUps.research.expend(2)
        },
        remove() {
            if (this.count && m.alive) {
                m.damageDone /= this.damage
                powerUps.research.changeRerolls(2)
            }
            tech.slowFireDamage = 1
            b.setFireCD();
        }
    },
    {
        name: "heuristics",
        descriptionFunction() {
            let totalRate = 1
            for (let i = 0; i < this.totalRate.length; i++) totalRate *= this.totalRate[i]
            let currentRate = ""
            if (this.count) currentRate = `<em style ="float: right;">(${(totalRate).toFixed(2)}x)</em>`
            return `randomly gain between <strong>1x</strong> and <strong>2x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span><br><strong>+5%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>` + currentRate
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.junkChance < 1
        },
        requires: "",
        totalRate: [], //tracks the random damage upgrades so it can be removed and in descriptionFunction
        effect() {
            const rate = (Math.floor((Math.random() + 1) * 100)) / 100
            tech.fireRate /= rate
            this.totalRate.push(rate)
            b.setFireCD();
            simulation.inGameConsole(`<span class='color-var'>tech</span>.fireRate *= ${rate} //heuristics`);
            this.refundAmount += tech.addJunkTechToPool(0.05)
        },
        refundAmount: 0,
        remove() {
            if (this.count) {
                for (let i = 0; i < this.totalRate.length; i++) tech.fireRate *= this.totalRate[i]
                if (this.refundAmount > 0) {
                    tech.removeJunkTechFromPool(this.refundAmount)
                    this.refundAmount = 0
                }
                this.totalRate.length = 0
                b.setFireCD();
            }
            // tech.fireRate = 1
        }
    },
    {
        name: "mechatronics",
        descriptionFunction() {
            let damageTotal = 1
            for (let i = 0; i < this.damageSoFar.length; i++) damageTotal *= this.damageSoFar[i]
            let currentDamage = ""
            if (this.count) currentDamage = `<br><em style ="float: right;">(${(damageTotal).toFixed(2)}x)</em>`
            return `randomly gain up to <strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong>` + currentDamage
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() { return true },
        requires: "",
        damageSoFar: [], //tracks the random damage upgrades so it can be removed and in descriptionFunction
        effect() {
            const damage = (Math.floor((Math.random() * 0.3 + 1) * 100)) / 100
            m.damageDone *= damage
            this.damageSoFar.push(damage)
            simulation.inGameConsole(`<span class='color-var'>tech</span>.<strong class='color-d' data-help='damage'>damage</strong> *= ${damage} //mechatronics`);
        },
        remove() {
            if (this.count && m.alive) for (let i = 0; i < this.damageSoFar.length; i++) m.damageDone /= this.damageSoFar[i]
            this.damageSoFar.length = 0
        }
    },
    {
        name: "inverse",
        descriptionFunction() {
            let text = `when <span class="color-paused" data-help="pause">PAUSED</span> get a slider that balances<br>`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                text += `<input class="tech-slider" type="range" min="0.5" max="3" step="0.1" value="${tech.inverseFireRate}" oninput="tech.inputHTML.inverse(this)" onchange="build.generatePauseLeft()">`
            }
            text += `<em>(<span class="ammo-label">${(1 / tech.inverseFireRate).toFixed(2)}</span>x max <strong class='energy' data-help='energy'>energy</strong>)</em>
            <span class="color-fire-rate" style ="float: right;" data-help="fire-rate">(<span class="fire-label">${tech.inverseFireRate.toFixed(1)}</span>x fire rate)</span>`
            return text
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        allowed() { return true },
        requires: "",
        //         allowed() { return !tech.isPauseEjectTech },
        // requires: "paradigm shift",
        effect() {
            tech.inverseFireRate = 3
            b.setFireCD();
            m.setMaxEnergy(false)
        },
        remove() {
            tech.inverseFireRate = 1
            if (this.count) {
                b.setFireCD();
                m.setMaxEnergy(false)
            }
        }
    },
    {
        name: "proportional",
        // descriptionFunction() {
        //     return `<span style="font-size:90%;">when <span class="color-paused">PAUSED</span> use slider to balance</span>
        // <em style ="float: right;">(<span class="prop-damage">${tech.proportionality.toFixed(1)}</span>x <strong class='color-d' data-help='damage'>damage</strong>)</em><br>
        // <input class="tech-slider" type="range" name="proportionality" min="0.5" max="3" step="0.1" value="${tech.proportionality}"
        //     oninput="tech.inputHTML.proportionality(this)"
        //     onchange="build.generatePauseLeft()">
        // <em style ="float: right;">(<span class="prop-reduction">${Math.pow(tech.proportionality, 1.631).toFixed(2)}</span>x <strong class='color-defense' data-help='defense'>damage taken</strong>)</em>`
        // },
        descriptionFunction() {
            let text = `when <span class="color-paused" data-help="pause">PAUSED</span> get a slider that balances<br>`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                text += `<input class="tech-slider" type="range" name="proportionality" min="0.5" max="3" step="0.1" value="${tech.proportionality}" oninput="tech.inputHTML.proportionality(this)" onchange="build.generatePauseLeft()">`
            }
            text += `<em>(<span class="prop-damage">${tech.proportionality.toFixed(1)}</span>x <strong class='color-d' data-help='damage'>damage</strong>)</em>
            <em style ="float: right;">(<span class="prop-reduction">${Math.pow(tech.proportionality, 1.631).toFixed(2)}</span>x <strong class='color-defense' data-help='defense'>damage taken</strong>)</em>`
            return text
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        allowed() { return true },
        requires: "",
        //         allowed() { return !tech.isPauseEjectTech },
        // requires: "paradigm shift",
        effect() { tech.proportionality = 3 },
        remove() { tech.proportionality = 1 }
    },
    {
        name: "aperture",
        descriptionFunction() {
            return `<strong class='color-d' data-help='damage'>damage</strong> oscillates between <strong>0.5x</strong> and <strong>3x</strong><br><em style ="float: right;">(${(1.75 + 1.25 * Math.sin(m.cycle * 0.01)).toFixed(1)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isDilate = true
            simulation.ephemera.push({
                HEX_DIRS: [{ x: 0, y: -1 }, { x: 0.8660254, y: -0.5 }, { x: 0.8660254, y: 0.5 }, { x: 0, y: 1 }, { x: -0.8660254, y: 0.5 }, { x: -0.8660254, y: -0.5 }],
                do() {
                    if (tech.isDilate) {
                        if (localSettings.isHideHUD) return; //performance mode, checked every frame so the pause menu toggle applies right away
                        const outerRadius = 30;
                        const radius = 8 * (1.9 + 1.1 * Math.sin(m.cycle * 0.01));
                        ctx.save();
                        ctx.translate(m.pos.x, m.pos.y - 90);
                        //white background circle
                        ctx.beginPath();
                        ctx.arc(0, 0, outerRadius, 0, 2 * Math.PI);
                        ctx.clip(); //to cap the blade extensions
                        ctx.fillStyle = `#111`;
                        ctx.fill();

                        // the inner hexagon
                        ctx.beginPath();
                        for (let i = 0; i < 6; i++) {
                            ctx.lineTo(radius * this.HEX_DIRS[i].x, radius * this.HEX_DIRS[i].y);
                        }
                        ctx.closePath();
                        ctx.fillStyle = `rgb(255, 55, 95)`
                        ctx.fill();

                        // blade extensions
                        ctx.beginPath();
                        for (let i = 0; i < 6; i++) {
                            const curr = this.HEX_DIRS[i];
                            const prev = this.HEX_DIRS[(i + 5) % 6];
                            const xStart = radius * prev.x;
                            const yStart = radius * prev.y;
                            const dx = (curr.x - prev.x);
                            const dy = (curr.y - prev.y);
                            const xEnd = xStart + dx * 200;
                            const yEnd = yStart + dy * 200;
                            ctx.moveTo(xStart, yStart);
                            ctx.lineTo(xEnd, yEnd);
                        }
                        ctx.strokeStyle = `rgb(255, 55, 95)`;
                        ctx.lineWidth = 2;
                        // ctx.lineCap = "butt";
                        ctx.stroke();

                        ctx.restore();
                        return;
                    } else {
                        simulation.removeEphemera(this);
                    }
                },
            });
        },
        remove() {
            tech.isDilate = false
        }
    },
    {
        name: "diaphragm",
        descriptionFunction() {
            return `<strong class='color-defense' data-help='defense'>damage taken</strong> oscillates between <strong>0.2x</strong> and <strong>1x</strong><br><em style ="float: right;">(${(0.6 + 0.4 * Math.sin(m.cycle * 0.01)).toFixed(2)}x)</em>`
        },
        description: "",
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDilate
        },
        requires: "aperture",
        effect() {
            tech.isDiaphragm = true
        },
        remove() {
            tech.isDiaphragm = false
        }
    },
    {
        name: "dynamical systems",
        description: `<strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong> <span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        // isFieldTech: true,
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count > 1 || build.isExperimentSelection
        },
        requires: "",
        // allowed() {
        //     return (m.fieldMode === 5 || m.fieldMode === 7 || m.fieldMode === 8) && (build.isExperimentSelection || powerUps.research.count > 1)
        // },
        // requires: "cloaking, pilot wave, or plasma torch",
        damage: 1.3,
        effect() {
            m.damageDone *= this.damage
            powerUps.research.expend(2)
        },
        remove() {
            if (this.count && m.alive) {
                m.damageDone /= this.damage ** this.count
                powerUps.research.changeRerolls(2 * this.count)
            }
        }
    },
    {
        name: "anti-shear topology",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Topology' class="link">anti-shear topology</a>`,
        descriptionFunction() {
            return `your bullets, waves, and <strong class='color-plasma' data-help='plasma'>plasma</strong><br>last <strong>1.3x</strong> <strong>longer</strong>${this.count ? `<em style ="float: right;">(${Math.round(10 * tech.bulletsLastLonger) / 10}x)</em>` : ""}`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => true,
        requires: "",
        effect() {
            tech.bulletsLastLonger += 0.3
        },
        remove() {
            tech.bulletsLastLonger = 1;
        }
    },
    {
        name: "fracture analysis",
        description: "if a mob is <strong>stunned</strong> it takes<br><strong>5x</strong> <strong class='color-d' data-help='damage'>damage</strong> from bullet impacts",
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.stunField || tech.isOneSuperBall || tech.isCloakStun || tech.isOrbitBotUpgrade || tech.isStun
        },
        requires: "a stun effect",
        effect() {
            tech.isCrit = true;
        },
        remove() {
            tech.isCrit = false;
        }
    },
    {
        name: "remineralization",
        descriptionFunction() {
            //reduce mineral percent based on time since last check
            const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
            tech.mineralLastCheck = simulation.cycle
            tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
            tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);

            return `after mobs <strong>die</strong> gain <strong>0.85x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br>effects stack, but fade <strong>10%</strong> every second<em style ="float: right;">(${tech.mineralDamageReduction.toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() { return true },
        requires: "",
        effect() {
            tech.isRemineralize = true
            tech.mineralDamageReduction = 1
            tech.mineralLastCheck = simulation.cycle
        },
        remove() {
            tech.isRemineralize = false
            tech.mineralDamageReduction = 1
            tech.mineralLastCheck = simulation.cycle
        }
    },
    {
        name: "demineralization",
        descriptionFunction() {
            //reduce mineral percent based on time since last check
            const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
            tech.mineralLastCheck = simulation.cycle
            tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
            tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);

            return `after mobs <strong>die</strong> gain <strong>1.07x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>effects fade by <strong>0.9x</strong> per second<em style ="float: right;">(${tech.mineralDamage.toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isDemineralize = true
            tech.mineralDamage = 1
            tech.mineralLastCheck = simulation.cycle
        },
        remove() {
            tech.isDemineralize = false
            tech.mineralDamage = 1
            tech.mineralLastCheck = simulation.cycle
        }
    },
    {
        name: "shear stress",
        description: "after mobs <strong>die</strong><br>they fire a <strong>nail</strong> at nearby mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.nailsDeathMob++
        },
        remove() {
            tech.nailsDeathMob = 0;
        }
    },
    {
        name: "thermal runaway",
        description: "after mobs <strong>die</strong> they <strong class='explode' data-help='explode'>explode</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isExplodeMob = true;
        },
        remove() {
            tech.isExplodeMob = false;
        }
    },
    {
        name: "zoospore vector",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Disease_vector' class="link">zoospore vector</a>`,
        descriptionFunction() {
            return `after mobs <strong>die</strong> there is a <strong>13%</strong> chance<br>they grow ${b.guns[6].nameString('s')}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.sporesOnDeath += 0.13;
        },
        remove() {
            tech.sporesOnDeath = 0;
        }
    },
    {
        name: "exciton",
        descriptionFunction() {
            return `<span style = 'font-size:94%;'><strong>+${14 * powerUps.dropScale()}%</strong> chance to spawn ${powerUps.orb.boost(1)} after mobs <strong>die</strong><br>${powerUps.orb.boost(1)} give <strong>${(1 + powerUps.boost.damage).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>${(powerUps.boost.duration / 60).toFixed(0)}</strong> seconds</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.isBoostPowerUps = true
        },
        remove() {
            tech.isBoostPowerUps = false
        }
    },
    {
        name: "crystal lattice",
        descriptionFunction() {
            return `killing mobs while ${powerUps.orb.boost(1)} is active<br>randomly spawns 1 of [${powerUps.orb.boost(1)} ${powerUps.orb.coupling(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.qubit(1)}]`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed: () => tech.isBoostPowerUps,
        requires: "exciton",
        effect() {
            tech.isCrystalLattice = true
        },
        remove() {
            tech.isCrystalLattice = false
        }
    },
    {
        name: "band gap",
        descriptionFunction() {
            const total = text => this.count ? `<em style ="float: right;">(${text})</em>` : "" //what boosts give with the stacks you have
            return `${powerUps.orb.boost(1)} give <strong>+0.75x</strong> <strong class='color-d' data-help='damage'>damage</strong>${total((1 + powerUps.boost.damage).toFixed(2) + "x")}<br>but their <strong>duration</strong> is reduced by <strong>1</strong> second${total((powerUps.boost.duration / 60).toFixed(0) + " seconds")}`
        },
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isBoostPowerUps || tech.isBoostReplaceAmmo || tech.isPlasmaBoost
        },
        requires: "exciton, quasiparticles, dielectric",
        effect() {
            powerUps.boost.duration -= 60
            powerUps.boost.damage += 0.75
        },
        remove() {
            powerUps.boost.duration = 600
            powerUps.boost.damage = 1.25
        }
    },
    {
        name: "polariton",
        descriptionFunction() {
            return `${powerUps.orb.boost(1)} also give <strong>0.3x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br>for <strong>${(powerUps.boost.duration / 60).toFixed(0)}</strong> seconds</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isBoostPowerUps || tech.isBoostReplaceAmmo || tech.isPlasmaBoost
        },
        requires: "exciton, quasiparticles, dielectric",
        effect() {
            powerUps.boost.isDefense = true
        },
        remove() {
            powerUps.boost.isDefense = false
        }
    },
    {
        name: "collider",
        descriptionFunction() {
            return `after mobs <strong>die</strong> existing <strong>power ups</strong><br><strong>collide</strong> to form new <strong>power ups</strong>`
        },

        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => true,
        requires: "",
        effect() {
            tech.isCollidePowerUps = true
        },
        remove() {
            tech.isCollidePowerUps = false
        }
    },
    {
        name: "bubble fusion",
        descriptionFunction() {
            return `after destroying a mob's <strong>shield</strong><br>randomly spawn <strong>1-2</strong> of [${powerUps.orb.heal()} ${powerUps.orb.research(1)} ${powerUps.orb.ammo()}] <em style ="float: right;">(once per mob)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isShieldAmmo = true;
        },
        remove() {
            tech.isShieldAmmo = false;
        }
    },
    {
        name: "enthalpy",
        descriptionFunction() {
            const scale = powerUps.dropScale()
            return `<strong>${8 * scale}%</strong> chance to spawn ${powerUps.orb.heal(1)} after mobs <strong>die</strong>${this.count ? `<em style ="float: right;">(${Math.round(100 * tech.healSpawn * scale)}%)</em>` : ""}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        isHealTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.healSpawn += 0.08;
        },
        remove() {
            tech.healSpawn = 0;
        }
    },
    {
        name: "cascading failure",
        description: "<strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs below <strong>25%</strong> <strong>durability</strong>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.mobSpawnWithHealth > 0
        },
        requires: "reaction inhibitor",
        effect() {
            tech.isMobLowHealth = true
        },
        remove() {
            tech.isMobLowHealth = false
        }
    },
    {
        name: "reaction inhibitor",
        description: "mobs spawn with <strong>0.88x</strong> initial <strong>durability</strong>",
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isMobFullHealthCloak
        },
        requires: "not topological defect",
        effect() {
            tech.mobSpawnWithHealth++
            mobs.setMobSpawnHealth()
            for (let i = 0; i < mob.length; i++) { //existing mobs lose durability too
                if (mob[i].health > mobs.mobSpawnWithHealth) mob[i].health = mobs.mobSpawnWithHealth
            }
        },
        remove() {
            tech.mobSpawnWithHealth = 0
            mobs.setMobSpawnHealth()
        }
    },
    {
        name: "scrap bots",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Scrap' class="link">scrap bots</a>`,
        description: "after mobs <strong>die</strong> you have a <strong>33%</strong> chance to<br>construct scrap <strong class='color-bot' data-help='bot'>bots</strong> that last <strong>15</strong> seconds",
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        isBotTech: true,
        allowed() {
            return !tech.sporesOnDeath && !tech.nailsDeathMob && !tech.isExplodeMob && !tech.isMobBlockFling && !tech.iceIXOnDeath
        },
        requires: "no other mob death tech",
        effect() {
            tech.botSpawner += 0.33;
        },
        remove() {
            tech.botSpawner = 0;
        }
    },
    {
        name: "scrap refit",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Scrap' class="link">scrap refit</a>`,
        description: "after mobs <strong>die</strong> reset scrap <strong class='color-bot' data-help='bot'>bots</strong><br>to <strong>15</strong> seconds of operation",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() { //any source of scrap bots, or scrap bots already out from something like defunct
            return tech.botSpawner || tech.isBarycenter || tech.rewindBotCount || bullet.some(who => who.botType && who.endCycle !== Infinity)
        },
        requires: "scrap bots, barycenter, causality bots, or defunct",
        effect() {
            tech.isBotSpawnerReset = true;
        },
        remove() {
            tech.isBotSpawnerReset = false;
        }
    },
    {
        name: "double beta decay",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Double_beta_decay' class="link">double beta decay</a>`,
        description: `<strong class='color-death' data-help='mob-death'>mob death</strong> tech effects happen <strong>twice</strong><br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(4)}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.tech.filter(t => t.isMobDeathTech && t.count > 0).length > 1 && (powerUps.research.count > 3 || build.isExperimentSelection)
        },
        requires: "at least 2 mob death tech, 4 research",
        effect() {
            tech.isMobDeathRepeat = true
            powerUps.research.expend(4)
        },
        remove() {
            tech.isMobDeathRepeat = false
            if (this.count) powerUps.research.changeRerolls(4)
        }
    },
    {
        name: "nail-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">nail-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that fires <strong>nails</strong> at mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            b.constructBot("nail")
        },
        remove() {
            if (this.count) {
                tech.nailBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "nail-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">nail-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>nail-bots</strong><br><strong>4x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span> and <strong>1.3x</strong> nail <strong>velocity</strong>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.nailBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more nail bots and no other bot upgrade",
        effect() {
            tech.isNailBotUpgrade = true
            b.convertBotsTo("nail-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'nail') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency()
            tech.setTechFrequency("nail-bot", 5)
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'nail') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isNailBotUpgrade = false
        }
    },
    {
        name: "foam-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">foam-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that sprays sticky <strong data-help='foam'>foam</strong> at mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            b.constructBot("foam")
        },
        remove() {
            if (this.count) {
                tech.foamBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "foam-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">foam-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>foam-bots</strong><br><strong>2.5x</strong> foam <strong>size</strong> and <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.foamBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more foam bots and no other bot upgrade",
        effect() {
            tech.isFoamBotUpgrade = true
            b.convertBotsTo("foam-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'foam') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency() //set all bots to zero frequency
            tech.setTechFrequency("foam-bot", 5) //set foam bot to 5x frequency
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'foam') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isFoamBotUpgrade = false
        }
    },
    {
        name: "sound-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">sound-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that emits expanding<br>arcs of <strong>sound</strong> aimed towards nearby mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() { return true },
        requires: "",
        effect() {
            b.constructBot("sound")
        },
        remove() {
            if (this.count) {
                tech.soundBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "sound-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">sound-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>sound-bots</strong><br><strong>3x</strong> wave <strong class='color-d' data-help='damage'>damage</strong>, <strong>1.3x</strong> range, <strong>1.2x</strong> frequency",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.soundBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more sound bots and no other bot upgrade",
        effect() {
            tech.isSoundBotUpgrade = true
            b.convertBotsTo("sound-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'sound') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency()
            tech.setTechFrequency("sound-bot", 5)
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'sound') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isSoundBotUpgrade = false
        }
    },
    {
        name: "boom-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">boom-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that <strong class='explode' data-help='explode'>explodes</strong> nearby mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            b.constructBot("boom")
        },
        remove() {
            if (this.count) {
                tech.boomBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "boom-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">boom-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>boom-bots</strong><br><strong>4x</strong> <strong class='explode' data-help='explode'>explosion</strong> <strong class='color-d' data-help='damage'>damage</strong> and size",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.boomBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more boom bots and no other bot upgrade",
        effect() {
            tech.isBoomBotUpgrade = true
            b.convertBotsTo("boom-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'boom') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency()
            tech.setTechFrequency("boom-bot", 5)
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'boom') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isBoomBotUpgrade = false
        }
    },
    {
        name: "laser-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">laser-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that uses <strong class='energy' data-help='energy'>energy</strong> to emit<br>a <strong class='color-laser' data-help='laser'>laser</strong> that targets mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return m.maxEnergy > 0.5
        },
        requires: "max energy above 50",
        effect() {
            b.constructBot("laser")
        },
        remove() {
            if (this.count) {
                tech.laserBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "laser-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">laser-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>laser-bots</strong><br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong>, <strong>3x</strong> efficiency, <strong>1.6x</strong> range",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.laserBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more laser bots and no other bot upgrade",
        effect() {
            tech.isLaserBotUpgrade = true
            b.convertBotsTo("laser-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'laser') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency()
            tech.setTechFrequency("laser-bot", 5)
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'laser') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isLaserBotUpgrade = false
        }
    },
    {
        name: "orbital-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">orbital-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> locked in <strong>orbit</strong> around you<br>that <strong>stuns</strong> and <strong class='color-d' data-help='damage'>damages</strong> mobs",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            b.constructBot("orbit")
        },
        remove() {
            if (this.count) {
                tech.orbitBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "orbital-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">orbital-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>orbital-bots</strong><br><strong>4.5x</strong> orbital <strong class='color-d' data-help='damage'>damage</strong> and <strong>2x</strong> <strong>radius</strong>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.orbitBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more orbital bots and no other bot upgrade",
        effect() {
            tech.isOrbitBotUpgrade = true
            b.convertBotsTo("orbital-bot")
            this.setOrbits(true)
            tech.setBotTechFrequency()
            tech.setTechFrequency("orbital-bot", 5)
        },
        setOrbits(isUpgraded) { //same range as new orbital-bots in b.orbitBot()
            const range = 160 + 170 * isUpgraded
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'orbit') {
                    bullet[i].isUpgraded = isUpgraded
                    bullet[i].range = range
                    bullet[i].orbitalSpeed = Math.sqrt(0.25 / range)
                }
            }
        },
        remove() {
            tech.isOrbitBotUpgrade = false
            if (this.count) {
                this.setOrbits(false)
                tech.setBotTechFrequency(1)
            }
        }
    },
    {
        name: "dynamo-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">dynamo-bot</a>`,
        description: "construct a <strong class='color-bot' data-help='bot'>bot</strong> that <strong class='color-d' data-help='damage'>damages</strong> mobs and<br>generates <strong>+8</strong> <strong class='energy' data-help='energy'>energy</strong> per second if near",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            b.constructBot("dynamo")
        },
        remove() {
            if (this.count) {
                tech.dynamoBotCount -= this.count;
                b.clearPermanentBots();
                b.respawnBots();
            }
        }
    },
    {
        name: "dynamo-bot upgrade",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">dynamo-bot upgrade</a>`,
        description: "<strong>convert</strong> your <strong class='color-bot' data-help='bot'>bots</strong> to <strong class='color-bot' data-help='bot'>dynamo-bots</strong><br><strong>+24</strong> <strong class='energy' data-help='energy'>energy</strong> per second when nearby",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBotTech: true,
        allowed() {
            return tech.dynamoBotCount > 1 && !b.hasBotUpgrade()
        },
        requires: "2 or more dynamo bots and no other bot upgrade",
        effect() {
            tech.isDynamoBotUpgrade = true
            b.convertBotsTo("dynamo-bot")
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType === 'dynamo') bullet[i].isUpgraded = true
            }
            tech.setBotTechFrequency()
            tech.setTechFrequency("dynamo-bot", 5)
        },
        remove() {
            if (this.count) {
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'dynamo') bullet[i].isUpgraded = false
                }
                tech.setBotTechFrequency(1)
            }
            tech.isDynamoBotUpgrade = false
        }
    },
    {
        name: "perimeter defense",
        descriptionFunction() {
            return `for each <strong class='color-bot' data-help='bot'>bot</strong><br><strong>0.96x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><em style ="float: right;">(${(0.96 ** b.totalBots(0.5)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isBotTech: true,
        allowed() {
            return b.totalBots() > 1
        },
        requires: "at least 2 bots",
        effect() {
            tech.isBotArmor = true
        },
        remove() {
            tech.isBotArmor = false
        }
    },
    {
        name: "network effect",
        descriptionFunction() {
            return `for each <strong class='color-bot' data-help='bot'>bot</strong><br><strong>1.04x</strong> <strong class='color-d' data-help='damage'>damage</strong><em style ="float: right;">(${(1 + 0.04 * b.totalBots(0.5)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isBotTech: true,
        allowed() {
            return b.totalBots() > 1
        },
        requires: "at least 2 bots",
        effect() {
            tech.isBotDamage = true
        },
        remove() {
            tech.isBotDamage = false
        }
    },
    {
        name: "fabrication",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">bot fabrication</a>`,
        descriptionFunction() {
            const cost = 2 + Math.floor(b.totalBots() * 2 / 5)
            return `after you collect ${powerUps.orb.research(cost)}<span class="expend" data-help="expend">expend</span> them<br>to construct a random <strong class='color-bot' data-help='bot'>bot</strong> <em style ="float: right;">(+2 cost every 5 bots)</em>`
        },
        // description: `if you collect ${powerUps.orb.research(2)}use them to build a<br>random <strong class='color-bot' data-help='bot'>bot</strong> <em>(+1 cost every 5 bots)</em>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        allowed() { return true },
        requires: "",
        effect() {
            tech.isRerollBots = true;
            powerUps.research.changeRerolls(0)
            simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-r' data-help='research'>research</span> <span class='color-symbol'>=</span> 0`)
        },
        remove() {
            tech.isRerollBots = false;
            // this.description = `if you collect ${powerUps.orb.research(2 + Math.floor(0.2 * b.totalBots()))}use them to build a<br>random <strong class='color-bot' data-help='bot'>bot</strong>  <em>(+1 cost every 5 bots)</em>`
        }
    },
    {
        name: "replication",
        description: `after you construct a <strong class='color-bot' data-help='bot'>bot</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(4)}</span><br>construct a second <strong class='color-bot' data-help='bot'>bot</strong> of the same type`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        allowed() {
            return (b.totalBots() > 0 || tech.botSpawner || tech.isBarycenter || tech.rewindBotCount) && (powerUps.research.count > 3 || build.isExperimentSelection)
        },
        requires: "at least 1 bot, scrap bots, barycenter, or causality bots, 4 research",
        effect() {
            powerUps.research.expend(4)
            tech.isBotReplication = true
        },
        remove() {
            tech.isBotReplication = false
            if (this.count) powerUps.research.changeRerolls(4)
        }
    },
    {
        name: "open-source",
        description: `${powerUps.orb.tech()} ${powerUps.orb.field()} ${powerUps.orb.gun()} have <strong>+1</strong> <strong class='color-bot' data-help='bot'>bot</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong><br><strong>3x</strong> <em class='flicker'>chance</em> for ${powerUps.orb.tech()} with <strong class='color-bot' data-help='bot'>bots</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        allowed() {
            return b.totalBots() > 1 && !tech.isDeterminism
        },
        requires: "at least 2 bots, not determinism",
        effect() {
            tech.isExtraBotOption = true
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isBotTech) tech.tech[i].frequency *= 3
            }
        },
        remove() {
            if (this.count > 0) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].isBotTech) tech.tech[i].frequency = Math.ceil(tech.tech[i].frequency / 3)
                }
            }
            tech.isExtraBotOption = false
        }
    },
    {
        name: "ersatz",
        description: `<strong>double</strong> your <strong class='color-bot' data-help='bot'>bots</strong><br>remove <strong>all</strong> ${powerUps.orb.gun()} in your inventory`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isBotTech: true,
        isInstant: true,
        isBadRandomOption: true,
        numberOfGunsLost: 0,
        allowed() {
            return b.totalBots() > 3 && !build.isExperimentSelection
        },
        requires: "NOT EXPERIMENT MODE, at least 4 bots",
        effect() {
            this.numberOfGunsLost = b.inventory.length
            b.inventory = []; //removes guns and ammo
            for (let i = 0, len = b.guns.length; i < len; ++i) {
                b.guns[i].count = 0;
                b.guns[i].have = false;
                if (b.guns[i].ammo != Infinity) b.guns[i].ammo = 0;
            }
            tech.buffedGun = 0
            b.activeGun = null;
            b.inventoryGun = 0;
            simulation.drawCursor = simulation.drawCursorBasic //set cross hairs

            simulation.makeGunHUD();
            for (const type of ["nail", "laser", "foam", "boom", "orbit", "dynamo", "sound", "plasma", "missile"]) {
                const count = tech[`${type}BotCount`]
                for (let i = 0; i < count; i++) b.constructBot(type)
            }
        },
        remove() {
            // if (this.count) {
            //     //return guns
            //     for (let i = 0; i < this.numberOfGunsLost; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "gun");
            //     this.numberOfGunsLost = 0;

            //     //half all current bots
            //     tech.nailBotCount = Math.round(tech.nailBotCount / 2)
            //     tech.laserBotCount = Math.round(tech.laserBotCount / 2)
            //     tech.foamBotCount = Math.round(tech.foamBotCount / 2)
            //     tech.soundBotCount = Math.round(tech.soundBotCount / 2)
            //     tech.boomBotCount = Math.round(tech.boomBotCount / 2)
            //     tech.orbitBotCount = Math.round(tech.orbitBotCount / 2)
            //     tech.dynamoBotCount = Math.round(tech.dynamoBotCount / 2)
            //     tech.plasmaBotCount = Math.round(tech.plasmaBotCount / 2)
            //     tech.missileBotCount = Math.round(tech.missileBotCount / 2)
            //     b.clearPermanentBots();
            //     b.respawnBots();
            // }
        }
    },
    {
        name: "robotics",
        description: `construct <strong>2</strong> random <strong class='color-bot' data-help='bot'>bots</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return b.totalBots() > 2
        },
        requires: "at least 3 bots",
        effect() {
            for (let i = 0; i < 2; i++) b.randomBot()
        },
        remove() {
        }
    },
    {
        name: "Klemperer rosette",
        description: `construct <strong>3</strong> <strong class='color-bot' data-help='bot'>orbital-bots</strong><br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        allowed() {
            return b.totalBots() === 0 && (powerUps.research.count > 2 || build.isExperimentSelection)
        },
        requires: "no bots",
        botType: "orbit", //what its 3 bots are now, upgrades convert them
        effect() {
            this.botType = "orbit"
            for (let i = 0; i < 3; i++) b.constructBot("orbit")
            powerUps.research.expend(3)
        },
        remove() {
            if (this.count) {
                tech[`${this.botType}BotCount`] -= this.count * 3;
                b.clearPermanentBots();
                b.respawnBots();
                powerUps.research.changeRerolls(3)
            }
        }
    },
    {
        name: "manufacturing",
        description: `construct <strong>3</strong> random <strong class='color-bot' data-help='bot'>bots</strong> <span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return b.totalBots() > 3 && powerUps.research.count > 1
        },
        requires: "at least 4 bots",
        effect() {
            powerUps.research.expend(2)
            // m.energy = 0.01;
            b.randomBot()
            b.randomBot()
            b.randomBot()
        },
        remove() { }
    },
    {
        name: "BEAM robotics",
        description: `build <strong>2</strong> random <strong class='color-bot' data-help='bot'>bots</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span><br>and <strong>upgrade</strong> all <strong class='color-bot' data-help='bot'>bots</strong> to a random type`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return b.totalBots() > 5 && powerUps.research.count > 2 && !b.hasBotUpgrade()
        },
        requires: "at least 6 bots, no bot upgrade",
        effect() {
            requestAnimationFrame(() => {
                powerUps.research.expend(3)
                const types = ["nail", "foam", "sound", "boom", "laser", "orbit", "dynamo"]
                const type = typeof seedRng !== "undefined" ? seedRng.pick("botUpgrade", types) : types[Math.floor(Math.random() * types.length)]
                tech.giveTech(type === "orbit" ? "orbital-bot upgrade" : type + "-bot upgrade")
                for (let i = 0; i < 2; i++) b.constructBot(type)
                simulation.inGameConsole(`tech.is${type[0].toUpperCase() + type.slice(1)}BotUpgrade = true`)
            })
        },
        remove() { }
    },
    {
        name: "prototypes",
        descriptionFunction() {
            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) { //swapping reorders tech.tech, which would change what an open choice gives
                let mode = 9
                if (tech.isFoamBotUpgrade) {
                    mode = 1
                } else if (tech.isBoomBotUpgrade) {
                    mode = 2
                } else if (tech.isLaserBotUpgrade) {
                    mode = 3
                } else if (tech.isOrbitBotUpgrade) {
                    mode = 4
                } else if (tech.isDynamoBotUpgrade) {
                    mode = 5
                } else if (tech.isSoundBotUpgrade) {
                    mode = 6
                } else if (tech.isNailBotUpgrade) {
                    mode = 7
                }
                const isSel = (val) => (val === mode ? 'selected' : '');
                menu = `
        <select name="shotgun-mod" id="shotgun-mod" onchange="tech.inputHTML.prototypes(this.value)" style="float: right;">
            <option value="none" ${isSel(9)}>none</option>
            <option value="nail-bot upgrade" ${isSel(7)}>nail-bot upgrade</option>
            <option value="foam-bot upgrade" ${isSel(1)}>foam-bot upgrade</option>
            <option value="boom-bot upgrade" ${isSel(2)}>boom-bot upgrade</option>
            <option value="laser-bot upgrade" ${isSel(3)}>laser-bot upgrade</option>
            <option value="orbital-bot upgrade" ${isSel(4)}>orbital-bot upgrade</option>
            <option value="dynamo-bot upgrade" ${isSel(5)}>dynamo-bot upgrade</option>
            <option value="sound-bot upgrade" ${isSel(6)}>sound-bot upgrade</option>
        </select>`;
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> you can select<br>your <strong class='color-bot' data-help='bot'>bot</strong> <strong>upgrade</strong> type${menu}`;
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        isBotTech: true,
        allowed() {
            return !b.hasBotUpgrade() && b.totalBots() > 5
        },
        requires: "at least 6 bots, not upgraded bots",
        effect() { },
        remove() { }
    },
    {
        name: "decorrelation",
        description: `<strong>0.3x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> if the ${powerUps.orb.gun()} and ${powerUps.orb.field()} keys<br>are <strong>not pressed</strong> for <strong>2</strong> seconds`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isNoFireDefense = true
        },
        remove() {
            tech.isNoFireDefense = false
        }
    },
    {
        name: "anticorrelation",
        description: `<strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> if the ${powerUps.orb.gun()} and ${powerUps.orb.field()} keys<br>are <strong>not pressed</strong> for <strong>2</strong> seconds`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isNoFireDamage = true
        },
        remove() {
            tech.isNoFireDamage = false
        }
    },
    {
        name: "mass driver",
        description: "<strong>4x</strong> <strong class='block' data-help='block'>block</strong> collision <strong class='color-d' data-help='damage'>damage</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode !== 9 && !tech.isTokamak && !tech.isReel
        },
        requires: "not wormhole, reel, tokamak",
        effect() {
            tech.blockDamage = 0.3
        },
        remove() {
            tech.blockDamage = 0.075
        }
    },
    {
        name: "Halbach array",
        descriptionFunction() {
            return `throwing a <strong class='block' data-help='block'>block</strong> will<br>${tech.isTokamak ? "<strong class='explode' data-help='explode'>explode</strong>" : "throw"} other nearby <strong class='block' data-help='block'>blocks</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isTokamak || tech.isThrowBlocks || tech.haveGunCheck("mine")) && m.fieldMode !== 8 && m.fieldMode !== 9
        },
        requires: "mass driver, mine, additive manufacturing, tokamak, not wormhole, pilot wave",
        effect() {
            tech.isGroupThrow = true
        },
        remove() {
            tech.isGroupThrow = false
        }
    },
    {
        name: "inflation",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Inflation_(cosmology)' class="link">inflation</a>`,
        description: "if <strong>holding</strong> a <strong class='block' data-help='block'>block</strong> <strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br>after <strong>throwing</strong> a <strong class='block' data-help='block'>block</strong> it expands <strong>3x</strong>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isThrowBlocks || tech.haveGunCheck("mine")) && m.fieldMode !== 8 && m.fieldMode !== 9 && !tech.isTokamak
        },
        requires: "mass driver, mine, additive manufacturing, not pilot wave, tokamak, wormhole",
        effect() {
            tech.isAddBlockMass = true
        },
        remove() {
            tech.isAddBlockMass = false
        }
    },
    {
        name: "restitution",
        description: "<strong>2.5x</strong> <strong class='block' data-help='block'>block</strong> collision <strong class='color-d' data-help='damage'>damage</strong><br>after <strong>throwing</strong> a <strong class='block' data-help='block'>block</strong> it becomes <strong>bouncy</strong>",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isThrowBlocks) && m.fieldUpgrades[m.fieldMode].name !== "pilot wave" && m.fieldUpgrades[m.fieldMode].name !== "wormhole" && !tech.isTokamak
        },
        requires: "mass driver, additive manufacturing, not pilot wave, tokamak, wormhole",
        effect() {
            tech.isBlockRestitution = true
        },
        remove() {
            tech.isBlockRestitution = false
        }
    },
    {
        name: "flywheel",
        description: "<strong>2.5x</strong> <strong class='block' data-help='block'>block</strong> collision <strong class='color-d' data-help='damage'>damage</strong><br>after a mob <strong>dies</strong> its <strong class='block' data-help='block'>block</strong> is <strong>flung</strong> at mobs",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isThrowBlocks || tech.haveGunCheck("mine"))
        },
        requires: "mass driver, mine, additive manufacturing",
        effect() {
            tech.isMobBlockFling = true
        },
        remove() {
            tech.isMobBlockFling = false
        }
    },
    {
        name: "remanence",
        description: "after <strong>throwing</strong> or <strong>flinging</strong> a <strong class='block' data-help='block'>block</strong><br>it curves towards mobs for <strong>1</strong> second",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isThrowBlocks || tech.haveGunCheck("mine")) && m.fieldMode !== 8 && m.fieldMode !== 9 && !tech.isTokamak
        },
        requires: "mass driver, mine, additive manufacturing, paramagnetism, not pilot wave, tokamak, wormhole",
        effect() {
            tech.isBlockAttract = true
        },
        remove() {
            tech.isBlockAttract = false
        }
    },
    {
        name: "buckling",
        descriptionFunction() {
            return `if a <strong class='block' data-help='block'>block</strong> kills a mob there's a <strong>${Math.min(100, 50 * powerUps.dropScale())}%</strong> chance to<br>randomly spawn one of [${powerUps.orb.coupling(1)} ${powerUps.orb.boost(1)} ${powerUps.orb.heal()} ${powerUps.orb.research(1)} ${powerUps.orb.ammo()}]`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isMobDeathTech: true,
        allowed() {
            return (tech.blockDamage > 0.075 || tech.isPrinter || tech.isThrowBlocks || tech.haveGunCheck("mine")) && !tech.isTokamak
        },
        requires: "mass driver, mine, additive manufacturing, not tokamak",
        effect() {
            tech.isBlockPowerUps = true
        },
        remove() {
            tech.isBlockPowerUps = false
        }
    },

    {
        name: "first derivative",
        descriptionFunction() {
            return `<strong>0.85x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> per ${powerUps.orb.gun()} in inventory<br>while the <strong>1st</strong> ${powerUps.orb.gun()} in inventory is equipped<em style ="float: right;">(${(0.85 ** b.inventory.length).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isFirstDer = true
        },
        remove() {
            tech.isFirstDer = false;
        }
    },
    {
        name: "tessellation",
        description: `<strong>0.6x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count > 1 || build.isExperimentSelection
        },
        requires: "",
        effect() {
            m.damageReduction *= 0.6
            powerUps.research.expend(2)
        },
        remove() {
            if (this.count > 0) {
                m.damageReduction /= 0.6
                powerUps.research.changeRerolls(2)
            }
        }
    },
    {
        name: "dark matter",
        descriptionFunction() {
            const scale = (tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 2.2 : 1.6) : 1 //matches dark matter scale in spawn.darkMatter
            return `<strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> slowly gravitates <strong>towards</strong> you<br><strong>${(0.25 / scale).toFixed(2)}x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> <strong>${tech.isNotDarkMatter ? "outside" : "inside"}</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isDarkMatter = true; //this harm reduction comes from the particle toggling  tech.isHarmDarkMatter
            spawn.darkMatter()
        },
        remove() {
            tech.isDarkMatter = false;
            tech.isHarmDarkMatter = false;
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isDarkMatter) mob[i].alive = false;
            }
        }
    },
    {
        name: "axion",
        descriptionFunction() {
            const scale = (tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 2.2 : 1.6) : 1 //matches dark matter scale in spawn.darkMatter
            return `while <strong>${tech.isNotDarkMatter ? "outside" : "inside"}</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong><br> <strong>${parseFloat((2 * scale).toFixed(1))}x</strong> <strong class='color-d' data-help='damage'>damage</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter
        },
        requires: "dark matter",
        effect() {
            tech.isAxion = true
        },
        remove() {
            tech.isAxion = false
        }
    },
    {
        name: "dark energy",
        descriptionFunction() {
            const scale = (tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 2.2 : 1.6) : 1 //matches dark matter scale in spawn.darkMatter
            return `while <strong>${tech.isNotDarkMatter ? "outside" : "inside"}</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong><br>generate <strong>${Math.round(15 * scale)}</strong> <strong class='energy' data-help='energy'>energy</strong> per second`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter
        },
        requires: "dark matter",
        effect() {
            tech.isDarkEnergy = true
        },
        remove() {
            tech.isDarkEnergy = false
        }
    },
    {
        name: "MACHO",
        descriptionFunction() {
            return `<span style = 'font-size:93%;'><strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> is only active <strong>outside</strong> its range<br><strong>${tech.isGalacticHalo ? 2.2 : 1.6}x</strong> to all <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> effects</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter && !tech.isMoveDarkMatter && !tech.isDarkStar && !tech.isGhostParticle
        },
        requires: "dark matter, not entropic gravity, dark star, ghost particle",
        effect() {
            tech.isNotDarkMatter = true
        },
        remove() {
            tech.isNotDarkMatter = false
        }
    },
    {
        name: "entropic gravity",
        description: "<strong>crouching</strong> pulls <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> towards you<br><strong>1.6x</strong> to all <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> effects",
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter && !tech.isNotDarkMatter
        },
        requires: "dark matter, not MACHO",
        effect() {
            tech.isMoveDarkMatter = true
        },
        remove() {
            tech.isMoveDarkMatter = false
        }
    },
    {
        name: "dark star",
        description: `mobs <strong>inside</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> are <strong class='color-d' data-help='damage'>damaged</strong><br><strong>1.4x</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> radius`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter && !tech.isNotDarkMatter
        },
        requires: "dark matter, not MACHO",
        effect() {
            tech.isDarkStar = true
        },
        remove() {
            tech.isDarkStar = false
        }
    },
    {
        name: "ghost particle",
        descriptionFunction() {
            return `killing mobs <strong>inside</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong><br>has a <strong>100%</strong> chance to spawn ${powerUps.orb.coupling(1)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return tech.isDarkMatter && !tech.isNotDarkMatter
        },
        requires: "dark matter, not MACHO",
        effect() {
            tech.isGhostParticle = true
        },
        remove() {
            tech.isGhostParticle = false
        }
    },
    {
        name: "baryon",
        descriptionFunction() {
            return `killing mobs <strong>outside</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong><br>has a <strong>${tech.isGalacticHalo ? 41 : 30}%</strong> chance to spawn ${powerUps.orb.qubit(1)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return tech.isDarkMatter && tech.isNotDarkMatter
        },
        requires: "dark matter, MACHO",
        effect() {
            tech.isBaryon = true
        },
        remove() {
            tech.isBaryon = false
        }
    },
    {
        name: "galactic halo",
        description: `<strong>MACHO</strong> gives <strong>2.2x</strong> to all <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> effects, but<br>while <strong>inside</strong> <strong class='color-dark-matter' data-help='dark-matter'>dark matter</strong> drain <strong>20</strong> <strong class='energy' data-help='energy'>energy</strong> per second`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDarkMatter && tech.isNotDarkMatter
        },
        requires: "dark matter, MACHO",
        effect() {
            tech.isGalacticHalo = true
        },
        remove() {
            tech.isGalacticHalo = false
        }
    },
    {
        name: "non-Newtonian",
        descriptionFunction() {
            return `after losing ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong> from collisions" : "<strong class='color-h' data-help='health'>health</strong>"}<br><strong>0.5x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> for <strong>10</strong> seconds`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isHarmArmor = true;
        },
        remove() {
            tech.isHarmArmor = false;
        }
    },
    {
        name: "contact explosive",
        description: `<strong class='explode' data-help='explode'>explode</strong> after mob <strong>collisions</strong><br><em>exploding doesn't reduce your health</em>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isExplodeContact = true;
        },
        remove() {
            tech.isExplodeContact = false;
        }
    },
    {
        name: "Pauli exclusion",
        description: `for <strong>7</strong> seconds after mob <strong>collisions</strong> gain<br><strong class="color-invulnerable" data-help="invulnerability">invulnerability</strong> and <em style="opacity: 0.3;">blocked <strong class='energy' data-help='energy'>energy</strong> regen</em>`,
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            m.collisionImmuneCycles += 420;
            if (m.immuneCycle < m.cycle + m.collisionImmuneCycles) m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
        },
        remove() {
            m.collisionImmuneCycles = 30;
        }
    },
    {
        name: "spin-statistics theorem",
        description: `for <strong>1.9</strong> seconds out of every <strong>7</strong> seconds gain<br><strong class="color-invulnerable" data-help="invulnerability">invulnerability</strong> and <em style="opacity: 0.3;">blocked <strong class='energy' data-help='energy'>energy</strong> regen</em>`,
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true //m.collisionImmuneCycles > 30
        },
        requires: "",
        effect() {
            tech.cyclicImmunity += 114;
        },
        remove() {
            tech.cyclicImmunity = 0;
        }
    },
    {
        name: "fermion",
        description: `if a mob has <strong>died</strong> in the last <strong>5</strong> seconds gain<br><strong class="color-invulnerable" data-help="invulnerability">invulnerability</strong> and <em style="opacity: 0.3;">blocked <strong class='energy' data-help='energy'>energy</strong> regen</em>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isMobDeathImmunity = true;
        },
        remove() {
            tech.isMobDeathImmunity = false;
        }
    },
    {
        name: "Majorana fermion",
        description: `gain <strong class="color-invulnerable" data-help="invulnerability">invulnerability</strong> and <em style="opacity: 0.3;">blocked <strong class='energy' data-help='energy'>energy</strong> regen</em><br>for <strong>2</strong> seconds after pressing <strong>down</strong><em style="float:right;">(4 sec cooldown)</em>`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isMobDeathImmunity || tech.cyclicImmunity || m.collisionImmuneCycles > 30 || tech.isShotgunImmune
        },
        requires: "invincibility tech",
        effect() {
            simulation.ephemera.push({
                name: "Majorana fermion",
                saveType: "majorana",
                CDcycle: 0,
                do() {
                    const immuneTime = 120
                    if (m.immuneCycle < m.cycle) {
                        if (m.cycle > this.CDcycle) {
                            if (input.down && m.immuneCycle < m.cycle + immuneTime) {
                                m.immuneCycle = m.cycle + immuneTime; //player is immune to damage
                                this.CDcycle = m.cycle + 240 //4 seconds from pressing down
                            }
                        } else {
                            // ctx.strokeStyle = `rgba(255,255,255,0.1)`
                            // ctx.lineWidth = 25
                            ctx.fillStyle = `rgba(255,255,255,0.35)`
                            ctx.beginPath()
                            // ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                            ctx.ellipse(m.pos.x, m.pos.y + 25, 75, 60 * (this.CDcycle - m.cycle) / 240, -Math.PI / 2, 0, 2 * Math.PI);//ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise)
                            // ctx.stroke()
                            ctx.fill()
                        }
                    }
                },
            });
        },
        remove() {
            if (this.count) simulation.removeEphemera("Majorana fermion", true);
        }
    },
    {
        name: "abelian group",
        description: `<strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong> while <strong class="color-invulnerable" data-help="invulnerability">invulnerable</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isMobDeathImmunity || tech.cyclicImmunity || m.collisionImmuneCycles > 30 || tech.isShotgunImmune
        },
        requires: "invincibility tech",
        effect() {
            tech.isImmunityDamage = true;
        },
        remove() {
            tech.isImmunityDamage = false;
        }
    },
    {
        name: "refrigerant",
        descriptionFunction() {
            return `after losing at least <strong>5</strong> ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"}<br><strong class='color-s' data-help='slow'>freeze</strong> all mobs for <strong>7</strong> seconds`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isHarmFreeze = true;
        },
        remove() {
            tech.isHarmFreeze = false;
        }
    },
    {
        name: "piezoelectricity",
        description: "if you <strong>collide</strong> with a mob<br>generate <strong>+2048</strong> <strong class='energy' data-help='energy'>energy</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyHealth
        },
        requires: "not mass-energy",
        effect() {
            tech.isPiezo = true;
        },
        remove() {
            tech.isPiezo = false;
        }
    },
    {
        name: "ground state",
        description: "<strong>+300</strong> max <strong class='energy' data-help='energy'>energy</strong><br><strong>0.66x</strong> passive <strong class='energy' data-help='energy'>energy</strong> generation",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isTimeCrystals
        },
        requires: "not time crystals",
        effect() {
            tech.isGroundState = true
            m.setFieldRegen()
            m.setMaxEnergy()
        },
        remove() {
            tech.isGroundState = false
            m.setFieldRegen()
            m.setMaxEnergy()
        }
    },
    {
        name: "heat engine",
        description: `<strong>1.4x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>–50</strong> max <strong class='energy' data-help='energy'>energy</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => true,
        requires: "",
        damage: 1.4,
        effect() {
            m.damageDone *= this.damage
            tech.isMaxEnergyTech = true;
            m.setMaxEnergy()
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage
            tech.isMaxEnergyTech = false;
            m.setMaxEnergy()
        }
    },
    {
        name: "exothermic process",
        description: "<strong>1.6x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>–5</strong> <strong class='energy' data-help='energy'>energy</strong> after mobs <strong>die</strong>",
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.6,
        effect() {
            m.damageDone *= this.damage
            tech.energyLossCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage ** this.count
            tech.energyLossCount = 0;
        }
    },
    {
        name: "Gibbs free energy",
        descriptionFunction() {
            return `<strong>1.007x</strong> <strong class='color-d' data-help='damage'>damage</strong> for each missing <strong class='energy' data-help='energy'>energy</strong><br><strong>+6%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><em style ="float: right;">(${(1 + 0.7 * (this.count || 1) * Math.max(0, m.maxEnergy - m.energy)).toFixed(2)}x)</em>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.lowEnergyDamageCount++ //stack count, an older save's true counts as 1
            this.refundAmount += tech.addJunkTechToPool(0.06)
        },
        refundAmount: 0,
        remove() {
            tech.lowEnergyDamageCount = 0;
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "overcharge",
        description: "<strong>+100</strong> max <strong class='energy' data-help='energy'>energy</strong><br><strong>+5%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.junkChance < 1
        },
        requires: "",
        effect() {
            tech.bonusEnergy += 1
            m.setMaxEnergy()
            this.refundAmount += tech.addJunkTechToPool(0.05)
        },
        refundAmount: 0,
        remove() {
            tech.bonusEnergy = 0;
            m.setMaxEnergy()
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "stress-energy tensor",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Stress%E2%80%93energy_tensor' class="link">stress-energy tensor</a>`,
        descriptionFunction() {
            return `set <strong>max</strong> <strong class='color-h' data-help='health'>health</strong> equal to <strong>max</strong> <strong class='energy' data-help='energy'>energy</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span><br><em style ="float: right;">(${(100 * m.maxHealth).toFixed(0)} → ${(100 * m.maxEnergy).toFixed(0)} max health)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return !tech.isEnergyHealth && m.maxEnergy > m.maxHealth && (powerUps.research.count > 2 || build.isExperimentSelection)
        },
        requires: "more max energy than max health, not mass-energy",
        effect() {
            const scale = level.isReducedHealth ? (simulation.difficultyOptions.isStrongerConstraints ? 0.3 : 0.6) : 1 //lower max health level constraint, matches m.setMaxHealth
            tech.extraMaxHealth += (m.maxEnergy - m.maxHealth) * m.fieldUpgrades[1].energyHealthRatio / scale
            m.setMaxHealth(true)
            powerUps.research.expend(3)
        },
        remove() { }
    },
    {
        name: "mass hyperboloid",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Mass_shell' class="link">mass hyperboloid</a>`,
        descriptionFunction() {
            return `set <strong>max</strong> <strong class='energy' data-help='energy'>energy</strong> equal to <strong>max</strong> <strong class='color-h' data-help='health'>health</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span><br><em style ="float: right;">(${(100 * m.maxEnergy).toFixed(0)} → ${(100 * m.maxHealth).toFixed(0)} max energy)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return !tech.isEnergyHealth && m.maxHealth > m.maxEnergy && (powerUps.research.count > 2 || build.isExperimentSelection)
        },
        requires: "more max health than max energy, not mass-energy",
        effect() {
            const scale = level.isReducedEnergy ? (simulation.difficultyOptions.isStrongerConstraints ? 0.3 : 0.55) : 1 //lower max energy level constraint, matches m.setMaxEnergy
            tech.healMaxEnergyBonus += (m.maxHealth - m.maxEnergy) * tech.inverseFireRate / m.fieldUpgrades[1].energyHealthRatio / scale
            m.setMaxEnergy()
            powerUps.research.expend(3)
        },
        remove() { }
    },
    {
        name: "Maxwells demon",
        description: "<strong class='energy' data-help='energy'>energy</strong> above max decays <strong>30x</strong> slower<br><strong>+5%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>",
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.energy > m.maxEnergy || build.isExperimentSelection) && tech.junkChance < 1
        },
        requires: "energy above your max",
        effect() {
            tech.overfillDrain = 0.99 //70% = 1-(1-0.75)/(1-0.15) //92% = 1-(1-0.75)/(1-0.87)
            this.refundAmount += tech.addJunkTechToPool(0.05)
        },
        refundAmount: 0,
        remove() {
            tech.overfillDrain = 0.7
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "inductive charging",
        description: "if <strong>crouched</strong> <strong>7x</strong> passive <strong class='energy' data-help='energy'>energy</strong> generation<br>otherwise <strong>0x</strong> passive <strong class='energy' data-help='energy'>energy</strong> generation",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isCrouchRegen = true; //only used to check for requirements
            m.regenEnergy = function () {
                if ((m.crouch || m.ledgeCoyote) && m.fieldCDcycle < m.cycle) {
                    m.addEnergy(7 * m.fieldRegen * level.isReducedRegen);
                    if (!(simulation.cycle % 6)) simulation.energyGenGraphic()
                }
                if (m.energy < 0) m.energy = 0
            }
        },
        remove() {
            tech.isCrouchRegen = false;
            m.regenEnergy = m.regenEnergyDefault
        }
    },
    {
        name: "energy conservation",
        description: "doing <strong class='color-d' data-help='damage'>damage</strong> to mobs generates <strong class='energy' data-help='energy'>energy</strong>",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.energySiphon += 0.04;
        },
        remove() {
            tech.energySiphon = 0;
        }
    },
    {
        name: "waste heat recovery",
        description: "if a mob has <strong>died</strong> in the last <strong>5</strong> seconds<br>generate <strong>0.05x</strong> max <strong class='energy' data-help='energy'>energy</strong> every second",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.maxEnergy > 1 || tech.isEnergyHealth
        },
        requires: "max energy above 100",
        effect() {
            tech.isEnergyRecovery = true;
        },
        remove() {
            tech.isEnergyRecovery = false;
        }
    },
    {
        name: "fluorescence",
        descriptionFunction() {
            return `after picking up ${powerUps.orb.ammo()} <strong>4x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span><em style ="float: right;">(12s)</em><br>after picking up ${powerUps.orb.research(1)} <strong>+10</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><em style ="float: right;">(12s)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isFluorescence = true
            tech.ensureLuminescenceEphemera()
        },
        remove() {
            tech.isFluorescence = false
            tech.fluorescenceFireEnd = 0
            tech.fluorescenceChoiceEnd = 0
            if (this.count) {
                if (!tech.isPhosphorescence) simulation.removeEphemera("luminescence", true)
                b.setFireCD()
            }
        }
    },
    {
        name: "phosphorescence",
        descriptionFunction() {
            return `after using ${powerUps.orb.heal()} <strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><em style ="float: right;">(12s)</em><br>after ${powerUps.orb.tech()} ${powerUps.orb.gun()} ${powerUps.orb.field()} <strong>+50%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong><em style ="float: right;">(12s)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isPhosphorescence = true
            tech.ensureLuminescenceEphemera()
            powerUps.setPowerUpMode(); //duplicated power ups need the duplication draw mode
        },
        remove() {
            tech.isPhosphorescence = false
            tech.phosphorescenceDefenseEnd = 0
            tech.phosphorescenceDupEnd = 0
            tech.phosphorescenceDupColor = ""
            if (this.count) {
                if (!tech.isFluorescence) simulation.removeEphemera("luminescence", true)
                powerUps.setPowerUpMode();
            }
        }
    },
    {
        name: "recycling",
        descriptionFunction() {
            // return `if a mob has <strong>died</strong> in the last <strong>5</strong> seconds<br>recover <strong>0.005x</strong> max ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} per second`
            return `recover <strong>0.005x</strong> max ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} per second<br>if a mob has <strong>died</strong> in the last <strong>5</strong> seconds <em style ="float: right;">(${(0.5 * m.maxHealth).toFixed(1)}/s)</em>`
        },
        description: "",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return m.maxHealth > 1 || tech.isEnergyHealth
        },
        requires: "max health above 100",
        effect() {
            tech.isHealthRecovery = true;
        },
        remove() {
            tech.isHealthRecovery = false;
        }
    },
    {
        name: "fluoroantimonic acid",
        descriptionFunction() {
            return `if your ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} is above <strong>100</strong><br><strong>1.35x</strong> <strong class='color-d' data-help='damage'>damage</strong>`
        },
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.maxHealth > 1 || tech.isEnergyHealth;
        },
        requires: "max health above 100",
        effect() {
            tech.acidDmgCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            tech.acidDmgCount = 0;
        }
    },
    {
        name: "control theory",
        descriptionFunction() {
            return `<strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>while your ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} is at full<em style ="float: right;">(${(m.health === m.maxHealth || (tech.isEnergyHealth && m.energy > m.maxEnergy - 0.01)) ? 1 + (this.count || 1) : 1}x damage)</em>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.maxHealthDamageCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            tech.maxHealthDamageCount = 0;
        }
    },
    {
        name: "positive feedback",
        descriptionFunction() {
            const value = Math.max(0, tech.isEnergyHealth ? m.energy : m.health)
            const resource = tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"
            return `<strong>1.05x</strong> <strong class='color-d' data-help='damage'>damage</strong> for each 10 ${resource}<br><em style ="float: right;">(${(1 + 0.5 * value).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isHealthDamage = true;
        },
        remove() {
            tech.isHealthDamage = false;
        }
    },
    {
        name: "stability",
        descriptionFunction() {
            return `<strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> while<br>your ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} is greater than or equal to max`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isMaxHealthDefense = true;
        },
        remove() {
            tech.isMaxHealthDefense = false;
        }
    },
    {
        name: "instability",
        descriptionFunction() {
            return `<strong>2.5x</strong> <strong class='color-d' data-help='damage'>damage</strong> while your <strong class='color-defense' data-help='defense'>damage taken</strong> is <strong>1.00x</strong><br><em style ="float: right;">(current damage taken = ${(m.defense()).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return simulation.difficultyMode < 6
        },
        requires: "below difficulty 6",
        effect() {
            tech.isNoDefenseSettingDamage = true;
        },
        remove() {
            tech.isNoDefenseSettingDamage = false;
        }
    },
    {
        name: "torpor",
        description: "if a mob has <strong>not died</strong> in the last <strong>5</strong> seconds<br><strong>0.3x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isHarmReduceNoKill = true;
        },
        remove() {
            tech.isHarmReduceNoKill = false;
        }
    },
    {
        name: "homeostasis",
        descriptionFunction() {
            // return `<strong>0.9x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> for each ${name} missing<br><em>(${(Math.pow(0.1 * max, Math.max(0, max - h))).toFixed(2)}x)</em>`
            const scale = 0.2 //adjust this to control the strength of this effect
            return `missing ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} reduces <strong class='color-defense' data-help='defense'>damage taken</strong><br>down to <strong>${scale}x</strong> at <strong>0</strong> ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"}<em style ="float: right;">(${(Math.pow(scale, Math.max(0, 1 - (tech.isEnergyHealth ? m.energy / m.maxEnergy : m.health / m.maxHealth)))).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.health < 0.9 || build.isExperimentSelection
        },
        requires: "health below 90",
        effect() {
            tech.isLowHealthDefense = true;
        },
        remove() {
            tech.isLowHealthDefense = false;
        }
    },
    {
        name: "negative feedback",
        descriptionFunction() {
            return `<strong>1.06x</strong> <strong class='color-d' data-help='damage'>damage</strong> for each missing 10 ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"}<br><em style ="float: right;">(${(1 + 0.6 * (this.count || 1) * Math.max(0, (tech.isEnergyHealth ? m.maxEnergy - m.energy : m.maxHealth - m.health))).toFixed(2)}x)</em>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.health < 0.9 || build.isExperimentSelection
        },
        requires: "health below 90",
        effect() {
            tech.lowHealthDmgCount++ //stack count, an older save's true counts as 1
        },
        remove() {
            tech.lowHealthDmgCount = 0;
        }
    },
    {
        name: "Zenos paradox",
        descriptionFunction() {
            return `<strong>–5%</strong> of current ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} every <strong>7</strong> seconds<br>
            <strong>0.3x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><em style ="float: right;">(${(5 * (tech.isEnergyHealth ? m.energy : m.health)).toFixed(1)} ${tech.isEnergyHealth ? "energy" : "health"})</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isZeno = true;
            m.damageReduction *= 0.3
        },
        remove() {
            tech.isZeno = false;
            if (this.count > 0) {
                m.damageReduction /= 0.3
            }
        }
    },
    {
        name: "quantum Zeno effect",
        descriptionFunction() {
            return `you can only <strong>die</strong> if you <strong>exit</strong> level with <strong class='color-h' data-help='health'>health</strong> < <strong>0</strong><br><strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong> while <strong class='color-h' data-help='health'>health</strong> < <strong>0</strong>`
            // return `you don't <strong>die</strong> when you go below <strong>0</strong> <strong class='color-h' data-help='health'>health</strong>, but<br>you need <strong class='color-h' data-help='health'>health</strong> above <strong>0</strong> to <strong>exit</strong> the level`
            // return `you can't <strong>die</strong> if <strong class='color-h' data-help='health'>health</strong> < <strong>0</strong>, but<br>you need <strong class='color-h' data-help='health'>health</strong> > <strong>0</strong> to <strong>exit</strong> the level`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isEnergyHealth
        },
        requires: "not mass-energy",
        effect() {
            tech.isNoDeath = true;
        },
        remove() {
            tech.isNoDeath = false;
        }
    },
    {
        name: "quantum Darwinism",
        descriptionFunction() {
            return `once per level if <strong class='color-h' data-help='health'>health</strong> < <strong>0</strong><br>spawn ${powerUps.orb.tech()} and <strong>+2%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isNoDeath
        },
        requires: "quantum Zeno effect",
        effect() {
            tech.isDeathTech = true;
            tech.isDeathTechTriggered = false
        },
        remove() {
            tech.isDeathTech = false;
            tech.isDeathTechTriggered = false
        }
    },
    {
        name: "renormalization",
        descriptionFunction() {
            const health = "<strong class='color-h' data-help='health'>health</strong> and "
            const heal = `<strong class='color-h' data-help='health'>heal</strong> to max ${health}`
            return `after a <strong>boss</strong> <strong>dies</strong> <strong>+5</strong> max ${tech.isEnergyHealth ? "" : health}<strong class='energy' data-help='energy'>energy</strong><br>${tech.isEnergyHealth ? "" : heal}regen to max <strong class='energy' data-help='energy'>energy</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        isHealTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isBossHeal = true;
        },
        remove() {
            tech.isBossHeal = false;
        }
    },
    {
        name: "antiscience",
        descriptionFunction() {
            let cost = 0.1 * m.defense()
            if (tech.isEnergyHealth) cost = 0.1 * Math.pow(m.defense(), 0.6)
            return `<strong>${this.damage}x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but <strong>–10</strong> ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} after picking up ${powerUps.orb.tech()}<br><em>(–${(100 * cost).toFixed(1)} with dmg reduction)</em><em style ="float: right;">(ejects before death)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.6,
        effect() {
            m.damageDone *= this.damage
            tech.isTechDamage = true;
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage
            tech.isTechDamage = false;
        }
    },
    {
        name: "ergodicity",
        descriptionFunction() {
            return `${powerUps.orb.heal()} give <strong>0.5x</strong> ${powerUps.healGiveMaxEnergy ? "max <strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>healing</strong>"} ${tech.Casimir ? ` and ${powerUps.orb.Casimir(1)} give <strong>0.5x</strong> effect` : ""}<br><strong>1.7x</strong> <strong class='color-d' data-help='damage'>damage</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return !tech.isHealingZone
        },
        requires: "not Brownian ratchet",
        damage: 1.7,
        effect() {
            m.damageDone *= this.damage
            tech.isHalfHeals = true;
            for (let i = 0; i < powerUp.length; i++) {
                if (powerUp[i].name === "heal") {
                    const scale = Math.sqrt(0.5)
                    powerUp[i].size *= scale
                    Matter.Body.scale(powerUp[i], scale, scale); //grow
                }
            }
        },
        remove() {
            if (this.count && m.alive) {
                m.damageDone /= this.damage
                for (let i = 0; i < powerUp.length; i++) {
                    if (powerUp[i].name === "heal") {
                        const scale = 1 / Math.sqrt(0.5)
                        powerUp[i].size *= scale
                        Matter.Body.scale(powerUp[i], scale, scale); //grow
                    }
                }
            }
            tech.isHalfHeals = false;
        }
    },
    {
        name: "induction brake",
        descriptionFunction() {
            return `after using ${powerUps.orb.heal()}<br><strong class='color-s' data-help='slow'>slow</strong> nearby mobs for <strong>17</strong> seconds`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return !tech.isPerfectBrake
        },
        requires: "not eddy current",
        effect() {
            tech.isHealBrake = true;
        },
        remove() {
            tech.isHealBrake = false;
        }
    },
    {
        name: "adiabatic healing",
        descriptionFunction() {
            return `${powerUps.orb.heal()} give <strong>2x</strong> ${powerUps.healGiveMaxEnergy ? "max <strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>healing</strong>"} ${tech.Casimir ? ` and ${powerUps.orb.Casimir(1)} give <strong>2x</strong> effect` : ""}<br><strong>+4%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return ((m.health / m.maxHealth) < 0.7 || build.isExperimentSelection) && tech.junkChance < 1 && !tech.isHealingZone
        },
        requires: "under 70% health, not Brownian ratchet",
        effect() {
            tech.largerHeals++;
            for (let i = 0; i < powerUp.length; i++) {
                if (powerUp[i].name === "heal") {
                    const oldSize = powerUp[i].size
                    powerUp[i].size = powerUps.heal.size() //update current heals
                    const scale = powerUp[i].size / oldSize
                    Matter.Body.scale(powerUp[i], scale, scale); //grow
                }
            }
            this.refundAmount += tech.addJunkTechToPool(0.04)
        },
        refundAmount: 0,
        remove() {
            tech.largerHeals = 1;
            for (let i = 0; i < powerUp.length; i++) {
                if (powerUp[i].name === "heal") {
                    const oldSize = powerUp[i].size
                    powerUp[i].size = powerUps.heal.size() //update current heals
                    const scale = powerUp[i].size / oldSize
                    Matter.Body.scale(powerUp[i], scale, scale); //grow
                }
            }
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "preserve",
        descriptionFunction() {
            let text = `when <span class="color-paused" data-help="pause">PAUSED</span> click<br>`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                text += `to spawn <button class="" onclick="tech.inputHTML.preserve(this)" type="button"><strong class='color-h' data-help='health'>heal</strong></button> <span id="preserveOrbs" style ="float: right;">${tech.preserveHeal > 0 ? powerUps.orb.heal(tech.preserveHeal) : "<em>(empty)</em>"}</span>`
            } else {
                text += `to spawn <strong>${powerUps.orb.heal(11)}</strong>`
            }
            return text
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        isHealTech: true,
        allowed() { return true },
        requires: "",
        effect() {
            tech.preserveHeal = 11
        },
        remove() {
            tech.preserveHeal = 0
        }
    },
    {
        name: "Brownian ratchet",
        descriptionFunction() {
            return `${powerUps.orb.heal()} create a zone that fully ${powerUps.healGiveMaxEnergy ? "fills your <strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>heals</strong> everything"} inside<br>after <strong>4</strong> seconds<span style="float: right;"><strong>+6%</strong> <strong class='color-junk' data-help='junk'>JUNK</strong> chance</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return !tech.isOverHeal && !tech.isHalfHeals && tech.largerHeals === 1
        },
        requires: "not quenching, ergodicity, adiabatic healing",
        effect() {
            tech.isHealingZone = true
            this.refundAmount += tech.addJunkTechToPool(0.06)
        },
        refundAmount: 0,
        remove() {
            tech.isHealingZone = false
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "quenching",
        descriptionFunction() {
            return `<strong>0.6x</strong> of ${powerUps.orb.heal()} over<strong class='color-h' data-help='health'>healing</strong><br>is added to <strong>max</strong> <strong class='color-h' data-help='health'>health</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return !tech.isHealingZone && !tech.isEnergyHealth && !powerUps.healGiveMaxEnergy
        },
        requires: "not mass-energy, ionization energy, Brownian ratchet",
        effect() {
            tech.isOverHeal = true;
        },
        remove() {
            tech.isOverHeal = false;
        }
    },
    {
        name: "accretion",
        descriptionFunction() {
            return `<div class="heal-circle"></div> follow you, even between levels<br><strong>+5%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return m.fieldMode !== 9
        },
        requires: "not wormhole",
        effect() {
            tech.isHealAttract = true
            powerUps.setPowerUpMode();
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.04);
        },
        remove() {
            tech.isHealAttract = false
            powerUps.setPowerUpMode();
        },
    },
    {
        name: "accretion disk",
        descriptionFunction() {
            return `<strong>1.08x</strong> <strong class='color-d' data-help='damage'>damage</strong> per <strong>power up</strong> on this <strong>level</strong><br><strong>+5%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> <em style ="float: right;">(${(1 + 0.08 * powerUp.length).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isHealTech: true,
        allowed() {
            return tech.isHealAttract
        },
        requires: "accretion",
        effect() {
            tech.isPowerUpDamage = true
            this.refundAmount += tech.addJunkTechToPool(0.05)
        },
        refundAmount: 0,
        remove() {
            tech.isPowerUpDamage = false
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        },
    },
    {
        name: "maintenance",
        descriptionFunction() {
            return `<strong>2x</strong> <em class='flicker'>chance</em> for ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> with <strong class='color-h' data-help='health'>healing</strong><br>spawn ${powerUps.orb.heal(13)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0; i < 13; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "heal");
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isHealTech) tech.tech[i].frequency *= 2
            }
        },
        remove() { }
    },
    {
        name: "self-assembly",
        descriptionFunction() {
            return `at the start of each <strong>level</strong><br>spawn ${powerUps.orb.heal()} for every <strong>20</strong> missing ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isHealLowHealth = true;
        },
        remove() {
            tech.isHealLowHealth = false;
        }
    },
    {
        name: "interest",
        descriptionFunction() {
            const rate = this.rate
            const smallPercent = Math.round(100 * rate * 5 / 18) //each 18% stack gives 5% on coupling and qubits, see level.js
            const r = Math.ceil(rate * powerUps.research.count)
            const c = Math.ceil(smallPercent * m.coupling / 100)
            const q = Math.ceil(smallPercent * powerUps.qubit.count / 100)
            return `at the start of each <strong>level</strong> <em style ="float: right;">(get ${r} ${powerUps.orb.research(1)}, ${c} ${powerUps.orb.coupling(1)}, ${q} ${powerUps.orb.qubit(1)})</em><br>spawn <strong>${(100 * this.rate).toFixed(0)}%</strong> of your ${powerUps.orb.research(1)} and <strong>${smallPercent}%</strong> of your ${powerUps.orb.coupling(1)} ${powerUps.orb.qubit(1)}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        rate: 0.18,
        effect() {
            tech.interestRate += this.rate;
        },
        remove() {
            tech.interestRate = 0;
        }
    },
    {
        name: "dividend",
        descriptionFunction() {
            const rate = tech.interestRateGuns || 0.5 //each stack adds 0.5, see level.js
            let a = 0
            if (b.inventory.length) {
                for (let i = 0; i < b.inventory.length; i++) {
                    const gun = b.guns[b.inventory[i]]
                    let ratio = gun.ammo / gun.ammoPack
                    if (Number.isFinite(ratio)) a += ratio
                }
                a *= rate / b.inventory.length / 2
            }
            //each ammo power up gives every gun about 1 ammoPack, so this spawns about rate / 2 of your average ammo
            return `at the start of each <strong>level</strong> spawn ${powerUps.orb.ammo(1)} equal to<br><strong>${(rate / 2).toFixed(2)}x</strong> your average <strong class='color-ammo'>ammo</strong> for your ${powerUps.orb.gun(1)} <em style ="float: right;">(get ${Math.ceil(a).toFixed(0)} ${powerUps.orb.ammo(1)})</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.interestRate > 0 && b.inventory.length
        },
        requires: "interest and a gun",
        effect() {
            tech.interestRateGuns += 0.5
        },
        remove() {
            tech.interestRateGuns = 0;
        }
    },
    {
        name: "empty set",
        descriptionFunction() {
            const readout = this.count ? `<em style ="float: right;">(${Math.pow(1.15, tech.emptySetCount).toFixed(2)}x, +${3 * tech.emptySetCount}%)</em>` : ""
            return `on entering a <strong>level</strong> with no ${powerUps.orb.coupling(1)} ${powerUps.orb.research(1)} ${powerUps.orb.qubit(1)} in inventory<br><strong>1.15x</strong> <strong class='color-d' data-help='damage'>damage</strong>, <strong>+3%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong>${readout}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.coupling === 0 && powerUps.qubit.count === 0 && powerUps.research.count === 0
        },
        requires: "no coupling, research, or qubits",
        effect() {
            tech.isEmptySet = true
        },
        remove() {
            tech.isEmptySet = false
        }
    },
    {
        name: "anthropic principle",
        descriptionFunction() {
            return `<span style = 'font-size:93%;'>once per level before you <strong>die</strong>, <span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)} to spawn 16${powerUps.orb.heal(1)}<br>
            and ${tech.isEnergyHealth ? "gain full <strong class='energy' data-help='energy'>energy</strong>" : "<strong style='letter-spacing: 2px;'>stop time</strong> until <strong class='color-h' data-help='health'>healed</strong>"} or next <strong>level</strong> <span style ="float: right;">(${(!tech.isDeathAvoidedThisLevel && powerUps.research.count > 0) ? "ON" : "OFF"})</span></span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return powerUps.research.count > 0 || build.isExperimentSelection
        },
        requires: "at least 1 research",
        effect() {
            tech.isDeathAvoid = true;
            tech.isDeathAvoidedThisLevel = false;
            setTimeout(function () {
                powerUps.research.changeRerolls(0)
            }, 1000);
        },
        remove() {
            tech.isDeathAvoid = false;
        }
    },
    {
        name: "weak anthropic principle",
        description: "after <strong>anthropic principle</strong> prevents <strong>death</strong><br><strong>+60%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong> chance for that level",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isDeathAvoid
        },
        requires: "anthropic principle",
        effect() {
            tech.isAnthropicTech = true
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        },
        remove() {
            tech.isAnthropicTech = false
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "strong anthropic principle",
        description: "after <strong>anthropic principle</strong> prevents <strong>death</strong><br><strong>2.71828x</strong> <strong class='color-d' data-help='damage'>damage</strong> for that level",
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isDeathAvoid
        },
        requires: "anthropic principle",
        effect() {
            tech.isAnthropicDamage = true
        },
        remove() {
            tech.isAnthropicDamage = false
        }
    },
    {
        name: "fine-tuned universe",
        description: `<strong>rewind</strong> to the start of this <strong>level</strong><br>undoing everything since the <strong data-help="checkpoint">checkpoint</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return saveGame.isRewindable()
        },
        requires: "a checkpoint from this level",
        effect() {
            requestAnimationFrame(() => saveGame.rewind()) //after the choice menu closes and restarts the game loop
        },
        remove() { }
    },
    {
        name: "quantum immortality",
        descriptionFunction() {
            if (tech.isImmortal || this.count === 0) {
                return `after <strong>dying</strong> continue in an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong><br><strong>0.7x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
            } else {
                return `<strong>0.7x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
            }
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isAltRealityTech: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isImmortal = true;
            m.damageReduction *= 0.7
        },
        remove() {
            tech.isImmortal = false;
            if (this.count > 0) m.damageReduction /= 0.7
        }
    },
    {
        name: "self-locating uncertainty",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Many-worlds_interpretation' class="link">self-locating uncertainty</a>`,
        descriptionFunction() {
            if (tech.isImmortalRewind || this.count === 0) {
                return `after <strong>dying</strong> continue in this <strong>reality</strong><br><strong>0.7x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><em style ="float: right;">(once)</em>`
            } else {
                return `<strong>0.7x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
            }
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isImmortal && !simulation.isTraining
        },
        requires: "quantum immortality, not training",
        effect() {
            tech.isImmortalRewind = true
            m.damageReduction *= 0.7
        },
        remove() {
            tech.isImmortalRewind = false
            if (this.count > 0) m.damageReduction /= 0.7
        }
    },
    {
        name: "many-worlds",
        description: `at the start of each <strong>level</strong> spawn ${powerUps.orb.tech()}<br>and enter an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isAltRealityTech: true,
        allowed() {
            return !tech.isResearchReality && !tech.isCollisionRealitySwitch
        },
        requires: "not Ψ(t) collapse, Hilbert space",
        effect() {
            tech.isSwitchReality = true;
        },
        remove() {
            tech.isSwitchReality = false;
        }
    },
    {
        name: "Ψ(t) collapse",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Wave_function_collapse' class="link">Ψ(t) collapse</a>`,
        description: `after a <strong>boss</strong> <strong>dies</strong> spawn ${powerUps.orb.research(6)}<br>if you <strong class='color-r' data-help='research'>research</strong> enter an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        isAltRealityTech: true,
        allowed() {
            return !tech.isSwitchReality && !tech.isCollisionRealitySwitch && !tech.isJunkResearch
        },
        requires: "not many-worlds, Hilbert space, pseudoscience",
        bonusResearch: 21,
        effect() {
            tech.isResearchReality = true;
            // for (let i = 0; i < this.bonusResearch; i++) powerUps.spawn(m.pos.x + Math.random() * 60, m.pos.y + Math.random() * 60, "research", false);
        },
        remove() {
            tech.isResearchReality = false;
            // if (this.count > 0) powerUps.research.changeRerolls(-this.bonusResearch)
        }
    },
    {
        name: "localization",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Many-worlds_interpretation' class="link">localization</a>`,
        descriptionFunction() {
            const modes = {
                field: `${powerUps.orb.field()} ${powerUps.orb.fieldTech()} ${powerUps.orb.coupling(1)}`,
                gun: `${powerUps.orb.gun()} ${powerUps.orb.gunTech()} ${powerUps.orb.ammo(1)}`,
                tech: `${powerUps.orb.tech()} ${powerUps.orb.research(1)}`,
            }
            let menu = "" //only show the orbs in the drop down after you have it, so tech choices and experiment mode stay 2 lines
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                const mode = modes[tech.nonDemolition] ? tech.nonDemolition : "field"
                //the options have orb pictures, so this is a details element instead of a select
                menu = `<details class="non-demolition-menu" onclick="event.stopPropagation()"><summary>${modes[mode]}</summary>`
                for (const key of Object.keys(modes)) {
                    menu += `<div class="non-demolition-option${key === mode ? " non-demolition-option-selected" : ""}" onclick="tech.inputHTML.nonDemolition('${key}')">${modes[key]}</div>`
                }
                menu += `</details>`
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> select what doesn't <strong>change</strong> when<br>you enter an <strong class='alt' data-text='alternate reality' data-help='alternate-reality'>alternate reality</strong> ${menu}`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isAltRealityTech: true,
        isInput: true,
        allowed() {
            return tech.tech.some(t => t.isAltRealityTech && t.count > 0 && t !== this)
        },
        requires: "an alternate reality tech",
        effect() {
            tech.nonDemolition = "field"
        },
        remove() {
            tech.nonDemolition = null
        }
    },
    {
        name: "decoherence",
        descriptionFunction() {
            return `after a <strong>boss</strong> <strong>dies</strong> spawn ${simulation.difficultyOptions.isSecondBoss ? powerUps.orb.research(2) : powerUps.orb.research(4)}<br>${powerUps.orb.tech()} options you don't <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> won't <strong>reoccur</strong>`
        },
        // description: `after a <strong>boss</strong> <strong>dies</strong> spawn ${powerUps.orb.research(2)}<br>${powerUps.orb.tech()} options you don't <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> won't <strong>reoccur</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed() {
            return !tech.isSuperDeterminism
        },
        requires: "not superdeterminism",
        effect() {
            tech.isBanish = true
        },
        remove() {
            if (tech.isBanish) {
                tech.isBanish = false
                //reset banish list
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].isBanished) tech.tech[i].isBanished = false
                }
            }
            tech.isBanish = false
        }
    },
    {
        name: "coherence",
        description: `after observing a ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong><br>that <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong> is available for <strong>all</strong> future ${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isBanish
        },
        requires: "decoherence",
        effect() {
            tech.isRetain = true
        },
        remove() {
            tech.isRetain = false
        }
    },
    // {
    //     name: "counterfactual conditional",
    //     description: `when <strong class='color-choice' data-help='choice'><span>ch</span><span>oos</span><span>ing</span></strong> ${powerUps.orb.tech()} you have a <strong>~33%</strong> chance<br>to get a <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong> that <strong>randomizes</strong> your <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 1,
    //     frequencyDefault: 1,
    //     isInstant: true,
    //     allowed() { return true },
    //     requires: "",
    //     effect() {
    //         for (let i = 0, len = tech.tech.length; i < len; i++) {
    //             if (tech.tech[i].name === "counterfactual") tech.tech[i].frequency = 40
    //         }
    //     },
    //     remove() { }
    // },
    {
        name: "counterfactual",
        description: `<strong>randomize</strong> ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><br><em style ="float: right;">(just once)</em>`,
        // <br><strong>10%</strong> chance to <span class='color-remove' data-help='eject'>eject</span> this as a ${powerUps.orb.tech()}
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() { return !build.isExperimentSelection },
        requires: "not experiment mode",
        effect() {
            // if (Math.random() < 0.1) { //chance to remove this
            //     this.frequency = 0
            //     powerUps.spawnDelay("tech", 1);
            //     simulation.inGameConsole(`<span class='color-var'>this</span>.frequency = 0  <em>//counterfactual removed</em>`, 360)
            // } else {
            requestAnimationFrame(() => { //need a 2 cycle wait because of -> search for this:   tech.tech.unshift(item); // Add the element to the front of the array
                requestAnimationFrame(() => { // generates new choices
                    // this.count--
                    powerUps.tech.effect(); //generates new tech options
                    // tech.isBrainstormActive = false //this prevents a potential infinite loop with brainstorm
                })
            })
            // }
        },
        remove() {
            // requestAnimationFrame(() => { //need a 2 cycle wait because of -> search for this:   tech.tech.unshift(item); // Add the element to the front of the array
            //     this.frequency = 0
            // })
        }
    },
    {
        name: "peer review",
        description: `after <strong class='color-r' data-help='research'>researching</strong> or <span class="expend" data-help="expend">expending</span> ${powerUps.orb.research(1)}<br>gain <strong>1.02x</strong> <strong class='color-d' data-help='damage'>damage</strong>`,
        // <br>and <strong>+1%</strong> chance for <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (powerUps.research.count > 2 || build.isExperimentSelection) && !tech.isSuperDeterminism
        },
        requires: "at least 3 research, not superdeterminism",
        effect() {
            tech.isResearchDamage = true;
        },
        remove() {
            tech.isResearchDamage = false;
        }
    },
    {
        name: "clinical peer review",
        descriptionFunction() {
            return `after <strong class='color-r' data-help='research'>researching</strong> or <span class="expend" data-help="expend">expending</span> ${powerUps.orb.research(1)}<br>spawn ${powerUps.orb.heal()}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        allowed() {
            return (powerUps.research.count > 2 || build.isExperimentSelection) && !tech.isSuperDeterminism
        },
        requires: "at least 3 research, not superdeterminism",
        effect() {
            tech.isResearchHeal = true;
        },
        remove() {
            tech.isResearchHeal = false;
        }
    },
    {
        name: "pseudoscience",
        description: `when <strong class='color-choice' data-help='choice'><span>ch</span><span>oos</span><span>ing</span></strong> <strong class='color-r' data-help='research'>research</strong> <strong>2</strong> times</span> for <strong>free</strong>, but<br><strong>+1%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> each time`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isResearchReality && !tech.isSuperDeterminism
        },
        requires: "not Ψ(t) collapse, superdeterminism",
        effect() {
            tech.isJunkResearch = true;
        },
        remove() {
            tech.isJunkResearch = false;
        }
    },
    {
        name: "perturbation theory",
        description: `<strong>3x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span><br><span class='color-remove' data-help='eject'>eject</span> this if you have more than one ${powerUps.orb.research(1)}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count < 2
        },
        requires: "at most 1 research",
        effect() {
            tech.isRerollHaste = true;
            powerUps.research.changeRerolls(0)
            tech.researchHaste = 0.33;
            b.setFireCD();
        },
        remove() {
            tech.isRerollHaste = false;
            tech.researchHaste = 1;
            b.setFireCD();
        }
    },
    {
        name: "frequentist",
        description: `<strong>47%</strong> chance to spawn ${powerUps.orb.research(1)} after <span class="expend" data-help="expend">expending</span> ${powerUps.orb.research(1)}<br><strong>+5%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (powerUps.research.count > 3 || build.isExperimentSelection) && !tech.isSuperDeterminism && tech.junkChance < 1
        },
        requires: "at least 4 research, not superdeterminism",
        effect() {
            tech.isFrequentist = true;
            this.refundAmount += tech.addJunkTechToPool(0.05)

        },
        refundAmount: 0,
        remove() {
            tech.isFrequentist = false;
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "Bayesian",
        descriptionFunction() {
            return `<strong>1.06x</strong> <strong class='color-d' data-help='damage'>damage</strong> per ${powerUps.orb.research(1)} in your inventory<br><em style ="float: right;">(${(1 + Math.max(0, 0.06 * powerUps.research.count)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return powerUps.research.count > 1 || build.isExperimentSelection
        },
        requires: "at least 2 research",
        effect() {
            tech.isRerollDamage = true;
        },
        remove() {
            tech.isRerollDamage = false;
        }
    },
    {
        name: "ansatz",
        description: `after <strong class='color-choice' data-help='choice'><span>ch</span><span>oos</span><span>ing</span></strong> ${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()}<br>if you have no ${powerUps.orb.research(1)} in inventory spawn ${powerUps.orb.research(3)}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return powerUps.research.count < 1 && !tech.isSuperDeterminism && !tech.isRerollHaste
        },
        requires: "no research, not superdeterminism, Ψ(t) collapse, perturbation theory",
        effect() {
            tech.isAnsatz = true;
        },
        remove() {
            tech.isAnsatz = false;
        }
    },
    {
        name: "Unified Field Theory",
        descriptionFunction() {
            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                const isSel = (val) => (val == m.fieldMode ? 'selected' : '');
                menu = `
        <select name="field-theory" id="field-theory" onchange="tech.inputHTML.fieldTheory(this.value)" style="float: right;">
            <option value="0" ${isSel(0)}>field emitter</option>
            <option value="1" ${isSel(1)}>standing wave</option>
            <option value="2" ${isSel(2)}>diamagnetism</option>
            <option value="3" ${isSel(3)}>negative mass</option>
            <option value="4" ${isSel(4)}>assembler</option>
            <option value="5" ${isSel(5)}>plasma torch</option>
            <option value="6" ${isSel(6)}>time dilation</option>
            <option value="7" ${isSel(7)}>cloaking</option>
            <option value="8" ${isSel(8)}>pilot wave</option>
            <option value="9" ${isSel(9)}>wormhole</option>
            <option value="10" ${isSel(10)}>grappling hook</option>
        </select>`;
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> select your ${powerUps.orb.field()} ${menu}<br><strong>2x</strong> chance to get ${powerUps.orb.fieldTech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`;
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        allowed() { return true },
        requires: "",
        effect() {
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isFieldTech) tech.tech[i].frequency *= 2
            }
        },
        remove() {
            if (this.count > 0) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].isFieldTech) tech.tech[i].frequency /= 2
                }
            }
        }
    },
    {
        name: "Grand Unified Theory",
        description: `${powerUps.orb.coupling()} is <strong class='color-dup' data-help='duplicate'>duplicated</strong> when it spawns, but when<br>${powerUps.orb.field()} or ${powerUps.orb.gun()} spawn they are <strong class='color-dup' data-help='duplicate'>Octupled</strong> into ${powerUps.orb.coupling(8)}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode === 0
        },
        requires: "field emitter",
        effect() {
            tech.isGUT = true;
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        },
        remove() {
            tech.isGUT = false;
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "optimal stopping",
        description: `reveal ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> one at a time<br>your <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong> also spawns power ups`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isOptimalStopping = true
        },
        remove() {
            tech.isOptimalStopping = false
        }
    },
    {
        name: "brainstorming",
        descriptionFunction() {
            return `every <strong>${((2000 - simulation.difficultyMode * 100) / 1000).toFixed(1)}</strong> seconds use <strong>25</strong> <strong class='energy' data-help='energy'>energy</strong><br>to <strong>randomize</strong> ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><em style ="float: right;">(up to <strong>20</strong> times)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isSuperDeterminism
        },
        requires: "not superdeterminism",
        effect() {
            tech.isBrainstorm = true
            tech.isBrainstormActive = false
            tech.brainStormDelay = 2000 - simulation.difficultyMode * 100
        },
        remove() {
            tech.isBrainstorm = false
            tech.isBrainstormActive = false
        }
    },
    {
        name: "cross-disciplinary",
        description: `${powerUps.orb.tech()} have an extra ${powerUps.orb.field()} or ${powerUps.orb.gun()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong><br><strong>+5%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isDeterminism
        },
        requires: "not determinism",
        effect() {
            tech.isExtraGunField = true;
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.05);
        },
        remove() {
            tech.isExtraGunField = false;
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "a priori",
        description: `after <strong class='color-choice' data-help='choice'><span>ch</span><span>oos</span><span>ing</span></strong> ${powerUps.orb.field()} ${powerUps.orb.gun()} ${powerUps.orb.skin()}
                    <br>get a matching ${powerUps.orb.fieldTech()} ${powerUps.orb.gunTech()} ${powerUps.orb.skinUpgrade()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isExtraGunTech = true;

        },
        remove() {
            tech.isExtraGunTech = false;
        }
    },
    {
        name: "emergence",
        description: `${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()} have <strong>+1</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong><br><strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong>`,
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isDeterminism
        },
        requires: "not determinism",
        damage: 1.1,
        effect() {
            tech.extraChoices += 1;
            m.damageDone *= this.damage
        },
        refundAmount: 0,
        remove() {
            tech.extraChoices = 0;
            if (this.count && m.alive) m.damageDone /= this.damage
        }
    },
    {
        name: "path integral",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Path_integral_formulation' class="link">path integral</a>`,
        description: `your next ${powerUps.orb.tech()} has all possible <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><br><strong>+4%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        // isJunk: true,
        allowed() {
            return !tech.isDeterminism && !tech.isBrainstorm && tech.junkChance < 1
        },
        requires: "not determinism, brainstorm",
        effect() {
            tech.isTooManyTechChoices = 1
            // for (let i = 0; i < this.bonusResearch; i++) powerUps.spawn(m.pos.x + 40 * (Math.random() - 0.5), m.pos.y + 40 * (Math.random() - 0.5), "research", false);
            this.refundAmount += tech.addJunkTechToPool(0.04)
        },
        refundAmount: 0,
        remove() {
            tech.isTooManyTechChoices = 0
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "determinism",
        description: `spawn ${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}<br>${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()} have only <strong>1</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        isInstant: true,
        allowed() {
            return !tech.extraChoices && !tech.isExtraGunField && !tech.isExtraBotOption
        },
        requires: "not emergence, cross-disciplinary, open-source",
        effect() {
            tech.isDeterminism = true;
            //if you change the number spawned also change it in Born rule
            for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "tech");
        },
        remove() {
            tech.isDeterminism = false;
        }
    },
    {
        name: "superdeterminism",
        description: `spawn ${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}<br>you can't <strong class='color-cancel'>cancel</strong> and ${powerUps.orb.research(1)} no longer <strong>spawn</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBadRandomOption: true,
        isInstant: true,
        allowed() {
            return tech.isDeterminism && !tech.isAnsatz && !tech.isJunkResearch && !tech.isBrainstorm
        },
        requires: "determinism, not ansatz, pseudoscience, brainstorming",
        effect() {
            tech.isSuperDeterminism = true;
            //if you change the number spawned also change it in Born rule
            for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "tech");
        },
        remove() {
            tech.isSuperDeterminism = false;
        }
    },
    {
        name: "archetype",
        num: 16,
        descriptionFunction() {
            return `<strong>4x</strong> chance to get your <strong>top ${this.num}</strong> ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><br>spawn ${powerUps.orb.research(4)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        isInstant: true,
        allowed() {
            return localSettings.isAllowed && localSettings.techHistory && localSettings.techHistory.length > 200
        },
        requires: "above 200 tech choices in local storage",
        effect() {
            function sortByFrequency(arr) {
                // count occurrence of each string
                const freqMap = new Map();
                for (const str of arr) {
                    freqMap.set(str, (freqMap.get(str) || 0) + 1);
                }

                const unique = [...new Set(arr)]; // Get unique strings in order of first appearance
                return unique.sort((a, b) => freqMap.get(b) - freqMap.get(a)); // Sort by frequency (descending)
            }
            const sorted = sortByFrequency(localSettings.techHistory)

            let text = '4x <strong>frequency</strong> for:<br>'
            for (let j = 0, lenn = this.num; j < lenn; j++) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].name === sorted[j] && tech.tech[i].name !== "archetype" && tech.tech[i].name !== "aberration") {
                        if (tech.tech[i].count > 0) { //don't add tech you already have
                            lenn++
                        } else {
                            tech.tech[i].frequency *= 4
                            // simulation.inGameConsole(`<span class='color-var'>tech</span>["<strong>${tech.tech[i].name}</strong>"].frequency = <strong>${tech.tech[i].frequency}</strong>`);
                            // simulation.inGameConsole(`<span class='color-var'>${tech.tech[i].name}</span> frequency = <strong>${tech.tech[i].frequency}</strong>`);
                            text += `<span class='color-var'>${tech.tech[i].name}</span><br>`
                        }
                    }
                }
            }
            simulation.inGameConsole(text);

            powerUps.spawnDelay("research", 4);
        },
        remove() { }
    },
    {
        name: "aberration",
        num: 22,
        descriptionFunction() {
            return `<strong>0</strong> chance to get your <strong>top ${this.num}</strong> ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><br>spawn ${powerUps.orb.tech()} ${powerUps.orb.tech()}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        isInstant: true,
        allowed() {
            return localSettings.isAllowed && localSettings.techHistory && localSettings.techHistory.length > 200
        },
        requires: "above 200 tech choices in local storage",
        effect() {
            function sortByFrequency(arr) {
                // count occurrence of each string
                const freqMap = new Map();
                for (const str of arr) {
                    freqMap.set(str, (freqMap.get(str) || 0) + 1);
                }

                const unique = [...new Set(arr)]; // Get unique strings in order of first appearance
                return unique.sort((a, b) => freqMap.get(b) - freqMap.get(a)); // Sort by frequency (descending)
            }
            const sorted = sortByFrequency(localSettings.techHistory)

            let text = '0x <strong>frequency</strong> for:<br>'
            for (let j = 0, lenn = this.num; j < lenn; j++) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].name === sorted[j] && tech.tech[i].name !== "archetype" && tech.tech[i].name !== "aberration") {
                        if (tech.tech[i].count > 0) { //don't add tech you already have
                            lenn++
                        } else {
                            tech.tech[i].frequency = 0
                            // simulation.inGameConsole(`<span class='color-var'>tech</span>["<strong>${tech.tech[i].name}</strong>"].frequency = <strong>${tech.tech[i].frequency}</strong>`);
                            // simulation.inGameConsole(`<span class='color-var'>${tech.tech[i].name}</span> frequency = <strong>${tech.tech[i].frequency}</strong>`);
                            text += `<span class='color-var'>${tech.tech[i].name}</span><br>`
                        }
                    }
                }
            }
            simulation.inGameConsole(text);

            //remove archetype from future choices, because it would be useless
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].name === "archetype") tech.tech[i].frequency = 0
            }

            //spawn 2 tech
            for (let i = 0; i < 2; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "tech");
        },
        remove() { }
    },
    {
        name: "technical debt",
        descriptionFunction() {
            return `increase <strong class='color-d' data-help='damage'>damage</strong> by <strong>4x</strong>, but reduce <strong class='color-d' data-help='damage'>damage</strong><br>by <strong>0.15x</strong> for each ${powerUps.orb.tech()} you have<em style ="float: right;">(${(tech.totalCount > 20 ? (Math.pow(0.85, tech.totalCount - 20)) : (4 - 0.15 * tech.totalCount)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isTechDebt = true;
        },
        remove() {
            tech.isTechDebt = false;
        }
    },
    {
        name: "meta-analysis",
        description: `if you <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> <strong class='color-junk' data-help='junk'>JUNK</strong><br>you get a random <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ce</span></strong> and ${powerUps.orb.research(2)} instead`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.junkChance > 0.1
        },
        requires: "some JUNK tech",
        effect() {
            tech.isMetaAnalysis = true
        },
        remove() {
            tech.isMetaAnalysis = false
        }
    },
    {
        name: "dark patterns",
        description: "<strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>+15%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>",
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.junkChance < 1
        },
        requires: "",
        damage: 1.3,
        effect() {
            m.damageDone *= this.damage
            this.refundAmount += tech.addJunkTechToPool(0.15)
        },
        refundAmount: 0,
        remove() {
            if (this.count && m.alive) {
                m.damageDone /= this.damage ** this.count
                if (this.refundAmount > 0) tech.removeJunkTechFromPool(this.refundAmount)
            }
            this.refundAmount = 0
        }
    },
    {
        name: "junk DNA",
        descriptionFunction() {
            return `increase <strong class='color-d' data-help='damage'>damage</strong> by twice your<br><strong class='color-junk' data-help='junk'>JUNK</strong> chance <em style ="float: right;">(${(1 + 2 * (tech.junkChance + level.junkAdded)).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.junkChance > 0
        },
        requires: "JUNK in tech pool",
        effect() {
            tech.isJunkDNA = true
        },
        remove() {
            tech.isJunkDNA = false
        }
    },
    {
        name: "mass production",
        descriptionFunction() {
            return `<strong>+3%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong><br>${powerUps.orb.tech()} gain <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> to spawn ${powerUps.orb.coupling(1)} ${powerUps.orb.ammo(1)} ${powerUps.orb.heal(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.qubit(1)} ${powerUps.orb.research(1)}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() { return true },
        requires: "",
        effect() {
            tech.isMassProduction = true
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.03);
        },
        remove() {
            tech.isMassProduction = false
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "research",
        descriptionFunction() {
            return `spawn ${this.value > 36 ? this.value + powerUps.orb.research(1) : powerUps.orb.research(this.value)} <br>next time increase amount spawned by +4${powerUps.orb.research(1)}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isMassProduction: true,
        allowed() { return true },
        requires: "",
        value: 8,
        defaultValue: 8,
        effect() {
            powerUps.spawnDelay("research", this.value);
            this.value += 4
        },
        remove() { }
    },
    {
        name: "ammo",
        descriptionFunction() {
            return `spawn ${this.value > 33 ? this.value + powerUps.orb.ammo(1) : powerUps.orb.ammo(this.value)}<br>next time increase amount spawned by +7${powerUps.orb.ammo(1)}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isMassProduction: true,
        allowed() { return true },
        requires: "",
        value: 10,
        defaultValue: 10,
        effect() {
            powerUps.spawnDelay("ammo", this.value);
            this.value += 7
        },
        remove() { }
    },
    {
        name: "heals",
        descriptionFunction() {
            return `spawn ${this.value > 30 ? this.value + powerUps.orb.heal(1) : powerUps.orb.heal(this.value)}<br>next time increase amount spawned by +7${powerUps.orb.heal(1)}`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isHealTech: true,
        isInstant: true,
        isMassProduction: true,
        allowed() { return true },
        requires: "",
        value: 10,
        defaultValue: 10,
        effect() {
            powerUps.spawnDelay("heal", this.value);
            this.value += 7
        },
        remove() { }
    },
    {
        name: "field coupling",
        descriptionFunction() {
            return `spawn ${powerUps.orb.field(1)} ${powerUps.orb.coupling(9)}<br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMassProduction: true,
        isInstant: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            powerUps.spawnDelay("coupling", 9)
            powerUps.spawn(m.pos.x, m.pos.y, "field");
        },
        remove() {
            // if (this.count) m.couplingChange(-this.count * 10)
        }
    },
    {
        name: "energy",
        descriptionFunction() {
            return `spawn ${powerUps.orb.Casimir(6)}<br><em>${powerUps.Casimir.descriptionFunction()}</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isMassProduction: true,
        allowed: () => true,
        requires: "",
        effect() {
            powerUps.spawnDelay("Casimir", 6)
        },
        remove() { }
    },
    {
        name: "quantum state",
        descriptionFunction() {
            return `spawn ${powerUps.orb.qubit(6)}<br><em>${powerUps.qubit.descriptionFunction()}</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isMassProduction: true,
        allowed: () => true,
        requires: "",
        effect() {
            powerUps.spawnDelay("qubit", 6)
        },
        remove() { }
    },
    {
        name: "quintessence",
        descriptionFunction() {
            let converted
            if (this.count) {
                converted = this.researchUsed * this.couplingToResearch
                let orbText
                if (converted > 15) {
                    orbText = `${converted} ${powerUps.orb.coupling()}`
                } else {
                    orbText = powerUps.orb.coupling(converted)
                }
                return `convert ${this.researchUsed} ${powerUps.orb.research(1)} into <strong>${orbText}</strong><br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>`
            } else {
                let converted = powerUps.research.count * this.couplingToResearch
                let orbText
                if (converted > 15) {
                    orbText = `${converted} ${powerUps.orb.coupling()}`
                } else {
                    orbText = powerUps.orb.coupling(converted)
                }
                return `convert ${powerUps.research.count} ${powerUps.orb.research(1)} into <strong>${orbText}</strong><br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>`
            }
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() {
            return powerUps.research.count > 3
        },
        requires: "",
        researchUsed: 0,
        couplingToResearch: 3,
        effect() {
            simulation.queueAction({ type: "quintessence" })
        },
        remove() {
            if (this.count) {
                m.couplingChange(-this.researchUsed * this.couplingToResearch)
                powerUps.research.changeRerolls(this.researchUsed)
                this.researchUsed = 0
            }
        }
    },
    {
        name: "virtual particles",
        descriptionFunction() {
            const scale = powerUps.dropScale()
            return `<strong>${15 * scale}%</strong> chance after mobs <strong>die</strong> to spawn ${powerUps.orb.coupling(1)}${this.count ? `<em style ="float: right;">(${Math.round(100 * tech.coupling * scale)}%)</em>` : ""}<br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>`

        },
        maxCount: 6,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.coupling += 0.15 //each stack adds 15% chance
        },
        remove() {
            tech.coupling = 0
        }
    },
    {
        name: "Casimir effect",
        descriptionFunction() {
            const scale = powerUps.dropScale()
            return `<strong>${10 * scale}%</strong> chance after mobs <strong>die</strong> to spawn ${powerUps.orb.Casimir(1)}${this.count ? `<em style ="float: right;">(${Math.round(100 * tech.Casimir * scale)}%)</em>` : ""}<br><em>${powerUps.Casimir.descriptionFunction()}</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.Casimir += 0.1 //about 20-30 mobs per level so at 17% that's about 4*5 max energy per level
        },
        remove() {
            tech.Casimir = 0
        }
    },
    {
        name: "van der Waals force",
        descriptionFunction() {
            return `${powerUps.orb.Casimir(1)} will also give <strong>10</strong> max <strong class='color-h' data-help='health'>health</strong><br><em>${powerUps.Casimir.descriptionFunction()}</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isHealTech: true,
        allowed: () => tech.Casimir,
        requires: "Casimir effect",
        effect() {
            tech.isCasimirHealth = true //about 20-30 mobs per level so at 17% that's about 4*5 max energy per level
        },
        remove() {
            tech.isCasimirHealth = false
        }
    },
    {
        name: "qubit",
        descriptionFunction() {
            const scale = powerUps.dropScale()
            return `<strong>${10 * scale}%</strong> chance after mobs <strong>die</strong> to spawn ${powerUps.orb.qubit(1)}${this.count ? `<em style ="float: right;">(${Math.round(100 * tech.qubit * scale)}%)</em>` : ""}<br><em>${powerUps.qubit.descriptionFunction()}</em>`
        },
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.qubit += 0.1
        },
        remove() {
            tech.qubit = 0
        }
    },
    {
        name: "interference",
        descriptionFunction() {
            return `${powerUps.orb.qubit(1)} also give <strong>1.03x</strong> <strong class='color-d' data-help='damage'>damage</strong>`; //<br><em>${powerUps.qubit.descriptionFunction()}</em>
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed: () => tech.qubit > 0,
        requires: "qubit",
        effect() {
            tech.isQubitDamage = true;
        },
        remove() {
            tech.isQubitDamage = false;
        }
    },
    {
        name: "vacuum energy",
        descriptionFunction() {
            return `after using ${powerUps.orb.coupling(1)} ${powerUps.orb.ammo(1)} ${powerUps.orb.boost(1)} ${powerUps.orb.heal(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.research(1)} ${powerUps.orb.qubit(1)}<br>
            set <strong class='energy' data-help='energy'>energy</strong> to <strong>${(600 * m.maxEnergy).toFixed(0)}</strong>, or <strong>25%</strong> of the time set it to <strong>0</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed: () => tech.Casimir > 0 || tech.qubit > 0,
        requires: "Casimir effect or qubit",
        effect() {
            tech.isCasimirRandom = true //about 20-30 mobs per level so at 17% that's about 4*5 max energy per level
        },
        remove() {
            tech.isCasimirRandom = false
        }
    },
    {
        name: "Lie group",
        descriptionFunction() {
            let mergedText = ""
            if (tech.mergedList.length) {
                const resultsArray = tech.mergedList.map(item => powerUps.orb[item](1));
                const resultString = resultsArray.join(" ");
                mergedText = `<em style ="float: right;">(merged: ${resultString})</em>`
            }
            return `randomly <strong>merge</strong> one of [${powerUps.orb.coupling(1)} ${powerUps.orb.boost(1)} ${powerUps.orb.research(1)} ${powerUps.orb.ammo(1)} ${powerUps.orb.qubit(1)}] into ${powerUps.orb.Casimir(1)}<br>${powerUps.orb.Casimir(1)} gain their effect ${mergedText}`
        },
        maxCount: 5,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed: () => tech.Casimir,// && !tech.isEnergyHealth,
        requires: "Casimir effect",//, not mass-energy",
        list: ["coupling", "boost", "research", "ammo", "qubit"],
        effect() {
            const pick1 = this.list[Math.floor(this.list.length * Math.random())]
            this.list = this.list.filter(item => item !== pick1)
            tech.mergedList.push(pick1)
            simulation.inGameConsole(`<strong>${pick1}</strong> merged into <strong class='energy'>Casimir</strong> <em>//from Lie group</em>`);
            // console.log(tech.mergedList, this.list, pick1)
        },
        remove() {
            tech.mergedList = []
            this.list = ["coupling", "boost", "research", "ammo", "qubit"]
        }
    },
    {
        name: "crystallography",
        descriptionFunction() {
            return `if there are no <strong>power ups</strong> on the level mobs have a<br><strong>${powerUps.crystallographyScale}x</strong> chance to spawn ${powerUps.orb.coupling(1)} ${powerUps.orb.ammo(1)} ${powerUps.orb.boost(1)} ${powerUps.orb.heal(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.qubit(1)}<em style ="float: right;">(${powerUp.length === 0 ? powerUps.crystallographyScale : 1}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed: () => tech.qubit > 0 || tech.Casimir > 0 || tech.coupling > 0 || tech.isBoostPowerUps || tech.healSpawn > 0 || tech.isBlockPowerUps,
        requires: "qubit, Casimir effect, virtual particles, exciton, enthalpy, or buckling",
        effect() {
            tech.isCrystallography = true
        },
        remove() {
            tech.isCrystallography = false
        }
    },
    {
        name: "fine-structure constant",
        descriptionFunction() {
            return `after a <strong>boss</strong> <strong>dies</strong> spawn ${powerUps.orb.coupling(9)}<br><strong>lose</strong> ${powerUps.orb.coupling(3)} after mob <strong>collisions</strong>`//<br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isMobDeathTech: true,
        // isInstant: true,
        allowed: () => true,
        requires: "",
        value: 60,
        effect() {
            tech.isCouplingNoHit = true
            // powerUps.spawnDelay("coupling", this.value)
        },
        remove() {
            // if (this.count) m.couplingChange(-this.value)
            tech.isCouplingNoHit = false
        }
    },
    {
        name: "options exchange",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Option_(finance)' class="link">options exchange</a>`,
        description: `clicking <strong class='color-cancel'>cancel</strong> for ${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()}<br>
        <strong>randomizes</strong> and <strong>3x</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> <em style ="float: right;">once a level</em>`,
        // will <strong>randomize</strong> with <strong>3x</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>, once a level`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isSuperDeterminism //&& (tech.isCancelRerolls || tech.isCancelDuplication || tech.isCancelCouple)
        },
        requires: "not superdeterminism", //residual dipolar coupling, commodities exchange, futures exchange,
        effect() {
            tech.isCancelTech = true
            tech.cancelTechCount = 0
        },
        remove() {
            tech.isCancelTech = false
            tech.cancelTechCount = 0
        }
    },
    {
        name: "residual dipolar coupling",
        descriptionFunction() {
            return `clicking <strong class='color-cancel'>cancel</strong> spawns ${powerUps.orb.coupling(12)}<br><em>${m.couplingDescription(1)} per ${powerUps.orb.coupling(1)}</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return !tech.isSuperDeterminism && (tech.isCancelTech || tech.coupling > 0)
        },
        requires: "options exchange, virtual particles, not superdeterminism",
        effect() {
            tech.isCancelCouple = true
        },
        remove() {
            tech.isCancelCouple = false
        }
    },
    {
        name: "commodities exchange",
        descriptionFunction() {
            return `clicking <strong class='color-cancel'>cancel</strong> for ${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()}<br>randomly spawns <strong>12-21</strong> of [${powerUps.orb.heal()} ${powerUps.orb.research(1)} ${powerUps.orb.ammo()}]`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return !tech.isSuperDeterminism && tech.isCancelTech
        },
        requires: "options exchange, not superdeterminism",
        effect() {
            tech.isCancelRerolls = true
        },
        remove() {
            tech.isCancelRerolls = false
        }
    },
    {
        name: "futures exchange",
        description: `clicking <strong class='color-cancel'>cancel</strong> for ${powerUps.orb.field()} ${powerUps.orb.tech()} ${powerUps.orb.gun()}<br>gives <strong>+8%</strong> power up <strong class='color-dup' data-help='duplicate'>duplication</strong> chance`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.duplicationChance() < 1 && !tech.isSuperDeterminism && tech.isCancelTech
        },
        requires: "options exchange, below 100% duplication chance, not superdeterminism",
        effect() {
            tech.isCancelDuplication = true //search for tech.duplication  to balance
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        },
        remove() {
            tech.isCancelDuplication = false
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "prion",
        description: "<strong>+10%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong><br><strong>+10%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>",
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.duplicationChance() < 1 && tech.junkChance < 1
        },
        requires: "below 100% duplication chance",
        effect() {
            tech.duplicateChance += 0.1
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.1);
            this.refundAmount += tech.addJunkTechToPool(0.10)
        },
        refundAmount: 0,
        remove() {
            tech.duplicateChance = 0
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "metastability",
        description: "<strong>+14%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong><br><strong class='color-dup' data-help='duplicate'>duplicates</strong> <strong class='explode' data-help='explode'>explode</strong> with a <strong>4</strong> second <strong>half-life</strong>",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.duplicationChance() < 1
        },
        requires: "below 100% duplication chance",
        effect() {
            tech.isPowerUpsVanish = true
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.14);
        },
        remove() {
            tech.isPowerUpsVanish = false
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance        }
        }
    },
    {
        name: "correlated damage",
        descriptionFunction() {
            return `<strong class='color-dup' data-help='duplicate'>duplication</strong> increases <strong class='color-d' data-help='damage'>damage</strong><br><em style ="float: right;">(${(1 + Math.min(1, tech.duplicationChance())).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.duplicationChance() > 0.1
        },
        requires: "duplication chance > 10%",
        effect() {
            tech.isDupDamage = true;
        },
        remove() {
            tech.isDupDamage = false;
        }
    },
    {
        name: "parthenogenesis",
        description: "<strong>+8%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong><br><strong class='color-dup' data-help='duplicate'>duplication</strong> also <strong class='color-dup' data-help='duplicate'>duplicates</strong> mobs",
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.duplicationChance() > 0
        },
        requires: "some duplication chance",
        effect() {
            tech.isDuplicateMobs = true;
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.08);
        },
        remove() {
            tech.isDuplicateMobs = false;
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "filament",
        descriptionFunction() {
            // return `<span style = 'font-size:93%;'><strong>+1</strong> segment from <strong>power ups</strong>, hitting mobs removes them<br><strong>+1%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> <strong>power ups</strong> per segment</span>`
            // return `<strong>power ups</strong> give <strong>+1</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong> / <strong class="color-wire" data-help="wire">wire</strong> length<br>mobs <strong>cut</strong> <strong class="color-wire" data-help="wire">wire</strong> / <strong class='color-dup' data-help='duplicate'>duplication</strong>`
            return `getting <strong>power ups</strong> grows <strong class="color-wire" data-help="wire">filament</strong> by <strong>+1</strong>, mobs <strong>cut</strong> it<br><strong>+1%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong> per segment <em>(${tech.wire ? Math.min(100, tech.wire.segments.length).toFixed(0) : 10}%)</em><span style="float:right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !localSettings.isHideHUD && (powerUps.research.count > 1 || build.isExperimentSelection)
        },
        requires: "2 research, not performance mode",
        effect() {
            // class Scarf {
            //     constructor(length = 10, spacing = 20) {
            //         this.segments = [];
            //         this.spacing = spacing; // Distance between segments
            //         this.friction = 0.3;   // 0 to 1 (lower is "thicker" air)
            //         this.gravity = 6;     // Downward pull
            //         this.stiffness = 0.6;   // How fast it snaps back

            //         // Initialize segments at (0,0)
            //         for (let i = 0; i < length; i++) {
            //             this.segments.push({ x: 0, y: 0, vx: 0, vy: 0 });
            //         }
            //     }

            //     update(anchorX, anchorY) {
            //         // 1. PIN the head: The first segment IS the player's position
            //         this.segments[0].x = anchorX;
            //         this.segments[0].y = anchorY;

            //         // 2. Update the rest: Start the loop at index 1
            //         for (let i = 1; i < this.segments.length; i++) {
            //             let seg = this.segments[i];
            //             let prev = this.segments[i - 1];

            //             // Add this inside the loop if the scarf feels too stretchy:
            //             let dx = seg.x - prev.x;
            //             let dy = seg.y - prev.y;
            //             let distance = Math.sqrt(dx * dx + dy * dy);
            //             if (distance > this.spacing) {
            //                 let angle = Math.atan2(dy, dx);
            //                 seg.x = prev.x + Math.cos(angle) * this.spacing;
            //                 seg.y = prev.y + Math.sin(angle) * this.spacing;
            //             }

            //             // Physics: Each segment follows the one before it
            //             seg.vx += (prev.x - seg.x) * this.stiffness;
            //             seg.vy += (prev.y - seg.y) * this.stiffness;

            //             seg.vy += this.gravity;
            //             seg.vx *= this.friction;
            //             seg.vy *= this.friction;

            //             seg.x += seg.vx;
            //             seg.y += seg.vy;
            //         }
            //     }

            //     draw(ctx) {
            //         ctx.beginPath();
            //         ctx.lineWidth = 5;
            //         ctx.lineJoin = "round";
            //         ctx.lineCap = "round";
            //         ctx.strokeStyle = "#ff0095";

            //         // Start exactly at the player's head (the first segment)
            //         ctx.moveTo(this.segments[0].x, this.segments[0].y);

            //         for (let i = 1; i < this.segments.length - 1; i++) {
            //             // Calculate control points for a smooth curve
            //             const xc = (this.segments[i].x + this.segments[i + 1].x) / 2;
            //             const yc = (this.segments[i].y + this.segments[i + 1].y) / 2;
            //             ctx.quadraticCurveTo(this.segments[i].x, this.segments[i].y, xc, yc);
            //         }

            //         // Draw the final segment
            //         const last = this.segments[this.segments.length - 1];
            //         ctx.lineTo(last.x, last.y);

            //         ctx.stroke();
            //     }
            // }
            class Wire {
                constructor(length = 10, spacing = 30, startX = 0, startY = 0) {
                    this.totalPowerUpsUsed = powerUps.totalUsed //used to track if the player has picked up a power up
                    this.segments = [];
                    this.spacing = spacing;
                    this.bendFactor = 2
                    this.friction = 0.5;
                    this.color = "#000"
                    this.lineWidth = 6
                    this.gravity = 0.6;
                    this.setPhysics()

                    for (let i = 0; i < length; i++) {
                        // Initialize everything at the start position to prevent the "velocity explosion"
                        this.segments.push({ x: startX, y: startY, oldX: startX, oldY: startY });
                    }
                }
                setPhysics() {
                    // this.spacing = 30
                    this.friction = 0.5;
                    this.color = "#000"
                    this.lineWidth = 6
                    this.gravity = 0.6;
                    this.bendFactor = 2 //adds a wiggle to the wire


                    if (tech.isLaserWire) {
                        this.gravity = 0
                        // this.color = "rgba(255,0,0,1)"
                        this.color = "rgb(255,255,255)"
                        this.lineWidth = 3
                    }
                    if (tech.isMycelium) {
                        this.gravity = -0.1
                        this.color = "rgb(236, 230, 202)"
                        this.lineWidth = 10
                    }
                    if (tech.isChitin) {
                        this.friction = 0.66 //makes it move aggressively
                        this.bendFactor = 1.88 //adds a wiggle to the wire
                    }
                    // if (tech.isCutTimeStop) { }
                }
                grow() {
                    // let last2 = this.segments[this.segments.length - 2];
                    // const unit = Vector.normalise(Vector.sub(last, last2))
                    // const space = Vector.rotate(Vector.mult(unit, 0.5 * this.spacing), 0 + 1 * Math.random())
                    let last = this.segments[this.segments.length - 1];
                    this.segments.push({ x: last.x, y: last.y, oldX: last.x, oldY: last.y });
                    if (tech.isMycelium && Matter.Query.point(map, this.segments[this.segments.length - 1]).length === 0) b.spore(this.segments[this.segments.length - 1])




                    const len = this.segments.length;

                    // We need at least 4 points to have two full "midpoint-to-midpoint" segments
                    if (len >= 4) {
                        const p1 = this.segments[len - 4];
                        const p2 = this.segments[len - 3];
                        const p3 = this.segments[len - 2];
                        const p4 = this.segments[len - 1];

                        // Calculate midpoints
                        const m1 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
                        const m2 = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };
                        const m3 = { x: (p3.x + p4.x) / 2, y: (p3.y + p4.y) / 2 };

                        this.lastTwoSegments = new Path2D();

                        // Move to the start of the first segment
                        this.lastTwoSegments.moveTo(m1.x, m1.y);

                        // Segment 1
                        this.lastTwoSegments.quadraticCurveTo(p2.x, p2.y, m2.x, m2.y);

                        // Segment 2
                        this.lastTwoSegments.quadraticCurveTo(p3.x, p3.y, m3.x, m3.y);
                    }

                    const unit = Vector.mult(Vector.sub(tech.wire.segments[this.segments.length - 1], tech.wire.segments[this.segments.length - 2]), 0.5)
                    const mid = Vector.add(unit, tech.wire.segments[this.segments.length - 2])
                    simulation.ephemera.push({
                        // path2D: this.lastTwoSegments,
                        cycle: 10,
                        where: mid,//tech.wire.segments[this.segments.length - 1],
                        do() {
                            this.cycle--
                            if (this.cycle < 1) {
                                simulation.removeEphemera(this);
                            } else {
                                ctx.fillStyle = `rgba(0,255,255,${this.cycle / 10})`
                                ctx.beginPath()
                                ctx.arc(this.where.x, this.where.y, 10, 0, 2 * Math.PI);
                                ctx.fill()
                            }
                        },
                    });


                }
                update(anchorX, anchorY) {
                    if (powerUps.totalUsed > this.totalPowerUpsUsed) {
                        this.totalPowerUpsUsed++
                        if (this.segments.length < 200) { //cap max length at 200 for performance
                            this.grow()
                            if (tech.isCutTimeStop) this.grow()
                        }
                    }
                    if (tech.isMycelium && this.segments.length < 10 && simulation.cycle % 60 === 0 && !m.isTimeDilated && m.fieldCDcycle < m.cycle) this.grow() //
                    for (let i = 0; i < this.segments.length; i++) {
                        let p = this.segments[i];

                        if (i === 0) {
                            p.x = anchorX;
                            p.y = anchorY;
                        } else {

                            let vx = (p.x - p.oldX) * this.friction;
                            let vy = (p.y - p.oldY) * this.friction;
                            p.oldX = p.x;
                            p.oldY = p.y;

                            p.x += vx;
                            p.y += vy + this.gravity;
                        }
                    }

                    // Constraints logic, keeps length constant
                    for (let i = 1; i < this.segments.length; i++) {
                        let p = this.segments[i];
                        let prev = this.segments[i - 1];

                        let dx = p.x - prev.x;
                        let dy = p.y - prev.y;
                        let distance = Math.sqrt(dx * dx + dy * dy) + 0.01;
                        let difference = (this.spacing - distance) / distance;

                        // We only move the "child" segment, not the "parent"
                        // This keeps the chain moving downward from the head
                        p.x += dx * difference;
                        p.y += dy * difference;


                        // Centripetal Pull: Each segment tries to stay slightly closer to the anchor
                        // const pullStrength = 40 * (i / this.segments.length / this.segments.length / this.segments.length);
                        // p.x += (anchorX - p.x) * pullStrength
                        // p.y += (anchorY - p.y) * pullStrength

                        // if (tech.isCutTimeStop) {
                        //     let p = this.segments[this.segments.length - 1];
                        //     const pullStrength = 0.05 * this.segments.length;
                        //     p.x += (anchorX - p.x) * pullStrength
                        //     p.y += (anchorY - p.y) * pullStrength
                        // }
                    }

                    //prevent sharp bends
                    // if (!tech.isCutTimeStop) {
                    const rigidity = 0.5; // 0 (loose) to 1 (stiff rod), at 2 it looks cool, like electric, also - numbers are fun
                    const bendDist = this.spacing * this.bendFactor;
                    for (let i = 2; i < this.segments.length; i++) {
                        let p = this.segments[i];
                        let pPrev2 = this.segments[i - 2];

                        let dx = p.x - pPrev2.x;
                        let dy = p.y - pPrev2.y;
                        let distance = Math.sqrt(dx * dx + dy * dy) || 1;

                        //how far it is from being a straight line
                        let difference = (bendDist - distance) / distance;
                        p.x += dx * difference * rigidity;
                        p.y += dy * difference * rigidity;
                    }
                    // }

                    this.draw()

                    //fiber optic
                    if (tech.isLaserWire && this.segments.length > 4) {
                        const ultimate = this.segments[this.segments.length - 1]
                        const penultimate = this.segments[this.segments.length - 2]
                        const unit = Vector.normalise(Vector.sub(ultimate, penultimate))
                        const exit = {
                            x: ultimate.x - 10 * unit.x,
                            y: ultimate.y - 10 * unit.y
                        }
                        //if exit in inside map or blocks dont' fire
                        if (!Matter.Query.rayAny([...map, ...body], exit, ultimate)) {
                            b.laser(exit, {
                                x: ultimate.x + 5000 * unit.x,
                                y: ultimate.y + 5000 * unit.y
                            }, tech.laserDamage, tech.laserReflections, false, 1, "#f00", false);

                            // laser(where, whereEnd, damage = tech.laserDamage, reflections = tech.laserReflections, isThickBeam = false, push = 1, laserColor = tech.laserColor) {
                        }
                    }

                    // check for collisions with mobs
                    if (!m.isTimeDilated && !(tech.isIntangible && m.isCloak)) {
                        for (let i = 1; i < this.segments.length - 1; i++) {
                            let hit = Matter.Query.ray(mob, this.segments[i], this.segments[i + 1])
                            if (hit.length && (!hit[0].body.isUnblockable || hit[0].body.shield) && hit[0].body.collisionFilter.mask > 0) {
                                if (tech.isChitin) { //tail segments past the collisions point are made into worms
                                    hit = hit[0].body
                                    for (let j = Math.max(1, i); j < this.segments.length - 1; j++) {
                                        b.worm({ x: this.segments[j].x, y: this.segments[j].y })
                                    }
                                }
                                if (tech.isCutTimeStop) { //pause time
                                    m.isTimeDilated = true
                                    const cutIndex = Math.min(Math.max(2, i), this.segments.length - 1)
                                    const long = this.segments.length - cutIndex
                                    simulation.ephemera.push({
                                        wireArray: tech.wire.segments.slice(cutIndex), //this should be the part of the wire that is recently cut
                                        cycle: 10 + 2 * Math.min(100, long),
                                        do() {
                                            if (m.immuneCycle > m.cycle) {
                                                m.immuneCycle++
                                            } else {
                                                m.immuneCycle = m.cycle + 10;
                                            }
                                            m.isTimeDilated = true;

                                            // Draw the background time-stop effect
                                            ctx.globalCompositeOperation = "saturation";
                                            ctx.fillStyle = "#ccc";
                                            ctx.fillRect(-50000, -50000, 100000, 100000);
                                            ctx.globalCompositeOperation = "source-over";

                                            function sleep(who) {
                                                for (let i = 0, len = who.length; i < len; ++i) {
                                                    if (!who[i].isSleeping) {
                                                        who[i].storeVelocity = who[i].velocity;
                                                        who[i].storeAngularVelocity = who[i].angularVelocity;
                                                    }
                                                    Matter.Sleeping.set(who[i], true);
                                                }
                                            }
                                            sleep(mob);
                                            sleep(body);
                                            sleep(bullet);
                                            simulation.cycle--;


                                            //draw the wire timer
                                            ctx.beginPath()
                                            ctx.strokeStyle = "#ff0";
                                            ctx.lineWidth = 6;
                                            ctx.lineCap = "round";
                                            ctx.lineJoin = "round";
                                            ctx.moveTo(this.wireArray[0].x, this.wireArray[0].y);
                                            for (let i = 1; i < this.wireArray.length - 1; i++) {
                                                const xc = (this.wireArray[i].x + this.wireArray[i + 1].x) / 2;
                                                const yc = (this.wireArray[i].y + this.wireArray[i + 1].y) / 2;
                                                ctx.quadraticCurveTo(this.wireArray[i].x, this.wireArray[i].y, xc, yc);
                                            }
                                            ctx.lineTo(this.wireArray[this.wireArray.length - 1].x, this.wireArray[this.wireArray.length - 1].y);
                                            ctx.stroke();

                                            //shorten the length of the array
                                            this.cycle--
                                            if (this.cycle < 1 && (this.cycle % 2 === 0)) {
                                                this.wireArray.pop()
                                                if (this.wireArray.length <= 0) {
                                                    simulation.removeEphemera(this);
                                                    m.wakeCheck();
                                                }
                                            }
                                        },
                                    });
                                } else if (!tech.isChitin && tech.wire.segments.length > 3) { //fade out lost tail segments
                                    simulation.ephemera.push({
                                        wireArray: tech.wire.segments.slice(i), //this should be the part of the wire that is recently cut
                                        cycle: 60,
                                        do() {
                                            //draw the wire timer
                                            ctx.beginPath()
                                            ctx.strokeStyle = `rgba(0,0,0,${this.cycle / 60})`;
                                            ctx.lineWidth = 3;
                                            ctx.lineCap = "round";
                                            ctx.lineJoin = "round";
                                            ctx.moveTo(this.wireArray[0].x, this.wireArray[0].y);
                                            for (let i = 1; i < this.wireArray.length - 1; i++) {
                                                const xc = (this.wireArray[i].x + this.wireArray[i + 1].x) / 2;
                                                const yc = (this.wireArray[i].y + this.wireArray[i + 1].y) / 2;
                                                ctx.quadraticCurveTo(this.wireArray[i].x, this.wireArray[i].y, xc, yc);
                                            }
                                            ctx.lineTo(this.wireArray[this.wireArray.length - 1].x, this.wireArray[this.wireArray.length - 1].y);
                                            ctx.stroke();

                                            //shorten the length of the array
                                            this.cycle--
                                            if (this.cycle < 1) simulation.removeEphemera(this);
                                        },
                                    });


                                }
                                this.segments.length = Math.max(2, i - 1)
                            }
                            // if (hit.length) console.log(hit[0].body)
                        }
                    }
                }

                draw() {
                    ctx.beginPath();
                    ctx.moveTo(this.segments[0].x, this.segments[0].y);
                    for (let i = 1; i < this.segments.length - 1; i++) {
                        const xc = (this.segments[i].x + this.segments[i + 1].x) / 2;
                        const yc = (this.segments[i].y + this.segments[i + 1].y) / 2;
                        ctx.quadraticCurveTo(this.segments[i].x, this.segments[i].y, xc, yc);
                    }
                    ctx.lineWidth = this.lineWidth;
                    ctx.strokeStyle = this.color
                    // ctx.lineCap = tech.isLaserWire ? "butt" : "round"
                    ctx.stroke();
                }
            }
            tech.wire = new Wire()
            powerUps.research.expend(2)
            powerUps.setPowerUpMode();
            simulation.ephemera.push({
                name: "filament",
                saveType: "filament",
                do() {
                    const r = 32 * player.scale
                    const a = m.angle + Math.PI
                    tech.wire.update(m.pos.x + (r * Math.cos(a)), m.pos.y + (r * Math.sin(a)));
                },
            })
        },
        remove() {
            tech.wire = null
            if (this.count) {
                simulation.removeEphemera("filament", true)
                powerUps.research.changeRerolls(2)
            }
        }
    },
    {
        name: "chitin",
        description: `after mobs <strong>die</strong> grow <strong class="color-wire" data-help="wire">filament</strong> by <strong>+2</strong> segments<br>if <strong class="color-wire" data-help="wire">filament</strong> is cut, hatch a <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worm</strong> from lost segments`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isMobDeathTech: true,
        allowed() {
            return tech.wire
        },
        requires: "filament",
        effect() {
            tech.isChitin = true
            if (tech.wire) tech.wire.setPhysics()
        },
        remove() {
            tech.isChitin = false
            if (tech.wire) tech.wire.setPhysics()
        }
    },
    {
        name: "mycelium",
        description: `regrow <strong class="color-wire" data-help="wire">filament</strong> if it has fewer than <strong>10</strong> segments<br>release a <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spore</strong> when <strong class="color-wire" data-help="wire">filament</strong> grows longer`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.wire
        },
        requires: "filament",
        effect() {
            tech.isMycelium = true
            if (tech.wire) tech.wire.setPhysics()
        },
        remove() {
            tech.isMycelium = false
            if (tech.wire) tech.wire.setPhysics()
        }
    },
    {
        name: "fiber optics",
        // description: `if <strong class="color-wire" data-help="wire">filament</strong> is at least <strong>5</strong> segments long<br>it transmits a red <strong class='color-laser' data-help='laser'>laser</strong> beam for <strong>0</strong> <strong class='energy' data-help='energy'>energy</strong>`,
        descriptionFunction() {
            return `<strong class="color-wire" data-help="wire">filament</strong> emits a <strong class='color-laser' data-help='laser'>laser</strong> for <strong>0</strong> <strong class='energy' data-help='energy'>energy</strong><br><strong>1.01x</strong> <strong class='color-d' data-help='damage'>damage</strong> per <strong class="color-wire" data-help="wire">filament</strong> segment<em style ='float: right;'>(${tech.wire ? (1 + 0.01 * tech.wire.segments.length).toFixed(2) : 0}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.wire
        },
        requires: "filament",
        effect() {
            tech.isLaserWire = true
            if (tech.wire) tech.wire.setPhysics()
        },
        remove() {
            tech.isLaserWire = false
            if (tech.wire) tech.wire.setPhysics()
        }
    },
    {
        name: "world line",
        description: `if <strong class="color-wire" data-help="wire">filament</strong> is cut <strong style='letter-spacing: 2px;'>stop time</strong> for a moment<br><strong>power ups</strong> grow <strong class="color-wire" data-help="wire">filament</strong> by an additional <strong>+1</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.wire
        },
        requires: "filament",
        effect() {
            tech.isCutTimeStop = true
            if (tech.wire) tech.wire.setPhysics()
        },
        remove() {
            tech.isCutTimeStop = false
            if (tech.wire) tech.wire.setPhysics()
        }
    },
    {
        name: "stimulated emission",
        description: `<strong>+22%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong>,<br><strong>collisions</strong> <span class='color-remove' data-help='eject'>eject</span> a random ${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.duplicationChance() < 1
        },
        requires: "below 100% duplication chance",
        effect() {
            tech.isStimulatedEmission = true
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.22);
        },
        remove() {
            tech.isStimulatedEmission = false
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "strange attractor",
        descriptionFunction() {
            return `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><span class='color-remove' data-help='remove'>removing</span> this increases <strong class='color-dup' data-help='duplicate'>duplication</strong> <strong>11%</strong>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.1,
        effect() {
            m.damageDone *= this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                tech.duplication += 0.11
                powerUps.setPowerUpMode(); //needed after adjusting duplication chance
                if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.11);
                m.damageDone /= this.damage
                this.frequency = 0
            }
        }
    },
    {
        name: "strange loop",
        description: `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><span class='color-remove' data-help='remove'>removing</span> this gives a ${powerUps.orb.tech()} with <span class='color-remove' data-help='remove'>remove</span>`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.1,
        effect() {
            m.damageDone *= this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= this.damage
                this.frequency = 0

                requestAnimationFrame(() => {
                    const options = []
                    const source = tech.defaultOrder || tech.tech
                    for (let i = 0, len = source.length; i < len; i++) if (source[i].isRemoveBenefit && source[i].count === 0) options.push(source[i].name)
                    if (!options.length) return
                    const pickName = typeof seedRng !== "undefined" ? seedRng.pick("removeBenefitTech", options) : options[Math.floor(Math.random() * options.length)]
                    tech.giveTech(pickName)
                });
            }
        }
    },
    {
        name: "null hypothesis",
        description: `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)}</span><br><span class='color-remove' data-help='remove'>removing</span> this spawns ${powerUps.orb.research(16)}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return build.isExperimentSelection || powerUps.research.count > 0
        },
        requires: "",
        damage: 1.1,
        effect() {
            m.damageDone *= this.damage
            powerUps.research.expend(1)
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= this.damage
                requestAnimationFrame(() => { powerUps.spawnDelay("research", 17) });
                this.frequency = 0
                powerUps.research.changeRerolls(1)
            }
        }
    },
    {
        name: "martingale",
        descriptionFunction() {
            return `<span style = 'font-size:95%;'><strong>${(1 + this.damage).toFixed(1)}x</strong> <strong class='color-d' data-help='damage'>damage</strong>. <span class='color-remove' data-help='remove'>removing</span> this has a <strong>50%</strong><br>chance return with <strong>2x</strong> its <strong class='color-d' data-help='damage'>damage</strong> <em style ="float: right;">(${(1 + this.damage).toFixed(1)}x→${(1 + 2 * this.damage).toFixed(1)}x)</em></span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 0.1,
        effect() {
            m.damageDone *= 1 + this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= 1 + this.damage
                if (Math.random() < 0.5) {
                    this.damage *= 2
                    requestAnimationFrame(() => { tech.giveTech("martingale") });
                }
                this.frequency = 0
            } else {
                this.damage = 0.1
            }
        }
    },
    {
        name: "arms trade",
        descriptionFunction() {
            return `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><span class='color-remove' data-help='remove'>removing</span> this spawns ${powerUps.orb.gun()}${powerUps.orb.gun()}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.1,
        effect() {
            m.damageDone *= this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= this.damage
                this.frequency = 0
                requestAnimationFrame(() => {
                    powerUps.spawnDelay("gun", 2)
                });
            }
        }
    },
    {
        name: "externality",
        descriptionFunction() {
            return `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><span class='color-remove' data-help='remove'>removing</span> this spawns <strong>${this.ammo}</strong> ${powerUps.orb.ammo()}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.1,
        ammo: 50,
        effect() {
            m.damageDone *= this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= this.damage
                this.frequency = 0
                requestAnimationFrame(() => { powerUps.spawnDelay("ammo", this.ammo) });
            }
        }
    },
    {
        name: "ectomy",
        descriptionFunction() {
            return `<strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><span class='color-remove' data-help='remove'>removing</span> this spawns <strong>${this.heals}</strong> ${powerUps.orb.heal()}`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        damage: 1.1,
        heals: 25,
        effect() {
            m.damageDone *= this.damage
        },
        isRemoveBenefit: true,
        remove() {
            if (this.count > 0 && m.alive) {
                m.damageDone /= this.damage
                this.frequency = 0
                requestAnimationFrame(() => { powerUps.spawnDelay("heal", this.heals) });
            }
        }
    },
    // {
    //     name: "deprecated",
    //     scale: 0.08,
    //     descriptionFunction() {
    //         return `after <span class='color-remove' data-help='remove'>removing</span> this gain <strong>${1 + this.scale}x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>per ${powerUps.orb.tech()} <span class='color-remove' data-help='remove'>removed</span> this game<em style ="float: right;">(${(1 + this.scale * ((this.frequency === 0 ? 0 : 1) + tech.removeCount)).toFixed(2)}x)</em>`
    //     },
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 1,
    //     frequencyDefault: 1,
    //     isBadRandomOption: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     damage: 1.1,
    //     effect() {
    //     },
    //     isRemoveBenefit: true,
    //     remove() {
    //         if (this.count > 0 && m.alive) {
    //             m.damageDone *= 1 + this.scale * (1 + tech.removeCount)
    //             this.frequency = 0
    //         }
    //     }
    // },
    {
        name: "planned obsolescence",
        descriptionFunction() {
            return `on entering a new <strong>level</strong> <span class='color-remove' data-help='eject'>eject</span> your oldest ${powerUps.orb.tech()}<br>and gain <strong>1.1x</strong> <strong class='color-d' data-help='damage'>damage</strong> each time` //<em style ="float: right;">(${(tech.isEjectOld).toFixed(2)}x)</em>
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBadRandomOption: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isEjectOld = true
        },
        remove() {
            tech.isEjectOld = false
        }
    },
    {
        name: "zeitgeist",
        descriptionFunction() {

            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                menu = `<select name="field-theory" id="field-theory" onchange="tech.inputHTML.zeitgeist(this.value)" style="float: right;"><option value="null">none</option>`
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].count && !tech.tech[i].isInstant) {
                        // console.log(tech.tech[i].name, tech.zeitgeistRemoveName)
                        if (tech.tech[i].name === tech.zeitgeistRemoveName) {
                            menu += `<option value="${tech.tech[i].name}" selected>${tech.tech[i].name}</option>`
                        } else {
                            menu += `<option value="${tech.tech[i].name}">${tech.tech[i].name}</option>`
                        }
                    }
                }
                menu += `</select>`
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> select a ${powerUps.orb.tech()} that will be <span class='color-remove' data-help='eject'>ejected</span> at
            <br>the start of next <strong>level</strong> ${menu}`;
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isSuperDeterminism
        },
        requires: "not superdeterminism",
        effect() {
            tech.zeitgeistRemoveName = null
        },
        remove() {
            tech.zeitgeistRemoveName = null
        }
    },
    {
        name: "paradigm shift",
        descriptionFunction() {
            return `when <span class="color-paused" data-help="pause">PAUSED</span> clicking your ${powerUps.orb.tech()} <span class='color-remove' data-help='eject'>ejects</span> them<br>costs <strong id="paradigm-cost">${(tech.pauseEjectTech).toFixed(1)}</strong> ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} <em style ="float: right;">(2x increased cost per use)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isSuperDeterminism
        },
        requires: "not superdeterminism",
        effect() {
            tech.isPauseEjectTech = true;
        },
        remove() {
            tech.isPauseEjectTech = false;

        }
    },
    {
        name: "Born rule",
        description: `<span class='color-remove' data-help='eject'>eject</span> all your ${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (tech.totalCount > 6)
        },
        requires: "more than 6 tech",
        effect() {
            let count = 0 //count tech
            for (let i = 0, len = tech.tech.length; i < len; i++) { // spawn new tech power ups
                if (!tech.tech[i].isInstant && tech.tech[i].count) {
                    count += tech.tech[i].count
                    tech.removeTech(i)
                    // powerUps.ejectTech(index)
                }
            }
            powerUps.spawnDelay("tech", count);
            // for (let i = 0; i < count; i++) powerUps.spawn(m.pos.x + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "tech"); // spawn new tech power ups
        },
        remove() { }
    },

    {
        name: "Occams razor",
        descriptionFunction() {
            return `randomly <span class='color-remove' data-help='remove'>remove</span> <strong>half</strong> your ${powerUps.orb.tech()}<br>for each removed <strong>${(1 + this.damagePerRemoved).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong> <em style ="float: right;">(${((this.count === 0) ? 1 + this.damagePerRemoved * 0.5 * tech.totalCount : this.damage).toFixed(2)}x)</em>`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (tech.totalCount > 6)
        },
        requires: "more than 6 tech",
        damagePerRemoved: 0.5,
        damage: null,
        effect() {
            let pool = []
            for (let i = 0, len = tech.tech.length; i < len; i++) { // spawn new tech power ups
                if (tech.tech[i].count && !tech.tech[i].isInstant) pool.push(i)
            }
            pool.sort(() => Math.random() - 0.5);
            let removeCount = 0
            for (let i = 0, len = pool.length * 0.5; i < len; i++) removeCount += tech.removeTech(pool[i])
            this.damage = this.damagePerRemoved * removeCount
            m.damageDone *= (1 + this.damage)
            simulation.inGameConsole(`<span class='color-var'>tech</span>.<strong class='color-d' data-help='damage'>damage</strong> *= ${(1 + this.damage).toFixed(2)} <em>//from Occam's razor</em>`);
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= (1 + this.damage)
        }
    },
    {
        name: "exchange symmetry",
        description: `<span class='color-remove' data-help='remove'>remove</span> a random ${powerUps.orb.tech()}<br>spawn ${powerUps.orb.gun()}${powerUps.orb.gun()}${powerUps.orb.gun()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (tech.totalCount > 3) && !tech.isSuperDeterminism
        },
        requires: "at least 4 tech, not superdeterminism",
        effect() {
            const have = [] //find which tech you have
            const source = tech.defaultOrder || tech.tech
            for (let i = 0; i < source.length; i++) {
                if (source[i].count > 0 && !source[i].isInstant) have.push(source[i])
            }
            if (!have.length) return
            const picked = typeof seedRng !== "undefined" ? seedRng.pick("duplicateTech", have) : have[Math.floor(Math.random() * have.length)]
            const choose = tech.tech.indexOf(picked)
            if (choose === -1) return
            for (let i = 0; i < tech.tech[choose].count; i++) {
                powerUps.spawn(m.pos.x, m.pos.y - 20, "gun");
            }
            powerUps.spawn(m.pos.x + 20, m.pos.y - 1, "gun");
            powerUps.spawn(m.pos.x - 20, m.pos.y + 1, "gun");
            tech.removeTech(choose)
        },
        remove() { }
    },
    {
        name: "indistinguishable particles",
        description: `<span class='color-remove' data-help='remove'>remove</span> a random ${powerUps.orb.tech()}<br>spawn ${powerUps.orb.field()}${powerUps.orb.field()}${powerUps.orb.field()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (tech.totalCount > 3) && !tech.isSuperDeterminism
        },
        requires: "at least 4 tech, not superdeterminism",
        effect() {
            const have = [] //find which tech you have
            const source = tech.defaultOrder || tech.tech
            for (let i = 0; i < source.length; i++) {
                if (source[i].count > 0 && !source[i].isInstant) have.push(source[i])
            }
            if (!have.length) return
            const picked = typeof seedRng !== "undefined" ? seedRng.pick("duplicateTech", have) : have[Math.floor(Math.random() * have.length)]
            const choose = tech.tech.indexOf(picked)
            if (choose === -1) return
            for (let i = 0; i < tech.tech[choose].count; i++) {
                powerUps.spawn(m.pos.x, m.pos.y - 20, "field");
            }
            powerUps.spawn(m.pos.x + 20, m.pos.y - 1, "field");
            powerUps.spawn(m.pos.x - 20, m.pos.y + 1, "field");
            tech.removeTech(choose)
        },
        remove() { }
    },
    {
        name: "Monte Carlo method",
        description: `<span class='color-remove' data-help='remove'>remove</span> a random ${powerUps.orb.tech()}<br>spawn ${powerUps.orb.tech()}${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        isBadRandomOption: true,
        allowed() {
            return (tech.totalCount > 3) && tech.duplicationChance() > 0 && !tech.isSuperDeterminism
        },
        requires: "some duplication, at least 4 tech, not superdeterminism",
        effect() {
            const removeTotal = tech.removeTech()
            for (let i = 0; i < removeTotal + 1; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "tech");
        },
        remove() { }
    },
    //**************************************************
    //************************************************** gun
    //************************************************** tech
    //**************************************************
    {
        name: "needle ice",
        description: `after <strong>needles</strong> impact walls<br>they chip off <strong>1-2</strong> freezing <strong class='color-s' data-help='slow'>ice IX</strong> crystals`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.isNeedles || (m.fieldMode === 4 && simulation.molecularMode === 4)) && !tech.isNeedleTunnel
        },
        requires: "needle gun or molecular assembler needles, not nanowires",
        effect() {
            tech.isNeedleIce = true
        },
        remove() {
            tech.isNeedleIce = false
        }
    },
    {
        name: "nanowires",
        description: `<strong>needles</strong> tunnel through <strong class='block' data-help='block'>blocks</strong> and <strong>map</strong><br><strong>1.2x</strong> needle <strong class='color-d' data-help='damage'>damage</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.isNeedles && (tech.haveGunCheck("nail gun") || tech.haveGunCheck("shotgun") || tech.haveGunCheck("mine"))) || (m.fieldMode === 4 && simulation.molecularMode === 4)) && !tech.isNeedleIce
        },
        requires: "needle gun or molecular assembler needles, not needle ice",
        effect() {
            tech.isNeedleTunnel = true
        },
        remove() {
            tech.isNeedleTunnel = false
        }
    },
    {
        name: "delamination",
        description: `after a <strong>needle</strong> hits a mob<br>it splits into <strong>5</strong> needles at <strong>±10°</strong>, <strong>±20°</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.haveGunCheck("nail gun") || tech.haveGunCheck("shotgun") || tech.haveGunCheck("mine")) && tech.isNeedles) || (m.fieldMode === 4 && simulation.molecularMode === 4)
        },
        requires: "needle gun (nail gun, shotgun, or mine) or molecular assembler needles",
        effect() {
            tech.isNeedleSplit = true
        },
        remove() {
            tech.isNeedleSplit = false
        }
    },
    {
        name: "ceramics",
        descriptionFunction() {
            return `<strong>needles</strong> and ${b.guns[9].harpoonName()} pierce <strong>shields</strong><br>directly <strong class='color-d' data-help='damage'>damaging</strong> shielded mobs`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (!tech.isLargeHarpoon && tech.haveGunCheck("harpoon")) || tech.isHookDefense || tech.isNeedles || (m.fieldMode === 4 && simulation.molecularMode === 4)
        },
        requires: "needle gun, molecular assembler needles, harpoon, not Bessemer process",
        effect() {
            tech.isShieldPierce = true
        },
        remove() {
            tech.isShieldPierce = false
        }
    },
    {
        name: "needle gun",
        description: `<strong>nail gun</strong>, <strong>shotgun</strong>, and <strong class='block' data-help='block'>mines</strong><br>fire piercing <strong>needles</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.haveGunCheck("nail gun") && !tech.isNailInstantFireRate && !tech.isNailRecoil && !tech.isRicochet) || (tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isFoamShot && !tech.isLaserShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isWavePacket) || (tech.haveGunCheck("mine") && !tech.isFoamMine && !tech.isSuperMine && !tech.isRicochet)) && !tech.isRivets && !tech.isIceShot
        },
        requires: "nail gun, shotgun, mine, not rivets, rotary cannon, pneumatic, ricochet, nail-shot, foam-shot, worm-shot, flea-shot, ice-shot, photonic crystal, wave packet, elephants toothpaste, blast ball",
        effect() {
            let i, len
            tech.isNeedles = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "nail gun") {
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo / this.ammoScale);
                    if (tech.isIceCrystals) { //ice crystal nucleation restores these ammo values when removed
                        b.guns[i].recordedAmmo = Math.ceil(b.guns[i].recordedAmmo / this.ammoScale);
                        b.guns[i].recordedAmmoPack = b.guns[i].recordedAmmoPack / this.ammoScale;
                    } else {
                        b.guns[i].ammoPack = b.guns[i].ammoPack / this.ammoScale; //keep ammo pack tech scaling
                    }
                    b.guns[i].chooseFireMethod()
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        ammoScale: 3,
        remove() {
            let i, len
            if (this.count > 0) {
                tech.isNeedles = false
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "nail gun") {
                        b.guns[i].ammo = Math.ceil(b.guns[i].ammo * this.ammoScale);
                        if (tech.isIceCrystals) { //ice crystal nucleation restores these ammo values when removed
                            b.guns[i].recordedAmmo = Math.ceil(b.guns[i].recordedAmmo * this.ammoScale);
                            b.guns[i].recordedAmmoPack = b.guns[i].recordedAmmoPack * this.ammoScale;
                        } else {
                            b.guns[i].ammoPack = b.guns[i].ammoPack * this.ammoScale;
                        }
                        b.guns[i].chooseFireMethod()
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
            tech.isNeedles = false
        }
    },
    {
        name: "flechettes",
        cost: 1,
        descriptionFunction() {
            return `firing <strong>needles</strong> <strong class='color-print'>prints</strong><span style="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span><br> hovering <strong>needles</strong> that target nearby mobs`;
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("shotgun") || tech.haveGunCheck("nail gun")) && tech.isNeedles && (build.isExperimentSelection || powerUps.research.count >= this.cost)
        },
        requires: "shotgun, needle gun",
        effect() {
            powerUps.research.expend(this.cost)
            tech.isFlechettes = true
        },
        remove() {
            tech.isFlechettes = false
            if (this.count) powerUps.research.changeRerolls(this.cost)
        }
    },
    {
        name: "stress concentration",
        description: "mobs with <strong>durability</strong> < <strong>50%</strong> <strong>die</strong> if you shoot<br>them in their <strong>center</strong> with <strong>needles</strong> or <strong>rivets</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.isNeedles || tech.isRivets || (m.fieldMode === 4 && simulation.molecularMode === 4)) && !tech.isNailCrit && !tech.isIncendiary
        },
        requires: "needles, molecular assembler needles, rivets, not incendiary, supercritical fission",
        effect() {
            tech.isCritKill = true
        },
        remove() {
            tech.isCritKill = false
        }
    },
    {
        name: "rivet gun",
        description: "<strong>nail gun</strong> and <strong>shotgun</strong> lob a heavy <strong>rivet</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.haveGunCheck("nail gun") && !tech.isNailInstantFireRate && !tech.isRicochet) || (tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isFoamShot && !tech.isLaserShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isWavePacket)) && !tech.isNeedles && !tech.isIceShot
        },
        requires: "nail gun, shotgun, not needles, ice-shot, nail-shot, foam-shot, worm-shot, flea-shot, photonic crystal, wave packet, pneumatic actuator, ricochet",
        effect() {
            let i, len
            tech.isRivets = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "nail gun") {
                    b.guns[i].chooseFireMethod()
                    break
                }
            }
        },
        remove() {
            let i, len
            if (tech.isRivets) {
                tech.isRivets = false
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "nail gun") {
                        b.guns[i].chooseFireMethod()
                        break
                    }
                }
            }
            tech.isRivets = false
        }
    },
    {
        name: "pneumatic actuator",
        description: "<strong>nail gun</strong> takes <strong>no</strong> time to ramp up<br>to its fastest <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("nail gun") && !tech.isRivets && !tech.isNeedles
        },
        requires: "nail gun, not rivets, or needles",
        effect() {
            let i, len
            tech.isNailInstantFireRate = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "nail gun") b.guns[i].chooseFireMethod()
            }
        },
        remove() {
            let i, len
            if (tech.isNailInstantFireRate) {
                tech.isNailInstantFireRate = false
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "nail gun") b.guns[i].chooseFireMethod()
                }
            }
        }
    },
    {
        name: "ice crystal nucleation",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Nucleation' class="link">ice crystal nucleation</a>`,
        description: "<strong>nail gun</strong> uses <strong class='energy' data-help='energy'>energy</strong> instead of <strong class='color-ammo'>ammo</strong><br>to condense <strong class='color-s' data-help='slow'>freezing</strong> <strong>ice</strong> nails, needles, and rivets",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("nail gun") && !tech.isNailAttract
        },
        requires: "nail gun, not electromagnetic induction",
        effect() {
            tech.isIceCrystals = true;
            b.guns[0].recordedAmmoPack = b.guns[0].ammoPack
            b.guns[0].ammoPack = Infinity
            b.guns[0].recordedAmmo = b.guns[0].ammo
            b.guns[0].ammo = Infinity
            simulation.updateGunHUD();
        },
        remove() {
            if (tech.isIceCrystals) {
                tech.isIceCrystals = false;
                b.guns[0].ammoPack = b.guns[0].recordedAmmoPack || b.guns[0].defaultAmmoPack; //keeps needle gun and ammo pack tech scaling
                if (b.guns[0].recordedAmmo) b.guns[0].ammo = b.guns[0].recordedAmmo
                simulation.updateGunHUD();
                if (this.count) requestAnimationFrame(() => { simulation.updateGunHUD(); });
            }
            tech.isIceCrystals = false;
            if (b.guns[0].ammo === Infinity) b.guns[0].ammo = 0
        }
    },
    {
        name: "rotary cannon",
        description: `<strong>nail gun</strong> has increased muzzle <strong class="color-speed" data-help="movement">speed</strong>,<br>max <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>, <strong>accuracy</strong>, and <strong>recoil</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("nail gun") && !tech.isNeedles
        },
        requires: "nail gun, not needle gun",
        effect() {
            let i, len
            tech.isNailRecoil = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "nail gun") b.guns[i].chooseFireMethod()
            }
        },
        remove() {
            let i, len
            if (tech.isNailRecoil) {
                tech.isNailRecoil = false
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "nail gun") b.guns[i].chooseFireMethod()
                }
            }
        }
    },
    {
        name: "gauge",
        description: `<strong>rivets</strong>, <strong>needles</strong>, <strong>super balls</strong>, and <strong>nails</strong><br>have <strong>1.3x</strong> mass and physical <strong class='color-d' data-help='damage'>damage</strong>`,
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 && simulation.molecularMode === 4) || tech.hookNails + tech.isMineDrop + tech.isNailBotUpgrade + tech.fragments + tech.nailsDeathMob + (tech.haveGunCheck("super balls") + (tech.haveGunCheck("mine") && !tech.isFoamMine) + (tech.haveGunCheck("nail gun")) + tech.isNeedles + tech.isNailShot + tech.isRivets) * 2 > 1
        },
        requires: "nails, nail gun, rivets, shotgun, super balls, mine, molecular assembler needles",
        effect() {
            tech.bulletSize = 1 + 0.25 * Math.pow(this.count + 1, 0.5)
        },
        remove() {
            tech.bulletSize = 1;
        }
    },
    {
        name: "supercritical fission",
        description: "if <strong>nails</strong>, <strong>needles</strong>, or <strong>rivets</strong> strike mobs<br>near their <strong>center</strong> they trigger an <strong class='explode' data-help='explode'>explosion</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((m.fieldMode === 4 && simulation.molecularMode === 4) || tech.isNailShot || tech.isNeedles || tech.isNailBotUpgrade || tech.haveGunCheck("nail gun") || tech.isRivets || ((tech.isMineDrop || tech.haveGunCheck("mine")) && !(tech.isFoamMine || tech.isSuperMine))) && !tech.isIncendiary && !tech.isCritKill
        },
        requires: "nail gun, mine, needles, nails, rivets, molecular assembler needles, not incendiary, stress concentration",
        effect() {
            tech.isNailCrit = true
        },
        remove() {
            tech.isNailCrit = false
        }
    },
    {
        name: "electromagnetic induction",
        description: `<strong>nails</strong>, <strong>needles</strong>, and <strong>rivets</strong><br>curve towards nearby mobs`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isIceCrystals && ((m.fieldMode === 4 && simulation.molecularMode === 4) || tech.haveGunCheck("nail gun") || (tech.haveGunCheck("shotgun") && (tech.isNeedles || tech.isNailShot || tech.isRivets)) || tech.isNailBotUpgrade || ((tech.isMineDrop || tech.haveGunCheck("mine")) && !(tech.isFoamMine || tech.isSuperMine || tech.isLaserMine)))
        },
        requires: "nail gun, shotgun (needles, nail-shot, rivets), mine, nail-bot upgrade, or molecular assembler needles, not ice crystal nucleation",
        effect() {
            tech.isNailAttract = true
        },
        remove() {
            tech.isNailAttract = false
        }
    },
    {
        name: "irradiated",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Irradiation' class="link">irradiated nails</a>`,
        description: "<strong class='color-p' data-help='radioactive'>radioactive</strong>: <strong>nails</strong>, <strong>needles</strong>, <strong>rivets</strong>, <strong class='color-s' data-help='slow'>ice IX</strong>, <strong class='block' data-help='block'>blocks</strong><br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> over <strong>3</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 && simulation.molecularMode === 4) || tech.isNailBotUpgrade || tech.haveGunCheck("mine") || (tech.isMineDrop && !(tech.isFoamMine || tech.isSuperMine)) || tech.haveGunCheck("nail gun") || (tech.haveGunCheck("shotgun") && (tech.isNeedles || tech.isNailShot || tech.isRivets)) || tech.isIceShot || (m.fieldMode === 4 && (simulation.molecularMode === 2 || simulation.molecularMode === 4)) || (m.coupling > 10 && m.fieldMode === 2) || tech.blockDamage > 0.075
        },
        requires: "nail gun, nails, rivets, mine, ice IX, blocks, molecular assembler needles",
        effect() {
            tech.isIrradiated = true;
        },
        remove() {
            tech.isIrradiated = false;
        }
    },
    {
        name: "polonium-210",
        description: `<strong class='color-p' data-help='radioactive'>radioactive</strong> <strong class='color-d' data-help='damage'>damage</strong> lasts <strong>138</strong> days<br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.isIrradiated || tech.isWormholeDamage) && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        requires: "irradiated",
        effect() {
            tech.isLongRadiation = true;
            powerUps.research.expend(2)
        },
        remove() {
            tech.isLongRadiation = false;
            if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    // {
    //     name: "6s half-life",
    //     description: "<span style = 'font-size:90%;'><strong>nails</strong>, <strong>needles</strong>, <strong>rivets</strong> have <strong class='color-p' data-help='radioactive'>plutonium-238</strong></span><br><strong class='color-p' data-help='radioactive'>radioactive</strong> <strong class='color-d' data-help='damage'>damage</strong> lasts <strong>+3</strong> seconds",
    //     isGunTech: true,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 2,
    //     frequencyDefault: 2,
    //     allowed() {
    //         return tech.isIrradiated && !tech.isFastRadiation
    //     },
    //     requires: "nail gun, mine, irradiated nails, not 1s half-life",
    //     effect() {
    //         tech.isLongRadiation = true;
    //     },
    //     remove() {
    //         tech.isLongRadiation = false;
    //     }
    // },
    {
        name: "decay chain",
        description: "each <strong>stack</strong> of <strong class='color-p' data-help='radioactive'>radiation</strong><br>increases <strong class='color-p' data-help='radioactive'>radiation</strong> <strong class='color-d' data-help='damage'>damage</strong> on that mob by <strong>7%</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isIrradiated
        },
        requires: "irradiated",
        effect() {
            tech.isRadStackDamage = true;
        },
        remove() {
            tech.isRadStackDamage = false;
        }
    },
    {
        name: "semi-automatic",
        descriptionFunction() {
            const standing = (b.shotgunCooldown(false) / 60).toFixed(2);
            return `<strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>${standing}</strong> seconds when you<br>fire your <strong>shotgun</strong> immediately after cooldown`;
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun")
        },
        requires: "shotgun",
        effect() {
            tech.isShotgunTiming = true;
            tech.shotgunTimingEndCycle = 0;
        },
        remove() {
            tech.isShotgunTiming = false;
            tech.shotgunTimingEndCycle = 0;
        }
    },
    {
        name: "spin-statistics",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Spin%E2%80%93statistics_theorem' class="link">spin-statistics</a>`,
        description: `after firing the <strong>shotgun</strong> you are <strong class="color-invulnerable" data-help="invulnerability">invulnerable</strong><br><strong>shotgun</strong> has <strong>0.6x</strong> bullets per ${powerUps.orb.ammo(1)}`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun")
        },
        requires: "shotgun",
        effect() {
            let i, len
            tech.isShotgunImmune = true;

            //cut current ammo by 1/2
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "shotgun") {
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo * 0.6);
                    b.guns[i].ammoPack *= 0.6
                    break;
                }
            }
            simulation.updateGunHUD();
        },
        remove() {
            let i, len
            tech.isShotgunImmune = false;
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "shotgun") {
                        b.guns[i].ammoPack /= 0.6
                        b.guns[i].ammo = Math.ceil(b.guns[i].ammo / 0.6);
                        simulation.updateGunHUD();
                        break;
                    }
                }
            }
        }
    },
    {
        name: "Newtons 3rd law",
        description: "<strong>1.7x</strong> <strong>shotgun</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span> and <strong>recoil</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun") && !tech.isShotgunReversed
        },
        requires: "shotgun, not Noether violation",
        effect() {
            tech.isShotgunRecoil = true;
        },
        remove() {
            tech.isShotgunRecoil = false;
        }
    },
    {
        name: "Noether violation",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Noether%27s_theorem' class="link">Noether violation</a>`,
        description: "<strong>1.5x</strong> <strong>shotgun</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>shotgun</strong> <strong>recoil</strong> is reversed",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (tech.haveGunCheck("shotgun")) && !tech.isShotgunRecoil
        },
        requires: "shotgun, not Newtons 3rd law",
        effect() {
            tech.isShotgunReversed = true;
        },
        remove() {
            tech.isShotgunReversed = false;
        }
    },
    {
        name: "repeater",
        description: "<strong>shotgun</strong> fires again for no <strong class='color-ammo'>ammo</strong><br>reduced <strong>0.5x</strong> <strong>shotgun</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("shotgun"))
        },
        requires: "shotgun",
        effect() {
            tech.shotgunExtraShots++;
        },
        remove() {
            tech.shotgunExtraShots = 0
        }
    },
    {
        name: "shotgun shell",
        descriptionFunction() {
            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) { //swapping reorders tech.tech, which would change what an open choice gives
                let mode = 9
                if (tech.isNeedles) {
                    mode = 0
                } else if (tech.isRivets) {
                    mode = 1
                } else if (tech.isNailShot) {
                    mode = 2
                } else if (tech.isFoamShot) {
                    mode = 3
                } else if (tech.isLaserShot) {
                    mode = 4
                } else if (tech.isIceShot) {
                    mode = 5
                } else if (tech.isSporeFlea) {
                    mode = 7
                } else if (tech.isSporeWorm) {
                    mode = 8
                } else if (tech.isWavePacket) {
                    mode = 10
                }
                const showWave = mode === 10 || tech.tech.find(t => t.name === "wave packet").canSelect()
                const isSel = (val) => (val === mode ? 'selected' : '');
                menu = `
        <select name="shotgun-mod" id="shotgun-mod" onchange="tech.inputHTML.shotgunShell(this.value)" style="float: right;">
            <option value="none" ${isSel(9)}>none</option>
            <option value="needle gun" ${isSel(0)}>needle gun</option>
            <option value="rivet gun" ${isSel(1)}>rivet gun</option>
            <option value="nail-shot" ${isSel(2)}>nail-shot</option>
            <option value="foam-shot" ${isSel(3)}>foam-shot</option>
            <option value="photonic crystal" ${isSel(4)}>photonic crystal</option>
            <option value="ice-shot" ${isSel(5)}>ice-shot</option>
            ${showWave ? `<option value="wave packet" ${isSel(10)}>wave packet</option>` : ""}
            <option value="siphonaptera" ${isSel(7)}>siphonaptera</option>
            <option value="nematodes" ${isSel(8)}>nematodes</option>
        </select>`;
            }

            return `when <span class="color-paused" data-help="pause">PAUSED</span> you can select<br>your <strong>shotgun</strong> ${powerUps.orb.tech()} type${menu}`;
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInput: true,
        allowed() {
            return tech.haveGunCheck("shotgun")
        },
        requires: "shotgun",
        effect() { },
        remove() { }
    },
    {
        name: "rifling",
        descriptionFunction() {
            let text = `when <span class="color-paused" data-help="pause">PAUSED</span> get a slider that balances <strong>shotgun</strong><br>`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                text += `<input class="tech-slider" type="range" min="0.5" max="1.5" step="0.1" value="${tech.rifling.toFixed(1)}" oninput="tech.inputHTML.rifling(this)" onchange="build.generatePauseLeft()">`
            }
            text += `<em style ="float: left;">(<span class="rifling-label-1">${tech.rifling.toFixed(1)}</span>x bullets)</em>
            <em style ="float: right;">(<span class="rifling-label-2">${tech.riflingSpread.toFixed(2)}</span>x spread)</em>`
            return text
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isInput: true,
        allowed() {
            return tech.haveGunCheck("shotgun")
        },
        requires: "shotgun",
        effect() {
            tech.rifling = 0.5
            tech.riflingSpread = tech.rifling > 1 ? Math.pow(tech.rifling, 1.4) : Math.pow(tech.rifling, 3.5)
        },
        remove() {
            tech.rifling = 1
            tech.riflingSpread = 1
        }
    },
    {
        name: "nail-shot",
        description: "<strong>shotgun</strong> drives a long clip of <strong>nails</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun") && !tech.isRivets && !tech.isIceShot && !tech.isFoamShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isNeedles && !tech.isLaserShot && !tech.isWavePacket
        },
        requires: "shotgun, not rivets, foam-shot, worm-shot, flea-shot, ice-shot, needles, photonic crystal, wave packet",
        effect() {
            tech.isNailShot = true;
        },
        remove() {
            tech.isNailShot = false;
        }
    },
    {
        name: "foam-shot",
        description: "<strong>shotgun</strong> sprays sticky <strong data-help='foam'>foam</strong> bubbles",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isRivets && !tech.isIceShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isNeedles && !tech.isLaserShot && !tech.isWavePacket
        },
        requires: "shotgun, not nail-shot, rivets, worm-shot, flea-shot, ice-shot, needles, photonic crystal, wave packet",
        effect() {
            tech.isFoamShot = true;
        },
        remove() {
            tech.isFoamShot = false;
        }
    },
    {
        name: "photonic crystal",
        description: "<strong>shotgun</strong> uses <strong class='color-ammo'>ammo</strong> to grow a <strong>crystal</strong> that<br>emits a <strong class='color-laser' data-help='laser'>laser</strong> beam for <strong>2.5</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isRivets && !tech.isFoamShot && !tech.isIceShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isNeedles && !tech.isWavePacket
        },
        requires: "shotgun, not nail-shot, rivets, foam-shot, worm-shot, flea-shot, ice-shot, needles, wave packet",
        effect() {
            tech.isLaserShot = true;
        },
        remove() {
            tech.isLaserShot = false;
        }
    },
    {
        name: "ice-shot",
        description: "<strong>shotgun</strong> condenses <strong class='color-s' data-help='slow'>ice IX</strong> crystals<br>that <strong class='color-s' data-help='slow'>freeze</strong> mobs",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isRivets && !tech.isFoamShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isNeedles && !tech.isLaserShot && !tech.isWavePacket
        },
        requires: "shotgun, not nail-shot, rivets, foam-shot, worm-shot, flea-shot, needles, photonic crystal, wave packet",
        effect() {
            tech.isIceShot = true;
        },
        remove() {
            tech.isIceShot = false;
        }
    },
    {
        name: "wave packet",
        description: "<strong class='explode' data-help='explode'>explosions</strong> and <strong>shotgun</strong> blasts<br>generate <strong>waves</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        canSelect() { //shotgun shell replaces the current shot type, but still needs compatible explosives
            return !tech.isExplodeRadio && !tech.isExplosionHarm && !tech.isSmartRadius
        },
        allowed() {
            return this.canSelect() &&
                ((tech.haveGunCheck("shotgun") && !tech.isNailShot && !tech.isRivets && !tech.isFoamShot && !tech.isIceShot && !tech.isSporeWorm && !tech.isSporeFlea && !tech.isNeedles && !tech.isLaserShot) ||
                    tech.hasExplosiveDamageCheck() || tech.isExplodeMob)
        },
        requires: "shotgun, grenades, an explosive damage source, not nail-shot, rivets, foam-shot, ice-shot, worm-shot, flea-shot, needles, photonic crystal, neutron bomb, iridium-192, acetone peroxide, shaped charge",
        effect() {
            tech.isWavePacket = true;
        },
        remove() {
            tech.isWavePacket = false;
        }
    },
    {
        name: "freezer burn",
        description: "mobs <strong class='color-s' data-help='slow'>frozen</strong> with durability < <strong>33%</strong>  <strong>die</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isIceCrystals || tech.isSporeFreeze || tech.isPlasmaFreeze || (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isIceShot || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0))
        },
        requires: "a freeze effect",
        effect() {
            tech.isIceKill = true
        },
        remove() {
            tech.isIceKill = false
        }
    },
    {
        name: "flash freeze",
        description: "mobs <strong class='color-s' data-help='slow'>frozen</strong> with durability > <strong>66%</strong> <br>have their durability reduced to <strong>66%</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isIceCrystals || tech.isSporeFreeze || tech.isPlasmaFreeze || (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isIceShot || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0))
        },
        requires: "a freeze effect",
        effect() {
            tech.isIceMaxHealthLoss = true
        },
        remove() {
            tech.isIceMaxHealthLoss = false
        }
    },
    {
        name: "crystallizer",
        description: "after <strong class='color-s' data-help='slow'>frozen</strong> mobs <strong>die</strong> they<br>shatter into <strong class='color-s' data-help='slow'>ice IX</strong> crystals",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return (tech.isIceCrystals || tech.isSporeFreeze || tech.isPlasmaFreeze || (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isIceShot || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0))) && !tech.sporesOnDeath && !tech.isExplodeMob && !tech.botSpawner && !tech.isMobBlockFling && !tech.nailsDeathMob
        },
        requires: "a localized freeze effect, no other mob death tech",
        effect() {
            tech.iceIXOnDeath++
        },
        remove() {
            tech.iceIXOnDeath = 0
        }
    },
    {
        name: "thermoelectric effect",
        description: "after <strong>killing</strong> mobs with <strong class='color-s' data-help='slow'>ice IX</strong><br><strong>+100</strong> <strong class='energy' data-help='energy'>energy</strong>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0)) || tech.iceIXOnDeath || tech.isIceShot
        },
        requires: "ice IX",
        effect() {
            tech.iceEnergy++
        },
        remove() {
            tech.iceEnergy = 0;
        }
    },
    {
        name: "superfluidity",
        description: "<strong class='color-s' data-help='slow'>freeze</strong> effects are applied<br>to a small <strong>area</strong> around the target",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isIceCrystals || tech.isSporeFreeze || tech.isPlasmaFreeze || (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0)) || tech.iceIXOnDeath || tech.isIceShot
        },
        requires: "a localized freeze effect",
        effect() {
            tech.isAoESlow = true
        },
        remove() {
            tech.isAoESlow = false
        }
    },
    {
        name: "triple point",
        descriptionFunction() {
            return `<strong>+6</strong> second <strong class='color-s' data-help='slow'>freeze</strong> duration`
        },
        isGunTech: true,
        maxCount: 3,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        // allowed() {
        //     return (m.fieldMode === 2 && m.coupling > 0) || (tech.haveGunCheck("shotgun") && tech.isIceShot)
        // },
        // requires: "perfect diamagnetism",
        allowed() {
            return (tech.isIceCrystals || tech.isSporeFreeze || tech.isPlasmaFreeze || (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isIceShot || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0)))
        },
        requires: "a localized freeze effect",
        effect() {
            tech.iceIXFreezeTime += 6 * 60
            // powerUps.spawnDelay("coupling", 10)
        },
        remove() {
            tech.iceIXFreezeTime = 150
            // if (this.count) m.couplingChange(-10 * this.count)
        }
    },
    {
        name: "ice-VII",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Ice_VII' class="link">ice-VII</a>`,
        description: "<strong>1.5x</strong> <strong class='color-s' data-help='slow'>freeze</strong> duration<br><strong>1.5x</strong> <strong class='color-s' data-help='slow'>ice IX</strong> duration",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 && simulation.molecularMode === 2) || tech.isNeedleIce || (m.coupling > 10 && (m.fieldMode === 2 || m.fieldMode === 0)) || tech.iceIXOnDeath || tech.isIceShot
        },
        requires: "ice IX",
        effect() {
            tech.isIceVII = true
        },
        remove() {
            tech.isIceVII = false
        }
    },
    {
        name: "incendiary ammunition",
        description: `<strong>nail gun</strong>, <strong>shotgun</strong>, <strong>needles</strong>, <strong>super balls</strong>, <strong>drones</strong><br>are loaded with <strong class='explode' data-help='explode'>explosives</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return ((tech.haveGunCheck("shotgun") && !tech.isRivets)
                || tech.haveGunCheck("nail gun")
                || (m.fieldMode === 4 && simulation.molecularMode === 4)
                || ((tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.isSuperBounce && !tech.isSlime && !tech.isRicochet)
                || tech.isRivets
                || (m.fieldMode === 4 && simulation.molecularMode === 3)
                || (tech.haveGunCheck("drones") && !tech.foreverDroneCount && !tech.isDroneRadioactive && !tech.isDroneTeleport))
                && !tech.isNailCrit && !(tech.isRicochet && (tech.haveGunCheck("nail gun") || tech.isNailShot)) && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        requires: "nail gun, shotgun, needles, super balls, drones, not supercritical fission, ricochet, irradiated drones, burst drones, polyurethane, slime",
        effect() {
            tech.isIncendiary = true
            powerUps.research.expend(2)
        },
        remove() {
            tech.isIncendiary = false;
            if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "rebound",
        description: `after they collide with a mob, <strong>super balls</strong><br>gain <strong class="color-speed" data-help="movement">speed</strong>, <strong>duration</strong>, and <strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.isIncendiary && !tech.isFoamBall
        },
        requires: "super balls, not incendiary, polyurethane foam",
        effect() {
            tech.isSuperBounce = true
        },
        remove() {
            tech.isSuperBounce = false
        }
    },
    {
        name: "slime",
        description: `<strong>2x</strong> <strong>super ball</strong> <strong class='color-d' data-help='damage'>damage</strong>, but<br>remove <strong>super balls</strong> after you collide with them`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.isIncendiary && !tech.isBulletTeleport
        },
        requires: "super balls not incendiary ammunition, uncertainty principle",
        effect() {
            tech.isSlime = true
        },
        remove() {
            tech.isSlime = false
        }
    },
    {
        name: "borax",
        descriptionFunction() {
            return `after <strong>slime</strong> removes a <strong>super ball</strong><br>gain <strong>1</strong> <strong class='color-ammo'>ammo</strong> for <strong>super balls</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.haveGunCheck("super balls") && tech.isSlime
        },
        requires: "slime",
        effect() {
            tech.isSlimeAmmo = true
        },
        remove() {
            tech.isSlimeAmmo = false
        }
    },
    {
        name: "polyurethane foam",
        descriptionFunction() {
            return `<strong>super balls</strong> and ${b.guns[9].harpoonName()} colliding with mobs<br>catalyzes a reaction that yields <strong data-help='foam'>foam</strong> bubbles`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.isSuperBounce) || (tech.haveGunCheck("harpoon") && !tech.fragments) || tech.isHookDefense
        },
        requires: "super balls, harpoon, not fragmentation, rebound",
        effect() {
            tech.isFoamBall = true;
        },
        remove() {
            tech.isFoamBall = false;
        }
    },
    {
        name: "fatigue",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Fatigue_(material)' class="link">fatigue</a>`,
        description: "after <strong>super balls</strong> hit <strong class='block' data-help='block'>blocks</strong> they<br>shatter into more <strong>super balls</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("super balls") || tech.isSuperMine
        },
        requires: "super balls",
        effect() {
            tech.isBallCleave = true
        },
        remove() {
            tech.isBallCleave = false
        }
    },
    {
        name: "autocannon",
        description: "fire <strong>+2</strong> <strong>super balls</strong> in a line<br><strong>1.4x</strong> <strong>super ball</strong> velocity and gravity",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("super balls") && !tech.isOneSuperBall
        },
        requires: "super balls, but not the tech super ball",
        effect() {
            let i, len
            tech.isSuperBallDelay = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "super balls") b.guns[i].chooseFireMethod()
            }
        },
        remove() {
            let i, len
            if (tech.isSuperBallDelay) {
                tech.isSuperBallDelay = false;
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "super balls") b.guns[i].chooseFireMethod()
                }
            }
        }
    },
    {
        name: "super duper",
        description: `randomly fire <strong>+0</strong>, <strong>+1</strong>, <strong>+2</strong>, or <strong>+3</strong> extra <strong>super balls</strong>`,
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.isOneSuperBall
        },
        requires: "super balls, not super ball",
        effect() {
            tech.extraSuperBalls += 4
        },
        remove() {
            tech.extraSuperBalls = 0;
        }
    },
    {
        name: "super ball",
        description: "fire just <strong>1 large</strong> super <strong>ball</strong><br>that <strong>stuns</strong> mobs for <strong>2</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("super balls") || tech.isSuperMine) && !tech.extraSuperBalls && !tech.isSuperBallDelay
        },
        requires: "super balls, not super duper or autocannon",
        effect() {
            let i, len
            tech.isOneSuperBall = true;
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "super balls") b.guns[i].chooseFireMethod()
            }
        },
        remove() {
            let i, len
            const wasOn = tech.isOneSuperBall
            tech.isOneSuperBall = false; //always set, super ball mines use it to size balls
            if (wasOn) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "super balls") b.guns[i].chooseFireMethod()
                }
            }
        }
    },
    {
        name: "gravity well",
        description: "<strong>super balls</strong> gravitate <strong>towards</strong> you<br><strong>2.6x</strong> gravity and <strong>2x</strong> duration",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("super balls") || tech.isSuperMine
        },
        requires: "super balls",
        effect() {
            tech.isSuperBallGravity = true
        },
        remove() {
            tech.isSuperBallGravity = false
        }
    },
    {
        name: "phase velocity",
        description: `waves <strong>propagate</strong> faster in <strong>solids</strong><br><strong>1.5x</strong> wave <strong class='color-d' data-help='damage'>damage</strong> <em style ="float: right;">(except isotropic waves)</em>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("wave") && !tech.is360Longitudinal
        },
        requires: "wave, not isotropic",
        effect() {
            tech.isPhaseVelocity = true;
        },
        remove() {
            tech.isPhaseVelocity = false;
        }
    },
    {
        name: "amplitude",
        descriptionFunction() {
            return `<strong>1.4x</strong> wave <strong class='color-d' data-help='damage'>damage</strong><br><strong>1.4x</strong> wave <strong>${(tech.isTransverse || tech.is360Longitudinal || tech.isWavePacket) ? "amplitude" : "arc"}</strong>`
        },
        isGunTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasWaveSourceCheck()
        },
        requires: "wave",
        effect() {
            tech.amplitudeCount++
            tech.waveFrequency *= 0.66
            tech.wavePacketDamage *= 1.4
        },
        remove() {
            tech.waveFrequency = 0.2  //adjust this to make the waves much larger
            tech.wavePacketDamage = 1
            tech.amplitudeCount = 0
        }
    },
    {
        name: "propagation",
        description: `<strong>0.85x</strong> wave propagation <strong class="color-speed" data-help="movement">speed</strong><br><strong>1.5x</strong> wave <strong class='color-d' data-help='damage'>damage</strong>`,
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasWaveSourceCheck()
        },
        requires: "wave",
        effect() {
            tech.waveBeamSpeed *= 0.85;
            tech.waveBeamDamage *= 1.5 //this sets base  wave damage
        },
        remove() {
            tech.waveBeamSpeed = 10;
            tech.waveBeamDamage = 0.4 //this sets base  wave damage
        }
    },
    {
        name: "bound state",
        description: "wave packets <strong>reflect</strong> backwards <strong>+1</strong> time<br><strong>0.7x</strong> wave <strong>range</strong>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasWaveSourceCheck()
        },
        requires: "wave",
        effect() {
            tech.waveReflections++ //number of legs, 1 + reflections
        },
        remove() {
            tech.waveReflections = 1
        }
    },
    {
        name: "transverse",
        descriptionFunction() {
            return `<strong>wave gun</strong> emits a <strong>stringy</strong> ensemble of <strong>particles</strong><br>at the <strong>max</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("wave") && !tech.isPhononBlock && !tech.is360Longitudinal
        },
        requires: "wave, not mechanical resonance, isotropic",
        effect() {
            tech.isTransverse = true;
            b.guns[3].chooseFireMethod()
        },
        remove() {
            tech.isTransverse = false;
            if (this.count > 0) b.guns[3].chooseFireMethod()
        }
    },
    {
        name: "isotropic",
        description: "<strong>waves</strong> expand in a <strong>360°</strong> arc at a constant <strong>speed</strong><br><strong>0.8x</strong> <strong>range</strong> and <strong>1.5x</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isTransverse && tech.haveGunCheck("wave") && !tech.isPhaseVelocity
        },
        requires: "wave, not phase velocity, transverse",
        effect() {
            tech.is360Longitudinal = true;
            b.guns[3].chooseFireMethod()
        },
        remove() {
            tech.is360Longitudinal = false;
            b.guns[3].chooseFireMethod()
        }
    },
    {
        name: "mechanical resonance",
        description: "after a <strong class='block' data-help='block'>block</strong> is vibrated by a <strong>longitudinal</strong> wave<br>it's <strong>flung</strong> at nearby mobs",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasWaveSourceCheck(false)
        },
        requires: "wave, not transverse",
        effect() {
            tech.isPhononBlock = true
        },
        remove() {
            tech.isPhononBlock = false
        }
    },
    {
        name: "sympathetic resonance",
        description: "after a <strong>mob</strong> gets vibrated by a <strong>wave</strong><br>they emit a <strong>longitudinal wave</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasWaveSourceCheck()
        },
        requires: "wave",
        effect() {
            tech.isPhononWave = true
            tech.phononWaveCD = 0
        },
        remove() {
            tech.isPhononWave = false
            tech.phononWaveCD = 0
        }
    },
    {
        name: "missile-bot",
        description: `construct a <strong class='color-bot' data-help='bot'>bot</strong> that fires <strong>missiles</strong>`,
        isGunTech: true,
        // isRemoveGun: true,
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isBot: true,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return false
        },
        requires: "not available, only used internally",
        effect() {
            b.constructBot("missile")
        },
        remove() { }
    },
    {
        name: "UAV",
        description: `trade your <strong>missile</strong> ${powerUps.orb.gun()}<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)}</span><br>for a <strong class='color-bot' data-help='bot'>bot</strong> that fires <strong>missiles</strong>`,
        // isGunTech: true,
        isRemoveGun: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return tech.haveGunCheck("missiles", false) && tech.missileFireCD === 45 && (build.isExperimentSelection || powerUps.research.count > 0)
        },
        requires: "missiles, not launch system",
        effect() {
            b.constructBot("missile")
            if (tech.haveGunCheck("missiles", false)) b.removeGun("missiles") //remove your last gun
            powerUps.research.expend(1)
        },
        remove() { }
    },
    {
        name: "UAV swarm",
        description: `convert your <strong class='color-bot' data-help='bot'>bots</strong> into <strong class='color-bot' data-help='bot'>missile bots</strong><br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)} per conversion</span>`,
        // isGunTech: true,
        isRemoveGun: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBot: true,
        isBotTech: true,
        isInstant: true,
        allowed() {
            return tech.missileBotCount > 0 && b.totalBots() > 2 && (build.isExperimentSelection || powerUps.research.count >= b.totalBots())
        },
        requires: "missile bot and at least 3 bots",
        effect() {
            powerUps.research.expend(b.totalBots() - tech.missileBotCount)
            b.convertBotsTo("missile-bot")
        },
        remove() { }
    },
    {
        name: "liquid-propellant",
        description: "<span style = 'font-size: 88%'>after <strong>1</strong> second, <strong>missiles</strong> rapidly accelerate<br><strong>missiles</strong> <strong class='explode' data-help='explode'>explode</strong> again at <strong>0.8x</strong> <strong class='color-d' data-help='damage'>damage</strong></span>, radius",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasMissileSourceCheck() && !tech.isMissileBig
        },
        requires: "missiles, not cruise missile",
        effect() {
            tech.isMissileFast = true
        },
        remove() {
            tech.isMissileFast = false
        }
    },
    {
        name: "hypergolic propellant",
        description: `the 2nd <strong class='explode' data-help='explode'>explosion</strong> from <strong>liquid-propellant</strong><br>increases from <strong style="text-decoration: line-through;">0.8x</strong> to <strong>1.7x</strong> radius and <strong class='color-d' data-help='damage'>damage</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasMissileSourceCheck() && tech.isMissileFast
        },
        requires: "missiles, liquid-propellant",
        effect() {
            tech.isMissile2ndExplode = true
        },
        remove() {
            tech.isMissile2ndExplode = false
        }
    },
    {
        name: "cruise missile",
        description: "<strong>1.5x</strong> <strong>missile</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong class='color-d' data-help='damage'>damage</strong>, radius<br><strong>0.7x</strong> <strong>missile</strong> speed",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasMissileSourceCheck() && !tech.isMissileFast
        },
        requires: "missiles, not liquid-propellant",
        effect() {
            tech.isMissileBig = true
        },
        remove() {
            tech.isMissileBig = false
        }
    },
    {
        name: "ICBM",
        description: "<strong>1.5x</strong> <strong>missile</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong class='color-d' data-help='damage'>damage</strong>, radius<br><strong>0.43x</strong> <strong>missile</strong> speed",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasMissileSourceCheck() && tech.isMissileBig
        },
        requires: "missiles, cruise missile",
        effect() {
            tech.isMissileBiggest = true
        },
        remove() {
            tech.isMissileBiggest = false
        }
    },
    {
        name: "AIM-9 Sidewinder",
        description: "your <strong>missiles</strong> launch perpendicularly<br>fire <strong>+1 missile</strong> per shot or <strong class='color-print'>print</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasMissileSourceCheck()
        },
        requires: "missiles",
        effect() {
            tech.isMissileSide = true
        },
        remove() {
            tech.isMissileSide = false
        }
    },
    {
        name: "launch system",
        description: `<strong>5x</strong> <strong>missile</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span><br><strong>1.3x</strong> missile <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("missiles")
        },
        requires: "missiles",
        ammoBonus: 1.3,
        effect() {
            let i, len
            tech.missileFireCD = 10
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "missiles") {
                    b.guns[i].ammoPack *= this.ammoBonus;
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo * this.ammoBonus);
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        remove() {
            let i, len
            tech.missileFireCD = 45;
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "missiles") {
                        b.guns[i].ammoPack /= this.ammoBonus;
                        b.guns[i].ammo = Math.ceil(b.guns[i].ammo / this.ammoBonus);
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
        }
    },
    {
        name: "missile guidance",
        description: `when <strong>crouching</strong> <strong>missiles</strong> target your mouse<br><strong>1.5x</strong> missile <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("missiles")
        },
        requires: "missiles",
        ammoBonus: 1.5,
        effect() {
            let i, len
            tech.isTargeting = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "missiles") {
                    b.guns[i].ammoPack *= this.ammoBonus;
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo * this.ammoBonus);
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        remove() {
            let i, len
            tech.isTargeting = false;
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "missiles") {
                        b.guns[i].ammoPack /= this.ammoBonus;
                        b.guns[i].ammo = Math.ceil(b.guns[i].ammo / this.ammoBonus);
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
        }
    },
    {
        name: "iridium-192",
        description: "<strong class='explode' data-help='explode'>explosions</strong> release <strong class='color-p' data-help='radioactive'>gamma radiation</strong><br><strong>2x</strong> <strong class='explode' data-help='explode'>explosion</strong> <strong class='color-d' data-help='damage'>damage</strong> over <strong>4</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isImmuneExplosion && tech.explosiveRadius === 1 && !tech.isSmallExplosion && !tech.isBlockExplode && !tech.fragments && !tech.isWavePacket && tech.hasExplosiveDamageCheck()
        },
        requires: "an explosive damage source, not ammonium nitrate, nitroglycerin, chain reaction, fragmentation, electric armor, wave packet",
        effect() {
            tech.isExplodeRadio = true; //iridium-192
        },
        remove() {
            tech.isExplodeRadio = false;
        }
    },
    {
        name: "fragmentation",
        description: "some <strong class='explode' data-help='explode'>detonations</strong> and collisions eject <strong>nails</strong><br><em style = 'font-size: 90%'>blocks, grenades, missiles, rivets, harpoon</em>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return !tech.isExplodeRadio && ((tech.haveGunCheck("harpoon") && !tech.isFoamBall) || (tech.haveGunCheck("grenades") && !tech.isNeutronBomb) || tech.hasMissileSourceCheck() || tech.isRivets || tech.blockDamage > 0.075 || tech.haveGunCheck("mine") || tech.isThrowBlocks || tech.isHookDefense)
        },
        requires: "grenades, missiles, rivets, harpoon, mine, or mass driver, not iridium-192, not polyurethane foam",
        effect() {
            tech.fragments++
        },
        remove() {
            tech.fragments = 0
        }
    },
    {
        name: "ammonium nitrate",
        description: "<strong>1.25x</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong class='color-d' data-help='damage'>damage</strong>, radius",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isExplodeRadio && tech.hasExplosiveDamageCheck()
        },
        requires: "an explosive damage source, not iridium-192",
        effect() {
            tech.explosiveRadius += 0.25;
        },
        remove() {
            tech.explosiveRadius = 1;
        }
    },
    {
        name: "nitroglycerin",
        description: "<strong>1.7x</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong class='color-d' data-help='damage'>damage</strong><br><strong>0.7x</strong> smaller <strong class='explode' data-help='explode'>explosive</strong> <strong>radius</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isExplodeRadio && tech.hasExplosiveDamageCheck() && !tech.isExplosionHarm
        },
        requires: "an explosive damage source, not iridium-192, acetone peroxide",
        effect() {
            tech.isSmallExplosion = true;
        },
        remove() {
            tech.isSmallExplosion = false;
        }
    },
    {
        name: "acetone peroxide",
        description: "<strong>1.7x</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong>radius</strong><br><strong>1.4x</strong> <strong class='explode' data-help='explode'>explosive</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isBadRandomOption: true,
        allowed() {
            return tech.hasExplosiveDamageCheck() && !tech.isSmallExplosion && !tech.isWavePacket
        },
        requires: "an explosive damage source, not nitroglycerin, wave packet",
        effect() {
            tech.isExplosionHarm = true;
        },
        remove() {
            tech.isExplosionHarm = false;
        }
    },
    {
        name: "shock wave",
        description: "<strong class='block' data-help='block'>mines</strong>, <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> <strong>stun</strong> for <strong>3-5</strong> seconds<br><strong class='explode' data-help='explode'>explosions</strong> <strong>stun</strong> for <strong>0.5</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.haveGunCheck("spores") || tech.haveGunCheck("mine") || (!tech.isExplodeRadio && tech.hasExplosiveDamageCheck())
        },
        requires: "mine, spores, an explosive damage source, not iridium-192",
        effect() {
            tech.isStun = true;
        },
        remove() {
            tech.isStun = false;
        }
    },
    {
        name: "shaped charge",
        description: `prevent <strong class='color-h' data-help='health'>health</strong> loss by<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span><br>dynamically <strong>reducing</strong> your <strong class='explode' data-help='explode'>explosions</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isImmuneExplosion && !tech.isWavePacket && (build.isExperimentSelection || powerUps.research.count > 1) && (tech.hasMissileSourceCheck() || tech.isIncendiary || tech.isPulseLaser || tech.isTokamak || (tech.haveGunCheck("grenades") && !tech.isNeutronBomb)) //not boom-bots, their explosions already stop short of you
        },
        requires: "an explosive damage source, not rocket propelled grenade, wave packet",
        effect() {
            tech.isSmartRadius = true;
            powerUps.research.expend(2)
        },
        remove() {
            tech.isSmartRadius = false;
            if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "MIRV",
        description: "fire <strong>+1</strong> <strong>missile</strong> or <strong>grenade</strong> per shot<br><strong>0.93x</strong> <strong class='explode' data-help='explode'>explosion</strong> <strong class='color-d' data-help='damage'>damage</strong>, <strong>radius</strong>, <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("missiles") || tech.missileBotCount || tech.haveGunCheck("grenades")
        },
        requires: "missiles, grenades",
        effect() {
            tech.missileCount++;
        },
        remove() {
            tech.missileCount = 1;
        }
    },
    {
        name: "rocket-propelled grenade",
        description: "<strong>grenades</strong> <strong class='explode' data-help='explode'>explode</strong> on map <strong>collisions</strong><br><strong class='explode' data-help='explode'>explosions</strong> drain <strong class='energy' data-help='energy'>energy</strong>, not <strong class='color-h' data-help='health'>health</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isSmartRadius && !tech.isEnergyHealth && !tech.grenadeBounces
        },
        requires: "grenades, not shaped charges, mass-energy, impulse",
        effect() {
            tech.isImmuneExplosion = true;
            tech.isRPG = true;
            b.setGrenadeMode()
        },
        remove() {
            tech.isImmuneExplosion = false;
            tech.isRPG = false;
            b.setGrenadeMode()
        }
    },
    {
        name: "vacuum bomb",
        description: "<strong>grenades</strong> <strong class='explode' data-help='explode'>explode</strong> bigger<br>and <strong>suck</strong> everything towards them",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isNeutronBomb && !tech.isBlockExplode && !tech.grenadeBounces
        },
        requires: "grenades, not neutron bomb, chain reaction, impulse",
        effect() {
            tech.isVacuumBomb = true;
            b.setGrenadeMode()
        },
        remove() {
            tech.isVacuumBomb = false;
            b.setGrenadeMode()
        }
    },
    {
        name: "impulse",
        // description: "<strong>grenades</strong> <strong>bounce</strong> <strong>+1</strong> time with a <strong>0.8x</strong> <strong class='explode' data-help='explode'>explosion</strong><br>then <strong class='explode' data-help='explode'>explode</strong> on <strong>contact</strong> or after <strong>3</strong> seconds",
        description: "<strong>grenades</strong> <strong>bounce</strong> <strong>+1</strong> time with a <strong>0.8x</strong> <strong class='explode' data-help='explode'>explosion</strong><br>then <strong class='explode' data-help='explode'>explode</strong> on <strong>contact</strong> or after <strong>3</strong> seconds",

        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isRPG && !tech.isVacuumBomb && !tech.isNeutronBomb
        },
        requires: "grenades, not rocket-propelled grenade, vacuum bomb, neutron bomb",
        effect() {
            tech.grenadeBounces++
        },
        remove() {
            tech.grenadeBounces = 0
        }
    },
    {
        name: "precision bombing",
        // description: `if your <strong>grenades</strong> are <strong>above</strong> a mob it <strong>strikes</strong> them<br><strong>1.4x</strong> grenade <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`,
        description: `<strong>grenades</strong> rapidly <strong>strike</strong> mobs from above<br><strong>1.4x</strong> grenade <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades")
        },
        requires: "grenades",
        ammoBonus: 1.4,
        effect() {
            let i, len
            tech.isPrecision = true;
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "grenades") {
                    b.guns[i].ammoPack *= this.ammoBonus;
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo * this.ammoBonus);
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        remove() {
            let i, len
            tech.isPrecision = false;
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "grenades") {
                        b.guns[i].ammoPack /= this.ammoBonus;
                        b.guns[i].ammo = Math.ceil(b.guns[i].ammo / this.ammoBonus);
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
        }
    },
    {
        name: "chain reaction",
        description: "<strong>1.3x</strong> <strong>grenade</strong> radius and <strong class='color-d' data-help='damage'>damage</strong><br><strong class='block' data-help='block'>blocks</strong> caught in <strong class='explode' data-help='explode'>explosions</strong> also <strong class='explode' data-help='explode'>explode</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isExplodeRadio && !tech.isNeutronBomb && !tech.isVacuumBomb
        },
        requires: "grenades, not iridium-192, neutron bomb, vacuum bomb",
        effect() {
            tech.isBlockExplode = true; //chain reaction
        },
        remove() {
            tech.isBlockExplode = false;
        }
    },
    {
        name: "flame test",
        description: "<strong>grenades</strong> detonate in a random <strong>cluster</strong> of<br><strong>sixteen</strong> 0.7x <strong class='explode' data-help='explode'>explosions</strong> over <strong>2.6</strong> seconds",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isNeutronBomb && !tech.isCircleExplode && !tech.isPetalsExplode
        },
        requires: "grenades, not neutron bomb, pyrotechnics, fireworks",
        effect() {
            tech.isClusterExplode = true;
        },
        remove() {
            tech.isClusterExplode = false;
        }
    },
    {
        name: "pyrotechnics",
        description: "<strong>grenades</strong> detonate in a <strong>ring</strong> of<br><strong>nine</strong> 0.65x <strong class='explode' data-help='explode'>explosions</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isNeutronBomb && !tech.isClusterExplode && !tech.isPetalsExplode
        },
        requires: "grenades, not neutron bomb, flame test, fireworks",
        effect() {
            tech.isCircleExplode = true;
        },
        remove() {
            tech.isCircleExplode = false;
        }
    },
    {
        name: "fireworks",
        description: "<strong>grenades</strong> detonate as <strong>flower petal</strong> of<br><strong class='explode' data-help='explode'>explosions</strong> (<strong>one</strong> 1x, <strong>six</strong> 0.65x, <strong>ten</strong> 0.5x)",
        // description: "after <strong>grenades</strong> detonate they trigger<br> of <strong class='explode' data-help='explode'>explosions</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.isNeutronBomb && !tech.isClusterExplode && !tech.isCircleExplode
        },
        requires: "grenades, not neutron bomb, pyrotechnics, flame test",
        effect() {
            tech.isPetalsExplode = true;
        },
        remove() {
            tech.isPetalsExplode = false;
        }
    },
    {
        name: "neutron bomb",
        description: "<strong>grenades</strong> are <strong class='color-p' data-help='radioactive'>irradiated</strong> with <strong class='color-p' data-help='radioactive'>Cf-252</strong><br>does <strong class='color-p' data-help='radioactive'>area</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs and you",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("grenades") && !tech.fragments && !tech.isVacuumBomb && !tech.isExplodeRadio && !tech.isBlockExplode && !tech.isClusterExplode && !tech.isPetalsExplode && !tech.isCircleExplode && !tech.grenadeBounces && !tech.isWavePacket
        },
        requires: "grenades, not fragmentation, vacuum bomb, iridium-192, pyrotechnics, fireworks, flame test, chain reaction, impulse, wave packet",
        effect() {
            tech.isNeutronBomb = true;
            b.setGrenadeMode()
        },
        remove() {
            tech.isNeutronBomb = false;
            b.setGrenadeMode()
        }
    },
    {
        name: "vacuum permittivity",
        description: "<strong>1.3x</strong> <strong class='color-p' data-help='radioactive'>radioactive</strong> range<br>objects in range of the bomb are <strong>slowed</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isNeutronBomb
        },
        requires: "grenades, neutron bomb",
        effect() {
            tech.isNeutronSlow = true
        },
        remove() {
            tech.isNeutronSlow = false
        }
    },
    {
        name: "radioactive contamination",
        description: "after a mob or shield <strong>dies</strong>,<br>leftover <strong class='color-p' data-help='radioactive'>radiation</strong> <strong>spreads</strong> to a nearby mob",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return tech.isIrradiated || tech.isWormholeDamage || tech.isNeutronBomb || tech.isExplodeRadio || tech.isBlockRadiation
        },
        requires: "radiation damage source",
        effect() {
            tech.isRadioactive = true
        },
        remove() {
            tech.isRadioactive = false
        }
    },
    {
        name: "nuclear transmutation",
        description: `<strong>1.5x</strong> <strong class='color-p' data-help='radioactive'>radiation</strong> <strong class='color-d' data-help='damage'>damage</strong><em style ="font-size:88%;float: right;">deflect, cosmic string</em><br><em style = 'float: right;font-size:88%;'>ice IX, nail, drone, neutron bomb, iridium</em>`,
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isIrradiated || tech.isWormholeDamage || tech.isNeutronBomb || tech.isExplodeRadio || tech.isBlockRadiation || tech.isDroneRadioactive || tech.isWormholeRadiation
        },
        requires: "radiation damage source",
        effect() {
            tech.radioactiveDamage += 1.5
        },
        remove() {
            tech.radioactiveDamage = 1
        }
    },
    {
        name: "water shielding",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Radiation_protection#Radiation_shielding' class="link">water shielding</a>`,
        description: "you take <strong>0.2x</strong> <strong class='color-p' data-help='radioactive'>radioactive</strong> damage <br><em>from neutron bomb, drones, explosions, slime</em>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.isNeutronBomb && tech.haveGunCheck("grenades")) || (tech.isDroneRadioactive && tech.haveGunCheck("drones")) || tech.isExplodeRadio || (tech.isWormholeRadiation && m.fieldMode === 9)
        },
        requires: "neutron bomb, irradiated drones, iridium-192, Hawking radiation",
        effect() {
            tech.isRadioactiveResistance = true
        },
        remove() {
            tech.isRadioactiveResistance = false
        }
    },
    {
        name: "ricochet",
        description: "after <strong>nails</strong> or <strong>super balls</strong> hit mobs they<br><strong>rebound</strong> towards a mob with <strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            // return (tech.haveGunCheck("nail gun") && !tech.isRivets && !tech.isNeedles) || (tech.haveGunCheck("mines"))
            // return tech.isMineDrop || tech.isNailBotUpgrade || tech.hookNails || tech.fragments || tech.nailsDeathMob || (tech.haveGunCheck("mine") && !tech.isFoamMine) || (tech.haveGunCheck("nail gun") && !tech.isRivets && !tech.isNeedles) || (tech.haveGunCheck("shotgun") && (tech.isNeedles || tech.isNailShot) && !tech.isRivets && !tech.isNeedles) || (tech.haveGunCheck("super balls") && !tech.isIncendiary)
            return (tech.isNailBotUpgrade || (tech.haveGunCheck("mine") && !tech.isFoamMine && (!tech.isNeedles || tech.isSuperMine)) || (tech.haveGunCheck("nail gun") && !tech.isRivets && !tech.isNeedles) || (tech.haveGunCheck("shotgun") && (tech.isNeedles || tech.isNailShot) && !tech.isRivets && !tech.isNeedles) || (tech.haveGunCheck("super balls") && !tech.isIncendiary)) && !(tech.isIncendiary && (tech.haveGunCheck("nail gun") || tech.isNailShot))
        },
        //
        requires: "super balls, nail gun, not rotary cannon, rivets, needles, incendiary",
        effect() {
            tech.isRicochet = true
        },
        remove() {
            tech.isRicochet = false
        }
    },
    {
        name: "booby trap",
        description: "<strong>50%</strong> chance to drop a <strong class='block' data-help='block'>mine</strong> from <strong>power ups</strong><br><strong>+30%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine") && tech.junkChance < 1
        },
        requires: "mines",
        effect() {
            tech.isMineDrop = true;
            if (tech.isMineDrop) b.mine(m.pos, { x: 0, y: 0 }, 0)
            this.refundAmount += tech.addJunkTechToPool(0.3)
        },
        refundAmount: 0,
        remove() {
            tech.isMineDrop = false;
            if (this.count > 0 && this.refundAmount > 0) {
                tech.removeJunkTechFromPool(this.refundAmount)
                this.refundAmount = 0
            }
        }
    },
    {
        name: "elephants toothpaste",
        description: "instead of nails <strong class='block' data-help='block'>mines</strong> catalyze a reaction<br>that yields <strong data-help='foam'>foam</strong> bubbles",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine") && !tech.isSuperMine && !tech.isNeedles && !tech.isRicochet && !tech.isIrradiated && !tech.isNailCrit
        },
        requires: "mines, not blast ball, needle gun, ricochet, irradiated nails, supercritical fission",
        effect() {
            tech.isFoamMine = true;
        },
        remove() {
            tech.isFoamMine = false;
        }
    },
    {
        name: "blast ball",
        descriptionFunction() {
            return `<strong class='block' data-help='block'>mines</strong> fire <strong>bouncy balls</strong> instead of nails`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine") && !tech.isFoamMine && !tech.isNeedles && !tech.isIrradiated && !tech.isNailCrit
        },
        requires: "mines, not elephants toothpaste, needle gun, irradiated nails, supercritical fission",
        effect() {
            tech.isSuperMine = true;
        },
        remove() {
            tech.isSuperMine = false;
        }
    },
    {
        name: "laser-mines",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Laser' class="link">laser-mines</a>`,
        description: "<strong class='block' data-help='block'>mines</strong> laid while you are <strong>crouched</strong><br>use <strong class='energy' data-help='energy'>energy</strong> to emit <strong>3</strong> unaimed <strong class='color-laser' data-help='laser'>lasers</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine")
        },
        requires: "mines",
        effect() {
            tech.isLaserMine = true;
        },
        remove() {
            tech.isLaserMine = false;
        }
    },
    {
        name: "sentry",
        descriptionFunction() {
            return `<strong class='block' data-help='block'>mines</strong> fire one ${b.guns[10].nameString()} at a time and<br>fire <strong>2x</strong> more ${b.guns[10].nameString('s')}`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine")
        },
        requires: "mines",
        effect() {
            tech.isMineSentry = true;
        },
        remove() {
            tech.isMineSentry = false;
        }
    },
    {
        name: "extended magazine",
        descriptionFunction() {
            return `sentry <strong class='block' data-help='block'>mines</strong> fire <strong>2x</strong> more ${b.guns[10].nameString('s')}`
        },
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("mine") && tech.isMineSentry
        },
        requires: "mines, sentry",
        effect() {
            tech.sentryAmmo += 44; //each stack adds the base amount again
        },
        remove() {
            tech.sentryAmmo = 44;
        }
    },
    {
        name: "mycelial fragmentation",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Fungus' class="link">mycelial fragmentation</a>`,
        description: "during their <strong>growth</strong> phase<br><strong>1.7x</strong> <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> discharge",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("spores")
        },
        requires: "spores",
        effect() {
            tech.isSporeGrowth = true
        },
        remove() {
            tech.isSporeGrowth = false
        }
    },
    {
        name: "cordyceps",
        // descriptionFunction() {
        //     return `mobs infected by ${b.guns[6].nameString('s')} have a <strong>5%</strong> chance<br>to <strong>resurrect</strong> and attack other mobs`
        // },
        description: `<span style ="font-size:90%;"><strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> <strong>infect</strong> mobs they attach to<br><strong>infected</strong> mobs <strong>resurrect</strong> and attack other mobs</span>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("spores")
        },
        requires: "spores",
        effect() {
            tech.isZombieMobs = true
        },
        remove() {
            tech.isZombieMobs = false
        }
    },
    {
        name: "colony",
        description: "<strong>1.6x</strong> <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> discharge<br><strong>33%</strong> chance to discharge something different",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Colony_(biology)' class="link">colony</a>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("spores")
        },
        requires: "spores",
        effect() {
            tech.isSporeColony = true
        },
        remove() {
            tech.isSporeColony = false
        }
    },
    {
        name: "cryodesiccation",
        descriptionFunction() {
            return `<strong>1.25x</strong> <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> discharge<br> ${b.guns[6].nameString('s')} <strong class='color-s' data-help='slow'>freeze</strong> mobs for <strong>1.5</strong> second`
        },
        // description: "<strong>+25%</strong> <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> discharge<br><strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spores</strong> <strong class='color-s' data-help='slow'>freeze</strong> mobs for <strong>1.5</strong> second",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0) || tech.isSporeWorm || tech.isSporeFlea
        },
        requires: "spores",
        effect() {
            tech.isSporeFreeze = true
        },
        remove() {
            tech.isSporeFreeze = false
        }
    },
    {
        name: "flagella",
        descriptionFunction() {
            return `<strong>2x</strong> ${b.guns[6].nameString()} acceleration<br>if they can't find a target ${b.guns[6].nameString('s')} follow you`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0) || tech.isSporeWorm || tech.isSporeFlea
        },
        requires: "spores",
        effect() {
            tech.isSporeFollow = true
        },
        remove() {
            tech.isSporeFollow = false
        }
    },
    {
        name: "chemotaxis",
        cost: 3,
        descriptionFunction() {
            return `${b.guns[6].nameString('s')} can sense <strong>unseen</strong> mobs and<br>find a <strong>path</strong> to them<span style="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0) || tech.isSporeWorm || tech.isSporeFlea) && (build.isExperimentSelection || powerUps.research.count > this.cost - 1)
        },
        requires: "spores, worms, fleas",
        effect() {
            tech.isChemotaxis = true
            powerUps.research.expend(this.cost)
        },
        remove() {
            tech.isChemotaxis = false
            if (this.count) powerUps.research.changeRerolls(this.cost)
        }
    },
    {
        name: "mutualism",
        descriptionFunction() {
            const resource = tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"
            return `if your ${resource} <strong>&gt; 50</strong> ${b.guns[6].nameString('s')} borrow <strong>${1 + (tech.isSporeWorm || tech.isSporeFlea)}</strong> ${resource}<br>until they <strong>die</strong> to do <strong>3x</strong> ${b.guns[6].nameString()} <strong class='color-d' data-help='damage'>damage</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0)) || tech.isSporeWorm || tech.isSporeFlea
        },
        requires: "spores",
        effect() {
            tech.isMutualism = true
        },
        remove() {
            tech.isMutualism = false
        }
    },
    {
        name: "necrophage",
        description: "if <strong data-help='foam'>foam</strong>, <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>fleas</strong>, or <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worms</strong> <strong>kill</strong> their target<br>they grow <strong>2-3</strong> <strong>copies</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return tech.hasFoamSourceCheck() || tech.isSporeWorm || tech.isSporeFlea
        },
        requires: "foam, spores, worms, fleas",
        effect() {
            tech.isSpawnBulletsOnDeath = true
        },
        remove() {
            tech.isSpawnBulletsOnDeath = false;
        }
    },
    {
        name: "siphonaptera",
        description: "<strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spores</strong> metamorphose into <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>fleas</strong><br><strong>shotgun</strong> fires <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>fleas</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0) || (tech.haveGunCheck("shotgun") && !tech.isRivets && !tech.isLaserShot && !tech.isIceShot && !tech.isFoamShot && !tech.isNeedles && !tech.isNailShot && !tech.isWavePacket)) && !tech.isSporeWorm
        },
        requires: "spores, not worms, wave packet",
        effect() {
            tech.isSporeFlea = true
        },
        remove() {
            tech.isSporeFlea = false

        }
    },
    {
        name: "nematodes",
        description: "<strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spores</strong> metamorphose into <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worms</strong><br><strong>shotgun</strong> fires <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worms</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("spores") || (m.fieldMode === 4 && simulation.molecularMode === 0) || (tech.haveGunCheck("shotgun") && !tech.isRivets && !tech.isIceShot && !tech.isLaserShot && !tech.isFoamShot && !tech.isNeedles && !tech.isNailShot && !tech.isWavePacket)) && !tech.isSporeFlea
        },
        requires: "spores, not fleas, wave packet",
        effect() {
            tech.isSporeWorm = true
        },
        remove() {
            tech.isSporeWorm = false
        }
    },
    {
        name: "K-selection",
        description: "<strong>1.3x</strong> <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worm</strong> and <strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>flea</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isSporeWorm || tech.isSporeFlea
        },
        requires: "spores, shotgun, worms, fleas",
        effect() {
            tech.wormSize++
        },
        remove() {
            tech.wormSize = 0
        }
    },
    {
        name: "path integration",
        descriptionFunction() {
            return `<strong>drones</strong> and ${b.guns[6].nameString("s")}<br>travel with you through <strong>levels</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.isSporeFollow && (tech.haveGunCheck("spores") || (tech.haveGunCheck("shotgun") && (tech.isSporeWorm || tech.isSporeFlea)))) || tech.haveGunCheck("drones") || (m.fieldMode === 4 && (simulation.molecularMode === 0 || simulation.molecularMode === 3))
        },
        requires: "spores, worms, fleas, flagella, drones",
        effect() {
            tech.isDronesTravel = true
        },
        remove() {
            tech.isDronesTravel = false
        }
    },
    {
        name: "exponential growth",
        descriptionFunction() {
            return `every second <strong>drones</strong> gain<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span><br><strong>1.03x</strong> <strong>size</strong> and <strong class='color-d' data-help='damage'>damage</strong>`
        },
        cost: 2,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.foreverDroneCount && (tech.haveGunCheck("drones") || (m.fieldMode === 4 && simulation.molecularMode === 3)) && (build.isExperimentSelection || powerUps.research.count > this.cost - 1)
        },
        requires: "drones, not fault tolerance",
        effect() {
            tech.isExponential = true
            powerUps.research.expend(this.cost)
        },
        remove() {
            if (this.count > 0) powerUps.research.changeRerolls(this.cost)
            tech.isExponential = false
        }
    },
    {
        name: "fault tolerance",
        description: `trade your <strong>drone</strong> ${powerUps.orb.gun()}<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span><br>for <strong>8</strong> <strong>drones</strong> that last <strong>forever</strong>`,
        // isGunTech: true,
        isRemoveGun: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isInstant: true,
        allowed() {
            return tech.haveGunCheck("drones", false) && !tech.isDroneRespawn && !tech.isExponential && tech.bulletsLastLonger === 1 && !tech.isDronesTravel && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        requires: "drones, not exponential growth, von Neumann probe, anti-shear topology, path integration",
        effect() {
            const num = 8
            tech.foreverDroneCount += num
            if (tech.haveGunCheck("drones", false)) b.removeGun("drones")
            //spawn drones
            if (tech.isDroneRadioactive) {
                for (let i = 0; i < num * 0.25; i++) {
                    b.droneRadioactive({ x: m.pos.x + 30 * (Math.random() - 0.5), y: m.pos.y + 30 * (Math.random() - 0.5) }, 5)
                    bullet[bullet.length - 1].endCycle = Infinity
                }
            } else {
                for (let i = 0; i < num; i++) {
                    b.drone({ x: m.pos.x + 30 * (Math.random() - 0.5), y: m.pos.y + 30 * (Math.random() - 0.5) }, 5)
                    bullet[bullet.length - 1].endCycle = Infinity
                }
            }
            powerUps.research.expend(2)
        },
        remove() {
            tech.foreverDroneCount = 0
            // if (this.count && !tech.haveGunCheck("drones", false)) b.giveGuns("drones")
            // if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "ablative drones",
        descriptionFunction() {
            return `after losing ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} there is a chance<br>to use your broken parts to <strong class='color-print'>print</strong> <strong>drones</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("drones") && !tech.foreverDroneCount && !tech.isDroneRadioactive) || (m.fieldMode === 4 && simulation.molecularMode === 3)
        },
        requires: "drones, not fault tolerance, irradiated drones",
        effect() {
            tech.isDroneOnDamage = true;
        },
        remove() {
            tech.isDroneOnDamage = false;
        }
    },
    {
        name: "standardization",
        description: `<strong>2x</strong> <strong>drones</strong><em style ="float: right;">(from ${powerUps.orb.ammo()} or <strong class='color-print'>printed</strong>)</em><br><strong>0.7x</strong> drone <strong>duration</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isDroneRadioactive && (tech.haveGunCheck("drones") || (m.fieldMode === 4 && simulation.molecularMode === 3))
        },
        requires: "drones, not irradiated drones",
        effect() {
            let i, len
            tech.droneCycleReduction = 0.7
            tech.droneEnergyReduction = 0.3
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "drones") b.guns[i].ammoPack *= 2
            }
        },
        remove() {
            let i, len
            tech.droneCycleReduction = 1
            tech.droneEnergyReduction = 1
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "drones") b.guns[i].ammoPack /= 2
                }
            }
        }
    },
    {
        name: "delivery drone",
        descriptionFunction() {
            const cycles = (tech.isDroneRadioactive ? 1000 : 3000 * tech.droneCycleReduction) * tech.bulletsLastLonger //matches the duration added in b.drone and b.droneRadioactive
            return `after a <strong>drone</strong> picks up a <strong>power up</strong>,<br>it gains <strong>2.25x</strong> <strong>size</strong>, <strong>+${Math.round(cycles / 60)}</strong> seconds of <strong>durability</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3)
        },
        requires: "drones",
        effect() {
            tech.isDroneGrab = true
        },
        remove() {
            tech.isDroneGrab = false
        }
    },
    // {
    //     name: "optical resonator",
    //     description: "while <strong>drones</strong> is your active gun<br><strong>+1</strong> <strong class='color-laser' data-help='laser'>laser</strong> beam connects you and a <strong>drone</strong>",
    //     isGunTech: true,
    //     maxCount: 9,
    //     count: 0,
    //     frequency: 2,
    //     frequencyDefault: 2,
    //     allowed() {
    //         return tech.haveGunCheck("drones")
    //     },
    //     requires: "drones",
    //     effect() {
    //         tech.droneLaserCount++
    //     },
    //     remove() {
    //         tech.droneLaserCount = 0
    //     }
    // },
    {
        name: "von Neumann probe",  //"drone repair",
        description: "after a <strong>drone</strong> expires it will use <strong>-4</strong> <strong class='energy' data-help='energy'>energy</strong><br>and a nearby <strong class='block' data-help='block'>block</strong> to <strong class='color-print'>reprint</strong> itself",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("drones") || (m.fieldMode === 4 && simulation.molecularMode === 3)
        },
        requires: "drones",
        effect() {
            tech.isDroneRespawn = true
        },
        remove() {
            tech.isDroneRespawn = false
        }
    },
    {
        name: "brushless motor",
        description: "<strong>drones</strong> rapidly <strong>rush</strong> towards their target<br><strong>1.33x</strong> <strong>drone</strong> collision <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3)) && !tech.isDroneRadioactive && !tech.isIncendiary
        },
        requires: "drones, molecular assembler, not irradiated drones, incendiary",
        effect() {
            tech.isDroneTeleport = true
        },
        remove() {
            tech.isDroneTeleport = false
        }
    },
    {
        name: "axial flux motor",
        description: "<strong>1.5x</strong> <strong>drones</strong> <strong>rush</strong> frequency<br><strong>1.44x</strong> <strong>drone</strong> collision <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDroneTeleport && (tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3))
        },
        requires: "drones, brushless motor",
        effect() {
            tech.isDroneFastLook = true
        },
        remove() {
            tech.isDroneFastLook = false
        }
    },
    {
        name: "irradiated drones",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Irradiation' class="link">irradiated drones</a>`,
        description: `<strong>drones</strong> do <strong class='color-p' data-help='radioactive'>area</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs and you<br><strong>0.25x</strong> <strong>drones</strong> per ${powerUps.orb.ammo()} or <strong class='color-print'>printed</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.droneCycleReduction === 1 && !tech.isDroneOnDamage && !tech.isIncendiary && !tech.isDroneTeleport && (tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3))
        },
        requires: "drones, not standardization, incendiary, brushless motor, ablative drones",
        effect() {
            let i, len
            tech.isDroneRadioactive = true
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "drones") {
                    b.guns[i].ammoPack *= 0.25
                    b.guns[i].ammo = Math.ceil(b.guns[i].ammo * 0.25)
                    simulation.makeGunHUD();
                }
            }
        },
        remove() {
            let i, len
            tech.isDroneRadioactive = false
            if (this.count > 0) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "drones") {
                        b.guns[i].ammoPack /= 0.25
                        b.guns[i].ammo = b.guns[i].ammo * 4
                        simulation.makeGunHUD();
                    }
                }
            }
        }
    },
    {
        name: "beta radiation", //"control rod ejection",
        description: "<strong>0.5x</strong> <strong>drone</strong> duration<br><strong>2x</strong> <strong>drone</strong> <strong class='color-p' data-help='radioactive'>radiation</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDroneRadioactive && (tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3))
        },
        requires: "drones, irradiated drones",
        effect() {
            tech.droneRadioDamage = 2
        },
        remove() {
            tech.droneRadioDamage = 1
        }
    },
    {
        name: "orthocyclic winding",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Coil_winding_technology' class="link">orthocyclic winding</a>`,
        description: "<strong>2.5x</strong> <strong>drone</strong> acceleration<br><strong>1.33x</strong> <strong class='color-p' data-help='radioactive'>radiation</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isDroneRadioactive && (tech.haveGunCheck("drones") || tech.foreverDroneCount || (m.fieldMode === 4 && simulation.molecularMode === 3))
        },
        requires: "drones, irradiated drones",
        effect() {
            tech.isFastDrones = true
        },
        remove() {
            tech.isFastDrones = false
        }
    },
    {
        name: "adhesive",
        description: "<strong data-help='foam'>foam</strong> makes mobs <strong>stick together</strong><br><strong data-help='foam'>foam</strong> lasts <strong>2x</strong> longer and <strong class='color-s' data-help='slow'>slows</strong> mobs more",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.isFoamAdhesive = true
        },
        remove() {
            tech.isFoamAdhesive = false
        }
    },
    {
        name: "electrostatic induction",
        description: "<strong data-help='foam'>foam</strong> bubbles are electrically charged<br>causing <strong>attraction</strong> to nearby mobs",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.isFoamAttract = true
        },
        remove() {
            tech.isFoamAttract = false
        }
    },
    {
        name: "uncertainty principle",
        description: "<strong data-help='foam'>foam</strong>, <strong>wave</strong>, <strong>super ball</strong> positions are erratic<br><strong>1.5x</strong> <strong data-help='foam'>foam</strong>, <strong>wave</strong>, <strong>super ball</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.hasFoamSourceCheck() || (tech.haveGunCheck("wave") && !tech.is360Longitudinal) || (tech.haveGunCheck("super balls") && !tech.isSlime) || tech.isSoundBotUpgrade
        },
        requires: "foam, wave, super balls, not isotropic, slime",
        effect() {
            tech.isBulletTeleport = true
        },
        remove() {
            tech.isBulletTeleport = false;
        }
    },
    {
        name: "surfactant",
        description: `trade your <strong data-help='foam'>foam</strong> ${powerUps.orb.gun()}<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span><br>for <strong>2</strong> <strong class='color-bot' data-help='bot'>foam-bots</strong> and <strong class='color-bot' data-help='bot'>foam-bot upgrade</strong>`,
        // isGunTech: true,
        isRemoveGun: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isBot: true,
        isBotTech: true,
        isInstant: true,
        requires: "foam gun, not bot upgrades, fractionation, pressure vessel",
        allowed() {
            return tech.haveGunCheck("foam", false) && !b.hasBotUpgrade() && !tech.isAmmoFoamSize && !tech.isFoamPressure && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        effect() {
            tech.giveTech("foam-bot upgrade")
            tech.giveTech("foam-bot")
            tech.giveTech("foam-bot")
            simulation.inGameConsole(`tech.isFoamBotUpgrade = true`)
            if (tech.haveGunCheck("foam", false)) b.removeGun("foam")
            powerUps.research.expend(2)
        },
        remove() {
            // if (this.count) {
            //     b.clearPermanentBots();
            //     b.respawnBots();
            //     if (!tech.haveGunCheck("foam")) b.giveGuns("foam")
            // }
            // if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "surface tension",
        description: "<strong data-help='foam'>foam</strong> forms <strong>bubbles</strong> that <strong>merge</strong> on mobs<br>and catch more <strong data-help='foam'>foam</strong>, <strong>1.4x</strong> <strong data-help='foam'>foam</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.hasFoamSourceCheck() && !tech.isLaminarFoam
        },
        requires: "foam, not laminar flow",
        effect() {
            tech.isFoamBubble = true
        },
        remove() {
            tech.isFoamBubble = false
        }
    },
    {
        name: "aerogel",
        description: "<strong data-help='foam'>foam</strong> bubbles <strong>float</strong> with <strong>0.5x</strong> <strong data-help='foam'>foam</strong> duration<br><strong>2.8x</strong> <strong data-help='foam'>foam</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.isFastFoam = true
            tech.foamGravity = -0.0003
        },
        remove() {
            tech.isFastFoam = false;
            tech.foamGravity = 0.00008
        }
    },
    {
        name: "aerosol",
        description: "<strong data-help='foam'>foam</strong> slows to a stop and hangs in the air<br><strong>1.5x</strong> <strong>size</strong>, <strong>4x</strong> duration, but <strong class='color-s' data-help='slow'>slows</strong> <strong>you</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck() && !tech.isLaminarFoam
        },
        requires: "foam, not laminar flow",
        effect() {
            tech.isFoamAerosol = true;
        },
        remove() {
            tech.isFoamAerosol = false;
            b.foamSlowCycle = 0;
            b.foamSlowCount = 0;
        }
    },
    {
        name: "Marangoni effect",
        description: "<strong>1.4x</strong> <strong data-help='foam'>foam</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.foamDamage += 0.0115 * 0.4
        },
        remove() {
            tech.foamDamage = 0.0115;
        }
    },
    {
        name: "nanoparticles",
        descriptionFunction() {
            let menu = ''
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                const isSel = (val) => (val === tech.nanoparticles ? 'selected' : '');
                menu = `
        <select name="nanoparticles" id="nanoparticles" onchange="tech.inputHTML.nanoparticles(this.value)" style="float: right;">
            <option value="0" ${isSel(0)}>none</option>
            <option value="1" ${isSel(1)}>pyrolysis - (explosion)</option>
            <option value="2" ${isSel(2)}>ultrasound  - (isotropic phonon)</option>
            <option value="5" ${isSel(5)}>radiolysis - (3s of radiation)</option>
            <option value="3" ${isSel(3)}>condensation - (5s freeze)</option>
            <option value="4" ${isSel(4)}>ion implantation - (+13 energy)</option>
            <option value="6" ${isSel(6)}>polymer reinforcement - (1.6x duration)</option>
            <option value="7" ${isSel(7)}>functionalization - (2.5x velocity)</option>
            <option value="8" ${isSel(8)}>active laser medium - (2s laser)</option>
        </select>`;
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> you can select a <strong data-help='foam'>foam</strong> <strong>effect</strong><br>${menu}`;
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isInput: true,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.nanoparticles = Math.ceil(7 * Math.random())

        },
        remove() { tech.nanoparticles = null }
    },
    {
        name: "cavitation",
        description: "<strong>25%</strong> chance to discharge a huge <strong data-help='foam'>foam</strong> bubble<br><strong>2x</strong> <strong data-help='foam'>foam</strong> gun <strong>recoil</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.hasFoamSourceCheck()
        },
        requires: "foam",
        effect() {
            tech.isFoamCavitation = true;
            b.guns[8].knockBack = 0.001
        },
        remove() {
            tech.isFoamCavitation = false;
            b.guns[8].knockBack = 0.0005
        }
    },
    {
        name: "foam fractionation",
        description: "if you have below <strong>300</strong> <strong class='color-ammo'>ammo</strong><br><strong>2x</strong> <strong data-help='foam'>foam</strong> bubble <strong>size</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("foam")
        },
        requires: "foam",
        effect() {
            tech.isAmmoFoamSize = true
        },
        remove() {
            tech.isAmmoFoamSize = false;
        }
    },
    {
        name: "laminar flow",
        description: "<strong data-help='foam'>foam</strong> bubbles are <strong>identical</strong> and <strong>fall</strong> faster<br><strong>2x</strong> velocity, <strong>2x</strong> <strong class='color-s' data-help='slow'>slow</strong>, <strong>1.3x</strong> duration",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("foam") && !tech.isFoamBubble && !tech.isFoamAerosol
        },
        requires: "foam, not surface tension, aerosol",
        effect() {
            tech.isLaminarFoam = true
        },
        remove() {
            tech.isLaminarFoam = false
        }
    },
    {
        name: "ideal gas law",
        description: `<strong>6x</strong> <strong data-help='foam'>foam</strong> <strong class='color-ammo'>ammo</strong> per ${powerUps.orb.ammo(1)}`, //remove <strong>all</strong> current <strong data-help='foam'>foam</strong> <strong class='color-ammo'>ammo</strong><br>
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("foam") && !tech.isEnergyNoAmmo
        },
        requires: "foam, not non-renewables",
        // ammoLost: 0,
        effect() {
            b.guns[8].ammoPack *= 6;
            // this.ammoLost = b.guns[8].ammo
            // b.guns[8].ammo = 0
            simulation.updateGunHUD()
        },
        remove() {
            if (this.count) {
                b.guns[8].ammoPack /= 6
                // b.guns[8].ammo += this.ammoLost
                simulation.updateGunHUD()
            }
        }
    },
    {
        name: "pressure vessel",
        description: "build up <strong>charge</strong> while firing <strong data-help='foam'>foam</strong><br>after firing <strong>discharge</strong> <strong data-help='foam'>foam</strong> bubbles",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("foam")
        },
        requires: "foam",
        effect() {
            tech.isFoamPressure = true;
            b.guns[8].chooseFireMethod()
        },
        remove() {
            tech.isFoamPressure = false;
            b.guns[8].chooseFireMethod()
        }
    },
    {
        name: "capacitor bank",
        descriptionFunction() {
            return `<strong>charge</strong> effects build up almost <strong>instantly</strong><br><em style='font-size:85%;'><strong class='block' data-help='block'>blocks</strong>, ${tech.haveGunCheck("foam", false) ? "<strong data-help='foam'>foam</strong>" : "foam"}, ${tech.isPlasmaBall ? "<strong>plasma ball</strong>" : "plasma ball"}, ${tech.isRailGun ? "<strong>railgun</strong>" : "railgun"}, ${tech.isPulseLaser ? "<strong>pulse</strong>" : "pulse"}, ${tech.isTokamak ? "<strong>tokamak</strong>" : "tokamak"}</em>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.blockDamage > 0.075 || tech.isRailGun || (tech.haveGunCheck("foam") && tech.isFoamPressure) || tech.isTokamak || tech.isPulseLaser || tech.isPlasmaBall
        },
        requires: "mass driver, railgun, foam, pressure vessel, pulse, tokamak, plasma ball",
        effect() {
            tech.isCapacitor = true;
        },
        remove() {
            tech.isCapacitor = false;
        }
    },
    {
        name: "Bitter electromagnet",
        descriptionFunction() {
            const chargeSpeed = rate => 1 - Math.min(0.998, 0.94 + 0.05 * rate) //matches the charge smoothing in railDo
            const total = text => this.count ? `<em style ="float: right;">(${text})</em>` : "" //totals for the stacks you have, compared to none
            //each stack slows charging a bit more than the last, so the main text is the first stack and the total shows where you are
            return `<strong>${(chargeSpeed(0.97 * 1.06) / chargeSpeed(0.97)).toFixed(2)}x</strong> <strong>railgun</strong> charge rate${total((chargeSpeed(tech.railChargeRate) / chargeSpeed(0.97)).toFixed(2) + "x")}<br><strong>2x</strong> ${b.guns[9].harpoonName()} density and <strong class='color-d' data-help='damage'>damage</strong>${total((1 + this.count) + "x")}`
        },
        isGunTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon") && tech.isRailGun
        },
        requires: "harpoon, railgun",
        effect() {
            tech.railChargeRate *= 1.06
            tech.harpoonDensity += 0.007
        },
        remove() {
            tech.railChargeRate = 0.97;
            tech.harpoonDensity = b.guns[9].mode === "railgun" ? 0.007 : 0.004
        }
    },
    {
        name: "railgun",
        descriptionFunction() {
            return `<strong>hold</strong> and <strong>release</strong> fire to launch ${b.guns[9].harpoonName()}<br>but, ${b.guns[9].harpoonName()} can't <strong>retract</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon") && !tech.isUHMWPE && !tech.isHarpoonPowerUp && !tech.isBoostReplaceAmmo && !tech.isBreakHarpoon
        },
        requires: "harpoon, not UHMWPE, induction furnace, quasiparticles, wear",
        ammoBonus: 9,
        effect() {
            tech.isRailGun = true;
            b.guns[9].setMode("railgun") //3x ammo per pack, 6x ammo, and denser harpoons, switch back to stab from the drop down when paused
        },
        remove() {
            tech.isRailGun = false;
            if (this.count > 0) b.guns[9].setMode(b.guns[9].mode)
        }
    },
    {
        name: "alternator",
        descriptionFunction() {
            return `your ${b.guns[9].harpoonName()} <strong>swings</strong> in an <strong>arc</strong><br><strong>0.05x</strong> ${b.guns[9].harpoonName()} <strong class='energy' data-help='energy'>energy</strong> cost` //when paused, a drop down on the harpoon picks stab, sweep, or railgun
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.haveGunCheck("harpoon")
        },
        requires: "harpoon",
        effect() {
            tech.isRailEnergy = true;
            if (b.guns[9].mode !== "railgun") b.guns[9].setMode("sweep") //taking alternator means you want to swing, switch back to stab from the drop down when paused
        },
        remove() {
            tech.isRailEnergy = false;
            if (this.count) b.guns[9].setMode(b.guns[9].mode)
        }
    },
    {
        name: "autonomous defense",
        descriptionFunction() {
            return `if you <strong>collide</strong> with a mob<br>fire ${b.guns[9].harpoonName()} at nearby mobs`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon")
        },
        requires: "harpoon",
        effect() {
            tech.isHarpoonDefense = true
        },
        remove() {
            tech.isHarpoonDefense = false
        }
    },
    {
        name: "rebar",
        descriptionFunction() {
            return `use ${this.removeAmmo} <strong class='color-ammo'>ammo</strong> to forge <strong>harpoon</strong> into <strong>rebar</strong><br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> and mass`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        removeAmmo: 30,
        allowed() {
            return tech.haveGunCheck("harpoon") && (build.isExperimentSelection || b.guns[9].ammo >= this.removeAmmo)
        },
        requires: "harpoon",
        effect() {
            let i, len
            tech.isRebar = true;
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "harpoon") {
                    b.guns[i].ammo -= this.removeAmmo
                    if (b.guns[i].ammo < 0) b.guns[i].ammo = 0
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        remove() {
            let i, len
            tech.isRebar = false;
            if (this.count) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "harpoon") {
                        b.guns[i].ammo += this.removeAmmo
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
        }
    },
    {
        name: "maul",
        descriptionFunction() {
            return `use ${this.removeAmmo} <strong class='color-ammo'>ammo</strong> to forge <strong>rebar</strong> into a <strong>maul</strong><br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> and mass`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 4,
        frequencyDefault: 4,
        removeAmmo: 30,
        allowed() {
            return tech.haveGunCheck("harpoon") && (build.isExperimentSelection || b.guns[9].ammo >= this.removeAmmo) && tech.isRebar
        },
        requires: "harpoon, rebar",
        effect() {
            let i, len
            tech.isMaul = true;
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "harpoon") {
                    b.guns[i].ammo -= this.removeAmmo
                    if (b.guns[i].ammo < 0) b.guns[i].ammo = 0
                    simulation.updateGunHUD();
                    break
                }
            }
        },
        remove() {
            let i, len
            tech.isMaul = false;
            if (this.count) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "harpoon") {
                        b.guns[i].ammo += this.removeAmmo
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
        }
    },
    {
        name: "wear",
        descriptionFunction() {
            //<strong>2x</strong> ${b.guns[9].harpoonName()} <strong class='color-d' data-help='damage'>damage</strong>
            return `<strong>2x</strong> ${b.guns[9].harpoonName()} <span class='color-fire-rate' data-help='fire-rate'>fire rate</span><br><strong>10%</strong> chance to <strong>break</strong> on mobs, <strong>-1</strong> <strong class='color-ammo'>ammo</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon") && !tech.isRailGun
        },
        requires: "harpoon, not railgun",
        effect() {
            tech.isBreakHarpoon = true;
        },
        remove() {
            tech.isBreakHarpoon = false;
        }
    },
    {
        name: "spalling",
        descriptionFunction() {
            return `if your ${b.guns[9].harpoonName()} <strong>breaks</strong> after hitting mobs<br>spawn metal <strong>fragments</strong> and ${powerUps.orb.research(2)}${powerUps.orb.boost(1)}`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 4,
        frequencyDefault: 4,
        allowed() {
            return tech.haveGunCheck("harpoon") && tech.isBreakHarpoon
        },
        requires: "harpoon, wear",
        effect() {
            tech.isBreakHarpoonGain = true;
        },
        remove() {
            tech.isBreakHarpoonGain = false;
        }
    },
    {
        name: "Bessemer process",
        descriptionFunction() {
            const scale = b.guns[9].mode === "railgun" ? 0.07 : 0.1 //matches harpoonSize in railDo and harpoonFire
            return `<strong>${(1 + scale * Math.sqrt(b.guns[9].ammo)).toFixed(2)}x</strong> ${b.guns[9].harpoonName()} size and <strong class='color-d' data-help='damage'>damage</strong><br><em>(effect scales by ${scale} √<strong class='color-ammo'>ammo</strong>)</em>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon") && !tech.isShieldPierce
        },
        requires: "harpoon, not ceramics",
        effect() {
            tech.isLargeHarpoon = true;
        },
        remove() {
            tech.isLargeHarpoon = false;
        }
    },
    {
        name: "smelting",
        descriptionFunction() {
            return `forge <strong>${this.removeAmmo()}</strong> <strong class='color-ammo'>ammo</strong> into a new ${b.guns[9].harpoonName()}<br>fire <strong>+1</strong> ${b.guns[9].harpoonName()} with each shot`
        },
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        ammoRemoved: 0,
        removeAmmo() {
            return (b.guns[9].mode === "railgun" ? 5 : 1) * (2 + 2 * this.count)
        },
        allowed() {
            return tech.haveGunCheck("harpoon") && (build.isExperimentSelection || b.guns[9].ammo >= this.removeAmmo())
        },
        requires: "harpoon",
        effect() {
            let i, len
            for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                if (b.guns[i].name === "harpoon") {
                    const removeAmmo = this.removeAmmo()
                    this.ammoRemoved += removeAmmo
                    b.guns[i].ammo -= removeAmmo
                    if (b.guns[i].ammo < 0) b.guns[i].ammo = 0
                    simulation.updateGunHUD();
                    tech.extraHarpoons++;
                    break
                }
            }
        },
        remove() {
            let i, len
            if (tech.extraHarpoons) {
                for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    if (b.guns[i].name === "harpoon") {
                        b.guns[i].ammo += this.ammoRemoved
                        simulation.updateGunHUD();
                        break
                    }
                }
            }
            this.ammoRemoved = 0
            tech.extraHarpoons = 0;
        }
    },
    {
        name: "UHMWPE",
        descriptionFunction() {
            return `<strong>${(1 + 0.013 * Math.min(110, b.guns[9].ammo)).toFixed(2)}x</strong> ${b.guns[9].harpoonName()} rope length<br><em>(effect scales with <strong class='color-ammo'>ammo</strong>, up to 110)</em>` //matches totalCycles in harpoonFire
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("harpoon") && !tech.isRailGun
        },
        requires: "harpoon, not railgun",
        effect() {
            tech.isUHMWPE = true;
        },
        remove() {
            tech.isUHMWPE = false;
        }
    },
    {
        name: "induction furnace",
        descriptionFunction() {
            return `<strong>1.8x</strong> ${b.guns[9].harpoonName()}/<strong>grapple</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>8</strong> seconds<br>after using them to collect <strong>power ups</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return ((tech.haveGunCheck("harpoon") && !tech.isRailGun) || m.fieldMode === 10) && !tech.isHarpoonFullHealth
        },
        requires: "harpoon, grappling hook, not railgun, brittle",
        effect() {
            tech.isHarpoonPowerUp = true
        },
        remove() {
            tech.isHarpoonPowerUp = false
            tech.harpoonPowerUpCycle = 0
        }
    },
    {
        name: "brittle",
        descriptionFunction() {
            return `<strong>2.2x</strong> ${b.guns[9].harpoonName()}/<strong>grapple</strong> <strong class='color-d' data-help='damage'>damage</strong><br>to mobs at max <strong>durability</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("harpoon") || m.fieldMode === 10) && !tech.isHarpoonPowerUp
        },
        requires: "harpoon, grappling hook, not induction furnace",
        effect() {
            tech.isHarpoonFullHealth = true
        },
        remove() {
            tech.isHarpoonFullHealth = false
        }
    },
    {
        name: "quasiparticles",
        descriptionFunction() {
            // return `convert current and future ${powerUps.orb.ammo(1)} into ${powerUps.orb.boost(1)}<br>that give <strong>${(1 + powerUps.boost.damage).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>${(powerUps.boost.duration / 60).toFixed(0)}</strong> seconds</span>`
            return `convert current and future ${powerUps.orb.ammo(1)}<br>into one of [${powerUps.orb.coupling(1)} ${powerUps.orb.boost(1)} ${powerUps.orb.Casimir(1)} ${powerUps.orb.research(1)} ${powerUps.orb.heal(1)} ${powerUps.orb.qubit(1)}]<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span>`
        },
        cost: 2,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBadRandomOption: true,
        allowed() {
            return (tech.haveGunCheck("wave") || tech.haveGunCheck("laser") || (tech.haveGunCheck("harpoon") && !tech.isRailGun)) && powerUps.research.count > 1
        },
        requires: "harpoon, laser, wave, not railgun, non-renewables",
        effect() {
            powerUps.research.expend(this.cost)
            tech.isBoostReplaceAmmo = true
            for (let i = powerUp.length - 1; i > -1; i--) {
                if (powerUp[i].name === "ammo") {
                    const items = ["coupling", "boost", "Casimir", "research", "heal", "qubit"]
                    powerUps.spawn(powerUp[i].position.x + 50 * (Math.random() - 0.5), powerUp[i].position.y + 50 * (Math.random() - 0.5), items[Math.floor(Math.random() * items.length)]);
                    Matter.Composite.remove(engine.world, powerUp[i]);
                    powerUp.splice(i, 1);
                }
            }

        },
        remove() {
            tech.isBoostReplaceAmmo = false
            if (this.count > 0) powerUps.research.changeRerolls(this.cost)
        }
    },
    {
        name: "optical tweezers",
        descriptionFunction() {
            return `collect <strong>power ups</strong> hit by your <strong class='color-laser' data-help='laser'>laser</strong><br>and generate <strong>+80</strong> <strong class='energy' data-help='energy'>energy</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("laser") && !tech.isPulseLaser) || tech.isLaserWire
        },
        requires: "fiber optics, laser gun, not pulse",
        effect() {
            tech.isLaserGrabPowerUp = true

        },
        remove() {
            tech.isLaserGrabPowerUp = false
        }
    },
    {
        name: "optical amplifier",
        description: `gain <strong>3</strong> random <strong class='color-laser' data-help='laser'>laser</strong> ${powerUps.orb.gunTech()}<br><strong class='color-laser' data-help='laser'>laser</strong> only turns <strong>off</strong> if you have no <strong class='energy' data-help='energy'>energy</strong>`,
        // isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isInstant: true,
        allowed() {
            return tech.haveGunCheck("laser") && !tech.isPulseLaser
        },
        requires: "laser gun, not pulse",
        effect() {
            requestAnimationFrame(() => {
                let techGiven = 0
                for (let j = 0; j < 3; j++) {
                    const names = ["lens", "compound lens", "arc length", "acousto-optic modulator", "infrared diode", "free-electron laser", "dye laser", "relativistic momentum", "specular reflection", "optical cavity", "diffraction grating", "diffuse beam", "output coupler", "slow light", "laser-bot", "laser-bot upgrade", "collimator", "optical tweezers"]
                    //convert names into indexes
                    const options = []
                    for (let i = 0; i < names.length; i++) {
                        for (let k = 0; k < tech.tech.length; k++) {
                            if (tech.tech[k].name === names[i]) {
                                options.push(k)
                                break
                            }
                        }
                    }
                    //remove options that don't meet requirements
                    for (let i = options.length - 1; i > -1; i--) {
                        const index = options[i]
                        if (!(tech.tech[index].count < tech.tech[index].maxCount) || !tech.tech[index].allowed()) {
                            options.splice(i, 1);
                        }
                    }
                    //pick one option
                    if (options.length) {
                        const index = options[Math.floor(Math.random() * options.length)]
                        simulation.inGameConsole(`<span class='color-var'>tech</span>.giveTech("<span class='color-text'>${tech.tech[index].name}</span>") <em>//optical amplifier</em>`, 360);
                        tech.giveTech(index)
                        techGiven++
                    }
                }
                if (techGiven > 0) {
                    tech.isStuckOn = true
                } else { //eject if none found
                    simulation.inGameConsole(`0 <span class='color-var'>tech</span> found <em>//optical amplifier</em>`);
                    const loop = () => {
                        if (!simulation.paused && m.alive) {
                            for (let i = 0; i < tech.tech.length; i++) {
                                if (tech.tech[i].name === this.name) powerUps.ejectTech(i)
                            }
                            return
                        }
                        requestAnimationFrame(loop);
                    }
                    requestAnimationFrame(loop);
                }
            });
        },
        remove() {
            tech.isStuckOn = false
        }
    },
    {
        name: "relativistic momentum",
        description: "<strong class='color-laser' data-help='laser'>lasers</strong> push mobs and <strong class='block' data-help='block'>blocks</strong><br><strong>0.1x</strong> <strong class='explode' data-help='explode'>explosion</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser") || tech.isLaserBotUpgrade || tech.isLaserField || (tech.isLaserShot && tech.haveGunCheck("shotgun"))
        },
        requires: "laser",
        effect() {
            tech.isLaserPush = true;
        },
        remove() {
            tech.isLaserPush = false;
        }
    },
    {
        name: "iridescence",
        descriptionFunction() {
            return `if <strong class='color-laser' data-help='laser'>laser</strong> beams hit mobs near their <strong>center</strong><br>${tech.isPulseLaser ? "<strong>2x</strong> pulse <strong class='explode' data-help='explode'>explosion</strong> radius" : "<strong>2x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong>"}`
        },
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser") || tech.isLaserBotUpgrade || (tech.haveGunCheck("mine") && tech.isLaserMine) || (tech.isLaserShot && tech.haveGunCheck("shotgun"))
        },
        requires: "laser",
        effect() {
            tech.laserCrit += 1;
        },
        remove() {
            tech.laserCrit = 0;
        }
    },
    {
        name: "lens",
        descriptionFunction() {
            return `<strong>${(b.guns[11].lensDamageOn).toFixed(1)}x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong> if it passes<br>through a revolving <strong>${(b.guns[11].arcRange / Math.PI * 360).toFixed(1)}°</strong> arc circular lens`
        },
        // description: "<strong>3x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong> if it passes<br>through a revolving <strong>90°</strong> arc circular lens", //<span style='font-size: 125%;'>π</span> / 2</strong>
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser")
        },
        requires: "laser",
        effect() {
            tech.isLaserLens = true
            b.guns[11].chooseFireMethod()
        },
        remove() {
            tech.isLaserLens = false
            b.guns[11].chooseFireMethod()
        }
    },
    {
        name: "compound lens",
        descriptionFunction() {
            return `<strong>1.25x</strong> <strong class='color-laser' data-help='laser'>laser</strong> lens <strong class='color-d' data-help='damage'>damage</strong><br><strong>+45°</strong> lens arc <em style ="float: right;">(${(b.guns[11].lensDamageOn).toFixed(1)}x damage, ${(b.guns[11].arcRange / Math.PI * 360).toFixed(1)}° arc)</em>`
            // return `increase <strong class='color-laser' data-help='laser'>laser</strong> lens <strong class='color-d' data-help='damage'>damage</strong> from <strong style="text-decoration: line-through;">3x</strong> to <strong>${(b.guns[11].lensDamageOn + 0.8).toFixed(2)}x</strong><br><strong>+30°</strong> lens arc <em style ="float: right;">(${(b.guns[11].arcRange / Math.PI * 180 * 2 + 30).toFixed(0)}° / 360°)</em>`
        },
        // description: `<strong>1.25x</strong> <strong class='color-laser' data-help='laser'>laser</strong> lens <strong class='color-d' data-help='damage'>damage</strong><br><strong>+45°</strong> lens arc <em style ="float: right;">(${(b.guns[11].arcRange).toFixed(1)}°,${(b.guns[11].lensDamageOn).toFixed(1)} dmg)</em>`,
        isGunTech: true,
        maxCount: 6,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser") && tech.isLaserLens
        },
        requires: "lens",
        effect() {
            b.guns[11].arcRange += 45 * Math.PI / 180 / 2
            b.guns[11].lensDamageOn *= 1.25
        },
        remove() {
            b.guns[11].arcRange = 90 * Math.PI / 180 / 2 //0.78 divded by 2 because of how it's drawn
            b.guns[11].lensDamageOn = 3
        }
    },
    {
        name: "specular reflection",
        descriptionFunction() {
            return tech.isPulseLaser ? "<strong>+2</strong> pulse reflections<br><strong>3</strong> explosions initially, <strong>2</strong> on the first bounce, then <strong>1</strong>" : "<strong>+2</strong> <strong class='color-laser' data-help='laser'>laser</strong> beam reflections"
        },
        isGunTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("laser") || (tech.haveGunCheck("mine") && tech.isLaserMine) || tech.isLaserBotUpgrade || tech.isLaserField || (tech.isLaserShot && tech.haveGunCheck("shotgun"))) && !tech.isWideLaser && !tech.historyLaser
        },
        requires: "laser, not diffuse beam, slow light",
        effect() {
            tech.laserReflections += 2;
        },
        remove() {
            tech.laserReflections = 2;
        }
    },
    {
        name: "optical cavity",
        description: "<strong class='color-laser' data-help='laser'>laser</strong> reflections increase <strong class='color-d' data-help='damage'>damage</strong><br>by <strong>1.5x</strong> after each reflection",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("laser") || (tech.haveGunCheck("mine") && tech.isLaserMine) || tech.isLaserBotUpgrade || tech.isLaserField || (tech.isLaserShot && tech.haveGunCheck("shotgun"))) && tech.laserReflections > 2 && !tech.isWideLaser && !tech.isPulseLaser
        },
        requires: "laser, specular reflection, not diffuse beam, pulse",
        effect() {
            tech.isLaserReflectDamage = true;
        },
        remove() {
            tech.isLaserReflectDamage = false;
        }
    },
    {
        name: "diffraction grating",
        description: `<strong>+1</strong> diverging <strong class='color-laser' data-help='laser'>laser</strong> beam`,
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (tech.haveGunCheck("laser") && !tech.isWideLaser && !tech.historyLaser) || (tech.isLaserShot && tech.haveGunCheck("shotgun"))
        },
        requires: "laser gun, not diffuse beam, slow light",
        effect() {
            tech.beamSplitter++
            b.guns[11].chooseFireMethod()
        },
        remove() {
            if (tech.beamSplitter !== 0) {
                tech.beamSplitter -= this.count
                b.guns[11].chooseFireMethod()
            }

        }
    },
    {
        name: "collimator",
        description: `<strong>+1</strong> <strong class='color-laser' data-help='laser'>laser</strong> beam<br>align diverging <strong class='color-laser' data-help='laser'>laser</strong> beams to be <strong>parallel</strong>`,
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser") && !tech.isWideLaser && !tech.historyLaser && tech.beamSplitter > 0 && !tech.isPulseLaser
        },
        requires: "laser gun, diffraction, not diffuse beam, slow light, pulse",
        effect() {
            tech.beamSplitter++
            tech.isBeamCollimator = true
            b.guns[11].chooseFireMethod()
        },
        remove() {
            tech.isBeamCollimator = false
            if (tech.beamSplitter > 0) tech.beamSplitter--
            b.guns[11].chooseFireMethod()
        }
    },
    {
        name: "diffuse beam",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Diffuser_(optics)' class="link">diffuse beam</a>`,
        descriptionFunction() {
            return tech.isPulseLaser ? "fire <strong>10</strong> parallel <strong class='color-laser' data-help='laser'>pulse</strong> beams with no reflections<br><strong>0.45x</strong> <strong class='explode' data-help='explode'>explosion</strong> radius" : "your <strong class='color-laser' data-help='laser'>laser</strong> beam is <strong>wider</strong>, but it doesn't <strong>reflect</strong><br><strong>3.5x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong>"
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.haveGunCheck("laser") && tech.laserReflections < 3 && !tech.beamSplitter && !tech.historyLaser && !tech.isLaserReflectDamage
        },
        requires: "laser gun, not specular reflection, optical cavity, diffraction grating, slow light",
        effect() {
            if (tech.wideLaser === 0) tech.wideLaser = 3
            tech.isWideLaser = true;
            b.guns[11].chooseFireMethod()
        },
        remove() {
            if (tech.isWideLaser) {
                tech.isWideLaser = false;
                b.guns[11].chooseFireMethod()
            }
            tech.isWideLaser = false;
        }
    },
    {
        name: "output coupler",
        description: "<strong>1.5x</strong> <strong class='color-laser' data-help='laser'>laser</strong> beam <strong>width</strong><br><strong>1.5x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 99,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.haveGunCheck("laser") && tech.isWideLaser
        },
        requires: "laser gun, diffuse beam",
        effect() {
            tech.wideLaser += 2
            b.guns[11].chooseFireMethod()
        },
        remove() {
            if (tech.isWideLaser) {
                tech.wideLaser = 3
            } else {
                tech.wideLaser = 0
            }
            b.guns[11].chooseFireMethod()
        }
    },
    {
        name: "delayed-choice",
        description: "your <strong class='color-laser' data-help='laser'>laser</strong> fires a <strong>0.4</strong> second <strong>delayed</strong> beam<br>that does <strong>0.7x</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 9,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return tech.haveGunCheck("laser") && !tech.beamSplitter && !tech.isWideLaser
        },
        requires: "laser gun, not diffraction grating, diffuse beam",
        effect() {
            tech.historyLaser++
            b.guns[11].chooseFireMethod()
        },
        remove() {
            if (tech.historyLaser !== 0) {
                tech.historyLaser = 0
                b.guns[11].chooseFireMethod()
            }
            tech.historyLaser = 0
        }
    },
    {
        name: "acousto-optic modulator",
        descriptionFunction() {
            let menu = '';
            if (this.count && !this.isLost && tech.isPauseMenu()) {
                menu = `<select aria-label="laser wavelength" onclick="event.stopPropagation()" onchange="tech.inputHTML.tunableLaser(this.value)" style="float: right;"><option value="none" ${this.modes.some(name => tech.tech.find(item => item.name === name).count) ? '' : 'selected'}>None</option>${this.modes.map(name => `<option value="${name}" ${tech.tech.find(item => item.name === name).count ? 'selected' : ''} ${this.modeAllowed(name) ? '' : 'disabled'}>${name}</option>`).join('')}</select>`;
            }
            return `when <span class="color-paused" data-help="pause">PAUSED</span> select your <strong class='color-laser' data-help='laser'>laser</strong> <strong>wavelength</strong><br><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}${menu}`;
        },
        isGunTech: true,
        isInput: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        modes: ["infrared diode", "free-electron laser", "dye laser", "pulse"],
        mode: null,
        allowed() {
            return (tech.haveGunCheck("laser") || tech.isLaserBotUpgrade || tech.isLaserField) && !tech.isPulseLaser &&
                tech.laserDrain === 0.003 && !this.modes.some(name => tech.tech.find(item => item.name === name).count) &&
                (powerUps.research.count >= 2 || build.isExperimentSelection);
        },
        requires: "laser, 2 research, not pulse, infrared diode, free-electron laser, dye laser",
        modeAllowed(name) {
            return name !== "pulse" || (tech.haveGunCheck("laser") &&
                !tech.isStuckOn && !tech.isBeamCollimator && !tech.isLaserGrabPowerUp && !tech.isLaserReflectDamage);
        },
        setMode(name) {
            if ((name !== "none" && !this.modes.includes(name)) || !this.modeAllowed(name)) return;
            const selected = tech.tech.find(item => item.name === name);
            if (selected?.count && !this.modes.some(other => other !== name && tech.tech.find(item => item.name === other).count)) {
                this.mode = name;
                return;
            }
            for (const other of this.modes) {
                if (tech.tech.find(item => item.name === other).count) tech.removeTech(other, false);
            }
            if (name !== "none") tech.giveTech(name, true);
            this.mode = name === "none" ? null : name;
        },
        effect() {
            tech.isTunableLaser = true;
            this.mode = null;
            powerUps.research.expend(2);
        },
        remove() {
            if (this.mode) tech.removeTech(this.mode, false);
            this.mode = null;
            tech.isTunableLaser = false;
            if (this.count && m.alive) powerUps.research.changeRerolls(2);
        }
    },
    {
        name: "infrared diode",
        description: "<strong>0.4x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='energy' data-help='energy'>energy</strong> cost<br><em>infrared light is outside visual perception</em>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (tech.haveGunCheck("laser") || tech.isLaserBotUpgrade || (tech.haveGunCheck("mine") && tech.isLaserMine) || tech.isLaserField) && !tech.isTunableLaser && !tech.isPulseLaser && tech.laserDrain === 0.003
        },
        requires: "laser, not acousto-optic modulator, free-electron, pulse",
        effect() {
            tech.laserDrain *= 0.4; //100%-50%
            tech.laserColor = "rgba(255, 0, 0, 0.05)"//"transparent" //"rgb(255,0,20,0.02)"
            // tech.laserColorAlpha = "rgba(255,0,20,0.05)"
        },
        remove() {
            tech.laserDrain = 0.003;
            tech.laserColor = "#f00"
            tech.laserColorAlpha = "rgba(255, 0, 0, 0.5)"
        }
    },
    {
        name: "dye laser",
        description: "<strong>0.75x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='energy' data-help='energy'>energy</strong> cost<br><strong>1.25x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (tech.haveGunCheck("laser") || (tech.haveGunCheck("mine") && tech.isLaserMine) || tech.isLaserBotUpgrade || tech.isLaserField) && !tech.isTunableLaser && !tech.isPulseLaser && tech.laserDrain === 0.003
        },
        requires: "laser, not acousto-optic modulator, pulse, infrared diode",
        effect() {
            tech.laserDrain *= 0.75
            tech.laserDamage *= 1.25
            tech.laserColor = "rgb(0, 40, 255)"
            tech.laserColorAlpha = "rgba(0, 40, 255,0.5)"
        },
        remove() {
            tech.laserDrain = 0.003;
            tech.laserDamage = 0.18; //used in check on pulse and diode: tech.laserDamage === 0.18
            tech.laserColor = "#f00"
            tech.laserColorAlpha = "rgba(255, 0, 0, 0.5)"
        }
    },
    {
        name: "free-electron laser",
        description: "<strong>3x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='energy' data-help='energy'>energy</strong> cost<br><strong>3x</strong> <strong class='color-laser' data-help='laser'>laser</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (tech.haveGunCheck("laser") || (tech.haveGunCheck("mine") && tech.isLaserMine) || tech.isLaserBotUpgrade || tech.isLaserField) && !tech.isTunableLaser && !tech.isPulseLaser && tech.laserDrain === 0.003
        },
        requires: "laser, not acousto-optic modulator, pulse, infrared diode",
        effect() {
            tech.laserDrain *= 3
            tech.laserDamage *= 3
            tech.laserColor = "#83f"
            tech.laserColorAlpha = "rgba(136, 51, 255,0.5)"
        },
        remove() {
            tech.laserDrain = 0.003;
            tech.laserDamage = 0.18; //used in check on pulse and diode: tech.laserDamage === 0.18
            tech.laserColor = "#f00"
            tech.laserColorAlpha = "rgba(255, 0, 0, 0.5)"
        }
    },
    {
        name: "pulse",
        descriptionFunction() {
            return `charge your <strong class='energy' data-help='energy'>energy</strong> and release it as a<br><strong class='color-laser' data-help='laser'>laser</strong> pulse that initiates <strong>3</strong> <strong class='explode' data-help='explode'>explosions</strong>`
        },
        isGunTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isTunableLaser && tech.haveGunCheck("laser") && tech.laserDrain === 0.003 && !tech.isStuckOn && !tech.isBeamCollimator && !tech.isLaserGrabPowerUp && !tech.isLaserReflectDamage
        },
        requires: "laser gun, not acousto-optic modulator, free-electron laser, optical amplifier, optical cavity, collimator, tweezers",
        effect() {
            tech.isPulseLaser = true;
            b.guns[11].chooseFireMethod()
        },
        remove() {
            if (tech.isPulseLaser) {
                tech.isPulseLaser = false;
                b.guns[11].chooseFireMethod()
            }
            tech.isPulseLaser = false;
        }
    },
    //**************************************************
    //************************************************** field
    //************************************************** tech
    //**************************************************
    {
        name: "spherical harmonics",
        description: "<strong>standing wave</strong> shield <strong>radius</strong> is stable<br><strong>2x</strong> deflection <strong class='energy' data-help='energy'>energy</strong> efficiency", //<strong>standing wave</strong> oscillates in a 3rd dimension<br>
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1 && !tech.isLaserField
        },
        requires: "standing wave, not surface plasmons",
        effect() {
            tech.harmonics++
            m.fieldShieldingScale = 1.6 * Math.pow(0.5, (tech.harmonics - 2))
            m.harmonicShield = m.harmonicAtomic
        },
        remove() {
            tech.harmonics = 2
            if (m.fieldMode === 1) { //field tech is kept when you switch fields, so don't change another field's blocking cost
                m.fieldShieldingScale = 1.6 * Math.pow(0.5, (tech.harmonics - 2))
                m.harmonicShield = m.harmonic3Phase
            }
        }
    },
    {
        name: "superposition",
        descriptionFunction() {
            return `<strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong><br>while you have above <strong>200</strong> <strong class='energy' data-help='energy'>energy</strong>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1
        },
        requires: "standing wave",
        effect() {
            tech.isEnergyDefense = true
        },
        remove() {
            tech.isEnergyDefense = false
        }
    },
    {
        name: "surface plasmons",
        descriptionFunction() {
            return `<span style = 'font-size:95%;'>after <strong>deflecting</strong> a mob drains all your <strong class='energy' data-help='energy'>energy</strong> emit <strong class='color-laser' data-help='laser'>lasers</strong><br>
        duration proportional to max <strong class='energy' data-help='energy'>energy</strong><em style ="float: right;">(${((20 + Math.floor(m.maxEnergy * 30 * 0.0018 / tech.laserDrain)) / 60).toFixed(1)} seconds)</em></span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1 && tech.harmonics === 2
        },
        requires: "standing wave",
        effect() {
            tech.isLaserField = true
        },
        remove() {
            tech.isLaserField = false
        }
    },
    {
        name: "zero point energy",
        description: `<strong>+166</strong> max <strong class='energy' data-help='energy'>energy</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (m.fieldMode === 1 || m.fieldMode === 8) && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        requires: "standing wave, pilot wave",
        effect() {
            tech.harmonicEnergy = 1.66
            m.setMaxEnergy()
            powerUps.research.expend(2)
        },
        remove() {
            tech.harmonicEnergy = 0;
            m.setMaxEnergy()
            if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "expansion",
        description: "using standing wave <strong>expands</strong> its <strong>radius</strong><br><strong>+100</strong> max <strong class='energy' data-help='energy'>energy</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1
        },
        requires: "standing wave",
        effect() {
            tech.isStandingWaveExpand = true
            m.setMaxEnergy()
            // m.fieldShieldingScale = (tech.isStandingWaveExpand ? 0.9 : 1.6) * Math.pow(0.6, (tech.harmonics - 2))
        },
        remove() {
            tech.isStandingWaveExpand = false
            m.setMaxEnergy()
            // m.fieldShieldingScale = (tech.isStandingWaveExpand ? 0.9 : 1.6) * Math.pow(0.6, (tech.harmonics - 2))
            m.harmonicRadius = 1
        }
    },
    {
        name: "electronegativity",
        descriptionFunction() {
            return `<strong>1.2x</strong> <strong class='color-d' data-help='damage'>damage</strong> per <strong>100</strong> <strong class='energy' data-help='energy'>energy</strong><br><em style ="float: right;">(${(1 + 0.2 * m.energy).toFixed(2)}x at current energy, ${(1 + 0.2 * m.maxEnergy).toFixed(2)}x at max energy)</em>`
        },
        // description: "<strong>+1%</strong> <strong class='color-d' data-help='damage'>damage</strong> per <strong>8</strong> stored <strong class='energy' data-help='energy'>energy</strong>",
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1 || m.fieldMode === 9 || m.fieldMode === 8
        },
        requires: "standing wave, wormhole, pilot wave",
        effect() {
            tech.energyDamage++
        },
        remove() {
            tech.energyDamage = 0;
        }
    },
    {
        name: "bremsstrahlung",
        description: "<strong>deflecting</strong> with your <strong>field</strong><br>does <strong class='color-d' data-help='damage'>damage</strong> to mobs",
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 1 || m.fieldMode === 2
        },
        requires: "standing wave, perfect diamagnetism",
        effect() {
            tech.deflectDmg += 5 //if you change this value also update the for loop in the electricity graphics in m.pushMass
        },
        remove() {
            tech.deflectDmg = 0;
        }
    },
    {
        name: "cherenkov radiation", //<strong>deflecting</strong> and <strong class='block' data-help='block'>blocks</strong>
        description: "bremsstrahlung's effects are <strong class='color-p' data-help='radioactive'>radioactive</strong><br><strong>2.5x</strong> <strong class='color-d' data-help='damage'>damage</strong> over <strong>3</strong> seconds",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 1 || m.fieldMode === 2) && tech.deflectDmg
        },
        requires: "bremsstrahlung",
        effect() {
            tech.isBlockRadiation = true
        },
        remove() {
            tech.isBlockRadiation = false;
        }
    },
    {
        name: "flux pinning",
        descriptionFunction() {
            const infoText = this.count ? `<em style ="float: right;">(${Math.round(tech.stunField / 60)} seconds)</em>` : ""
            return `<strong>deflected</strong> mobs are <strong>stunned</strong> for <strong>4</strong> seconds<br>${infoText}`
        },
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 2 || m.fieldMode === 1 || m.fieldMode === 4
        },
        requires: "a field that can block",
        effect() {
            tech.stunField += 240;
        },
        remove() {
            tech.stunField = 0;
        }
    },
    {
        name: "paramagnetism",
        description: `activate <strong>perfect diamagnetism</strong> and<br>hold <strong>down</strong> to attract distant <strong class='block' data-help='block'>blocks</strong>`, // and <strong>release</strong> to launch
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 2
        },
        requires: "perfect diamagnetism",
        effect() {
            tech.isThrowBlocks = true;
        },
        remove() {
            tech.isThrowBlocks = false;
        }
    },
    {
        name: "Hall effect",
        description: "<strong>12x</strong> passive <strong class='energy' data-help='energy'>energy</strong> generation while<br><strong>falling</strong> and <strong>perfect diamagnetism</strong> is active",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 2 && !tech.isRay
        },
        requires: "perfect diamagnetism, not ray",
        effect() {
            tech.isFloatEnergy = true;
        },
        remove() {
            tech.isFloatEnergy = false;
        }
    },
    {
        name: "eddy current",
        descriptionFunction() {
            const push = tech.isRay ? "<strong>3x</strong> <strong>jump</strong> height off <strong>perfect diamagnetism</strong>" : "<strong>perfect diamagnetism</strong> pushes <strong>you</strong>" //tech: ray's line doesn't push, see m.jump()
            return `${push} and<br><strong class='color-s' data-help='slow'>slows</strong> nearby mobs, <strong>radius</strong> scales with <strong class='energy' data-help='energy'>energy</strong>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 2
        },
        requires: "perfect diamagnetism",
        effect() {
            tech.isPerfectBrake = true;
        },
        remove() {
            tech.isPerfectBrake = false;
        }
    },
    {
        name: "Meissner effect",
        descriptionFunction() {
            const field = m.fieldUpgrades[2]
            if (tech.isRay) {
                const length = field.rayLength ? `<em style ="float: right;">(${Math.round(field.rayLength(this.count))})</em>` : ""
                return `<strong>1.6x</strong> <strong>perfect diamagnetism</strong> length${length}`
            }
            const radius = Number((field.membraneRange(1) / field.membraneRange(0)).toFixed(2))
            const arc = Math.round(360 * (field.membraneArc(1) - field.membraneArc(0)))
            return `<strong>perfect diamagnetism</strong> is more <strong>aerostatic</strong><br><strong>${radius}x</strong> <strong>radius</strong> and <strong>+${arc}°</strong> circular <strong>arc</strong>`
        },
        isFieldTech: true,
        maxCount: 3,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return m.fieldMode === 2
        },
        requires: "perfect diamagnetism",
        effect() {
            tech.meissnerCount++
        },
        remove() {
            tech.meissnerCount = 0
        }
    },
    {
        name: "ray",
        description: "<strong>perfect diamagnetism</strong> is a <strong>straight line</strong> and<br><strong>solid</strong> after you release it, but no longer <strong>aerostatic</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return m.fieldMode === 2 && !tech.isFloatEnergy
        },
        requires: "perfect diamagnetism, not Hall effect",
        effect() {
            tech.isRay = true
        },
        remove() {
            tech.isRay = false
        }
    },
    {
        name: "radiative equilibrium",
        descriptionFunction() {
            return `after losing ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong> from collisions" : "<strong class='color-h' data-help='health'>health</strong>"}<br><strong>4x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>4</strong> seconds`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 8 || m.fieldMode === 3
        },
        requires: "negative mass, pilot wave",
        effect() {
            tech.isHarmDamage = true;
        },
        remove() {
            tech.isHarmDamage = false;
        }
    },
    {
        name: "dynamic equilibrium",
        descriptionFunction() {
            return `increase <strong class='color-d' data-help='damage'>damage</strong> by <strong>8x</strong> your<br>most recent ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"} loss
            <em style ="float: right;">(${(1 + (tech.lastHitDamage === 0 ? 8 : tech.lastHitDamage) * m.lastHit).toFixed(2)}x)</em>`
        },
        isFieldTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 8 || m.fieldMode === 3
        },
        requires: "negative mass, pilot wave",
        effect() {
            tech.lastHitDamage += 8;
        },
        remove() {
            tech.lastHitDamage = 0;
        }
    },
    {
        name: "neutronium",
        description: `<strong>0.8x</strong> <strong class="color-speed" data-help="movement">movement</strong> and <strong>jump</strong> height, but <br>while ${powerUps.orb.field()} is active <strong>0.05x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 3 && tech.negativeMassCost !== 0
        },
        requires: "negative mass, not equivalence principle",
        effect() {
            tech.isNeutronium = true
            tech.baseFx *= 0.86
            tech.baseJumpForce *= 0.87
            m.setMovement()
        },
        //also removed in m.setHoldDefaults() if player switches into a bad field
        remove() {
            tech.isNeutronium = false
            tech.baseFx = 0.08
            tech.baseJumpForce = 10.5
            m.setMovement()
        }
    },
    {
        name: "equivalence principle",
        description: `using <strong>negative mass</strong> doesn't cost <strong class='energy' data-help='energy'>energy</strong><br>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 3 && !tech.isNeutronium
        },
        requires: "negative mass, not neutronium",
        effect() {
            tech.negativeMassCost = 0
        },
        remove() {
            tech.negativeMassCost = 0.00035
        }
    },
    {
        name: "inertial mass",
        description: "<strong>negative mass</strong> effect is <strong>larger</strong> and<br>it makes you move <strong>faster</strong>",  //<br><strong class='block' data-help='block'>blocks</strong> also move <strong>horizontally</strong> with the field
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 3
        },
        requires: "negative mass",
        effect() {
            tech.isFlyFaster = true
        },
        remove() {
            tech.isFlyFaster = false;
        }
    },
    {
        name: "negative pressure",
        description: `<strong>nearby</strong> mobs with <strong>durability</strong> < <strong>60%</strong> take <strong>10x</strong> <strong class='color-d' data-help='damage'>damage</strong><br><em style ="float: right;">(nearby range is the same as <strong>negative mass</strong>)</em>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 3
        },
        requires: "negative mass",
        effect() {
            tech.isNegAura = true
        },
        remove() {
            tech.isNegAura = false;
        }
    },
    {
        name: "annihilation",
        description: "mobs you <strong>collide</strong> with are <strong>annihilated</strong><br><strong>–8</strong> <strong class='energy' data-help='energy'>energy</strong> each time",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 3 && !tech.isEnergyHealth
        },
        requires: "negative mass, not mass-energy",
        effect() {
            tech.isAnnihilation = true
        },
        remove() {
            tech.isAnnihilation = false;
        }
    },
    {
        name: "Newtons 1st law",
        descriptionFunction() {
            return `<strong class='color-defense' data-help='defense'>damage taken</strong> scales with your <strong class="color-speed" data-help="movement">speed</strong><br>up to <strong>0.05x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> at <strong>60</strong> <strong class="color-speed" data-help="movement">speed</strong> <em style ="float: right;">(${(1 - Math.min((tech.speedAdded + player.speed) * 0.01583, 0.95)).toFixed(2)}x)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode === 3 || m.fieldMode === 10
        },
        requires: "negative mass, grappling hook",
        effect() {
            tech.isSpeedHarm = true //max at speed = 60
        },
        remove() {
            tech.isSpeedHarm = false
        }
    },
    {
        name: "Newtons 2nd law",
        descriptionFunction() {
            return `<strong class='color-d' data-help='damage'>damage</strong> scales with your <strong class="color-speed" data-help="movement">speed</strong><br>up to <strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong> at <strong>60</strong> <strong class="color-speed" data-help="movement">speed</strong> <em style ="float: right;">(${(1 + Math.min(2, ((tech.speedAdded + player.speed) * 0.033))).toFixed(2)}x)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode === 3 || m.fieldMode === 10
        },
        requires: "negative mass, grappling hook",
        effect() {
            tech.isSpeedDamage = true //max at speed = 60
        },
        remove() {
            tech.isSpeedDamage = false
        }
    },
    {
        name: "MOND",
        descriptionFunction() {
            return `your <strong class="color-speed" data-help="movement">speed</strong> counts as <strong>+20</strong> higher<br><em>(for Newton's 1st and 2nd laws)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return tech.isSpeedDamage || tech.isSpeedHarm
        },
        requires: "Newtons 1st or 2nd law",
        effect() {
            tech.speedAdded = 20
        },
        remove() {
            tech.speedAdded = 0
        }
    },
    {
        name: "additive manufacturing",
        description: `hold <strong>crouch</strong> and use your ${powerUps.orb.field()}<br>to <strong class='color-print'>print</strong> a <strong class='block' data-help='block'>block</strong> and <strong>throw</strong> it`,
        //<br> with <strong>1.4x</strong> density, <strong class='color-d' data-help='damage'>damage</strong>, and launch speed
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 || m.fieldMode === 8) && !tech.isTokamak
        },
        requires: "molecular assembler, pilot wave, not tokamak",
        effect() {
            tech.isPrinter = true;
        },
        remove() {
            if (this.count > 0) m.holdingTarget = null;
            tech.isPrinter = false;
        }
    },
    {
        name: "working mass",
        // description: "molecular assembler <strong class='color-print'>prints</strong> one <strong class='block' data-help='block'>block</strong><br>to <strong>jump</strong> off while midair",
        descriptionFunction() {
            return `pressing <strong>jump</strong> in <strong>midair</strong><br>will <strong class='color-print'>print</strong> a <strong class='block' data-help='block'>block</strong> to <strong>jump</strong> off`
            // const fieldName = m.fieldMode === 8 ? "pilot wave" : "molecular assembler"
            // return `${fieldName} <strong class='color-print'>prints</strong> a <strong class='block' data-help='block'>block</strong><br>to <strong>jump</strong> off while midair`
        },
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 || m.fieldMode === 8)
        },
        requires: "molecular assembler, pilot wave",
        effect() {
            simulation.ephemera.push({
                name: "blockJump",
                saveType: "block jump",
                blockJumpPhase: 0,
                do() {
                    if (m.onGround && m.buttonCD_jump + 10 < m.cycle && !(m.lastOnGroundCycle + m.coyoteCycles > m.cycle)) this.blockJumpPhase = 0 //reset after touching ground or block
                    if (this.blockJumpPhase === 0 && !m.onGround && !input.up && m.buttonCD_jump + 10 < m.cycle) { //not pressing jump
                        this.blockJumpPhase = 1
                    } else if (this.blockJumpPhase === 1 && input.up && m.buttonCD_jump + 10 < m.cycle) { //2nd jump
                        this.blockJumpPhase = 2
                        let horizontalVelocity = 8 * m.walkDirection()  //ive player and block horizontal momentum

                        const radius = 25 + Math.floor(15 * Math.random())
                        const feet = m.near(0, 60 * player.scale + radius)
                        body[body.length] = Matter.Bodies.polygon(feet.x, feet.y, 4, radius, {
                            friction: 0.05,
                            frictionAir: 0.001,
                            collisionFilter: {
                                category: cat.body,
                                mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                            },
                            classType: "body",
                        });
                        const block = body[body.length - 1]
                        //mess with the block shape (this code is horrible)
                        Composite.add(engine.world, block); //add to world
                        lastTouchedBlock = block
                        const r1 = radius * (1 + 0.4 * Math.random())
                        const r2 = radius * (1 + 0.4 * Math.random())
                        let angle = Math.PI / 4
                        const vertices = []
                        for (let i = 0, len = block.vertices.length; i < len; i++) {
                            angle += 2 * Math.PI / len
                            vertices.push({ x: block.position.x + r1 * Math.cos(angle), y: block.position.y + r2 * Math.sin(angle) })
                        }
                        Matter.Body.setVertices(block, vertices)
                        // Matter.Body.setAngle(block, Math.PI / 4)
                        Matter.Body.setVelocity(block, m.toWorld(0.9 * m.side(player.velocity) - horizontalVelocity, 10));
                        Matter.Body.applyForce(block, m.pos, m.toWorld(0, m.jumpForce * 0.12 * Math.min(m.standingOn.mass, 5)));
                        if (tech.isBlockRestitution) {
                            block.restitution = 0.999 //extra bouncy
                            block.friction = block.frictionStatic = block.frictionAir = 0.001
                        }
                        if (tech.isAddBlockMass) m.growThrownBlock(block)
                        if (tech.isBlockAttract) b.magnetizeBlock(block)
                        //jump
                        m.lastOnGroundCycle = m.cycle;
                        m.buttonCD_jump = m.cycle; //can't jump again until 20 cycles pass
                        m.setVelocity(m.side(player.velocity) + horizontalVelocity, -7.5 + 0.25 * m.down(player.velocity));
                        m.setForce(m.side(player.force), -m.jumpForce); //player jump force
                        m.fieldUpgrades[4].endoThermic(0.6)
                    }
                },
            })
        },
        remove() {
            if (this.count) simulation.ephemera = simulation.ephemera.filter(effect => effect.name !== "blockJump") //each count adds a blockJump, remove them all
        }
    },
    {
        name: "exchange operator",
        description: `quickly tap <strong>down</strong> <strong>3</strong> times to <strong>swap</strong> places with the<br>last <strong class='block' data-help='block'>block</strong> you touched and generate <strong>100</strong> <strong class='energy' data-help='energy'>energy</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        keyLog: [null, null, null],
        keyLogCycle: [0, 0, 0],
        keyListener: null,
        allowed() {
            return (m.fieldMode === 2 || m.fieldMode === 4 || m.fieldMode === 8) && !tech.isEigenstate
        },
        requires: "perfect diamagnetism, molecular assembler, pilot wave, not eigenstate",
        effect() {
            tech.isTransposition = true
            m.damageReduction *= 0.5
            this.keyLog = [null, null, null]
            this.keyLogCycle = [0, 0, 0]
            const transposition = this
            simulation.ephemera.push({
                name: "transpositionTarget",
                do() {
                    const target = lastTouchedBlock
                    if (target && body.includes(target) && !target.isNotHoldable && !target.isInvulnerable) {
                        const vertices = target.vertices
                        ctx.save()
                        ctx.beginPath()
                        ctx.moveTo(vertices[0].x, vertices[0].y)
                        for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x, vertices[i].y)
                        ctx.closePath()
                        ctx.lineJoin = "round"
                        ctx.lineWidth = 10 + 5 * Math.sin(m.cycle * 0.06)
                        ctx.strokeStyle = `rgba(130,190,215,${0.48 + 0.10 * Math.sin(m.cycle * 0.06)})`
                        ctx.stroke()
                        ctx.lineWidth = 15
                        ctx.strokeStyle = `rgba(130,190,215,${0.23})`
                        ctx.stroke()
                        ctx.restore()
                    }
                }
            })
            this.keyListener = event => {
                if (event.repeat) return

                const sub = m.cycle - transposition.keyLogCycle[transposition.keyLogCycle.length - 1]
                if (sub < 60 || transposition.keyLogCycle[transposition.keyLogCycle.length - 1] === 0) {
                    transposition.keyLogCycle.shift()
                    transposition.keyLogCycle.push(m.cycle)
                    transposition.keyLog.shift()
                    transposition.keyLog.push(event.code)
                } else {
                    transposition.keyLog = [null, null, event.code]
                    transposition.keyLogCycle = [0, 0, m.cycle]
                }

                const patternA = ["ArrowDown", "ArrowDown", "ArrowDown"]
                const patternB = [input.key.down, input.key.down, input.key.down]
                const arraysEqual = (a, b) => a.length === b.length && a.every((value, i) => value === b[i])
                if (arraysEqual(transposition.keyLog, patternA) || arraysEqual(transposition.keyLog, patternB)) {
                    transposition.keyLog = [null, null, null]
                    transposition.keyLogCycle = [0, 0, 0]
                    const target = lastTouchedBlock
                    if (!target || !body.includes(target) || target.isNotHoldable || target.isInvulnerable) {
                        lastTouchedBlock = null
                        return
                    }

                    if (m.isHolding) m.drop()
                    const playerPosition = { x: player.position.x, y: player.position.y }
                    const playerVelocity = { x: player.velocity.x, y: player.velocity.y }
                    const targetPosition = { x: target.position.x, y: target.position.y }
                    const targetVelocity = { x: target.velocity.x, y: target.velocity.y }
                    const targetAngle = target.angle
                    const targetAngularVelocity = target.angularVelocity
                    const playerFeetY = playerBody.bounds.max.y
                    const wasCrouching = m.crouch
                    m.doCrouch()

                    const penetrationTolerance = 2
                    const positionOffsets = [
                        { x: 0, y: -8 },
                        { x: -8, y: -8 },
                        { x: 8, y: -8 },
                        { x: 0, y: -16 },
                        { x: -16, y: -8 },
                        { x: 16, y: -8 }
                    ]

                    // Test the cheapest crouched-player destination first, then nearby positions.
                    // Sensors are omitted because the head sensor is standing-height.
                    const bottomOffset = Math.max(playerBody.bounds.max.y, playerHead.bounds.max.y) - player.position.y
                    const firstPlayerDestination = {
                        x: target.position.x,
                        y: target.bounds.max.y - bottomOffset - 1
                    }
                    const playerHasSpace = () => Matter.Query.collides(playerBody, map)
                        .concat(Matter.Query.collides(playerHead, map))
                        .every(collision => collision.depth <= penetrationTolerance)
                    const playerDestinations = [{ x: 0, y: 0 }, ...positionOffsets]
                    let destination = null
                    for (let i = 0; i < playerDestinations.length; i++) {
                        const candidate = {
                            x: firstPlayerDestination.x + playerDestinations[i].x,
                            y: firstPlayerDestination.y + playerDestinations[i].y
                        }
                        Matter.Body.setPosition(player, candidate)
                        if (playerHasSpace()) {
                            destination = candidate
                            break
                        }
                    }
                    Matter.Body.setPosition(player, playerPosition)
                    const playerDestinationHasSpace = destination !== null
                    if (!playerDestinationHasSpace) destination = firstPlayerDestination

                    // Start with one foot-aligned query at the original orientation. Only if it
                    // fails do the more expensive offset and alternate-orientation searches.
                    let bestFailedPlacement = null
                    let bestFailedDepth = Infinity
                    const footAlignedDestination = () => {
                        const bottomOffset = target.bounds.max.y - target.position.y
                        return {
                            x: playerPosition.x,
                            y: playerFeetY - bottomOffset - 1
                        }
                    }
                    const hasAcceptableMapOverlap = () => {
                        const collisions = Matter.Query.collides(target, map)
                        const deepestCollision = collisions.reduce((depth, collision) => Math.max(depth, collision.depth), 0)
                        if (deepestCollision > penetrationTolerance && deepestCollision < bestFailedDepth) {
                            bestFailedDepth = deepestCollision
                            bestFailedPlacement = {
                                position: { x: target.position.x, y: target.position.y },
                                angle: target.angle
                            }
                        }
                        return deepestCollision <= penetrationTolerance
                    }
                    const tryNearbyPositions = baseDestination => {
                        for (let j = 0; j < positionOffsets.length; j++) {
                            Matter.Body.setPosition(target, {
                                x: baseDestination.x + positionOffsets[j].x,
                                y: baseDestination.y + positionOffsets[j].y
                            })
                            if (hasAcceptableMapOverlap()) return true
                        }
                        return false
                    }

                    Matter.Body.setAngle(target, targetAngle)
                    const firstBlockDestination = footAlignedDestination()
                    Matter.Body.setPosition(target, firstBlockDestination)
                    let blockHasSpace = hasAcceptableMapOverlap()

                    // Keep the original orientation for the first nearby-position search.
                    if (!blockHasSpace) blockHasSpace = tryNearbyPositions(firstBlockDestination)

                    // If needed, repeat the aligned and nearby checks at two orientations.
                    const alternateAngles = [targetAngle + Math.PI / 2, targetAngle - Math.PI / 2]
                    for (let i = 0; i < alternateAngles.length && !blockHasSpace; i++) {
                        Matter.Body.setAngle(target, alternateAngles[i])
                        const alternateDestination = footAlignedDestination()
                        Matter.Body.setPosition(target, alternateDestination)
                        blockHasSpace = hasAcceptableMapOverlap()
                        if (!blockHasSpace) blockHasSpace = tryNearbyPositions(alternateDestination)
                    }

                    // As a final fallback, start at the least-overlapping failed candidate and
                    // move the block out along the deepest collision normal before re-querying.
                    if (!blockHasSpace && bestFailedPlacement) {
                        Matter.Body.setAngle(target, bestFailedPlacement.angle)
                        Matter.Body.setPosition(target, bestFailedPlacement.position)
                        const maxNormalCorrections = 4
                        for (let i = 0; i < maxNormalCorrections && !blockHasSpace; i++) {
                            const collisions = Matter.Query.collides(target, map)
                                .filter(collision => collision.depth > penetrationTolerance)
                            if (!collisions.length) {
                                blockHasSpace = true
                                break
                            }
                            const deepest = collisions.reduce((best, collision) => collision.depth > best.depth ? collision : best)
                            const targetIsBodyA = deepest.bodyA === target || deepest.bodyA.parent === target
                            const direction = targetIsBodyA ? 1 : -1
                            const distance = Math.min(24, deepest.depth + 1)
                            Matter.Body.setPosition(target, {
                                x: target.position.x + direction * deepest.normal.x * distance,
                                y: target.position.y + direction * deepest.normal.y * distance
                            })
                            blockHasSpace = hasAcceptableMapOverlap()
                        }
                    }

                    // Every placement and collision-normal query failed. Use the expected swap
                    // position for ten game cycles before the failed swap is reversed below.
                    if (!blockHasSpace) {
                        Matter.Body.setAngle(target, targetAngle)
                        Matter.Body.setPosition(target, firstBlockDestination)
                    }
                    const swapHasSpace = playerDestinationHasSpace && blockHasSpace
                    simulation.translatePlayerAndCamera(destination)
                    Matter.Body.setVelocity(player, targetVelocity)
                    Matter.Body.setVelocity(target, playerVelocity)
                    if (swapHasSpace) {
                        lastTouchedBlock = null
                        simulation.nextStep(() => { //delay lets the energy graphic draw over the player
                            m.addEnergy(1)
                            for (let i = 0; i < 10; i++) simulation.energyGenGraphic()
                        });
                    } else {
                        simulation.ephemera.push({
                            count: 10,
                            do() {
                                this.count--
                                if (this.count <= 0) {
                                    simulation.translatePlayerAndCamera(playerPosition)
                                    Matter.Body.setVelocity(player, playerVelocity)
                                    if (body.includes(target)) {
                                        Matter.Body.setPosition(target, targetPosition)
                                        Matter.Body.setAngle(target, targetAngle)
                                        Matter.Body.setVelocity(target, targetVelocity)
                                        Matter.Body.setAngularVelocity(target, targetAngularVelocity)
                                        lastTouchedBlock = target
                                    } else {
                                        lastTouchedBlock = null
                                    }
                                    if (!wasCrouching) m.undoCrouch()
                                    simulation.removeEphemera(this)
                                }
                            }
                        })
                    }

                    simulation.ephemera.push({
                        from: { x: playerPosition.x, y: playerPosition.y },
                        to: { x: destination.x, y: destination.y },
                        count: 5,
                        do() {
                            this.count--
                            if (this.count < 0) simulation.removeEphemera(this)
                            ctx.beginPath()
                            ctx.moveTo(this.from.x, this.from.y)
                            ctx.lineTo(this.to.x, this.to.y)
                            ctx.lineWidth = 35
                            ctx.strokeStyle = "rgba(160,160,160,0.3)"
                            ctx.stroke()
                        }
                    })
                }
            }
            window.addEventListener("keydown", this.keyListener)
        },
        remove() {
            tech.isTransposition = false
            if (this.count) {
                m.damageReduction /= 0.5
                window.removeEventListener("keydown", this.keyListener)
                simulation.removeEphemera("transpositionTarget", true)
            }
            this.keyListener = null
        }
    },
    {
        name: "pair production",
        description: "after picking up a <strong>power up</strong><br><strong>+200</strong> <strong class='energy' data-help='energy'>energy</strong> and advance <strong>time</strong> <strong>0.3</strong> seconds",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 4 || m.fieldMode === 1 || m.fieldMode === 8) && !localSettings.isHideHUD
        },
        requires: "molecular assembler, pilot wave, standing wave, not performance mode",
        effect() {
            tech.isPairProduction = true // used in m.grabPowerUp
            m.addEnergy(2 * level.isReducedRegen)
            for (let i = 0; i < 2; i++)simulation.energyGenGraphic()
        },
        remove() {
            tech.isPairProduction = false;
        }
    },
    {
        name: "endothermic",
        description: `each time you <strong class='color-print'>print</strong> something also<br><strong class='color-print'>print</strong> <strong class='color-s' data-help='slow'>ice IX</strong> crystals for <strong>0</strong> <strong class='energy' data-help='energy'>energy</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 4
        },
        requires: "molecular assembler",
        effect() {
            tech.isEndothermic = true
        },
        remove() {
            tech.isEndothermic = false
        }
    },
    {
        name: "molecular machine",
        description: `molecular assembler <strong class='color-print'>prints</strong> randomly<br>at <strong>0.5x</strong> <strong class='energy' data-help='energy'>energy</strong> cost`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 4 && !tech.tech.some(t => t.isGunTech && t.count > 0)
        },
        requires: "molecular assembler, no gun tech",
        effect() {
            tech.isMolecularMachine = true
            simulation.molecularMode = 5 //random mode, so tech that need one bullet type no longer show up
        },
        remove() {
            tech.isMolecularMachine = false
            if (simulation.molecularMode === 5) simulation.molecularMode = Math.floor(5 * Math.random())
        }
    },
    {
        name: "electric generator",
        descriptionFunction() {
            const infoText = this.count ? `<em style ="float: right;">(+${Math.round(tech.deflectEnergy * 100)} energy)</em>` : ""
            return `<strong>molecular assembler</strong> generates <strong>+50</strong> <strong class='energy' data-help='energy'>energy</strong><br>each time it <strong>deflects</strong>${infoText}`
        },
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 4
        },
        requires: "molecular assembler",
        effect() {
            tech.deflectEnergy += 0.5;
        },
        remove() {
            tech.deflectEnergy = 0;
        }
    },
    {
        name: "technical intelligence",
        description: `<strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong> after you <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> ${powerUps.orb.gunTech()}<br> <strong>2x</strong> <em class='flicker'>chance</em> for ${powerUps.orb.gunTech()}`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 4 || m.fieldMode === 10 || m.fieldMode === 8
        },
        requires: "molecular assembler, grappling hook, pilot wave",
        effect() {
            tech.isTechInt = true
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isGunTech) tech.tech[i].frequency *= 2
            }

        },
        remove() {
            tech.isTechInt = false
            if (this.count) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].isGunTech) tech.tech[i].frequency /= 2
                }
            }
        }
    },
    {
        name: "tokamak",
        description: "<strong class='color-tokamak' data-help='tokamak'>tokamak</strong> converts thrown <strong class='block' data-help='block'>blocks</strong> into <strong class='energy' data-help='energy'>energy</strong><br>and a pulsed fusion <strong class='explode' data-help='explode'>explosion</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 5 || m.fieldMode === 4 || m.fieldMode === 10) && !tech.isPrinter && !tech.isReel && !tech.hookNails
        },
        requires: "plasma torch, molecular assembler, grappling hook, not additive manufacturing, reel, swarf",
        effect() {
            tech.isTokamak = true;
        },
        remove() {
            tech.isTokamak = false;
        }
    },
    {
        name: "stellarator",
        descriptionFunction() {
            return `the first <strong>5</strong> <strong class='block' data-help='block'>blocks</strong> detonated by <strong class='color-tokamak' data-help='tokamak'>tokamak</strong><br>spawn ${powerUps.orb.heal(1)} proportional to <strong class='block' data-help='block'>block</strong> size`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isHealTech: true,
        allowed() {
            return tech.isTokamak && (m.fieldMode === 5 || m.fieldMode === 4 || m.fieldMode === 10)
        },
        requires: "tokamak",
        effect() {
            tech.isTokamakHeal = true;
            tech.tokamakHealCount = 0
        },
        remove() {
            tech.isTokamakHeal = false;
        }
    },
    {
        name: "inertial confinement",
        description: "while holding a <strong class='block' data-help='block'>block</strong> charged with <strong class='color-tokamak' data-help='tokamak'>tokamak</strong><br>you can use <strong class='energy' data-help='energy'>energy</strong> to <strong>fly</strong>",  //and invulnerable?
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return tech.isTokamak && (m.fieldMode === 5 || m.fieldMode === 4 || m.fieldMode === 10)
        },
        requires: "tokamak",
        effect() {
            tech.isTokamakFly = true;
        },
        remove() {
            tech.isTokamakFly = false;
        }
    },
    {
        name: "degenerate matter",
        description: `if your ${powerUps.orb.field()} is active<br><strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 10 || m.fieldMode === 5 || m.fieldMode === 8) && !tech.isNoPilotCost
        },
        requires: "plasma torch, grappling hook, pilot wave, not Bells theorem",
        effect() {
            tech.isHarmReduce = true
        },
        remove() {
            tech.isHarmReduce = false;
        }
    },
    {
        name: "plasma-bot",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Robot' class="link">plasma-bot</a>`,
        descriptionFunction() {
            const cost = 6 * (tech.isElectronvolt ? b.electronvoltBotScale : 1) //b.plasmaBot drains 0.001 energy each cycle while firing, 6 per second
            return `<span class='color-remove' data-help='eject'>eject</span> your ${powerUps.orb.field()} for a<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span> <strong class='color-bot' data-help='bot'>bot</strong> that uses<br><strong>${cost}</strong> <strong class='energy' data-help='energy'>energy</strong> per second to emit <strong class='color-plasma' data-help='plasma'>plasma</strong>`
        },
        // isFieldTech: true,
        isInstant: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        isBot: true,
        isBotTech: true,
        allowed() {
            return m.fieldMode === 5 && !tech.isPlasmaBall && !tech.isPlasmaBoost && tech.extruderRange === 15 && !tech.isElectricPotential && (build.isExperimentSelection || powerUps.research.count > 2) //extruderRange is above 15 with refractory metal
        },
        requires: "plasma torch, not plasma ball, refractory metal, electric potential, dielectric",
        effect() {
            b.constructBot("plasma")
            if (build.isExperimentSelection) {
                document.getElementById("field-" + m.fieldMode).classList.remove("build-field-selected");
                document.getElementById("field-0").classList.add("build-field-selected");
            }
            m.setField("field emitter")
            if (!build.isExperimentSelection) powerUps.spawn(m.pos.x, m.pos.y + 30, "field"); //eject plasma torch as a field power up that drops to the ground
            powerUps.research.expend(3)
        },
        remove() {
            if (this.count > 0) {
                tech.plasmaBotCount = 0;
                b.clearPermanentBots();
                b.respawnBots();
                if (m.fieldMode === 0) {
                    m.setField("plasma torch")
                    if (build.isExperimentSelection) {
                        document.getElementById("field-0").classList.remove("build-field-selected");
                        document.getElementById("field-" + m.fieldMode).classList.add("build-field-selected");
                    }
                }
                powerUps.research.changeRerolls(3)
            }
        }
    },
    {
        name: "dielectric",
        descriptionFunction() {
            return `while <strong class='color-plasma' data-help='plasma'>plasma</strong> ${powerUps.orb.field()} is active<br>activate ${powerUps.orb.boost(1)} for <strong>${(1 + powerUps.boost.damage).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (m.fieldMode === 5) && (build.isExperimentSelection || powerUps.research.count > 1)
        },
        requires: "plasma torch",
        effect() {
            tech.isPlasmaBoost = true;
            powerUps.research.expend(2)
        },
        remove() {
            tech.isPlasmaBoost = false;
            if (this.count > 0) powerUps.research.changeRerolls(2)
        }
    },
    {
        name: "plasma jet",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Plasma_(physics)' class="link">plasma jet</a>`,
        descriptionFunction() {
            if (tech.isPlasmaBall) {
                return `<strong>1.2x</strong> <strong class='color-plasma' data-help='plasma'>plasma</strong> <strong>ball</strong> radius<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)}</span>${this.count ? `<br><em style ="float: right;">(${(0.6 + 0.4 * tech.plasmaRangeScale).toFixed(1)}x)</em>&nbsp;` : ""}` //the ball's reach is 0.6 + 0.4 * plasmaRangeScale of its size
            } else if (m.fieldMode === 5) {
                return `<strong>1.5x</strong> <strong class='color-plasma' data-help='plasma'>plasma</strong> stream length<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)}</span>${this.count ? `<br><em style ="float: right;">(${tech.plasmaRangeScale}x)</em>&nbsp;` : ""}`
            } else {
                return `<strong>1.5x</strong> <strong class='color-plasma' data-help='plasma'>plasma-bot</strong> range<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(1)}</span>${this.count ? `<br><em style ="float: right;">(${tech.plasmaRangeScale}x)</em>&nbsp;` : ""}`
            }
        },
        isFieldTech: true,
        maxCount: 3,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (tech.plasmaBotCount || m.fieldMode === 5) && (build.isExperimentSelection || powerUps.research.count > 0)
        },
        requires: "plasma torch",
        effect() {
            tech.plasmaRangeScale += 0.5;
            powerUps.research.expend(1)
        },
        remove() {
            tech.plasmaRangeScale = 1;
            if (this.count > 0) powerUps.research.changeRerolls(this.count)
        }
    },
    {
        name: "refractory metal",
        descriptionFunction() { //one stack's effect, and the totals for the stacks you have, compared to no refractory metal, damage is for a radius 30 mob, the stream burns mobs within half its width, so bigger mobs gain less
            const radius = width => width / 15
            const damage = width => (30 + width / 2) / 37.5
            const total = text => this.count ? `<em style ="float: right;">(${text})</em>` : ""
            return `<strong>${radius(60).toFixed(1)}x</strong> <strong class='color-plasma' data-help='plasma'>plasma</strong> stream radius${total(radius(tech.extruderRange).toFixed(1) + "x")}<br><strong>${damage(60).toFixed(1)}x</strong> effective <strong class='color-plasma' data-help='plasma'>plasma</strong> <strong class='color-d' data-help='damage'>damage</strong>${total(damage(tech.extruderRange).toFixed(1) + "x")}`
        },
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && !tech.isPlasmaBall
        },
        requires: "plasma torch, not plasma ball",
        effect() {
            tech.extruderRange += 45
        },
        remove() {
            tech.extruderRange = 15
        }
    },
    {
        name: "electric potential",
        description: `your <strong class='color-plasma' data-help='plasma'>plasma</strong> stream is <strong>attracted</strong> to mobs<br>and <strong>1.5x</strong> longer while near them`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && !tech.isPlasmaBall
        },
        requires: "plasma torch, not plasma ball",
        effect() {
            tech.isElectricPotential = true
        },
        remove() {
            tech.isElectricPotential = false
        }
    },
    {
        name: "soliton",
        // description: `a <strong>wave</strong> rides the <strong class='color-plasma' data-help='plasma'>plasma</strong> stream, <strong class='color-d' data-help='damage'>damaging</strong> mobs<br>every <strong>3</strong> seconds, <strong>1</strong> above max <strong class='energy' data-help='energy'>energy</strong><em style ='float: right;'>(10 <strong class='energy' data-help='energy'>energy</strong>)</em>`,
        descriptionFunction() {
            const plasma = `<strong class='color-plasma' data-help='plasma'>plasma</strong>`
            const energy = `<strong class='energy' data-help='energy'>energy</strong>`
            const damage = `<strong class='color-d' data-help='damage'>damage</strong>`
            //the burst compared to one second of each mode's damage, the stream fully wrapped on a mob, plasma ball's contact, or plasma-bot's beam
            const burst = seconds => `<strong>${seconds.toFixed(1)}x</strong> ${damage}`
            const cost = (spend, perExcess) => `for <strong>${Number((100 * spend).toFixed(1))}</strong> ${energy}, <strong>+${Number(perExcess.toFixed(3))}x</strong> per excess ${energy}`
            if (tech.plasmaBotCount && m.fieldMode !== 5) {
                const scale = tech.isElectronvolt ? b.electronvoltBotScale : 1 //electronvolt tech: 0.75x energy for the same damage
                return `every <strong>${b.solitonDelay / 60}</strong> seconds <strong class='color-bot' data-help='bot'>plasma-bot</strong> sparks ${burst(b.solitonDamage / (60 * 1.4))}<br>${cost(scale * b.solitonCost, 0.02 / scale)}`
            }
            if (tech.isPlasmaBall && m.plasmaBall) return `every <strong>${b.solitonDelay / 60}</strong> seconds ${plasma} pulses ${burst(m.plasmaBall.solitonCycles / 60)}<br>${cost(b.solitonCost, 0.01)}`
            return `<span style = 'font-size:90%;'>every <strong>${b.solitonDelay / 60}</strong> seconds a wave travels down your ${plasma} stream<br>${burst(b.extruder.solitonCycles / 60)} ${cost(b.extruder.solitonCost, b.extruder.solitonExcess)} </span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 || tech.plasmaBotCount
        },
        requires: "plasma torch",
        effect() {
            tech.isSoliton = true
        },
        remove() {
            tech.isSoliton = false
            b.extruder.solitons = []
        }
    },
    {
        name: "electronvolt",
        descriptionFunction() {
            const plasma = `<strong class='color-plasma' data-help='plasma'>plasma</strong>`
            const energy = `<strong class='energy' data-help='energy'>energy</strong>`
            if (tech.plasmaBotCount && m.fieldMode !== 5) return `<strong class='color-bot' data-help='bot'>plasma-bot</strong> uses<br><strong>${b.electronvoltBotScale}x</strong> ${energy}`
            if (tech.isPlasmaBall) return `mobs damaged by ${plasma} ball<br>generate <strong>100</strong> ${energy} every <strong>${m.plasmaBall ? m.plasmaBall.electronvoltDelay / 60 : 3}</strong> seconds`
            return `mobs touching the ${plasma} stream send<br><strong>100</strong> ${energy} per second upstream to you`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 || tech.plasmaBotCount
        },
        requires: "plasma torch",
        effect() {
            tech.isElectronvolt = true
        },
        remove() {
            tech.isElectronvolt = false
            b.extruder.charges = []
        }
    },
    {
        name: "cold plasma",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Nonthermal_plasma' class="link">cold plasma</a>`,
        descriptionFunction() {
            const freeze = `<strong class='color-s' data-help='slow'>freeze</strong>`
            const scale = tech.isIceVII ? 1.5 : 1
            const time = `for <strong>${(scale * (120 + tech.iceIXFreezeTime - 150) / 60).toFixed(0)}</strong> seconds`
            if (tech.plasmaBotCount && m.fieldMode !== 5) return `<strong class='color-bot' data-help='bot'>plasma-bot</strong> beams<br>${freeze} mobs ${time}`
            if (tech.isPlasmaBall) return `<strong class='color-plasma' data-help='plasma'>plasma</strong> ball and its arcs<br>${freeze} mobs ${time}`
            return `a cold wave bounces along your <strong class='color-plasma' data-help='plasma'>plasma</strong> stream<br>${freeze} mobs it touches for <strong>${(scale * (240 + tech.iceIXFreezeTime - 150) / 60).toFixed(0)}</strong> seconds`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 || tech.plasmaBotCount
        },
        requires: "plasma torch",
        effect() {
            tech.isPlasmaFreeze = true
        },
        remove() {
            tech.isPlasmaFreeze = false
            b.extruder.cold = null
        }
    },
    {
        name: "plasma ball",
        description: "<strong>grow</strong> a squishy <strong>ball</strong> of <strong class='color-plasma' data-help='plasma'>plasma</strong><br>it <strong>pushes</strong> you off surfaces and <strong>pops</strong> on walls",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && tech.extruderRange === 15 && !tech.isElectricPotential //extruderRange is above 15 with refractory metal
        },
        requires: "plasma torch, not refractory metal, electric potential",
        warmUp() { //see simulation.warmShaders
            if (m.plasmaBall) {
                m.draw()
                const ring = radius => m.plasmaBall.ring.map(p => ({ x: m.pos.x + radius * p.ux, y: m.pos.y + radius * p.uy }))
                m.plasmaBall.drawBlob(ring(60), m.pos.x, m.pos.y, 0.7)
                for (const alpha of [1, 0.5, 0.1]) m.plasmaBall.drawBlob(ring(300), m.pos.x, m.pos.y, alpha) //explosions fade out
            }
        },
        effect() {
            tech.isPlasmaBall = true;
            window.removeEventListener("keydown", m.fieldEvent);
            m.fieldUpgrades[m.fieldMode].set()
        },
        remove() {
            tech.isPlasmaBall = false;
            if (this.count && m.fieldMode === 5) {
                window.removeEventListener("keydown", m.fieldEvent);
                m.fieldUpgrades[m.fieldMode].set()
            }
        }
    },
    {
        name: "corona discharge",
        description: "increase the <strong>range</strong> and <strong>frequency</strong><br>of <strong class='color-plasma' data-help='plasma'>plasma</strong> ball's <strong>electric arc</strong> ",
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && tech.isPlasmaBall
        },
        requires: "plasma ball",
        effect() {
            tech.plasmaDischarge += 0.03
        },
        remove() {
            tech.plasmaDischarge = 0.01 //default chance per cycle of a discharge
        }
    },
    {
        name: "cyclotron",
        description: "<strong class='color-plasma' data-help='plasma'>plasma</strong> ball curves towards your mouse<br><strong>2x</strong> <strong class='color-plasma' data-help='plasma'>plasma</strong> ball <strong class='color-d' data-help='damage'>damage</strong> after you <strong>release</strong> it.",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && tech.isPlasmaBall
        },
        requires: "plasma ball",
        effect() {
            tech.isControlPlasma = true
        },
        remove() {
            tech.isControlPlasma = false;
        }
    },
    {
        name: "plasma ring",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Vortex_ring' class="link">plasma ring</a>`,
        description: "a <strong>bouncing</strong>, spinning <strong>loop</strong> of <strong class='color-plasma' data-help='plasma'>plasma</strong><br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong>, but only along the loop",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 5 && tech.isPlasmaBall
        },
        requires: "plasma ball",
        warmUp() { //see simulation.warmShaders
            if (m.plasmaBall) m.plasmaBall.drawRing(m.plasmaBall.ring.map(p => ({ x: m.pos.x + 60 * p.ux, y: m.pos.y + 60 * p.uy })), 10, 0.7)
        },
        effect() {
            tech.isPlasmaRing = true
        },
        remove() {
            tech.isPlasmaRing = false
        }
    },
    {
        name: "frame-dragging", //"non-inertial frame",
        description: " time dilation <strong>stops time</strong> when not <strong>moving</strong><br><strong>0.6x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode === 6
        },
        requires: "time dilation",
        effect() {
            tech.isTimeStop = true;
            if (m.fieldMode === 6) m.fieldHarmReduction = 0.6
        },
        remove() {
            tech.isTimeStop = false;
            if (m.fieldMode === 6) m.fieldHarmReduction = 1;
        }
    },
    {
        name: "Lorentz transformation",
        description: `<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(3)}</span><strong>1.5x</strong> <strong class="color-speed" data-help="movement">movement</strong> and <strong>jump</strong> height<br><strong>1.5x</strong> <span class='color-fire-rate' data-help='fire-rate'>fire rate</span>`,
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (m.fieldMode === 6 || m.fieldMode === 8 || m.fieldMode === 11) && (build.isExperimentSelection || powerUps.research.count > 2)
        },
        requires: "time dilation, pilot wave, or portal",
        effect() {
            tech.fastTimeFire *= 0.66
            tech.fastTime += 0.45 //movement
            tech.fastTimeJump += 0.13
            m.setMovement();
            b.setFireCD();
            powerUps.research.expend(3)
        },
        remove() {
            tech.fastTimeFire = 1
            tech.fastTime = 1
            tech.fastTimeJump = 1
            m.setMovement();
            b.setFireCD();
            if (this.count > 0) powerUps.research.changeRerolls(3)
        }
    },
    {
        name: "Poincaré recurrence",
        cost: 3,
        restarts: 3,
        descriptionFunction() {
            const paused = `when <span class="color-paused" data-help="pause">PAUSED</span> click`
            if (this.count > 0 && !this.isLost && tech.isPauseMenu()) {
                const isReady = saveGame.isRewindable()
                return `${paused} to <strong>rewind</strong> to the <strong data-help="checkpoint">checkpoint</strong><br><button onclick="event.stopPropagation(); tech.inputHTML.restartLevel()" type="button" ${isReady && tech.levelRestarts > 0 ? "" : "disabled"}><strong>restart level</strong></button><em style="float: right;">(${isReady ? `${tech.levelRestarts} left` : "no checkpoint"})</em>`
            }
            return `${paused} to <strong>restart</strong> this <strong>level</strong><br><strong>${this.count > 0 ? tech.levelRestarts : this.restarts}</strong> times<span style="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isInput: true,
        allowed() {
            return (m.fieldMode === 6 || m.fieldMode === 8) && !simulation.isTraining && (build.isExperimentSelection || powerUps.research.count >= this.cost)
        },
        requires: "time dilation or pilot wave, 3 research, not training",
        effect() {
            powerUps.research.expend(this.cost)
            tech.levelRestarts = this.restarts
        },
        remove() {
            if (this.count && tech.levelRestarts === this.restarts) powerUps.research.changeRerolls(this.cost) //no refund after it's used
            tech.levelRestarts = 0
        }
    },
    {
        name: "time crystals",
        descriptionFunction() { //extra energy per second is 1.5x your base regen, and fieldRegen already includes the 2.5x once you have it
            return `<strong>2.5x</strong> passive <strong class='energy' data-help='energy'>energy</strong> generation<br><em style ="float: right;">(+${((tech.isTimeCrystals ? 60 : 150) * m.fieldRegen * 60).toFixed(1)} energy per second)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return !tech.isGroundState && (m.fieldMode === 6 || m.fieldMode === 8 || m.fieldMode === 11)
        },
        requires: "time dilation, pilot wave, or portal, not ground state",
        effect() {
            tech.isTimeCrystals = true
            m.setFieldRegen()
        },
        remove() {
            tech.isTimeCrystals = false
            m.setFieldRegen()
        }
    },
    {
        name: "no-cloning theorem",
        description: `<strong>+40%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong><br>after a mob <strong>dies</strong> <strong>–1%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        allowed() {
            return (m.fieldMode === 6 || m.fieldMode === 7 || m.fieldMode === 11)
        },
        requires: "cloaking, time dilation, portal",
        effect() {
            tech.cloakDuplication = 0.4
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.4);
        },
        remove() {
            tech.cloakDuplication = 0
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance
        }
    },
    {
        name: "commensalism",
        descriptionFunction() {
            return `after you exit a <strong>level</strong>, you have <strong>44%</strong> chance<br>to convert mobs left <strong>alive</strong> into a <strong>power up</strong>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 7 || m.fieldMode === 6 || m.fieldMode === 11
        },
        requires: "time dilation, cloaking, portal",
        effect() {
            tech.isQuantumEraser = true
        },
        remove() {
            tech.isQuantumEraser = false
        }
    },
    {
        name: "symbiosis",
        descriptionFunction() {
            return `after a <strong>boss</strong> <strong>dies</strong> spawn ${powerUps.orb.research(2)}${powerUps.orb.heal(3)}${powerUps.orb.tech()}<br>after a mob <strong>dies</strong> <strong>–0.01x</strong> max ${tech.isEnergyHealth ? "<strong class='energy' data-help='energy'>energy</strong>" : "<strong class='color-h' data-help='health'>health</strong>"}`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isMobDeathTech: true,
        isHealTech: true,
        allowed() {
            return m.fieldMode === 7 || m.fieldMode === 6
        },
        requires: "time dilation, cloaking",
        effect() {
            tech.isAddRemoveMaxHealth = true
        },
        remove() {
            tech.isAddRemoveMaxHealth = false
        }
    },
    {
        name: "boson composite",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Boson' class="link">boson composite</a>`,
        description: "while <strong class='color-cloaked' data-help='cloaking'>cloaked</strong> you are <strong>intangible</strong> to<br><strong class='block' data-help='block'>blocks</strong> and mobs, but mobs drain <strong class='energy' data-help='energy'>energy</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 7
        },
        requires: "metamaterial cloaking",
        effect() {
            tech.isIntangible = true;
        },
        remove() {
            if (tech.isIntangible) {
                player.collisionFilter.mask = cat.body | cat.map | cat.mob | cat.mobBullet | cat.mobShield //normal collisions
                b.setBotsIntangible(false)
            }
            tech.isIntangible = false;
        }
    },
    {
        name: "patch",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Patch_(computing)' class="link">patch</a>`,
        descriptionFunction() {
            return `after ${m.fieldMode === 11 ? `going through a ${m.fieldUpgrades[11].text()}` : "<strong class='color-cloaked' data-help='cloaking'>cloaking</strong>"} recover <strong>0.75x</strong><br>of your last <strong class='color-h' data-help='health'>health</strong> lost`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isHealTech: true,
        allowed() {
            return (m.fieldMode === 7 || m.fieldMode === 11) && !tech.isEnergyHealth
        },
        requires: "metamaterial cloaking, portal, not mass-energy",
        effect() {
            tech.isCloakHealLastHit = true;
        },
        remove() {
            tech.isCloakHealLastHit = false;
        }
    },
    {
        name: "dazzler",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Dazzler_(weapon)' class="link">dazzler</a>`,
        descriptionFunction() {
            return `after ${m.fieldMode === 11 ? `coming out of a ${m.fieldUpgrades[11].text()}` : "<strong class='color-cloaked' data-help='cloaking'>decloaking</strong>"}<br><strong>stun</strong> nearby mobs for <strong>2</strong> seconds`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 7 || m.fieldMode === 11
        },
        requires: "metamaterial cloaking, portal",
        effect() {
            tech.isCloakStun = true;
        },
        remove() {
            tech.isCloakStun = false;
        }
    },
    {
        name: "flanking",
        description: "<strong>3x</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs that haven't noticed you<br><em style ='float: right;'>(no health bar)</em>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 7
        },
        requires: "metamaterial cloaking",
        effect() {
            tech.isUnseenDamage = true
        },
        remove() {
            tech.isUnseenDamage = false
        }
    },
    {
        name: "topological defect",
        description: "<strong>2.1x</strong> <strong class='color-d' data-help='damage'>damage</strong><br>to mobs at max <strong>durability</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return (m.fieldMode === 8 || m.fieldMode === 7) && tech.mobSpawnWithHealth === 0
        },
        requires: "cloaking, pilot wave, not reaction inhibitor",
        effect() {
            tech.isMobFullHealthCloak = true
        },
        remove() {
            tech.isMobFullHealthCloak = false
        }
    },
    {
        name: "hidden-variable theory",
        description: `<strong>1.3x</strong> <strong class='color-d' data-help='damage'>damage</strong> after you <strong class='color-choice' data-help='choice'><span>ch</span><span>oo</span><span>se</span></strong> ${powerUps.orb.fieldTech()}`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return m.fieldMode === 8
        },
        requires: "pilot wave",
        effect() {
            tech.isDamageFieldTech = true
        },
        remove() {
            tech.isDamageFieldTech = false
        }
    },
    {
        name: "Bells theorem",
        description: `<strong>pilot wave</strong> is always <strong>on</strong><br>and has no <strong class='energy' data-help='energy'>energy</strong> cost`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 4,
        frequencyDefault: 4,
        allowed() {
            return m.fieldMode === 8 && !tech.isHarmReduce
        },
        requires: "pilot wave, not degenerate matter",
        effect() {
            tech.isNoPilotCost = true
            m.fieldUpgrades[8].drain = 0
        },
        remove() {
            tech.isNoPilotCost = false
            m.fieldUpgrades[8].drain = 1
        }
    },
    {
        name: "principle of locality",
        description: `<strong>0.25x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> inside <strong>pilot wave</strong><br><div class="circle-grid tech"></div> <div class="circle-grid gun"></div> <div class="circle-grid field"></div> have <strong>+3</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 4,
        frequencyDefault: 4,
        allowed() {
            return m.fieldMode === 8
        },
        requires: "pilot wave",
        effect() {
            tech.isInPilot = true
        },
        remove() {
            tech.isInPilot = false
        }
    },
    {
        name: "hydrostatic equilibrium",
        description: `<strong>pilot wave</strong> combines <strong class='block' data-help='block'>blocks</strong> into a dense <strong>ball</strong><br>and generates <strong>30</strong> <strong class='energy' data-help='energy'>energy</strong> each time`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return m.fieldMode === 8
        },
        requires: "pilot wave",
        effect() {
            tech.isPilotMerge = true
        },
        remove() {
            tech.isPilotMerge = false
        }
    },
    {
        name: "WIMPs",
        description: `a dangerous particle slowly <strong>chases</strong> you<br>spawn ${powerUps.orb.research(7)} at the exit to each <strong>level</strong>`,
        isFieldTech: true,
        maxCount: 9,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9 || m.fieldMode === 8
        },
        requires: "wormhole, pilot wave",
        effect() {
            tech.wimpCount++
            spawn.WIMP()
            for (let j = 0, len = 7; j < len; j++) powerUps.spawn(level.exit.x + 100 * (Math.random() - 0.5), level.exit.y - 100 + 100 * (Math.random() - 0.5), "research", false)
        },
        remove() {
            tech.wimpCount = 0
        }
    },
    {
        name: "vacuum fluctuation",
        description: `<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(2)}</span><strong>+11%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong><br>new <strong>power ups</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 3,
        frequencyDefault: 3,
        allowed() {
            return (m.fieldMode === 8 || m.fieldMode === 9 || m.fieldMode === 11) && (build.isExperimentSelection || powerUps.research.count > 2)
        },
        requires: "wormhole, pilot wave, portal",
        effect() {
            tech.fieldDuplicate = 0.11
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.11);
            powerUps.research.expend(2)
        },
        remove() {
            tech.fieldDuplicate = 0
            if (this.count) {
                powerUps.setPowerUpMode(); //needed after adjusting duplication chance
                powerUps.research.changeRerolls(2)
            }
        }
    },
    {
        name: "anyon",
        descriptionFunction() {
            return `<strong>+2%</strong> <strong class='color-dup' data-help='duplicate'>duplication</strong> on this <strong>level</strong><br>after a <strong class='block' data-help='block'>block</strong> falls into a <strong class='color-worm' data-help='wormhole'>wormhole</strong> <em style ="float: right;">(up to 40%)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        effect() {
            tech.isBlockDup = true
            tech.blockDupCount = 0
        },
        remove() {
            tech.isBlockDup = false
            tech.blockDupCount = 0
        }
    },
    {
        name: "transdimensional worms",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Dimension' class="link">transdimensional worms</a>`,
        description: "after a <strong class='block' data-help='block'>block</strong> falls into a <strong class='color-worm' data-help='wormhole'>wormhole</strong><br>spawn <strong>1-4</strong> <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>worms</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        effect() {
            tech.isWormholeWorms = true
        },
        remove() {
            tech.isWormholeWorms = false
        }
    },
    {
        name: "Penrose process",
        descriptionFunction() {
            return `<span style = 'font-size:90%;'><strong>2x</strong> current <strong class='energy' data-help='energy'>energy</strong> after <strong class='color-dup' data-help='duplicate'>duplicating</strong> power ups<br><strong>+6%</strong> chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> new <strong>power ups</strong></span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        allowed() {
            return m.fieldMode === 9 || m.fieldMode === 1
        },
        requires: "wormhole, standing wave",
        effect() {
            tech.isDupEnergy = true;
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            if (!build.isExperimentSelection && !simulation.isTextLogOpen) simulation.circleFlare(0.06);
        },
        remove() {
            tech.isDupEnergy = false;
            if (this.count) powerUps.setPowerUpMode(); //needed after adjusting duplication chance        }
        }
    },
    {
        name: "holographic principle",
        cost: 2,
        descriptionFunction() {
            if (m.fieldMode === 11) return `placing a ${m.fieldUpgrades[11].text()} costs <strong>2</strong> <strong class='energy' data-help='energy'>energy</strong><br><em style ="float: right;">(originally 10 energy)</em>`
            return `entering a <strong class='color-worm' data-help='wormhole'>wormhole</strong> costs <strong>2</strong> <strong class='energy' data-help='energy'>energy</strong><br><em style ="float: right;">(originally 16 energy)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 9 || m.fieldMode === 11) && (build.isExperimentSelection || powerUps.research.count > this.cost - 1)
        },
        requires: "wormhole, portal",
        effect() {
            powerUps.research.expend(this.cost)
            tech.isFreeWormHole = true
        },
        remove() {
            tech.isFreeWormHole = false
            if (this.count) powerUps.research.changeRerolls(this.cost)
        }
    },
    // {
    //     name: "conformal infinity",
    //     descriptionFunction() {
    //         return `after a <strong class='color-worm' data-help='wormhole'>wormhole</strong> dissipates regenerate <strong>50%</strong><br>of the <strong class='energy' data-help='energy'>energy</strong> you had when it was <strong>made</strong>`
    //     },
    //     isFieldTech: true,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 2,
    //     frequencyDefault: 2,
    //     allowed() {
    //         return m.fieldMode === 9
    //     },
    //     requires: "wormhole",
    //     effect() {
    //         tech.isWormEnergy = true
    //     },
    //     remove() {
    //         tech.isWormEnergy = false
    //     }
    // },
    {
        name: "manifold",
        descriptionFunction() {
            return `for <strong>5</strong> seconds after entering a <strong class='color-worm' data-help='wormhole'>wormhole</strong><br>
            <strong>1.5x</strong> <strong class='color-d' data-help='damage'>damage</strong> and <strong>+8</strong> <strong class='energy' data-help='energy'>energy</strong> cost for <strong class='color-worm' data-help='wormhole'>wormholes</strong>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        effect() {
            tech.isNewWormHoleDamage = true
            tech.manifoldEnds = [] //end cycles of active boosts, see m.fieldUpgrades[9].manifoldCount()
        },
        remove() {
            tech.isNewWormHoleDamage = false
            tech.manifoldEnds = []
        }
    },
    {
        name: "geodesics",
        description: `your <strong>bullets</strong> can traverse <strong class='color-worm' data-help='wormhole'>wormholes</strong><br><strong>1.5x</strong> <strong class='color-d' data-help='damage'>damage</strong>`,
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        damage: 1.5,
        effect() {
            m.damageDone *= this.damage
            tech.isWormHoleBullets = true
            // for (let i = 0; i < 2; i++) powerUps.spawn(m.pos.x + 200 * (Math.random() - 0.5), m.pos.y + 200 * (Math.random() - 0.5), "gun");
            // for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 200 * (Math.random() - 0.5), m.pos.y + 200 * (Math.random() - 0.5), "ammo");
        },
        remove() {
            // if (tech.isWormHoleBullets) {
            //     for (let i = 0; i < 2; i++) {
            //         if (b.inventory.length) b.removeGun(b.guns[b.inventory[b.inventory.length - 1]].name) //remove your last gun
            //     }
            // }
            if (this.count && m.alive) m.damageDone /= this.damage
            tech.isWormHoleBullets = false;
        }
    },
    {
        name: "cosmic string",
        description: "<strong>tunneling</strong> through mobs with a <strong class='color-worm' data-help='wormhole'>wormhole</strong><br><strong>stuns</strong> them and does <strong class='color-p' data-help='radioactive'>radioactive</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9 && !tech.isSpaghettification
        },
        requires: "wormhole, not spaghettification",
        effect() {
            tech.isWormholeDamage = true
        },
        remove() {
            tech.isWormholeDamage = false
        }
    },
    {
        name: "spaghettification",
        description: "<strong>tunneling</strong> through mobs with a <strong class='color-worm' data-help='wormhole'>wormhole</strong><br>deals <strong class='color-d' data-help='damage'>damage</strong> proportional to its <strong>length</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9 && !tech.isWormholeDamage
        },
        requires: "wormhole, not cosmic string",
        effect() {
            tech.isSpaghettification = true
        },
        remove() {
            tech.isSpaghettification = false
        }
    },
    {
        name: "Hawking radiation",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Hawking_radiation' class="link">Hawking radiation</a>`,
        description: "<strong class='color-worm' data-help='wormhole'>wormholes</strong> leave behind <strong class='color-p' data-help='radioactive'>radiation</strong><br>that does <strong class='color-p' data-help='radioactive'>area</strong> <strong class='color-d' data-help='damage'>damage</strong> to mobs and you",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        effect() {
            tech.isWormholeRadiation = true
        },
        remove() {
            tech.isWormholeRadiation = false
        }
    },
    {
        name: "holonomy",
        descriptionFunction() {
            const defense = m.fieldMode === 9 ? m.fieldUpgrades[9].holonomyDefense() : 1
            return `gain a max of <strong>0.1x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong> that scales with<br><strong>distance</strong> from your <strong class='color-worm' data-help='wormhole'>wormhole</strong><em style ="float: right;">(${defense.toFixed(2)}x)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9
        },
        requires: "wormhole",
        effect() {
            tech.isHolonomy = true
        },
        remove() {
            tech.isHolonomy = false
        }
    },
    {
        name: "parallel transport",
        descriptionFunction() {
            const progress = m.fieldMode === 9 ? m.fieldUpgrades[9].holonomyProgress() : 0
            return `up to <strong>5%</strong> max <strong class='energy' data-help='energy'>energy</strong>/s and <strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong> that scales<br>with <strong>distance</strong> from your <strong class='color-worm' data-help='wormhole'>wormhole</strong> <em style ="float: right;">(${(5 * progress).toFixed(0)}%, ${(1 + progress).toFixed(2)}x)</em>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9 && tech.isHolonomy
        },
        requires: "wormhole, holonomy",
        effect() {
            tech.isParallelTransport = true
        },
        remove() {
            tech.isParallelTransport = false
        }
    },
    // {
    //     name: "rip",
    //     description: "after a <strong class='color-worm' data-help='wormhole'>wormhole</strong> goes away it leaves behind a rip in spacetime that <strong class='color-d' data-help='damage'>damages</strong> mobs and also you",
    //     isFieldTech: true,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 2,
    //     frequencyDefault: 2,
    //     allowed() {
    //         return m.fieldMode === 9
    //     },
    //     requires: "wormhole",
    //     effect() {
    //         tech.isWormholeRip = true
    //     },
    //     remove() {
    //         tech.isWormholeRip = false
    //     }
    // },
    {
        name: "invariant",
        cost: 1,
        descriptionFunction() {
            return `<strong>pause</strong> time while<span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span><br>placing your ${m.fieldMode === 11 ? `${m.fieldUpgrades[11].text(true)}, they open when you let go` : "<strong class='color-worm' data-help='wormhole'>wormhole</strong>"}`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 9 || m.fieldMode === 11) && (build.isExperimentSelection || powerUps.research.count > this.cost - 1)
        },
        requires: "wormhole, portal",
        effect() {
            tech.isWormHolePause = true
            powerUps.research.expend(this.cost)
        },
        remove() {
            if (tech.isWormHolePause && m.isTimeDilated) m.wakeCheck();
            tech.isWormHolePause = false
            if (this.count) {
                powerUps.research.changeRerolls(this.cost)
            }
        }
    },
    {
        name: "affine connection",
        cost: 2,
        descriptionFunction() {
            return `<span style="word-spacing: 100%;"><strong class='color-worm' data-help='wormhole'>wormholes</strong> can tunnel through <strong>anything</strong></span><br><span style ="float: right;"><span class="expend" data-help="expend">expend</span> ${powerUps.orb.research(this.cost)}</span>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 9 && (build.isExperimentSelection || powerUps.research.count > this.cost - 1)
        },
        requires: "wormhole",
        effect() {
            powerUps.research.expend(this.cost)
            tech.isWormholeMapIgnore = true
        },
        remove() {
            tech.isWormholeMapIgnore = false
            if (this.count) powerUps.research.changeRerolls(this.cost)
        }
    },
    {
        name: "CIWS",
        descriptionFunction() {
            return `<strong>grappling hook</strong> uses <strong>10</strong> <strong class='energy' data-help='energy'>energy</strong><br> to fire ${b.guns[9].harpoonName()}<strong>s</strong> at nearby mobs`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 10
        },
        requires: "grappling hook",
        effect() {
            tech.isHookDefense = true
        },
        remove() {
            tech.isHookDefense = false
        }
    },
    {
        name: "ground wire",
        description: "<strong>grappling hook</strong> rope <strong>stuns</strong> and <strong class='color-d' data-help='damage'>damages</strong> mobs<br>while <strong>grounded</strong> or attached <em style ='float: right;'>(10 <strong class='energy' data-help='energy'>energy</strong> per zap)</em>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 10
        },
        requires: "grappling hook",
        effect() {
            tech.isGroundWire = true
            tech.groundWireCycle = 0
        },
        remove() {
            tech.isGroundWire = false
            tech.groundWireCycle = 0
        }
    },
    {
        name: "swarf",
        // description: "after <strong>grappling hook</strong> impacts solid objects generate an <strong class='explode' data-help='explode'>explosion</strong> and become briefly <strong>invulnerable</strong>",
        description: "after <strong>grappling hook</strong> impacts something<br>eject <strong>nails</strong> splinters towards nearby mobs",
        isFieldTech: true,
        maxCount: 3,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 10 && !tech.isReel && !tech.isTokamak
        },
        requires: "grappling hook, not reel, tokamak",
        effect() {
            tech.hookNails += 4
        },
        remove() {
            tech.hookNails = 0
        }
    },
    {
        name: "reel",
        description: "<strong>5x</strong> <strong class='block' data-help='block'>block</strong> collision <strong class='color-d' data-help='damage'>damage</strong><br>up to <strong>+100</strong> <strong class='energy' data-help='energy'>energy</strong> after pulling in <strong class='block' data-help='block'>blocks</strong>",
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return (m.fieldMode === 10 || tech.isThrowBlocks) && !tech.isTokamak && tech.blockDamage === 0.075 && !tech.hookNails
        },
        requires: "grappling hook, paramagnetism, not mass driver, swarf, tokamak",
        effect() {
            tech.blockDamage = 0.375
            tech.isReel = true
        },
        remove() {
            tech.blockDamage = 0.075
            tech.isReel = false
        }
    },
    {
        name: "beam splitter",
        descriptionFunction() {
            return `<strong>power ups</strong> that go into a ${m.fieldUpgrades[11].text()} have a <strong>33%</strong><br>chance to <strong class='color-dup' data-help='duplicate'>duplicate</strong> out of the other one`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 11
        },
        requires: "portal",
        effect() {
            tech.isPortalDuplicate = true
            powerUps.setPowerUpMode(); //draws duplicated power ups as polygons
        },
        remove() {
            tech.isPortalDuplicate = false
            if (this.count) powerUps.setPowerUpMode();
        }
    },
    {
        name: "Einstein-Rosen bridge",
        descriptionFunction() {
            return `<strong>1.5x</strong> larger ${m.fieldUpgrades[11].text(true)}<br><strong>0.6x</strong> <strong class='color-defense' data-help='defense'>damage taken</strong>`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 11 && !tech.isSmallPortal
        },
        requires: "portal, not quantum foam",
        effect() {
            tech.isLargePortal = true
        },
        remove() {
            tech.isLargePortal = false
        }
    },
    {
        name: "quantum foam",
        descriptionFunction() {
            return `<strong>0.8x</strong> smaller ${m.fieldUpgrades[11].text(true)}<br><strong class="color-invulnerable" data-help="invulnerability">invulnerable</strong> for <strong>4</strong> seconds after coming out of a ${m.fieldUpgrades[11].text()}`
        },
        isFieldTech: true,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        allowed() {
            return m.fieldMode === 11 && !tech.isLargePortal
        },
        requires: "portal, not Einstein-Rosen bridge",
        effect() {
            tech.isSmallPortal = true
        },
        remove() {
            tech.isSmallPortal = false
        }
    },

    //**************************************************
    //************************************************** JUNK
    //************************************************** tech
    //**************************************************
    // {
    //     name: "junk",
    //     description: "",
    //     maxCount: 9,
    //     count: 0,
    //     frequency: 0,
    //     isInstant: true,
    //     isJunk: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     effect() {

    //     },
    //     remove() {}
    // },
    {
        name: "primary cell",
        description: "increase max <strong class='energy' data-help='energy'>energy</strong> and <strong class='energy' data-help='energy'>energy</strong> to <strong>5000</strong><br>no longer regen <strong class='energy' data-help='energy'>energy</strong> through any process",
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.isNoEnergyRegen = true
            m.setMaxEnergy()
            if (m.energy < 50) m.energy = 50
        },
        remove() {
            tech.isNoEnergyRegen = false
            if (this.count) {
                m.setMaxEnergy()
                if (m.energy > m.maxEnergy) m.energy = m.maxEnergy
            }
        }
    },
    {
        name: "vulnerability",
        description: `you no longer gain <strong class="color-invulnerable" data-help="invulnerability">invulnerability</strong><br>after taking <strong class='color-d' data-help='damage'>damage</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            m.collisionImmuneCycles = 0
        },
        remove() {
            if (this.count) m.collisionImmuneCycles = 30
        }
    },
    {
        name: "autopilot",
        descriptionFunction() {
            //its settings only in the pause menu, the choice menu keeps the short version
            const menu = this.count && tech.isPauseMenu() ? autopilot.settingsHTML() : ''
            return `<strong>n-gon</strong> plays for you${menu}`
        },
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            autopilot.set(true)
            tech.isAutopilotChoose = true
            simulation.inGameConsole(`<span class='color-var'>autopilot</span>.toggle()<em> //turn autopilot on or off</em>`, 360) //teaches the console command, quiet while a save loads
        },
        remove() {
            tech.isAutopilotChoose = false
            if (this.count) autopilot.set(false)
        }
    },
    {
        name: "8-bit",
        description: "you get less <strong>pixels</strong> when you have less health",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            this.remove();
            const buffer = document.createElement("canvas");
            const bufferCtx = buffer.getContext("2d");
            this.pixelEffect = {
                name: "pixels",
                do() {
                    if (simulation.isTimeSkipping || !m.alive || !canvas.width || !canvas.height) return;
                    const health = Math.max(0, Math.min(1, m.health / m.maxHealth));
                    const pixelSize = 3 + 8 * (1 - health);
                    const width = Math.max(1, Math.ceil(canvas.width / pixelSize));
                    const height = Math.max(1, Math.ceil(canvas.height / pixelSize));
                    if (buffer.width !== width) buffer.width = width;
                    if (buffer.height !== height) buffer.height = height;
                    bufferCtx.clearRect(0, 0, width, height);
                    bufferCtx.drawImage(canvas, 0, 0, width, height);
                    ctx.save();
                    ctx.setTransform(1, 0, 0, 1, 0, 0);
                    ctx.globalAlpha = 1;
                    ctx.globalCompositeOperation = "copy";
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(buffer, 0, 0, canvas.width, canvas.height);
                    ctx.restore();
                }
            };
            // Ephemera run backwards, so draw after the other ephemera.
            simulation.ephemera.unshift(this.pixelEffect);
        },
        remove() {
            if (this.pixelEffect) {
                simulation.removeEphemera(this.pixelEffect);
                this.pixelEffect = null;
            }
        }
    },
    // {
    //     name: "screen wrap",
    //     description: "the screen slowly <strong>slides right</strong><br>and wraps around from the <strong>left</strong>",
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isJunk: true,
    //     allowed: () => true,
    //     requires: "",
    //     effect() {
    //         this.remove();
    //         const buffer = document.createElement("canvas");
    //         const bufferCtx = buffer.getContext("2d");
    //         this.wrapEffect = {
    //             name: "screen wrap",
    //             offset: 0,
    //             do() {
    //                 if (simulation.isTimeSkipping || !m.alive || !canvas.width || !canvas.height) return;
    //                 const width = canvas.width;
    //                 const height = canvas.height;
    //                 if (buffer.width !== width) buffer.width = width;
    //                 if (buffer.height !== height) buffer.height = height;
    //                 bufferCtx.clearRect(0, 0, width, height);
    //                 bufferCtx.drawImage(canvas, 0, 0);
    //                 this.offset = (this.offset + 0.5) % width;
    //                 const x = Math.floor(this.offset);
    //                 ctx.save();
    //                 ctx.setTransform(1, 0, 0, 1, 0, 0);
    //                 ctx.globalAlpha = 1;
    //                 ctx.globalCompositeOperation = "source-over";
    //                 ctx.clearRect(0, 0, width, height);
    //                 ctx.drawImage(buffer, x, 0);
    //                 ctx.drawImage(buffer, x - width, 0);
    //                 ctx.restore();
    //             }
    //         };
    //         // Ephemera run backwards: wrap the completed scene and other effects.
    //         simulation.ephemera.unshift(this.wrapEffect);
    //     },
    //     remove() {
    //         if (this.wrapEffect) {
    //             simulation.removeEphemera(this.wrapEffect);
    //             this.wrapEffect = null;
    //         }
    //     }
    // },
    {
        name: "Stereo Madness",
        description: "play Stereo Madness",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            level.loadMoreLevels().then(() => { //community levels load on demand
                level.levels.splice(level.onLevel + 1, 0, "stereoMadness")
                level.nextLevel()
            }).catch(error => console.error(error))
        },
        remove() { }
    },
    {
        name: "diamagnetism",
        description: "play diamagnetism",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            level.loadMoreLevels().then(() => { //community levels load on demand
                level.levels.splice(level.onLevel + 1, 0, "diamagnetism")
                level.nextLevel()
            }).catch(error => console.error(error))
        },
        remove() { }
    },
    {
        name: "swap meet",
        description: `normal ${powerUps.orb.tech()} become <strong class='color-junk' data-help='junk'>JUNK</strong><br>and <strong class='color-junk' data-help='junk'>JUNK</strong> become normal`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                tech.tech[i].isJunk = !tech.tech[i].isJunk
                if (tech.tech[i].isJunk) { } else { }

                if (tech.tech[i].frequency > 0) {
                    tech.tech[i].frequency = 0
                } else {
                    tech.tech[i].frequency = 2
                }
            }
        },
        remove() { }
    },
    {
        name: "rotation matrix",
        description: `rotate gun, field, and tech descriptions <strong>90°</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            document.body.classList.add("sideways-descriptions")
        },
        remove() {
            document.body.classList.remove("sideways-descriptions")
        }
    },
    {
        name: "random",
        link: `<a target="_blank" href='https://en.wikipedia.org/wiki/Special:Random' class="link">random</a>`,
        delay: 333,
        descriptionFunction() {
            const delay = 333
            const loop = () => {
                if ((simulation.isChoosing) && m.alive && !build.isExperimentSelection) {
                    const dmg = Math.floor(27 * Math.random()) * 0.01
                    this.text = `<strong style = "font-family: 'Courier New', monospace;">+${(1 + dmg).toFixed(2).padStart(2, '0')}x</strong> <strong class='color-d' data-help='damage'>damage</strong>`
                    this.damage = 1 + dmg
                    if (document.getElementById(`damage-JUNK-id${this.id}`)) document.getElementById(`damage-JUNK-id${this.id}`).innerHTML = this.text
                    setTimeout(() => {
                        loop()
                    }, delay);
                }
            }
            setTimeout(() => {
                loop()
            }, delay);
            this.id++
            return `<span id = "damage-JUNK-id${this.id}">${this.text}</span>`
        },
        maxCount: 3,
        count: 0,
        frequency: 1,
        isJunk: true,
        allowed() {
            return !build.isExperimentSelection
        },
        requires: "NOT EXPERIMENT MODE",
        damage: 0,
        effect() {
            m.damageDone *= this.damage
        },
        remove() {
            if (this.count && m.alive) m.damageDone /= this.damage
        }
    },
    {
        name: "boost",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return !build.isExperimentSelection
        },
        requires: "NOT EXPERIMENT MODE",
        effect() {
            powerUps.spawnDelay("boost", this.spawnCount)
        },
        remove() { },
        id: 0,
        text: "",
        delay: 100,
        spawnCount: 0,
        descriptionFunction() {
            let count = 9999 * Math.random()
            const loop = () => {
                if ((simulation.isChoosing) && m.alive && !build.isExperimentSelection) { //&& (!simulation.isChoosing || this.count === 0) //simulation.paused ||
                    count += 4.5
                    const waves = 2 * Math.sin(count * 0.0133) + Math.sin(count * 0.013) + 0.5 * Math.sin(count * 0.031) + 0.33 * Math.sin(count * 0.03)
                    this.spawnCount = Math.floor(100 * Math.abs(waves))
                    this.text = `spawn <strong style = "font-family: 'Courier New', monospace;">${this.spawnCount.toLocaleString(undefined, { minimumIntegerDigits: 3 })}</strong> ${powerUps.orb.boost(1)}<br>that give <strong>${(1 + powerUps.boost.damage).toFixed(2)}x</strong> <strong class='color-d' data-help='damage'>damage</strong> for <strong>${(powerUps.boost.duration / 60).toFixed(0)}</strong> seconds</span>`
                    if (document.getElementById(`boost-JUNK-id${this.id}`)) document.getElementById(`boost-JUNK-id${this.id}`).innerHTML = this.text
                    setTimeout(() => {
                        loop()
                    }, this.delay);
                }
            }
            setTimeout(() => {
                loop()
            }, this.delay);
            this.id++
            return `<span id = "boost-JUNK-id${this.id}">${this.text}</span>`
        },
    },
    {
        name: "placebo",
        description: "<strong>7.77x</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            if (Math.random() < 0.07) m.damageDone *= 7.77
        },
        remove() { }
    },
    {
        name: "universal healthcare",
        description: "make your <strong class='color-d' data-help='damage'>damage</strong> negative",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            m.damageDone *= -1
        },
        remove() { }
    },
    {
        name: "defunct",
        description: "build <strong>100</strong> scrap <strong class='color-bot' data-help='bot'>bots</strong><br><strong class='color-bot' data-help='bot'>bots</strong> break after about <strong>30</strong> seconds",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            for (let i = 0; i < 100; i++) {
                b.randomBot(m.pos, 800 + 1000 * Math.random())
            }
        },
        remove() { }
    },
    // {
    //     name: "synchrotron",
    //     descriptionFunction() {
    //         return `<strong>power ups</strong> change into a different <strong>flavor</strong> after a boss dies`
    //     },
    //     maxCount: 3,
    //     count: 0,
    //     frequency: 1,
    //     frequencyDefault: 1,
    //     allowed: () => true,
    //     requires: "",
    //     effect() {
    //     },
    //     remove() {
    //     }
    // },
    {
        name: "return",
        description: "return to the start of the game",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            level.onLevel = 0
            simulation.clearNow = true //end current level
        },
        remove() { }
    },
    {
        name: "panpsychism",
        description: "awaken all <strong class='block' data-help='block'>blocks</strong><br><strong class='block' data-help='block'>blocks</strong> have a chance to spawn power ups",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            setInterval(() => {
                for (let i = body.length - 1; i > -1; i--) {
                    if (!body[i].isNotHoldable && !body[i].isImmutable) {
                        Matter.Composite.remove(engine.world, body[i]);
                        spawn.blockMob(body[i].position.x, body[i].position.y, body[i], 0);
                        if (!body[i].isAboutToBeRemoved) mob[mob.length - 1].isDropPowerUp = true
                        body.splice(i, 1);
                    }
                }
            }, 6000);
        },
        remove() { }
    },
    {
        name: "meteor shower",
        description: "take a shower, but meteors instead of water",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            setInterval(() => {
                let fireBlock

                fireBlock = function (xPos, yPos) {
                    const index = body.length
                    spawn.bodyRect(xPos, yPos, 20 + 50 * Math.random(), 20 + 50 * Math.random());
                    const bodyBullet = body[index]
                    Matter.Body.setVelocity(bodyBullet, {
                        x: 5 * (Math.random() - 0.5),
                        y: 10 * (Math.random() - 0.5)
                    });
                    bodyBullet.isAboutToBeRemoved = true
                    setTimeout(() => { //remove block
                        for (let i = 0; i < body.length; i++) {
                            if (body[i] === bodyBullet) {
                                Matter.Composite.remove(engine.world, body[i]);
                                body.splice(i, 1);
                            }
                        }
                    }, 4000 + Math.floor(9000 * Math.random()));
                }
                fireBlock(player.position.x + 600 * (Math.random() - 0.5), player.position.y - 500 - 500 * Math.random());
                // for (let i = 0, len =  Math.random(); i < len; i++) {
                // }

            }, 1000);
        },
        remove() { }
    },
    {
        name: "reinforcement learning",
        description: `<strong>10x</strong> <em class='flicker'>chance</em> for current ${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 1,
        isJunk: true,
        allowed() {
            return tech.totalCount > 9
        },
        requires: "at least 10 tech",
        effect() {
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].count > 0) tech.tech[i].frequency *= 10
            }
        },
        remove() {
            if (this.count) {
                for (let i = 0, len = tech.tech.length; i < len; i++) {
                    if (tech.tech[i].count > 0 && tech.tech[i].frequency > 1) tech.tech[i].frequency /= 10
                }
            }
        }
    },
    // {
    //     name: "startle response",
    //     description: `if a threat is nearby, activate a ${powerUps.orb.boost(1)}<br>and lock your mouse until you press escape`,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isJunk: true,
    //     isInstant: true,
    //     allowed: () => true,
    //     requires: "",
    //     effect() {
    //         setInterval(() => {
    //             if (powerUps.boost.endCycle < simulation.cycle && !simulation.paused && m.alive) {
    //                 for (let i = 0; i < mob.length; i++) {
    //                     if (mob[i].distanceToPlayer2() < 400000) { //650
    //                         canvas.requestPointerLock();
    //                         powerUps.boost.effect();
    //                         break
    //                     }
    //                 }
    //             }
    //         }, 2000);
    //     },
    //     remove() { }
    // },
    {
        name: "closed timelike curve",
        description: `spawn ${powerUps.orb.field()}${powerUps.orb.field()}${powerUps.orb.field()}${powerUps.orb.field()}${powerUps.orb.field()}, but every 12 seconds<br>teleport a second into your future or past`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            for (let i = 0; i < 5; i++) powerUps.spawn(m.pos.x + 10 * Math.random(), m.pos.y + 10 * Math.random(), "field");

            function loop() {
                if (!simulation.paused && m.alive) {
                    if (!(simulation.cycle % 720)) {
                        simulation.nextStep(() => {
                            if ((simulation.cycle % 1440) > 720) { //kinda alternate between each option
                                m.rewind(60)
                                m.addEnergy(0.4 * level.isReducedRegen)//to make up for lost energy
                                for (let i = 0; i < 6; i++)simulation.energyGenGraphic()
                            } else {
                                simulation.timePlayerSkip(60)
                            }
                        });
                    }
                }
                simulation.nextStep(loop);
            }
            simulation.nextStep(loop);
        },
        remove() { }
    },
    // {
    //     name: "translate",
    //     description: "translate n-gon into a random language",
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isJunk: true,
    //     isInstant: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     effect() {
    //         // generate a container
    //         const gtElem = document.createElement('div')
    //         gtElem.id = "gtElem"
    //         gtElem.style.visibility = 'hidden' // make it invisible
    //         document.body.append(gtElem)

    //         // generate a script to run after creation
    //         function initGT() {
    //             // create a new translate element
    //             new google.translate.TranslateElement({ pageLanguage: 'en', layout: google.translate.TranslateElement.InlineLayout.HORIZONTAL }, 'gtElem')
    //             // ok now since it's loaded perform a funny hack to make it work
    //             const langSelect = document.getElementsByClassName("goog-te-combo")[0]
    //             // select a random language. It takes a second for all langauges to load, so wait a second.
    //             setTimeout(() => {
    //                 langSelect.selectedIndex = Math.round(langSelect.options.length * Math.random())
    //                 // simulate a click
    //                 langSelect.dispatchEvent(new Event('change'))
    //                 // now make it go away
    //                 const bar = document.getElementById(':1.container')
    //                 bar.style.display = 'none'
    //                 bar.style.visibility = 'hidden'
    //             }, 1000)

    //         }

    //         // add the google translate script
    //         const translateScript = document.createElement('script')
    //         translateScript.src = '//translate.google.com/translate_a/element.js?cb=initGT'
    //         document.body.append(translateScript)
    //     },
    //     remove() {}
    // },
    {
        name: "discount",
        description: `get 3 random <strong class='color-junk' data-help='junk'>JUNK</strong>${powerUps.orb.tech()} for the price of 1!`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            for (let i = 0; i < 3; i++) {
                const list = []
                for (let i = 0; i < tech.tech.length; i++) {
                    if (tech.tech[i].isJunk) list.push(tech.tech[i].name)
                }
                let name = list[Math.floor(Math.random() * list.length)]
                simulation.inGameConsole(`<span class='color-var'>tech</span>.giveTech("<span class='color-text'>${name}</span>")`);
                tech.giveTech(name)
            }
        },
        remove() { }
    },
    {
        name: "Higgs phase transition",
        description: `instantly spawn ${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}, but add a chance to<br>remove everything with a 5 minute <strong>half-life</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            powerUps.spawn(m.pos.x, m.pos.y, "tech");
            powerUps.spawn(m.pos.x + 30, m.pos.y, "tech");
            powerUps.spawn(m.pos.x + 60, m.pos.y, "tech");
            powerUps.spawn(m.pos.x, m.pos.y - 30, "tech");
            powerUps.spawn(m.pos.x + 30, m.pos.y - 60, "tech");

            function loop() {
                // (1-X)^cycles = chance to be removed //Math.random() < 0.000019  10 min
                if (!simulation.paused && m.alive) {
                    if (Math.random() < 0.000038) {
                        simulation.clearMap();
                        simulation.draw.setPaths();
                        return
                    }
                }
                simulation.nextStep(loop);
            }
            simulation.nextStep(loop);
        },
        remove() { }
    },
    {
        name: "harvest",
        description: "convert all the mobs on this level into <strong class='color-ammo'>ammo</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isDropPowerUp) {
                    powerUps.spawn(mob[i].position.x, mob[i].position.y, "ammo");
                    mob[i].death();
                }
            }
        },
        remove() { }
    },
    {
        name: "brainstorm",
        description: `every <strong>0.5</strong> seconds use <strong>25</strong> <strong class='energy' data-help='energy'>energy</strong><br>to <strong>randomize</strong> ${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong><em style ="float: right;">(up to <strong>20</strong> times)</em>`,
        // description: `${powerUps.orb.tech()} <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong> <strong>randomize</strong><br>every <strong>0.5</strong> seconds for <strong>6</strong> seconds`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        allowed: () => true,
        requires: "",
        effect() {
            tech.isBrainstorm = true
            tech.isBrainstormActive = false
            tech.brainStormDelay = 500 //show each option for 0.5 seconds
        },
        remove() {
            tech.isBrainstorm = false
            tech.isBrainstormActive = false
        }
    },
    {
        name: "catabolysis",
        description: `set your max <strong class='color-h' data-help='health'>health</strong> to <strong>1</strong><br><strong>double</strong> your current <strong class='color-ammo'>ammo</strong> <strong>10</strong> times`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return !tech.isFallingDamage && !tech.isOverHeal && !tech.isEnergyHealth
        },
        requires: "not quenching, tungsten carbide, mass-energy",
        effect() {
            m.baseHealth = 0.01
            m.setMaxHealth();
            for (let i = 0; i < b.guns.length; i++) b.guns[i].ammo = b.guns[i].ammo * Math.pow(2, 10)
            simulation.updateGunHUD();
        },
        remove() { }
    },
    {
        name: "palantír",
        description: `see far away lands`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        // isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            m.look = () => {
                //always on mouse look
                m.angle = Math.atan2(
                    simulation.mouseInGame.y - m.pos.y,
                    simulation.mouseInGame.x - m.pos.x
                );
                //smoothed mouse look translations
                const scale = 2;
                m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;
                m.transX += (m.transSmoothX - m.transX) * m.lookSmoothing;
                m.transY += (m.transSmoothY - m.transY) * m.lookSmoothing;
            }
        },
        remove() {
            if (this.count) m.look = m.lookDefault
        }
    },
    {
        name: "motion sickness",
        description: `disable camera smoothing`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        // isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            m.look = () => {
                //always on mouse look
                m.angle = Math.atan2(
                    simulation.mouseInGame.y - m.pos.y,
                    simulation.mouseInGame.x - m.pos.x
                );
                //smoothed mouse look translations
                const scale = 1.2;
                m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;
                m.transX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;
                // m.transX += (m.transSmoothX - m.transX) * m.lookSmoothing;
                // m.transY += (m.transSmoothY - m.transY) * m.lookSmoothing;
            }
        },
        remove() {
            if (this.count) m.look = m.lookDefault
        }
    },
    // {
    //     name: "facsimile",
    //     description: `inserts a copy of your current level into the level list`,
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isInstant: true,
    //     isJunk: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     effect() {
    //         const index = Math.min(level.levels.length - 1, level.onLevel)
    //         level.levels.splice(index, 0, level.levels[index]);
    //     },
    //     remove() { }
    // },
    {
        name: "negative friction",
        description: "when you touch walls you speed up<br>instead of slowing down. It's kinda fun.",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            player.friction = -0.4
        },
        remove() {
            if (this.count) player.friction = 0.002
        }
    },
    {
        name: "bounce",
        description: "you bounce off things.  It's annoying, but not that bad.",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            player.restitution = 0.9
        },
        remove() {
            if (this.count) player.restitution = 0
        }
    },
    {
        name: "mouth",
        description: "mobs have a non functional mouth",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            mobs.draw = () => {
                ctx.lineWidth = 2;
                let i = mob.length;
                while (i--) {
                    ctx.beginPath();
                    const vertices = mob[i].vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                    ctx.quadraticCurveTo(mob[i].position.x, mob[i].position.y, vertices[0].x, vertices[0].y);
                    ctx.fillStyle = mob[i].fill;
                    ctx.strokeStyle = mob[i].stroke;
                    ctx.fill();
                    ctx.stroke();
                }
            }
        },
        remove() {
            mobs.draw = mobs.drawDefault
        }
    },
    {
        name: "all-stars",
        description: "make all mobs look like stars",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            mobs.draw = () => {
                ctx.lineWidth = 2;
                let i = mob.length;
                while (i--) {
                    ctx.beginPath();
                    const vertices = mob[i].vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1, len = vertices.length; j < len; ++j) ctx.quadraticCurveTo(mob[i].position.x, mob[i].position.y, vertices[j].x, vertices[j].y);
                    ctx.quadraticCurveTo(mob[i].position.x, mob[i].position.y, vertices[0].x, vertices[0].y);
                    ctx.fillStyle = mob[i].fill;
                    ctx.strokeStyle = mob[i].stroke;
                    ctx.fill();
                    ctx.stroke();
                }
            }
        },
        remove() {
            mobs.draw = mobs.drawDefault
        }
    },
    // draw() {
    //     ctx.lineWidth = 2;
    //     let i = mob.length;
    //     while (i--) {
    //         ctx.beginPath();
    //         const vertices = mob[i].vertices;
    //         ctx.moveTo(vertices[0].x, vertices[0].y);
    //         for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
    //         ctx.lineTo(vertices[0].x, vertices[0].y);
    //         ctx.fillStyle = mob[i].fill;
    //         ctx.strokeStyle = mob[i].stroke;
    //         ctx.fill();
    //         ctx.stroke();
    //     }
    // },
    {
        name: "true colors",
        description: `set all power ups to their real world colors`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            const colors = [powerUps.research.color, powerUps.heal.color, powerUps.ammo.color, powerUps.ammo.color, powerUps.field.color, powerUps.gun.color]
            colors.sort(() => Math.random() - 0.5);
            powerUps.research.color = colors[0]
            powerUps.heal.color = colors[1]
            powerUps.ammo.color = colors[2]
            powerUps.field.color = colors[3]
            powerUps.tech.color = colors[4]
            powerUps.gun.color = colors[5]
            for (let i = 0; i < powerUp.length; i++) {
                switch (powerUp[i].name) {
                    case "research":
                        powerUp[i].color = colors[0]
                        break;
                    case "heal":
                        powerUp[i].color = colors[1]
                        break;
                    case "ammo":
                        powerUp[i].color = colors[2]
                        break;
                    case "field":
                        powerUp[i].color = colors[3]
                        break;
                    case "tech":
                        powerUp[i].color = colors[4]
                        break;
                    case "gun":
                        powerUp[i].color = colors[5]
                        break;
                }
            }
        },
        remove() { }
    },
    {
        name: "emergency broadcasting",
        description: "emit 2 sine waveforms at 853 Hz and 960 Hz<br><em>lower your volume</em>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return true
        },
        requires: "",
        effect: () => {
            let delay
            //setup audio context
            function tone(frequency) {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator1 = audioCtx.createOscillator();
                const gainNode1 = audioCtx.createGain();
                gainNode1.gain.value = 0.5; //controls volume
                oscillator1.connect(gainNode1);
                gainNode1.connect(audioCtx.destination);
                oscillator1.type = "sine"; // 'sine' 'square', 'sawtooth', 'triangle' and 'custom'
                oscillator1.frequency.value = frequency; // value in hertz
                oscillator1.start();
                return audioCtx
            }
            // let sound = tone(1050)

            function EBS() {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

                const oscillator1 = audioCtx.createOscillator();
                const gainNode1 = audioCtx.createGain();
                gainNode1.gain.value = 0.3; //controls volume
                oscillator1.connect(gainNode1);
                gainNode1.connect(audioCtx.destination);
                oscillator1.type = "sine"; // 'sine' 'square', 'sawtooth', 'triangle' and 'custom'
                oscillator1.frequency.value = 850; // value in hertz
                oscillator1.start();

                const oscillator2 = audioCtx.createOscillator();
                const gainNode2 = audioCtx.createGain();
                gainNode2.gain.value = 0.3; //controls volume
                oscillator2.connect(gainNode2);
                gainNode2.connect(audioCtx.destination);
                oscillator2.type = "sine"; // 'sine' 'square', 'sawtooth', 'triangle' and 'custom'
                oscillator2.frequency.value = 957; // value in hertz
                oscillator2.start();
                return audioCtx
            }
            let sound = EBS()

            delay = 1000
            setTimeout(() => {
                sound.suspend()
                powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                setTimeout(() => {
                    sound.resume()
                    setTimeout(() => {
                        sound.suspend()
                        powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                        setTimeout(() => {
                            sound.resume()
                            setTimeout(() => {
                                sound.suspend()
                                powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                                setTimeout(() => {
                                    sound.resume()
                                    setTimeout(() => {
                                        sound.suspend()
                                        powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                                        setTimeout(() => {
                                            sound.resume()
                                            setTimeout(() => {
                                                sound.suspend()
                                                powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                                                setTimeout(() => {
                                                    sound.resume()
                                                    setTimeout(() => {
                                                        sound.suspend()
                                                        sound.close()
                                                        powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
                                                    }, delay);
                                                }, delay);
                                            }, delay);
                                        }, delay);
                                    }, delay);
                                }, delay);
                            }, delay);
                        }, delay);
                    }, delay);
                }, delay);
            }, delay);
        },
        remove() { }
    },
    {
        name: "automatic",
        description: "you can't fire when moving<br>always <strong>fire</strong> when at <strong>rest</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !tech.isFireMoveLock
        },
        requires: "not Higgs mechanism",
        effect() {
            tech.isAlwaysFire = true;
            b.setFireMethod();
        },
        remove() {
            if (tech.isAlwaysFire) {
                tech.isAlwaysFire = false
                b.setFireMethod();
            }
        }
    },
    {
        name: "hidden variable",
        descriptionFunction() {
            return `spawn ${powerUps.orb.heal(20)}<br>but hide your <strong class='color-h' data-help='health'>health</strong> bar`
        },
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            document.getElementById("health").style.display = "none"
            document.getElementById("health-bg").style.display = "none"
            document.getElementById("defense-bar").style.display = "none"
            for (let i = 0; i < 20; i++) powerUps.spawn(m.pos.x + 160 * (Math.random() - 0.5), m.pos.y + 160 * (Math.random() - 0.5), "heal");
        },
        remove() { }
    },
    {
        name: "not a bug",
        description: "initiate a totally safe game crash for 10 seconds",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            const savedfunction = simulation.drawCircle
            simulation.drawCircle = () => {
                const a = mob[Infinity].position //crashed the game in a visually interesting way, because of the ctx.translate command is never reverted in the main game loop
            }
            setTimeout(() => {
                simulation.drawCircle = savedfunction
                canvas.width = canvas.width //clears the canvas // works on chrome at least
                powerUps.spawn(m.pos.x, m.pos.y, "tech");
            }, 10000);

            // for (;;) {} //freezes the tab
        },
        remove() { }
    },
    {
        name: "what the block?",
        description: "throwing a <strong class='block' data-help='block'>block</strong> throws <strong>you</strong> instead",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return m.fieldMode !== 8 && m.fieldMode !== 9 && !tech.isTokamak
        },
        requires: "not pilot wave, tokamak, wormhole",
        effect() {
            m.throwBlock = m.throwSelf
        },
        remove() {
            m.throwBlock = m.throwBlockDefault
        }
    },
    {
        name: "stationary",
        description: "thrown <strong class='block' data-help='block'>blocks</strong> can't move,<br>but somehow they still have momentum...",
        maxCount: 1,
        count: 0,
        frequency: 0,
        // isInstant: true,
        isJunk: true,
        allowed() {
            return m.fieldMode !== 8 && m.fieldMode !== 9 && !tech.isTokamak
        },
        requires: "not pilot wave, tokamak, wormhole",
        effect() {
            tech.isStaticBlock = true
        },
        remove() {
            tech.isStaticBlock = false
        }
    },
    {
        name: "spinor",
        description: "the direction you aim is determined by your position",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return !m.isShipMode
        },
        requires: "",
        effect() {
            m.look = function () {
                //always on mouse look
                m.angle = (((m.pos.x + m.pos.y) / 100 + Math.PI) % Math.PI * 2) - Math.PI
                //smoothed mouse look translations
                const scale = 0.8;
                m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;

                m.transX += (m.transSmoothX - m.transX) * 0.07;
                m.transY += (m.transSmoothY - m.transY) * 0.07;
            }
        },
        remove() {
            if (this.count) m.look = m.lookDefault
        }
    },
    {
        name: "p-zombie",
        description: "set your <strong class='color-h' data-help='health'>health</strong> to <strong>1</strong><br>all mobs, not bosses, die and <strong>resurrect</strong> as zombies",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() { return true },
        requires: "",
        effect() {
            m.health = 0.01 //set health to 1
            m.displayHealth();
            for (let i = mob.length - 1; i > -1; i--) { //replace mobs with zombies
                if (mob[i].isDropPowerUp && !mob[i].isBoss && mob[i].alive) {
                    mob[i].isSoonZombie = true
                    mob[i].death()
                }
            }
        },
        remove() { }
    },
    {
        name: "decomposers",
        description: "after they die mobs leave behind <strong>spawns</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return tech.deathSpawns === 0
        },
        requires: "",
        effect() {
            tech.deathSpawns = 0.2
        },
        remove() {
            tech.deathSpawns = 0
        }
    },
    {
        name: "panopticon",
        description: "mobs can always see you",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                for (let i = 0; i < mob.length; i++) {
                    if (!mob[i].shield && mob[i].isDropPowerUp) {
                        mob[i].locatePlayer()
                        mob[i].seePlayer.yes = true;
                    }
                }
            }, 1000); //every 1 seconds
        },
        remove() { }
    },
    // {
    //     name: "inverted mouse",
    //     description: "your mouse is scrambled<br>it's fine, just rotate it 90 degrees",
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isExperimentHide: true,
    //     isInstant: true,
    //     isJunk: true,
    //     allowed() {
    //         return !m.isShipMode
    //     },
    //     requires: "not ship",
    //     effect() {
    //         document.body.addEventListener("mousemove", (e) => {
    //             const ratio = window.innerWidth / window.innerHeight
    //             simulation.mouse.x = e.clientY * ratio
    //             simulation.mouse.y = e.clientX / ratio;
    //         });
    //     },
    //     remove() {
    //         // m.look = m.lookDefault
    //     }
    // },
    {
        name: "Fourier analysis",
        description: "your aiming is now controlled by this equation:<br><span style = 'font-size:80%;'>2sin(0.0133t) + sin(0.013t) + 0.5sin(0.031t)+ 0.33sin(0.03t)</span>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode
        },
        requires: "not ship",
        effect() {
            m.look = () => {
                m.angle = 2 * Math.sin(m.cycle * 0.0133) + Math.sin(m.cycle * 0.013) + 0.5 * Math.sin(m.cycle * 0.031) + 0.33 * Math.sin(m.cycle * 0.03)
                const scale = 0.8;
                // simulation.mouse.y
                m.transSmoothX = canvas.width2 - m.pos.x - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y - (simulation.mouse.y - canvas.height2) * scale;
                m.transX += (m.transSmoothX - m.transX) * 0.07;
                m.transY += (m.transSmoothY - m.transY) * 0.07;
            }
        },
        remove() {
            if (this.count) m.look = m.lookDefault
        }
    },
    {
        name: "disintegrated armament",
        description: `spawn ${powerUps.orb.gun()}<br><strong>remove</strong> your active ${powerUps.orb.gun()}`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return b.inventory.length > 0
        },
        requires: "at least 1 gun",
        effect() {
            if (b.inventory.length > 0) b.removeGun(b.guns[b.activeGun].name)
            simulation.makeGunHUD()
            powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "gun");
        },
        remove() { }
    },
    {
        name: "probability",
        description: `<strong>100x</strong> <em class='flicker'>chance</em> for<br>a random ${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            let options = []; //find what tech I could get
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (
                    tech.tech[i].count < tech.tech[i].maxCount &&
                    tech.tech[i].allowed() &&
                    !tech.tech[i].isJunk &&
                    !tech.tech.isLore
                ) {
                    options.push(i);
                }
            }
            if (options.length) {
                const index = options[Math.floor(Math.random() * options.length)]
                tech.tech[index].frequency = 100
            }
        },
        remove() { }
    },
    {
        name: "encryption",
        description: `secure information`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            String.prototype.shuf = function () {
                const a = this.split(""),
                    n = a.length;

                for (let i = n - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    const tmp = a[i];
                    a[i] = a[j];
                    a[j] = tmp;
                }
                return a.join("");
            }

            for (let i = 0, len = tech.tech.length; i < len; i++) tech.tech[i].name = tech.tech[i].name.shuf()
        },
        remove() { }
    },
    {
        name: "quantum leap",
        description: "become an <strong class='alt' data-text='alternate' data-help='alternate-reality'>alternate</strong> version of yourself<br>every <strong>20</strong> seconds",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                const unit = {
                    x: 1,
                    y: 0
                }
                for (let i = 0; i < 5; i++) {
                    const where = Vector.add(m.pos, Vector.mult(Vector.rotate(unit, Math.random() * 2 * Math.PI), 2000 + 2000 * Math.random()))
                    spawn.sucker(where.x, where.y, 140)
                    const who = mob[mob.length - 1]
                    who.locatePlayer()
                    // who.damageReduction = 0.2
                }

                m.switchWorlds()
                simulation.trails()

            }, 20000); //every 20 seconds
        },
        remove() { }
    },
    {
        name: "score",
        description: "Add a score to n-gon!",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                let score = Math.ceil(1000 * Math.random() * Math.random() * Math.random() * Math.random() * Math.random())
                simulation.inGameConsole(`simulation.score <span class='color-symbol'>=</span> ${score.toFixed(0)}`);
            }, 10000); //every 10 seconds
        },
        remove() { }
    },
    {
        name: "aerodynamics",
        description: "reduce air friction for all power ups",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            const styleEl = document.createElement('style');
            document.head.appendChild(styleEl);
            const myStyle = styleEl.sheet;
            myStyle.insertRule(".choose-grid-no-images {border-radius: 50%;}", 0);
        },
        remove() { }
    },
    {
        name: "pop-ups",
        description: "sign up to learn endless easy ways to win n-gon<br>that Landgreen doesn't want you to know!!!1!!",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                alert(`The best combo is ${tech.tech[Math.floor(Math.random() * tech.tech.length)].name} with ${tech.tech[Math.floor(Math.random() * tech.tech.length)].name}!`);
            }, 30000); //every 30 seconds
        },
        remove() { }
    },
    {
        name: "music",
        description: "add music to n-gon",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            window.open('https://www.youtube.com/watch?v=lEbHeSdmS-k&list=PL9Z5wjoBiPKEDhwCW2RN-VZoCpmhIojdn', '_blank')
        },
        remove() { }
    },
    {
        name: "performance",
        description: "display performance stats to n-gon",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            (function () {
                const script = document.createElement('script');
                script.onload = function () {
                    const stats = new Stats();
                    document.body.appendChild(stats.dom);
                    requestAnimationFrame(function loop() {
                        stats.update();
                        requestAnimationFrame(loop)
                    });
                };
                script.src = 'https://unpkg.com/stats.js@0.17.0/build/stats.min.js';
                document.head.appendChild(script);
            })()
            //move health to the right
            document.getElementById("health").style.left = "86px"
            document.getElementById("health-bg").style.left = "86px"
            document.getElementById("defense-bar").style.left = "86px"
        },
        remove() { }
    },
    {
        name: "repartitioning",
        description: `set the <strong class='color-junk' data-help='junk'>JUNK</strong> chance to <strong>100%</strong><br>spawn ${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}${powerUps.orb.tech()}`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.addJunkTechToPool(1)
            for (let i = 0; i < 5; i++) powerUps.spawn(m.pos.x, m.pos.y, "tech");
        },
        remove() { }
    },
    {
        name: "defragment",
        description: "set the <em class='flicker'>chance</em> of finding <strong class='color-junk' data-help='junk'>JUNK</strong> to zero",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.junkChance = 0;
        },
        remove() { }
    },
    // {
    //     name: "lubrication",
    //     description: "reduce block density and friction for this level",
    //     maxCount: 9,
    //     count: 0,
    //     frequency: 0,
    //     isInstant: true,
    //     isExperimentHide: true,
    //     isJunk: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     effect() {
    //         for (let i = 0; i < body.length; i++) {
    //             Matter.Body.setDensity(body[i], 0.0001) // 0.001 is normal
    //             body[i].friction = 0.01
    //         }
    //     },
    //     remove() {}
    // },
    {
        name: "pitch",
        description: "oscillate the pitch of your world",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                if (!simulation.paused) ctx.rotate(0.001 * Math.sin(simulation.cycle * 0.01))
            }, 16);
        },
        remove() { }
    },
    // {
    //     name: "flatland",
    //     description: "map blocks line of sight",
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isInstant: true,
    //     isJunk: true,
    //     allowed() { return true },
    //     requires: "",
    //     effect() {
    //         simulation.draw.lineOfSightPrecalculation() //required precalculation for line of sight
    //         simulation.draw.drawMapPath = simulation.draw.drawMapSight

    //         simulation.ephemera.push({
    //             name: "LoS", count: 0, do() {
    //                 const pos = m.pos
    //                 const radius = 3000
    //                 if (!simulation.isTimeSkipping) {
    //                     const vertices = simulation.sight.circleLoS(pos, radius);
    //                     if (vertices.length) {
    //                         ctx.beginPath();
    //                         ctx.moveTo(vertices[0].x, vertices[0].y);
    //                         for (var i = 1; i < vertices.length; i++) {
    //                             var currentDistance = Math.sqrt((vertices[i - 1].x - pos.x) ** 2 + (vertices[i - 1].y - pos.y) ** 2);
    //                             var newDistance = Math.sqrt((vertices[i].x - pos.x) ** 2 + (vertices[i].y - pos.y) ** 2);
    //                             if (Math.abs(currentDistance - radius) < 1 && Math.abs(newDistance - radius) < 1) {
    //                                 const currentAngle = Math.atan2(vertices[i - 1].y - pos.y, vertices[i - 1].x - pos.x);
    //                                 const newAngle = Math.atan2(vertices[i].y - pos.y, vertices[i].x - pos.x);
    //                                 ctx.arc(pos.x, pos.y, radius, currentAngle, newAngle);
    //                             } else {
    //                                 ctx.lineTo(vertices[i].x, vertices[i].y)
    //                             }
    //                         }
    //                         newDistance = Math.sqrt((vertices[0].x - pos.x) ** 2 + (vertices[0].y - pos.y) ** 2);
    //                         currentDistance = Math.sqrt((vertices[vertices.length - 1].x - pos.x) ** 2 + (vertices[vertices.length - 1].y - pos.y) ** 2);
    //                         if (Math.abs(currentDistance - radius) < 1 && Math.abs(newDistance - radius) < 1) {
    //                             const currentAngle = Math.atan2(vertices[vertices.length - 1].y - pos.y, vertices[vertices.length - 1].x - pos.x);
    //                             const newAngle = Math.atan2(vertices[0].y - pos.y, vertices[0].x - pos.x);
    //                             ctx.arc(pos.x, pos.y, radius, currentAngle, newAngle);
    //                         } else {
    //                             ctx.lineTo(vertices[0].x, vertices[0].y)
    //                         }

    //                         //stroke the map, so it looks different form the line of sight
    //                         ctx.strokeStyle = "#234";
    //                         ctx.lineWidth = 9;
    //                         ctx.stroke(simulation.draw.mapPath); //this has a pretty large impact on performance, maybe 5% worse performance

    //                         ctx.globalCompositeOperation = "destination-in";
    //                         ctx.fillStyle = "#000";
    //                         ctx.fill();
    //                         ctx.globalCompositeOperation = "source-over";
    //                         // also see the map
    //                         // ctx.fill(simulation.draw.mapPath);
    //                         // ctx.fillStyle = "#000";
    //                         ctx.clip();
    //                     }
    //                 }
    //             },
    //         })
    //     },
    //     remove() { }
    // },
    {
        name: "grayscale",
        description: "make everything grayscale",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            document.documentElement.style.filter = 'grayscale(1)';
        },
        remove() { }
    },
    {
        name: "blur",
        description: "make everything blurry",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            simulation.ephemera.push({
                do() {
                    // document.documentElement.style.filter = `blur(${2 + 2 * Math.sin(simulation.cycle * 0.01)}px)`
                    if (!(simulation.cycle % 180)) document.documentElement.style.filter = `blur(${Math.floor(4 * Math.random())}px)`
                }
            })
        },
        remove() { }
    },
    {
        name: "hue-rotate",
        description: "cycle colors around the color circle",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            //
            simulation.ephemera.push({
                count: 0,
                do() {
                    document.documentElement.style.filter = `hue-rotate(${simulation.cycle}deg)`
                }
            })
        },
        remove() { }
    },
    {
        name: "brightness",
        description: "increase and decrease brightness",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            //
            simulation.ephemera.push({
                count: 0,
                do() {
                    document.documentElement.style.filter = `brightness(${1 + 0.5 * Math.sin(simulation.cycle * 0.03)})`
                }
            })
        },
        remove() { }
    },
    {
        name: "umbra",
        description: "produce a blue glow around everything<br>and probably some simulation lag",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            ctx.shadowColor = '#06f';
            ctx.shadowBlur = 25; // eslint-disable-line no-restricted-syntax -- intentional JUNK tech lag
        },
        remove() { }
    },
    {
        name: "lighter",
        description: `ctx.globalCompositeOperation = "lighter"`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            ctx.globalCompositeOperation = "lighter";
        },
        remove() { }
    },
    {
        name: "the upside down",
        description: `Flip the universe until the end of the level.<br>I'll give you 1.1x <strong class='color-d' data-help='damage'>damage</strong> as well.`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            simulation.flipCameraVertical(900)
            m.damageDone *= 1.1
        },
        remove() { }
    },
    {
        name: "rewind",
        description: "every 10 seconds <strong>rewind</strong> <strong>2</strong> seconds",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                m.rewind(120)
                m.addEnergy(0.4 * level.isReducedRegen)
            }, 10000);
            // for (let i = 0; i < 24; i++) {
            //     setTimeout(() => { m.rewind(120) }, i * 5000);
            // }
        },
        remove() { }
    },
    {
        name: "undo",
        description: "every 4 seconds <strong>rewind</strong> <strong>1/2</strong> a second",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                m.rewind(30)
                m.addEnergy(0.2 * level.isReducedRegen)
            }, 4000);
        },
        remove() { }
    },
    {
        name: "energy to mass conversion",
        description: "convert your <strong class='energy' data-help='energy'>energy</strong> into <strong class='block' data-help='block'>blocks</strong>",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0, len = 40; i < len; i++) {
                setTimeout(() => {
                    let where
                    m.energy -= 1 / len
                    where = Vector.add(m.pos, { x: 400 * (Math.random() - 0.5), y: 400 * (Math.random() - 0.5) })
                    spawn.bodyRect(where.x, where.y, Math.floor(15 + 100 * Math.random()), Math.floor(15 + 100 * Math.random()));
                }, i * 100);
            }

        },
        remove() { }
    },
    {
        name: "level.nextLevel()",
        description: "advance to the next level",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            level.nextLevel();
        },
        remove() { }
    },
    {
        name: "reincarnation",
        description: "kill all mobs and spawn new ones<br>(also spawn a few extra mobs for fun)",
        maxCount: 3,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].alive && !mob[i].shield && !mob[i].isBadTarget) {
                    spawn.randomMobByLevelsCleared(mob[i].position.x, mob[i].position.y)
                    if (Math.random() < 0.5) spawn.randomMobByLevelsCleared(mob[i].position.x, mob[i].position.y)
                    mob[i].death();
                }
            }
        },
        remove() { }
    },
    {
        name: "expert system",
        description: `spawn ${powerUps.orb.tech()}<br><strong>+50%</strong> chance to get <strong class='color-junk' data-help='junk'>JUNK</strong> <strong class='color-choice' data-help='choice'><span>ch</span><span>oi</span><span>ces</span></strong>`,
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return tech.junkChance < 1
        },
        requires: "",
        effect() {
            powerUps.spawn(m.pos.x, m.pos.y, "tech");
            tech.addJunkTechToPool(0.5)
        },
        remove() { }
    },
    {
        name: "energy investment",
        description: "every 10 seconds drain your <strong class='energy' data-help='energy'>energy</strong><br>return it doubled 5 seconds later",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                if (!simulation.paused) {
                    const energy = m.energy
                    m.energy = 0
                    setTimeout(() => { //return energy
                        m.addEnergy(2 * energy)
                        for (let i = 0; i < 6; i++)simulation.energyGenGraphic()
                    }, 5000);
                }
            }, 10000);
        },
        remove() { }
    },
    {
        name: "missile launching system",
        description: "fire missiles for the next 120 seconds",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0; i < 120; i++) {
                setTimeout(() => {
                    const where = {
                        x: m.pos.x,
                        y: m.pos.y - 40
                    }
                    b.missile(where, -Math.PI / 2 + 0.2 * (Math.random() - 0.5) * Math.sqrt(tech.missileCount), -2)
                }, i * 1000);
            }
        },
        remove() { }
    },
    {
        name: "grenade production",
        description: "drop a grenade every 2 seconds",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            setInterval(() => {
                if (!simulation.paused && document.visibilityState !== "hidden") {
                    b.grenade(Vector.add(m.pos, {
                        x: 10 * (Math.random() - 0.5),
                        y: 10 * (Math.random() - 0.5)
                    }), -Math.PI / 2) //fire different angles for each grenade
                    const who = bullet[bullet.length - 1]
                    Matter.Body.setVelocity(who, {
                        x: who.velocity.x * 0.1,
                        y: who.velocity.y * 0.1
                    });
                }
            }, 2000);
        },
        remove() { }
    },
    {
        name: "wall jump",
        description: "no knees or toes are drawn on the player<br>you can wall climb though",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "not skinned",
        effect() {
            m.skin.stubs()
            jumpSensor.vertices[0].x += -22
            jumpSensor.vertices[3].x += -22
            jumpSensor.vertices[1].x += 22
            jumpSensor.vertices[2].x += 22
            tech.isWallJump = true
        },
        remove() {
            tech.isWallJump = false
        }
    },
    {
        name: "Sleipnir",
        description: "grow more legs",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.Sleipnir()
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "pixelated",
        description: "your <strong>resolution</strong> is reduced<br><em>you are drawn with big pixels</em>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.pixelated()
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "diegesis",
        description: "indicate <span class='color-fire-rate' data-help='fire-rate'>fire cooldown</span><br>through a rotation of your head",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.diegesis()
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "🐱",
        description: "🐈",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.cat();
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "n-gone",
        description: "become invisible to yourself<br><em>mobs can still see you</em>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isAltSkin
        },
        requires: "",
        effect() {
            m.draw = () => { }
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "pareidolia",
        description: "don't",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.pareidolia()
        },
        remove() {
            if (this.count) m.resetSkin();
        }
    },
    {
        name: "posture",
        description: "stand a bit taller",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !m.isShipMode
        },
        requires: "",
        effect() {
            m.yOffWhen.stand = 70
        },
        remove() {
            m.yOffWhen.stand = 49
        }
    },
    {
        name: "rhythm",
        description: "you oscillate up and down<br>also you look like an egg",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin
        },
        requires: "",
        effect() {
            m.skin.egg();
            setInterval(() => {
                m.yOffWhen.stand = 53 + 28 * Math.sin(simulation.cycle * 0.2)
                if (m.onGround && !m.crouch) m.yOffGoal = m.yOffWhen.stand
            }, 100);
        },
        remove() { }
    },
    {
        name: "prism",
        description: "you cycle through different <strong>colors</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            m.color = {
                hue: 0,
                sat: 100,
                light: 50
            }
            setInterval(function () {
                m.color.hue++
                m.setFillColors()
            }, 10);
        },
        remove() { }
    },
    {
        name: "slink",
        description: "while you are crouched you runing around really fast!",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            m.groundControl = function () {
                m.carryOnBelt()
                const moveX = player.velocity.x - m.moverX //account for mover platforms
                //check for crouch or jump
                if (m.crouch) {
                    if (!(input.down) && m.checkHeadClear() && m.hardLandCD < m.cycle) m.undoCrouch();
                } else if (input.down || m.hardLandCD > m.cycle) {
                    m.doCrouch(); //on ground && not crouched and pressing s or down
                } else if (input.up && m.buttonCD_jump + 20 < m.cycle) {
                    m.jump()
                }
                //Math.abs(player.velocity.x) < 7.5
                const fx = m.Fx * ((m.crouch && input.down) ? 10 : 1)
                if (input.left && !input.right) {
                    if (moveX > -2) {
                        player.force.x -= fx * 1.5
                    } else {
                        player.force.x -= fx
                    }
                    // }
                } else if (input.right && !input.left) {
                    if (moveX < 2) {
                        player.force.x += fx * 1.5
                    } else {
                        player.force.x += fx
                    }
                } else {
                    const stoppingFriction = 0.92; //come to a stop if no move key is pressed
                    Matter.Body.setVelocity(player, { x: m.moverX * 0.08 + player.velocity.x * stoppingFriction, y: player.velocity.y * stoppingFriction });
                }

                if (Math.abs(moveX) > 4) { //come to a stop if fast     // if (player.speed > 4) { //come to a stop if fast
                    const stoppingFriction = (m.crouch && (input.down || !m.checkHeadClear())) ? 0.65 : 0.89; // this controls speed when crouched
                    Matter.Body.setVelocity(player, { x: m.moverX * (1 - stoppingFriction) + player.velocity.x * stoppingFriction, y: player.velocity.y * stoppingFriction });
                }
                m.moverX = 0 //reset the level mover offset
                m.moverY = 0
            }
        },
        remove() { }
    },
    {
        name: "ship",
        description: "fly around with no legs",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return !m.isShipMode && !m.isAltSkin && m.fieldUpgrades[m.fieldMode].name !== "negative mass"
        },
        requires: "",
        effect() {
            m.isAltSkin = true
            m.shipMode()
            //unlock relativistic rotation
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].name === "relativistic rotation") tech.tech[i].frequency = 10
            }
        },
        remove() { }
    },
    {
        name: "circular symmetry",
        description: "turning the ship rotates the universe instead<br><strong>2x</strong> <strong class='color-d' data-help='damage'>damage</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return m.isShipMode
        },
        requires: "ship",
        effect() {
            m.damageDone *= 3

            m.look = () => {
                // const scale = 0;
                m.transSmoothX = canvas.width2 - m.pos.x // - (simulation.mouse.x - canvas.width2) * scale;
                m.transSmoothY = canvas.height2 - m.pos.y // - (simulation.mouse.y - canvas.height2) * scale;
                m.transX += (m.transSmoothX - m.transX) * m.lookSmoothing;
                m.transY += (m.transSmoothY - m.transY) * m.lookSmoothing;
                ctx.restore();
                ctx.save();
                ctx.translate(canvas.width2, canvas.height2); //center
                ctx.rotate(-m.angle)
                ctx.translate(-canvas.width2, -canvas.height2); //center
            }
        },
        remove() { }
    },
    {
        name: "pet bots",
        description: "pet your <strong class='color-bot' data-help='bot'>bots</strong>",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return b.totalBots()
        },
        requires: "",
        effect() {
            simulation.ephemera.push({
                count: 0,
                do() {
                    this.count++
                    if (!(this.count % 420)) {
                        for (let i = 0; i < bullet.length; i++) {
                            if (bullet[i].botType && Math.random() < 0.3) {
                                simulation.inGameConsole(`${bullet[i].botType}<span class='color-symbol'>-</span>bot.pet<span class='color-symbol'>()</span>`)
                                if (m.onGround && !m.crouch) {
                                    m.yOffGoal = m.yOffWhen.crouch;
                                    setTimeout(() => {
                                        if (!m.crouch) m.yOffGoal = m.yOffWhen.stand;
                                    }, 1000);
                                    if (m.immuneCycle < m.cycle + 90) m.immuneCycle = m.cycle + 90
                                }
                                if (Math.random() < 0.3) break
                            }
                        }

                    }
                }
            })
        },
        remove() {
        }
    },
    {
        name: "assimilation",
        description: "all your <strong class='color-bot' data-help='bot'>bots</strong> are converted to the <strong>same</strong> random model",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isBotTech: true,
        isInstant: true,
        isJunk: true,
        allowed() {
            return b.totalBots() > 2
        },
        requires: "at least 3 bots",
        effect() {
            const total = b.totalBots()
            b.zeroBotCount()
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType) bullet[i].endCycle = 0
            }
            const types = ["nail", "foam", "sound", "boom", "laser", "orbit", "dynamo"]
            const type = types[Math.floor(Math.random() * types.length)]
            for (let i = 0; i < total; i++) { //replace existing bots without granting new ones
                b[`${type}Bot`]()
                tech[`${type}BotCount`]++
            }
            tech.tech.find(t => t.name === "Klemperer rosette").botType = type
        },
        remove() { }
    },
    {
        name: "stun",
        description: "<strong>stun</strong> all mobs for up to <strong>8</strong> seconds",
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0; i < mob.length; i++) mobs.statusStun(mob[i], 480)
        },
        remove() { }
    },
    {
        name: "translucent",
        description: `spawn ${powerUps.orb.gun()}${powerUps.orb.gun()}${powerUps.orb.gun()}<br>your <strong class='color-g'>bullets</strong> and <strong class='color-bot' data-help='bot'>bots</strong> are transparent`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            for (let i = 0; i < 3; i++) powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "gun");

            // //removes guns and ammo
            // b.inventory = [];
            // b.activeGun = null;
            // b.inventoryGun = 0;
            // for (let i = 0, len = b.guns.length; i < len; ++i) {
            //     b.guns[i].have = false;
            //     if (b.guns[i].ammo !== Infinity) b.guns[i].ammo = 0;
            // }
            // simulation.makeGunHUD(); //update gun HUD
            b.bulletDraw = () => { }; //make bullets invisible
        },
        remove() { }
    },
    {
        name: "difficulty",
        description: "spawn a power up that lets you<br>adjust the simulation <strong>difficulty</strong> parameters",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return (level.levelsCleared < 5)
        },
        requires: "before level 5",
        effect() {
            powerUps.spawn(m.pos.x, m.pos.y, "difficulty");
        },
        remove() { }
    },
    {
        name: "re-research",
        description: `<strong>eject</strong> all your ${powerUps.orb.research(1)}`,
        maxCount: 9,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return powerUps.research.count > 3
        },
        requires: "at least 4 research",
        effect() {
            powerUps.spawnDelay("research", powerUps.research.count);
            powerUps.research.count = 0
        },
        remove() { }
    },
    {
        name: "black hole",
        description: `use your <strong class='energy' data-help='energy'>energy</strong> and ${powerUps.orb.research(4)} to <strong>spawn</strong><br>inside the event horizon of a huge <strong>black hole</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return powerUps.research.count > 3
        },
        requires: "at least 4 research",
        effect() {
            m.energy = 0
            spawn.suckerBoss(m.pos.x, m.pos.y - 700)
            powerUps.research.changeRerolls(-4)
            simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-r' data-help='research'>research</span> <span class='color-symbol'>--</span><br>${powerUps.research.count}`)
        },
        remove() { }
    },
    {
        name: "apomixis",
        description: `spawn <strong>11 bosses</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isInstant: true,
        isJunk: true,
        allowed() {
            return tech.duplicationChance() > 0.99
        },
        requires: "duplication chance above 99%",
        effect() {
            const range = 1300
            for (let i = 0, len = 9; i < len; i++) {
                const angle = 2 * Math.PI * i / len
                spawn.randomLevelBoss(m.pos.x + range * Math.cos(angle), m.pos.y + range * Math.sin(angle), ["cellBossCulture", "bomberBoss", "powerUpBoss", "growBossCulture", "snakeBoss"]);
            }
            spawn.historyBoss(0, 0)
            spawn.pulsarBoss(level.exit.x, level.exit.y, 70, true)
            spawn.blockBoss(level.enter.x, level.enter.y)
        },
        remove() { }
    },
    {
        name: "mobs!",
        descriptionFunction() {
            if (this.mobType === "") this.mobType = spawn.fullPickList[Math.floor(Math.random() * spawn.fullPickList.length)]
            return `spawn 20 <strong>${this.mobType}</strong> mobs`
        },
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() { return true },
        requires: "",
        mobType: "",
        effect() {
            if (this.mobType === "") this.mobType = spawn.fullPickList[Math.floor(Math.random() * spawn.fullPickList.length)]
            for (let i = 0; i < 20; i++) {
                spawn[this.mobType](m.pos.x, m.pos.y - 700)
            }
            simulation.inGameConsole(`spawn<span class='color-symbol'>.</span>${this.mobType}<span class='color-symbol'>(</span>x<span class='color-symbol'>,</span>y<span class='color-symbol'>)</span>`)

        },
        remove() { }
    },
    {
        name: "black hole cluster",
        description: `spawn <strong>30</strong> nearby <strong>black holes</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            const unit = {
                x: 1,
                y: 0
            }
            for (let i = 0; i < 30; i++) {
                const where = Vector.add(m.pos, Vector.mult(Vector.rotate(unit, Math.random() * 2 * Math.PI), 2000 + 1200 * Math.random()))
                spawn.sucker(where.x, where.y, 140)
                const who = mob[mob.length - 1]
                who.locatePlayer()
                // who.damageReduction = 0.2
            }
        },
        remove() { }
    },
    {
        name: "rule 30",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !build.isExperimentSelection
        },
        requires: "NOT EXPERIMENT MODE",
        effect() { },
        remove() { },
        state: [
            [false, false, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, false, false, false, false, false, true, false, false, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, Math.random() > 0.8, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, false, false, false, false, false]
        ],
        rule(state, a, b, c) {
            //30
            if (state[a] && state[b] && state[c]) return false; // TTT => F
            if (state[a] && state[b] && !state[c]) return false; // TTF => F
            if (state[a] && !state[b] && state[c]) return false; //TFT => F
            if (state[a] && !state[b] && !state[c]) return true; //TFF => T
            if (!state[a] && state[b] && state[c]) return true; //FTT => T
            if (!state[a] && state[b] && !state[c]) return true; //FTF => T
            if (!state[a] && !state[b] && state[c]) return true; //FFT => T
            if (!state[a] && !state[b] && !state[c]) return false; //FFF => F
        },
        id: 0,
        researchSpawned: 0,
        descriptionFunction() {
            const loop = () => {
                if ((simulation.paused || simulation.isChoosing) && m.alive && !build.isExperimentSelection) { //&& (!simulation.isChoosing || this.count === 0)
                    let b = []; //produce next row
                    b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 1, 0, 1)); //left edge wrap around
                    for (let i = 1; i < this.state[this.state.length - 1].length - 1; i++) { //apply rule to the rest of the array
                        b.push(this.rule(this.state[this.state.length - 1], i - 1, i, i + 1));
                    }
                    b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 2, this.state[this.state.length - 1].length - 1, 0)); //right edge wrap around
                    this.state.push(b)
                    if (document.getElementById(`cellular-rule-id${this.id}`)) document.getElementById(`cellular-rule-id${this.id}`).innerHTML = this.outputText() //convert to squares and send HTML
                    if (this.count && this.researchSpawned < 12 && !(this.state.length % 10)) {
                        this.researchSpawned++
                        powerUps.spawn(m.pos.x - 50 + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "research");
                        sound.portamento(300, 600, 100, 0.03)//portamento(frequency, end = 1000, shiftRate = 10, gain = 0.05) {
                    }
                    setTimeout(() => {
                        loop()
                    }, 300 + 5 * this.state.length);
                }
            }
            setTimeout(() => {
                loop()
            }, 300);
            this.id++
            return `<span id = "cellular-rule-id${this.id}" style = "letter-spacing: -0.5px;font-size: 100%;line-height: normal;font-family: 'Courier New', monospace;">${this.outputText()}</span>`
        },
        outputText() {
            let text = "<pre>"
            for (let j = 0; j < this.state.length; j++) {
                // text += "<p style = 'margin-bottom: -12px;'>"
                text += "<p style = 'margin-top: -7px;margin-bottom: -7px;'>"
                for (let i = 0; i < this.state[j].length; i++) {
                    if (this.state[j][i]) {
                        text += "■" //"☻" //"⬛" //"█" //"■"
                    } else {
                        text += " " //"□" //"☺" //"⬜" //"&nbsp;&nbsp;&nbsp;&nbsp;" //"□"
                    }
                }
                text += "</p>"
            }
            text += "</pre>"
            return text
        },
    },
    {
        name: "rule 90",
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return !build.isExperimentSelection
        },
        requires: "NOT EXPERIMENT MODE",
        effect() { },
        remove() { },
        state: [
            [false, false, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, false, false, false, false, false, true, true, false, false, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, Math.random() > 0.8, false, Math.random() > 0.8, false, false, false, Math.random() > 0.8, false, false, false, false, false, false, false, false]
        ],
        rule(state, a, b, c) { //90
            if (state[a] && state[b] && state[c]) return false; // TTT => F
            if (state[a] && state[b] && !state[c]) return true; // TTF => T
            if (state[a] && !state[b] && state[c]) return false; //TFT => F
            if (state[a] && !state[b] && !state[c]) return true; //TFF => T
            if (!state[a] && state[b] && state[c]) return true; //FTT => T
            if (!state[a] && state[b] && !state[c]) return false; //FTF => F
            if (!state[a] && !state[b] && state[c]) return true; //FFT => T
            if (!state[a] && !state[b] && !state[c]) return false; //FFF => F
        },
        id: 90,
        researchSpawned: 0,
        descriptionFunction() {
            const loop = () => {
                if ((simulation.paused || simulation.isChoosing) && m.alive && !build.isExperimentSelection) { //&& (!simulation.isChoosing || this.count === 0)
                    let b = []; //produce next row
                    b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 1, 0, 1)); //left edge wrap around
                    for (let i = 1; i < this.state[this.state.length - 1].length - 1; i++) { //apply rule to the rest of the array
                        b.push(this.rule(this.state[this.state.length - 1], i - 1, i, i + 1));
                    }
                    b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 2, this.state[this.state.length - 1].length - 1, 0)); //right edge wrap around
                    this.state.push(b)
                    if (document.getElementById(`cellular-rule-id${this.id}`)) document.getElementById(`cellular-rule-id${this.id}`).innerHTML = this.outputText() //convert to squares and send HTML
                    if (this.count && this.researchSpawned < 12 && !(this.state.length % 10)) {
                        this.researchSpawned++
                        powerUps.spawn(m.pos.x - 50 + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "research");
                        sound.portamento(300, 600, 100, 0.03)//portamento(frequency, end = 1000, shiftRate = 10, gain = 0.05) {
                    }
                    setTimeout(() => {
                        loop()
                    }, 300 + 5 * this.state.length);
                }
            }
            setTimeout(() => {
                loop()
            }, 300);
            this.id++
            return `<span id = "cellular-rule-id${this.id}" style = "letter-spacing: -0.5px;font-size: 100%;line-height: normal;font-family: 'Courier New', monospace;">${this.outputText()}</span>`
        },
        outputText() {
            let text = "<pre>"
            for (let j = 0; j < this.state.length; j++) {
                // text += "<p style = 'margin-bottom: -12px;'>"
                text += "<p style = 'margin-top: -7px;margin-bottom: -7px;'>"
                for (let i = 0; i < this.state[j].length; i++) {
                    if (this.state[j][i]) {
                        text += "■" //"☻" //"⬛" //"█" //"■"
                    } else {
                        text += " " //"□" //"☺" //"⬜" //"&nbsp;&nbsp;&nbsp;&nbsp;" //"□"
                    }
                }
                text += "</p>"
            }
            text += "</pre>"
            return text
        },
    },
    {
        name: "wikipedia",
        description: `After you get ${powerUps.orb.tech()} you have 7 seconds<br>to study for a quiz.  If you ace the quiz<br>you get ${powerUps.orb.research(4)}`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            tech.isWiki = true;
        },
        remove() {
            tech.isWiki = false;
        }
    },
    {
        name: "chatter",
        description: `you can listen in on what mobs<br>are saying after you damage them`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            //pulled from https://github.com/landgreen/n-gon/discussions/500
            tech.isChatter = true;
        },
        remove() {
            tech.isChatter = false;
        }
    },
    {
        name: "cosmogonic myth",
        description: `<span style = "opacity: 9%;">open a portal to a primordial version of reality<br>in 5 minutes close the portal, spawn 1 of each power up</span>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            const urls = ["https://scratch.mit.edu/projects/14005697/fullscreen/", "https://scratch.mit.edu/projects/22573757/fullscreen/", "https://scratch.mit.edu/projects/41429974/fullscreen/", "https://scratch.mit.edu/projects/43690666/fullscreen/", "https://codepen.io/lilgreenland/full/ozXNWZ", "https://codepen.io/lilgreenland/full/wzARJY", "classic/7-1-2017/", "classic/4-15-2018/", "classic/7-11-2019/", "classic/9-8-2019/", "classic/7-15-2020/", "classic/6-1-2021/"]
            const choose = urls[Math.floor(Math.random() * urls.length)]
            console.log(`opening new tab" ${choose}`) // eslint-disable-line no-console
            let tab = window.open(choose, "_blank");
            setTimeout(() => {
                tab.close();
                powerUps.spawn(m.pos.x, m.pos.y, "gun");
                setTimeout(() => {
                    powerUps.spawn(m.pos.x, m.pos.y - 50, "ammo")
                }, 250);
                setTimeout(() => {
                    powerUps.spawn(m.pos.x + 50, m.pos.y, "field");
                }, 500);
                setTimeout(() => {
                    powerUps.spawn(m.pos.x + 50, m.pos.y - 50, "heal");
                }, 750);
                setTimeout(() => {
                    powerUps.spawn(m.pos.x - 50, m.pos.y, "tech");
                }, 1000);
                setTimeout(() => {
                    powerUps.spawn(m.pos.x - 50, m.pos.y - 50, "research");
                }, 1250);
            }, 1000 * 5 * 60);
        },
        remove() { }
    },
    {
        name: "beforeunload",
        description: "<strong>75%</strong> of the time when you attempt to <strong>exit</strong> n-gon<br>you are prompted to <strong>cancel</strong> or continue.<br>Each time you <strong>cancel</strong> gain <strong>1.25x</strong> <strong class='color-d' data-help='damage'>damage</strong>.",
        maxCount: 1,
        count: 0,
        frequency: 1,
        isJunk: true,
        allowed() {
            return tech.totalCount > 9
        },
        requires: "at least 10 tech",
        effect() {
            tech.isExitPrompt = true
            addEventListener('beforeunload', beforeUnloadEventListener);
        },
        remove() {
            tech.isExitPrompt = false
            if (this.count > 0) removeEventListener('beforeunload', beforeUnloadEventListener);
        }
    },
    {
        name: "planetesimals",
        description: `play <strong>planetesimals</strong> <em style = 'font-size:80%;'>(an asteroids-like game)</em><br>clear <strong>levels</strong> in <strong>planetesimals</strong> to spawn ${powerUps.orb.tech()}<br>if you <strong style="color:red;">die</strong> in <strong>planetesimals</strong> you <strong style="color:red;">die</strong> in <strong>n-gon</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() {
            return true
        },
        requires: "",
        effect() {
            window.open('../../planetesimals/index.html', '_blank')
            // powerUps.spawn(m.pos.x, m.pos.y, "tech");

            // for communicating to other tabs, like planetesimals
            // Connection to a broadcast channel
            const bc = new BroadcastChannel('planetesimals');
            bc.activated = false

            bc.onmessage = function (ev) {
                if (ev.data === 'tech') powerUps.spawn(m.pos.x, m.pos.y, "tech");
                if (ev.data === 'death') {
                    m.death()
                    bc.close(); //end session
                }
                if (ev.data === 'ready' && !bc.activated) {
                    bc.activated = true //prevents n-gon from activating multiple copies of planetesimals
                    bc.postMessage("activate");
                }
            }
        },
        remove() { }
    },
    {
        name: "tamagotchi",
        description: `you adopt a digital <strong>pet</strong>!!!1!!<br>after each <strong>n-gon</strong> level your pet brings you <strong>something</strong><br>if your <strong>pet</strong> <strong style="color:red;">dies</strong> you <strong style="color:red;">die</strong> in <strong>n-gon</strong>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        isInstant: true,
        isJunk: true,
        allowed() { return true },
        requires: "",
        effect() {
            tech.isDigitalPet = true
            window.open('../tamagotchi-dog/index.html', '_blank')

            // for communicating to other tabs, like planetesimals
            // Connection to a broadcast channel
            const bc = new BroadcastChannel('tamagotchi');
            bc.activated = false

            bc.onmessage = function (ev) {
                // if (ev.data === 'tech') {
                //     powerUps.spawn(m.pos.x, m.pos.y, "tech");
                // }
                if (ev.data === 'death') {
                    simulation.inGameConsole(`your digital pet died!`, 360)
                    m.death()
                    bc.activated = false
                    bc.close(); //end session
                }
                if (ev.data === 'ready' && !bc.activated) {
                    bc.activated = true //prevents n-gon from activating multiple copies of planetesimals
                    bc.postMessage("activate");
                }
                if (ev.data.hunger) {
                    // console.log(ev.data, 'hi')
                    for (let i = 0, len = simulation.ephemera.length; i < len; i++) {
                        if (simulation.ephemera[i].name === 'tamagotchi') {
                            simulation.ephemera[i].hunger = ev.data.hunger
                            simulation.ephemera[i].energy = ev.data.energy
                            simulation.ephemera[i].cleanliness = ev.data.cleanliness
                            break;
                        }
                    }
                }
            }

            simulation.ephemera.push({
                name: "tamagotchi",
                hunger: 340,
                energy: 340,
                cleanliness: 340,
                report() {
                    const message = {
                        hunger: Math.max(1, this.hunger),
                        energy: Math.max(1, this.energy),
                        cleanliness: Math.max(1, this.cleanliness),
                    };
                    bc.postMessage(message);
                },
                do() {
                    if (this.hunger <= 0 && this.energy <= 0) {
                        simulation.inGameConsole(`your digital pet died!`, 360)
                        m.death()
                        this.report()
                        bc.activated = false
                        bc.close(); //end session
                        simulation.removeEphemera("tamagotchi", true)
                    }
                    this.hunger -= 0.06
                    this.energy -= 0.06
                    this.cleanliness -= 0.06
                    if (!(simulation.cycle % 30)) {
                        this.report()
                    }
                },
            })

            // window.addEventListener('blur', () => {
            //     for (let i = 0, len = simulation.ephemera.length; i < len; i++) {
            //         if (simulation.ephemera[i].name === 'tamagotchi') {
            //             const message = {
            //                 hunger: simulation.ephemera[i].hunger,
            //                 energy: simulation.ephemera[i].energy,
            //                 cleanliness: simulation.ephemera[i].cleanliness,
            //             };
            //             bc.postMessage(message);
            //             break;
            //         }
            //     }
            // });

        },
        remove() {
            tech.isDigitalPet = false
        }
    },
    {
        name: "tinker",
        description: `<strong>permanently</strong> unlock <strong class='color-junk' data-help='junk'>JUNK</strong>${powerUps.orb.tech()} in experiment mode<br><em>this effect is stored for future visits</em>`,
        maxCount: 1,
        count: 0,
        frequency: 0,
        frequencyDefault: 0,
        isJunk: true,
        isInstant: true,
        allowed() {
            return !localSettings.isJunkExperiment
        },
        requires: "",
        effect() {
            localSettings.isJunkExperiment = true
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        },
        remove() { }
    },
    {
        name: "NFT",
        descriptionFunction() {
            return `buy your current game seed: <strong style = 'font-size:120%;'>${seedRng.escape(Math.initialSeed)}</strong><br><em>no one is allowed to use your seeds<br>if they use them they are gonna get in trouble</em><br>your seeds:<br><span style = 'font-size:50%;'>${localSettings.personalSeeds.map(seedRng.escape).join(", ")}</span>`
        },
        maxCount: 1,
        count: 0,
        frequency: 0,
        isJunk: true,
        isInstant: true,
        allowed: () => true,
        requires: "",
        effect() {
            localSettings.personalSeeds.push(Math.initialSeed)
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        },
        remove() { }
    },
    // {
    //     name: "rule 90",
    //     maxCount: 1,
    //     count: 0,
    //     frequency: 0,
    //     isJunk: true,
    //     allowed() {
    //         return true
    //     },
    //     requires: "",
    //     effect() {},
    //     remove() {},
    //     state: [
    //         [false, false, false, false, false, false, false, false, false, false, false, false, false, false, true, true, false, false, false, false, false, false, false, false, false, false, false, false, false]
    //     ],
    //     rule(state, a, b, c) {
    //         if (state[a] && state[b] && state[c]) return false; // TTT => F
    //         if (state[a] && state[b] && !state[c]) return true; // TTF => T
    //         if (state[a] && !state[b] && state[c]) return false; //TFT => F
    //         if (state[a] && !state[b] && !state[c]) return true; //TFF => T
    //         if (!state[a] && state[b] && state[c]) return true; //FTT => T
    //         if (!state[a] && state[b] && !state[c]) return false; //FTF => F
    //         if (!state[a] && !state[b] && state[c]) return true; //FFT => T
    //         if (!state[a] && !state[b] && !state[c]) return false; //FFF => F
    //     },
    //     id: 0,
    //     descriptionFunction() {
    //         const loop = () => {
    //             if ((simulation.paused || simulation.isChoosing) && m.alive && !build.isExperimentSelection) { //&& (!simulation.isChoosing || this.count === 0)
    //                 let b = []; //produce next row
    //                 b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 1, 0, 1)); //left edge wrap around
    //                 for (let i = 1; i < this.state[this.state.length - 1].length - 1; i++) { //apply rule to the rest of the array
    //                     b.push(this.rule(this.state[this.state.length - 1], i - 1, i, i + 1));
    //                 }
    //                 b.push(this.rule(this.state[this.state.length - 1], this.state[this.state.length - 1].length - 2, this.state[this.state.length - 1].length - 1, 0)); //right edge wrap around
    //                 this.state.push(b)
    //                 if (document.getElementById(`cellular-rule-id${this.id}`)) document.getElementById(`cellular-rule-id${this.id}`).innerHTML = this.outputText() //convert to squares and send HTML
    //                 if (this.count && this.state.length < 120 && !(this.state.length % 10)) powerUps.spawn(m.pos.x - 50 + 100 * (Math.random() - 0.5), m.pos.y + 100 * (Math.random() - 0.5), "research");
    //                 setTimeout(() => { loop() }, 400);
    //             }
    //         }
    //         setTimeout(() => { loop() }, 400);
    //         // if (this.id === 0) {
    //         //     for (let i = 0; i < 29; i++) this.state[0][i] = Math.random() < 0.5 //randomize seed
    //         // }
    //         this.id++
    //         return `<span id = "cellular-rule-id${this.id}" style = "letter-spacing: 0px;font-size: 50%;line-height: normal;">${this.outputText()}</span>`
    //     },
    //     outputText() {
    //         let text = ""
    //         for (let j = 0; j < this.state.length; j++) {
    //             text += "<p style = 'margin-bottom: -11px;'>"
    //             for (let i = 0; i < this.state[j].length; i++) {
    //                 if (this.state[j][i]) {
    //                     text += "⬛" //"█" //"■"
    //                 } else {
    //                     text += "⬜" //"&nbsp;&nbsp;&nbsp;&nbsp;" //"□"
    //                 }
    //             }
    //             text += "</p>"
    //         }
    //         return text
    //     },
    // },

    //**************************************************
    //************************************************** undefined / lore
    //************************************************** tech
    //**************************************************
    {
        name: `undefined`,
        description: `<strong class="lore-text">this</strong><br> &nbsp;`,
        maxCount: 1,
        count: 0,
        frequency: 2,
        frequencyDefault: 2,
        isLore: true,
        // isExperimentHide: true,
        allowed() { return !build.isExperimentSelection },
        requires: "NOT EXPERIMENT MODE",
        effect() {
            if (localSettings.loreCount > lore.conversation.length - 1) { //reward for people done with lore chapters (or on the final chapter)
                for (let i = mob.length - 1; i > -1; i--) { //replace mobs with starters
                    if (!mob[i].isBoss && mob[i].isDropPowerUp && mob[i].alive) {
                        spawn.starter(mob[i].position.x, mob[i].position.y)
                        mob[i].leaveBody = false
                        mob[i].isDropPowerUp = false
                        mob[i].death()

                        //spawn a random power up
                        // if (Math.random() < 1 / 5) {
                        //     powerUps.spawn(mob[i].position.x, mob[i].position.y, "research")
                        // } else
                        if (Math.random() < 1 / 4) {
                            powerUps.spawn(mob[i].position.x, mob[i].position.y, "ammo")
                        } else if (Math.random() < 1 / 3) {
                            powerUps.spawn(mob[i].position.x, mob[i].position.y, "heal")
                        } else if (Math.random() < 1 / 2) {
                            powerUps.spawn(mob[i].position.x, mob[i].position.y, "boost")
                        } else {
                            powerUps.spawn(mob[i].position.x, mob[i].position.y, "coupling")
                        }
                    }
                }
            }

            setTimeout(() => { //a short delay, I can't remember why
                lore.techCount++
                if (lore.techCount === lore.techGoal) {
                    // tech.removeLoreTechFromPool();
                    this.frequency = 0;
                    this.description = `<strong class="lore-text">null</strong> is open at level.maps.final() <br> &nbsp;`
                } else {
                    this.frequency += lore.techGoal * 2
                    this.description = `<em>uncaught error:</em><br><strong>${Math.max(0, lore.techGoal - lore.techCount)}</strong> more required for access to <strong class="lore-text">null</strong>`
                }
            }, 1);
        },
        remove() {
            lore.techCount = 0;
            this.maxCount = lore.techGoal;
            this.description = `<strong class="lore-text">this</strong> <br> &nbsp;`
        }
    }
    ],
    //variables use for gun tech upgrades
    // fireRate: 1, //initializes to 1
    // bulletSize: null,
    // energySiphon: null,
    // healSpawn: null,
    // crouchAmmoCount: null,
    // bulletsLastLonger: null,
    // isImmortal: null,
    // sporesOnDeath: null,
    // isImmuneExplosion: null,
    // isExplodeMob: null,
    // isDroneOnDamage: null,
    // acidDmgCount: null,
    // isAnnihilation: null,
    // largerHeals: null,
    // isCrit: null,
    // lowHealthDmgCount: null,
    // isLowHealthDefense: null,
    // isLowHealthFireRate: null,
    // farAwayDmgCount: null,
    // isFirstDer: null,
    // isPairProduction: null,
    // extraChoices: null,
    // laserBotCount: null,
    // dynamoBotCount: null,
    // nailBotCount: null,
    // foamBotCount: null,
    // soundBotCount: null,
    // boomBotCount: null,
    // plasmaBotCount: null,
    // missileBotCount: null,
    // orbitBotCount: null,
    // deflectDmg: null,
    // isBlockRadiation: null,
    // isPiezo: null,
    // isFastDrones: null,
    // isOneSuperBall: null,
    // laserReflections: null,
    // laserDamage: null,
    // isAmmoFromHealth: null,
    // mobSpawnWithHealth: null,
    // isEnergyRecovery: null,
    // isHealthRecovery: null,
    // energyLossCount: null,
    // levelRestarts: null,
    // isDeathAvoid: null,
    // isDeathAvoidedThisLevel: null,
    // plasmaRangeScale: null,
    // isFreezeMobs: null,
    // isIceCrystals: null,
    // blockDamage: null,
    // isBlockStun: null,
    // stunField: null,
    // isHarmDamage: null,
    // isVacuumBomb: null,
    // isFrequentist: null,
    // fragments: null,
    // energyDamage: null,
    // botSpawner: null,
    // isBotSpawnerReset: null,
    // isSporeFollow: null,
    // isChemotaxis: null,
    // isIrradiated: null,
    // isEnergyHealth: null,
    // isStun: null,
    // restDamage: null,
    // isRPG: null,
    // missileCount: null,
    // isDeterminism: null,
    // isSuperDeterminism: null,
    // isHarmReduce: null,
    // nailsDeathMob: null,
    // isSlowFPS: null,
    // isNeutronStun: null,
    // isAnsatz: null,
    // damageFromBulletCount: null,
    // laserDrain: null,
    // isNailShot: null,
    // slowFire: null,
    // fastTime: null,
    // fastTimeFire: null,
    // fastTimeJump: null,
    // isFastRadiation: null,
    // isAmmoForGun: null,
    // isRapidPulse: null,
    // isSporeFreeze: null,
    // isShotgunRecoil: null,
    // isHealLowHealth: null,
    // isAoESlow: null,
    // isHarmArmor: null,
    // isTurret: null,
    // isRerollDamage: null,
    // isHarmFreeze: null,
    // isBotArmor: null,
    // isRerollHaste: null,
    // researchHaste: null,
    // isMineDrop: null,
    // isRerollBots: null,
    // isNailBotUpgrade: null,
    // isFoamBotUpgrade: null,
    // isSoundBotUpgrade: null,
    // isLaserBotUpgrade: null,
    // isBoomBotUpgrade: null,
    // isOrbitBotUpgrade: null,
    // isDroneGrab: null,
    // isOneGun: null,
    // isDamageForGuns: null,
    // isGunCycle: null,
    // isFastFoam: null,
    // isSporeGrowth: null,
    // isStimulatedEmission: null,
    // // nailGun: null,
    // isNailInstantFireRate: null,
    // isCapacitor: null,
    // isEnergyNoAmmo: null,
    // // isFreezeHarmImmune: null,
    // isSmallExplosion: null,
    // isExplosionHarm: null,
    // extraMaxHealth: null,
    // // bonusHealth: null,
    // isIntangible: null,
    // isCloakStun: null,
    // bonusEnergy: null,
    // // healGiveMaxEnergy: null,
    // healMaxEnergyBonus: 0, //not null
    // slowFireDamage: null,
    // isNoFireDefense: null,
    // isNoFireDamage: null,
    // duplicateChance: null,
    // beamSplitter: null,
    // iceEnergy: null,
    // isPerfectBrake: null,
    // explosiveRadius: null,
    // // isWormholeEnergy: null,
    // isWormholeDamage: null,
    // isNailCrit: null,
    // isFlechetteExplode: null,
    // isWormholeWorms: null,
    // isWormHoleBullets: null,
    // isWideLaser: null,
    // wideLaser: null,
    // isPulseLaser: null,
    // isRadioactive: null,
    // radioactiveDamage: null,
    // isRailEnergy: null,
    // isMineSentry: null,
    // isIncendiary: null,
    // overfillDrain: null,
    // isNeutronSlow: null,
    // // isRailAreaDamage: null,
    // historyLaser: null,
    // isSpeedHarm: null,
    // isSpeedDamage: null,
    // speedAdded: null,
    // isTimeSkip: null,
    // isCancelDuplication: null,
    // duplication: null,
    // isCancelRerolls: null,
    // isCancelTech: null,
    // cancelTechCount: null,
    // isBotDamage: null,
    // isBanish: null,
    // isRetain: null,
    // isMaxEnergyTech: null,
    // lowEnergyDamageCount: null,
    // rewindBotCount: null,
    // isRewindGrenade: null,
    // isEndLevelPowerUp: null,
    // isMissileBig: null,
    // isMissileBiggest: null,
    // isMissileFast: null,
    // isMissile2ndExplode: null,
    // isLaserMine: null,
    // isFoamMine: null,
    // isAmmoFoamSize: null,
    // isLaminarFoam: null,
    // isIceIX: null,
    // isIceVII: null,
    // isDupDamage: null,
    // isDupEnergy: null,
    // isFireRateForGuns: null,
    // cyclicImmunity: null,
    // isTechDamage: null,
    // isRestHarm: null,
    // isFireMoveLock: null,
    // isRivets: null,
    // isNeedles: null,
    // isExplodeRadio: null,
    // isPauseEjectTech: null,
    // pauseEjectTech: null,
    // isShieldPierce: null,
    // isDuplicateMobs: null,
    // isDynamoBotUpgrade: null,
    // isBlockPowerUps: null,
    // isHarmReduceNoKill: null,
    // isSwitchReality: null,
    // isResearchReality: null,
    // isAnthropicDamage: null,
    // isMetaAnalysis: null,
    // isFoamAttract: null,
    // droneCycleReduction: null,
    // droneEnergyReduction: null,
    // isHalfHeals: null,
    // isAlwaysFire: null,
    // isDroneRespawn: null,
    // deathSpawns: null,
    // isMobBlockFling: null,
    // isPhaseVelocity: null,
    // waveBeamSpeed: null,
    // wavePacketAmplitude: null,
    // isCollisionRealitySwitch: null,
    // iceIXOnDeath: null,
    // wimpCount: null,
    // isAddBlockMass: null,
    // isDarkMatter: null,
    // isHarmDarkMatter: null,
    // isMoveDarkMatter: null,
    // isNotDarkMatter: null,
    // isSneakAttack: null,
    // isFallingDamage: null,
    // harmonics: null,
    // isStandingWaveExpand: null,
    // isTokamak: null,
    // isTokamakHeal: null,
    // tokamakHealCount: null,
    // isTokamakFly: null,
    // deflectEnergy: null,
    // isSuperBallDelay: null,
    // isBlockExplode: null,
    // isOverHeal: null,
    // isDroneRadioactive: null,
    // droneRadioDamage: null,
    // isDroneTeleport: null,
    // isDroneFastLook: null,
    // isBulletTeleport: null,
    // isJunkResearch: null,
    // laserColor: null,
    // laserColorAlpha: null,
    // isLongitudinal: null,
    // is360Longitudinal: null,
    // isShotgunReversed: null,
    // fieldDuplicate: null,
    // isCloakingDamage: null,
    // harmonicEnergy: null,
    // isFieldHarmReduction: null,
    // isAnthropicTech: null,
    // isSporeWorm: null,
    // isSporeFlea: null,
    // isFoamShot: null,
    // isIceShot: null,
    // isBlockRestitution: null,
    // isZeno: null,
    // isFieldFree: null,
    // isExtraGunField: null,
    // isBigField: null,
    // isSmartRadius: null,
    // isUHMWPE: null,
    // isLargeHarpoon: null,
    // extraHarpoons: null,
    // ammoCap: null,
    // isHarpoonPowerUp: null,
    // harpoonDensity: null,
    // isAddRemoveMaxHealth: null,
    // cloakDuplication: null,
    // extruderRange: null,
    // foreverDroneCount: null,
    // isNailRecoil: null,
    // baseJumpForce: null,
    // baseFx: null,
    // isNeutronium: null,
    // isFreeWormHole: null,
    // isCrouchRegen: null,
    // isAxion: null,
    // isDarkEnergy: null,
    // isDarkStar: null,
    // isGhostParticle: null,
    // isBaryon: null,
    // isGalacticHalo: null,
    // isWormholeMapIgnore: null,
    // isLessDamageReduction: null,
    // isNeedleTunnel: null,
    // isBrainstorm: null,
    // isBrainstormActive: null,
    // brainStormDelay: null,
    // wormSize: null,
    // extraSuperBalls: null,
    // isTimeCrystals: null,
    // isGroundState: null,
    // isRailGun: null,
    // isDronesTravel: null,
    // isTechDebt: null,
    // isPlasmaBall: null,
    // isPlasmaRing: null,
    // isPlasmaFreeze: null,
    // isElectricPotential: null,
    // isSoliton: null,
    // isElectronvolt: null,
    // plasmaDischarge: null,
    // missileFireCD: null,
    // isBotField: null,
    // isFoamBall: null,
    // isFoamPressure: null,
    // foamDamage: null,
    // isClusterExplode: null,
    // isCircleExplode: null,
    // isPetalsExplode: null,
    // isVerlet: null,
    // isIceMaxHealthLoss: null,
    // isIceKill: null,
    // isCritKill: null,
    // isQuantumEraser: null,
    // isPhononBlock: null,
    // isPhononWave: null,
    // isLaserLens: null,
    // laserCrit: null,
    // isSporeColony: null,
    // isExtraBotOption: null,
    // isLastHitDamage: null,
    // isCloakHealLastHit: null,
    // isRicochet: null,
    // isCancelCouple: null,
    // isCouplingPowerUps: null,
    // isBoostPowerUps: null,
    // isBoostReplaceAmmo: null,
    // isInfiniteWaveAmmo: null,
    // isJunkDNA: null,
    // buffedGun: 0,
    // isGunChoice: null,
    // railChargeRate: null,
    // isSlime: null,
    // isZombieMobs: null,
    // isSuperMine: null,
    // sentryAmmo: null,
    // isCollidePowerUps: null,
    // isDilate: null,
    // isDiaphragm: null,
    // offGroundDamageCount: null,
    // isSuperBounce: null,
    // isDivisor: null,
    // isFoamCavitation: null,
    // isHealAttract: null,
    // isLaserField: null,
    // isHealBrake: null,
    // isMassProduction: null,
    // isPrinter: null,
    // isHookDefense: null,
    // isGroundWire: null,
    // groundWireCycle: null, //last cycle ground wire zapped a mob
    // hookNails: null,
    // isHarpoonDefense: null,
    // isReel: null,
    // harpoonPowerUpCycle: null,
    // isHarpoonFullHealth: null,
    // isMobFullHealthCloak: null,
    // isMobLowHealth: null,
    // isDamageCooldown: null,
    // damageCooldownTime: null,
    // isPowerUpDamage: null,
    // isExitPrompt: null,
    // isResearchDamage: null,
    // isResearchHeal: null,
    // interestRate: null,
    // isImmunityDamage: null,
    // isMobDeathImmunity: null,
    // isMaxHealthDefense: null,
    // isNoDefenseSettingDamage: null,
    // maxHealthDamageCount: null,
    // isEjectOld: null,
    // isWiki: null,
    // isStaticBlock: null,
    // isDamageFieldTech: null,
    // isRemineralize: null,
    // mineralDamageReduction: null,
    // isDemineralize: null,
    // mineralDamage: null,
    // negativeMassCost: null,
    // isBeamCollimator: null,
    // isInPilot: null,
    // isNoPilotCost: null,
    // isPlasmaBoost: null,
    // isControlPlasma: null,
    // isEnergyDefense: null,
    // isNewWormHoleDamage: null,
    // isNoDeath: null,
    // isBossHeal: null,
    // isDeathTech: null,
    // isDeathTechTriggered: null,
    // isRebar: null,
    // isMaul: null,
    // isTargeting: null,
    // isBreakHarpoon: null,
    // isBreakHarpoonGain: null,
    // isExponential: null,
    // isCoyote: null,
    // isNitinol: null,
    // isEndothermic: null,
    // isPrecision: null,
    // isExtraGunTech: null,
    // isExplodeContact: null,
    // isMissileSide: null,
    // isLaserShot: null,
    // isDigitalPet: null,
    // isChatter: null,
    // isLaserGrabPowerUp: null,
    // isBijection: null,
    // wire: null,
    // isChitin: null,
    // isCutTimeStop: null,
    // isLaserWire: null,
    // isMycelium: null,
    // isEigenstate: null,
    eigenMemory: null, //your other eigenstate after losing the tech, resetAllTech clears it
    // isTransposition: null,
    // isNormalMode: null,
    // isSlimeAmmo: null,
    // isThrowBlocks: null,
    // isCasimir: null,
    // isCasimirHealth: null,
    // isCasimirRandom: null,
    // mergedList: null,
}
tech.defaultOrder = tech.tech.slice(); //unshuffled canonical order; resetAllTech restores this, and seeded drafts iterate it so pause sorting or giveTech unshifting never alters draft choices
