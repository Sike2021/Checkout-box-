package com.example.data

import kotlin.random.Random

data class CommentaryContext(
    val batsman: String? = null,
    val bowler: String? = null,
    val team: String? = null,
    val runs: Int? = null,
    val balls: Int? = null,
    val rate: String? = null,
    val remainingRuns: Int? = null,
    val remainingBalls: Int? = null,
    val partnershipRuns: Int? = null,
    val partnershipBalls: Int? = null,
    val wicketsDown: Int? = null,
    val oversLeft: String? = null,
    val isMilestoneFifty: Boolean = false,
    val isMilestoneHundred: Boolean = false,
    val overNumber: String? = null,
    val dismissalType: String? = null,
    val fielder: String? = null,
    val keeper: String? = null,
    val shotType: String? = null,
    val shotZone: String? = null,
    val winner: String? = null,
    val loser: String? = null,
    val decision: String? = null,
    val battingSkill: Int? = null,
    val bowlingSkill: Int? = null,
    val battingTeam: String? = null,
    val bowlingTeam: String? = null,
    val score: Int? = null,
    val wickets: Int? = null,
    val target: Int? = null,
    val overs: String? = null,
    val resultText: String? = null,
    val potmName: String? = null,
    val topBatterName: String? = null,
    val topBatterRuns: Int? = null,
    val topBatterBalls: Int? = null,
    val topBowlerName: String? = null,
    val topBowlerWickets: Int? = null,
    val topBowlerRuns: Int? = null,
    val suggestedBatter: String? = null,
    val otherBatter: String? = null
)

object CommentaryBank {
    val TOSS = listOf(
        "Toss won by {winner} against {loser} and elected to {decision} first!",
        "The coin spins in favor of {winner} against {loser}! Captain steps up and elects to {decision} first.",
        "Coin toss goes to {winner} vs {loser}. {winner} choose to {decision} first on this track!",
        "{winner} win the toss against {loser} and have no hesitation in deciding to {decision} first."
    )

    val OPENER_BATSMAN = listOf(
        "{batsman} (Batting Skill: {battingSkill}) takes guard to open the innings! Has scored {runs} runs this season.",
        "All eyes on opener {batsman}! Carrying a skill rating of {battingSkill}, looking to set the pace early.",
        "{batsman} steps out to open the batting for {team}. A crucial player with a rating of {battingSkill}!"
    )

    val OPENER_BOWLER = listOf(
        "Opening the attack for {team} is {bowler} (Bowling Skill: {bowlingSkill})! Looking for early movement.",
        "{bowler} takes the new ball! With a bowling rating of {bowlingSkill}, the opposition openers will need to be alert.",
        "First over of the match will be bowled by {bowler}. A formidable bowler with {bowlingSkill} skill rating!"
    )

    val MID_HIGH_TARGET = listOf(
        "INNINGS BREAK! {battingTeam} post a massive {score}/{wickets}. Target for {bowlingTeam} is {target} runs in {overs} overs ({rate} RRR). This is a steep mountain to climb!",
        "DAUNTING TARGET! {battingTeam} set {target} runs. {bowlingTeam} will need explosive firepower from ball one to chase this down!",
        "HIGH-PRESSURE CHASE! {battingTeam} finish on {score}/{wickets}. {bowlingTeam} require {target} at an asking rate of {rate} runs per over."
    )

    val MID_MODERATE_TARGET = listOf(
        "INNINGS BREAK! {battingTeam} finish on {score}/{wickets}. Target for {bowlingTeam} is {target} ({rate} RRR). A finely balanced contest ahead!",
        "COMPETITIVE TOTAL! {battingTeam} set {target} runs. Both teams will feel they are right in this game!",
        "INTERMISSION! {bowlingTeam} need {target} runs from {overs} overs. Solid discipline required from both sides."
    )

    val MID_LOW_TARGET = listOf(
        "INNINGS BREAK! Superb bowling by {bowlingTeam} restricts {battingTeam} to {score}/{wickets}. Target is {target} runs ({rate} RRR).",
        "LOW-SCORE DEFENSE NEEDED! {battingTeam} posted {score}. {bowlingTeam} require {target} for victory - looks like a manageable chase!",
        "CONTROLLED BOWLING! {bowlingTeam} hold {battingTeam} to {score}. Target: {target}. {bowlingTeam} hold the upper hand!"
    )

    val END_SUMMARY = listOf(
        "MATCH COMPLETED! {resultText}. Player of the Match: {potmName} for a match-winning display!",
        "WHAT A FINISH! {resultText}. {potmName} earns the Player of the Match award for an outstanding all-round effort!",
        "FULL TIME! {resultText}. A stellar performance from {potmName} earns him the Player of the Match honors!"
    )

    val END_SCORECARD = listOf(
        "SCORECARD HIGHLIGHTS: {topBatterName} anchored the batting with {topBatterRuns} runs off {topBatterBalls} balls, while {topBowlerName} led the bowling attack with {topBowlerWickets} wickets for {topBowlerRuns} runs!",
        "KEY PERFORMERS: Top batsman {topBatterName} ({topBatterRuns} off {topBatterBalls}) and top bowler {topBowlerName} ({topBowlerWickets}/{topBowlerRuns}) delivered the big moments in this match!"
    )

    val TACTICAL_ACCELERATE = listOf(
        "TACTICAL INSIGHT: Required run rate has climbed to {rate}! The dugout should consider sending {suggestedBatter} next instead of {otherBatter} to get quick boundaries!",
        "STRATEGY NOTE: {team} need to put a big total here! Promoting {suggestedBatter} over {otherBatter} could inject massive firepower into the middle overs.",
        "DUGOUT ANALYSIS: With the run rate climbing, sending {suggestedBatter} ahead of {otherBatter} could be the game-changer {team} desperately needs!"
    )

    val TACTICAL_STABILIZE = listOf(
        "TACTICAL INSIGHT: With {wickets_down} wickets down and required rate at {rate}, sending a steady anchor like {suggestedBatter} next instead of {otherBatter} will stabilize the chase!",
        "STRATEGY NOTE: The collapse is threatening {team}. Promoting {suggestedBatter} over {otherBatter} provides much-needed composure in the middle."
    )

    val MILESTONE_FIFTY = listOf(
        "{batsman} brings up his fifty! A well-crafted innings so far.",
        "FIFTY for {batsman}! He raises the bat to a good round of applause.",
        "{batsman} into the fifties now - {balls} balls, patient and controlled.",
        "That's a half-century for {batsman}, exactly what his team needed.",
        "{batsman} reaches fifty with a nudge into the gap - calm celebration, more work to do.",
        "Fifty up for {batsman}! The innings is really taking shape.",
        "A gritty half-century from {batsman}, fighting through some testing bowling.",
        "{batsman} gets to fifty in style, timing it beautifully through the covers.",
        "Half-century for {batsman} - he's starting to look every inch the player he can be.",
        "{batsman} raises his bat for fifty, and you sense there's more to come.",
        "That's fifty for {batsman} off just {balls} deliveries - real intent on show.",
        "Milestone reached - {batsman} moves to fifty, quietly getting the job done.",
        "{batsman}'s fifty comes up almost unnoticed, such has been the control.",
        "Fifty for {batsman}, and the celebration says he knows how much this innings matters."
    )

    val MILESTONE_HUNDRED = listOf(
        "A magnificent HUNDRED for {batsman}! He punches the air in delight.",
        "{batsman} reaches three figures! What an innings this has been.",
        "Century for {batsman} - the bat is raised high, helmet off, pure joy.",
        "That's a hundred for {batsman}! Off {balls} balls, an innings to remember.",
        "{batsman} into triple figures, and the dugout is on its feet.",
        "HUNDRED! {batsman} has done it again, a captain's innings when it mattered most.",
        "{batsman} completes a superb century, controlled from ball one.",
        "A special hundred for {batsman} - this one will be talked about for a while.",
        "Three figures for {batsman}! He kisses the badge and points to the sky.",
        "{batsman} gets his hundred with a thumping boundary - fitting finish to the milestone.",
        "That's a ton for {batsman}, and he looks nowhere near done yet.",
        "Century of the highest quality from {batsman} - class through and through.",
        "{batsman} raises the bat for a hundred - relief and pride all at once.",
        "A hundred against the odds for {batsman}, battling tough conditions all innings."
    )

    val MILESTONE_FIFER = listOf(
        "{bowler} completes his FIFER! Five wickets in the bag, a superb spell.",
        "That's five for {bowler}! An outstanding piece of bowling.",
        "{bowler} picks up his fifth wicket - a fifer to remember.",
        "Five-wicket haul for {bowler}! He's ripped through this batting order.",
        "{bowler} claims his fifth of the innings - the crowd rises for him.",
        "A fifer for {bowler}, and deservedly so after that display of skill.",
        "Five down to {bowler}! This has been a masterclass in bowling.",
        "{bowler} completes his five-for with a peach of a delivery.",
        "That's five wickets for {bowler} - simply too good today.",
        "{bowler} takes his fifth scalp - a career-defining spell perhaps.",
        "Five wickets in the bag for {bowler}, and he's not done celebrating yet."
    )

    val CONSECUTIVE_FIFTIES = listOf(
        "Another fifty for {batsman} - that's back-to-back half-centuries now!",
        "{batsman} continues his rich vein of form with a second straight fifty.",
        "That's consecutive fifties for {batsman} - he simply can't stop scoring.",
        "{batsman} makes it two fifties in a row - the runs keep flowing.",
        "Fifty again for {batsman}! He's in the form of his life right now.",
        "{batsman} extends his streak - another fifty to add to the collection.",
        "Back to back fifties for {batsman}, proof that his technique is rock solid.",
        "{batsman} just keeps delivering - yet another half-century in this run of form."
    )

    val BOWLING_FIRST_WICKET = listOf(
        "And there's the breakthrough! {bowler} strikes with the first wicket of the match.",
        "First blood to {bowler}! The opening stand is finally broken.",
        "{bowler} draws first blood - exactly the start the bowling side wanted.",
        "The first wicket falls, and it's {bowler} who gets things moving.",
        "{bowler} needed that - the first wicket of the innings, and a huge one.",
        "That's the opening breakthrough for {bowler}! Just what the captain asked for.",
        "First wicket down, courtesy of {bowler} - the pressure is building already.",
        "{bowler} strikes early, and the game has suddenly shifted."
    )

    val BOWLING_GOOD_SPELL = listOf(
        "{bowler} is bowling beautifully here - tight lines, no room for the batters.",
        "What a spell this is from {bowler} - relentless and disciplined.",
        "{bowler} has found his rhythm, and the batters are struggling to cope.",
        "This is top-class bowling from {bowler} - every ball with a purpose.",
        "{bowler} is in complete control of this spell - hardly a bad ball in sight.",
        "The pressure {bowler} is building right now is immense.",
        "{bowler} is making the batters play every single delivery - superb stuff.",
        "Not many boundaries against {bowler} today - a real squeeze on the scoring.",
        "{bowler} looks in the mood - every ball is asking a question.",
        "That's a maiden over from {bowler}! Excellent bowling under pressure."
    )

    val BOWLING_BAD_SPELL = listOf(
        "{bowler} is really struggling to find his line today - too many loose deliveries.",
        "That's a tough over for {bowler} - the batters are punishing anything short.",
        "{bowler} will want to forget this spell - runs leaking everywhere.",
        "The captain may need to have a word with {bowler} - the radar is off today.",
        "{bowler} just cannot find his rhythm, and it's costing runs in a hurry.",
        "Not the day {bowler} was hoping for - the batters have his measure right now.",
        "{bowler} is being taken apart here - a spell to forget quickly.",
        "Some poor areas from {bowler} - the batting side will be thrilled.",
        "{bowler} looks a little rattled after that over - the momentum has shifted.",
        "This has been an expensive spell for {bowler}, and the captain knows it."
    )

    val BOUNDARIES_CONSECUTIVE = listOf(
        "Back-to-back boundaries for {batsman}! He's taking this bowler apart.",
        "Another boundary! That's two in a row for {batsman} now.",
        "{batsman} is finding the fence at will - consecutive boundaries here.",
        "Boundary after boundary from {batsman} - the bowler has no answers.",
        "{batsman} is in full flow - another one races to the fence!",
        "That's three boundaries in this over already, and {batsman} looks unstoppable.",
        "The bowler will be relieved this over is nearly done - {batsman} has taken it apart.",
        "{batsman} just keeps finding the gaps - boundary after boundary.",
        "This is carnage from {batsman} - the boundary count is climbing fast."
    )

    val SINGLE_FOUR = listOf(
        "FOUR! Beautifully timed by {batsman}, races away to the fence.",
        "{batsman} finds the gap perfectly - that's four more runs.",
        "Cracking shot from {batsman} - four all the way.",
        "{batsman} threads the needle through the field - boundary."
    )

    val SINGLE_SIX = listOf(
        "SIX! {batsman} sends that one clean out of the ground.",
        "That's massive from {batsman} - over the ropes with ease.",
        "{batsman} picks the length early and launches it for six.",
        "Huge hit from {batsman} - the crowd loves that one."
    )

    val BALL_TEMPLATES: Map<String, List<String>> = mapOf(
        "0" to listOf(
            "{bowler} to {batsman}, no run, defended solidly back down the pitch.",
            "{bowler} to {batsman}, no run, pushed straight to {fielder} inside the circle.",
            "{bowler} to {batsman}, beaten! Lovely shape and bounce outside off stump through to the keeper.",
            "{bowler} to {batsman}, leaves it alone comfortably outside off.",
            "{bowler} to {batsman}, solid front-foot defense, respects the testing line.",
            "{bowler} to {batsman}, dot ball, turned to midwicket but straight to {fielder}."
        ),
        "1" to listOf(
            "{bowler} to {batsman}, 1 run, pushed into the gap at mid-on for a sharp single.",
            "{bowler} to {batsman}, 1 run, worked away off the pads to square leg.",
            "{bowler} to {batsman}, 1 run, guided down towards third man.",
            "{bowler} to {batsman}, 1 run, tapped softly in front of point and they scramble through.",
            "{bowler} to {batsman}, 1 run, driven down to long-off to rotate the strike."
        ),
        "2" to listOf(
            "{bowler} to {batsman}, 2 runs, driven cleanly through the covers, excellent running for a brace.",
            "{bowler} to {batsman}, 2 runs, flicked off the hips past midwicket, they sprint back for two.",
            "{bowler} to {batsman}, 2 runs, punched off the back foot into the deep, comfortable double.",
            "{bowler} to {batsman}, 2 runs, clipped through square leg, good call and commitment."
        ),
        "3" to listOf(
            "{bowler} to {batsman}, 3 runs, great placement through extra cover! Superb running between the wickets.",
            "{bowler} to {batsman}, 3 runs, stopped just inside the boundary cushion by {fielder}, three runs saved.",
            "{bowler} to {batsman}, 3 runs, timed sweetly past mid-off, outfield slows it down."
        ),
        "4" to listOf(
            "{bowler} to {batsman}, FOUR! Glorious cover drive, races away to the boundary fence!",
            "{bowler} to {batsman}, FOUR! Smashed down the ground with tremendous power!",
            "{bowler} to {batsman}, FOUR! Pulled away behind square, one bounce and over the rope!",
            "{bowler} to {batsman}, FOUR! Thick edge but flies past the slips to third man for four!",
            "{bowler} to {batsman}, FOUR! Beautiful timing, bisects the gap between mid-off and extra cover!"
        ),
        "6" to listOf(
            "{bowler} to {batsman}, SIX! Smashed into the stands! What an enormous hit!",
            "{bowler} to {batsman}, SIX! Clean strike over long-on! That is into the second tier!",
            "{bowler} to {batsman}, SIX! Maximum! He picks the length early and deposits it into the crowd!",
            "{bowler} to {batsman}, SIX! Magnificent lofted drive over extra cover, pure elegance!",
            "{bowler} to {batsman}, SIX! Pulled with authority way back over deep midwicket!"
        ),
        "bowled" to listOf(
            "CLEAN BOWLED! {bowler} smashes the stumps with an unplayable delivery! {batsman} completely beaten!",
            "KNOCKED HIM OVER! Timber! {bowler} finds the gap between bat and pad to send off-stump cartwheeling!",
            "BOWLED 'EM! Absolute peach from {bowler}! Through the defenses and the bails go flying!"
        ),
        "lbw" to listOf(
            "LBW APPEAL & GIVEN! {bowler} traps {batsman} right in front of middle and off! Finger goes straight up!",
            "STRUCK ON THE PADS! Huge appeal from {bowler}, umpire raises the finger! Dead in front, {batsman} has to walk!",
            "PLUMB LBW! Rapid delivery skids through and hits the front pad in line with the stumps! OUT!"
        ),
        "caught_keeper" to listOf(
            "EDGED AND TAKEN! Faint tickle off the outside edge, and {keeper} makes no mistake behind the stumps!",
            "CAUGHT BEHIND! {bowler} finds the edge with late movement, cleanly pouched by {keeper}!",
            "NICKED TO THE KEEPER! {batsman} pushes at one outside off and gloves it straight to {keeper}!"
        ),
        "caught" to listOf(
            "IN THE AIR AND CAUGHT! {batsman} goes for the big hit but picks out {fielder} in the deep!",
            "CAUGHT! Lofted towards the boundary, well judged and safely held by {fielder}!",
            "OUT! Leading edge balloons up and {fielder} settles underneath to take a comfortable catch!"
        ),
        "stumped" to listOf(
            "STUMPED! {batsman} steps down the track, beaten by the turn, and {keeper} whips the bails off in a flash!",
            "OUT STUMPED! Dragged his back foot out of the crease, brilliant fast hands by {keeper}!"
        ),
        "run_out" to listOf(
            "RUN OUT! Direct hit by {fielder}! {batsman} was scrambling for the single and is caught short!",
            "MIX-UP AND RUN OUT! Catastrophe between the batters, and {fielder} breaks the stumps at the striker's end!"
        ),
        "Wd" to listOf(
            "{bowler} slips one down leg side, signaled wide by the umpire.",
            "{bowler} pitches too wide outside the tramline, wide ball called."
        ),
        "Nb" to listOf(
            "{bowler} oversteps the popping crease! No ball called, free hit coming up!"
        )
    )

    val REMAINING_TARGET = listOf(
        "{team} need {remaining_runs} runs from {remaining_balls} balls - a real contest brewing.",
        "It's {remaining_runs} needed off {remaining_balls} now - the game is finely poised.",
        "{team} require {remaining_runs} from the remaining {remaining_balls} deliveries.",
        "Down to {remaining_runs} needed from {remaining_balls} - every run matters now.",
        "The equation is simple for {team}: {remaining_runs} runs, {remaining_balls} balls left."
    )

    val RRR_HIGH = listOf(
        "The required run rate has climbed to {rate} - {team} need to find boundaries fast.",
        "That required rate of {rate} is looking steep now - pressure building on the batters.",
        "{team} need a rate of {rate} an over from here - this is getting hard.",
        "The scoreboard pressure is real - a required rate of {rate} is no small ask.",
        "At {rate} an over required, {team} simply cannot afford many more dot balls."
    )

    val RRR_LOW = listOf(
        "Required rate is down to a comfortable {rate} - {team} in control of the chase.",
        "Just {rate} an over needed now - the pressure has eased for {team}.",
        "{team} cruising along, with only {rate} required per over from here.",
        "A required rate of {rate} looks very manageable at this stage."
    )

    val WICKETS_DOWN = listOf(
        "This is looking incredibly difficult for {team} now - {wickets_down} wickets down and the required rate still climbing.",
        "With {wickets_down} wickets already gone, {team} are running out of batting to come.",
        "It's hard to see a way back for {team} - {wickets_down} down and the tail is exposed.",
        "{team} are in deep trouble here, {wickets_down} wickets down with plenty of work still to do.",
        "The required rate isn't the problem anymore - {team} simply have too few wickets left, {wickets_down} down already.",
        "This match is slipping away from {team} - {wickets_down} wickets down and the required rate rising fast."
    )

    val GOOD_PARTNERSHIP = listOf(
        "A brilliant partnership building here - {partnership_runs} runs added off {partnership_balls} balls.",
        "This stand is exactly what the innings needed - {partnership_runs} runs and counting.",
        "{partnership_runs} runs now for this partnership, and it's coming at a healthy pace.",
        "A crucial partnership worth {partnership_runs} runs is steadying the innings nicely.",
        "The two batters have added {partnership_runs} together - real control on show.",
        "That's a fifty partnership between these two - {partnership_runs} runs off {partnership_balls} balls."
    )

    val SLOW_BATTING = listOf(
        "This is far too slow from {batsman} - the required rate keeps climbing with every dot ball.",
        "{batsman} needs to find some urgency here - the asking rate is creeping up fast.",
        "Too many dot balls from {batsman}, and the required rate is now a real concern.",
        "The scoring has completely dried up, and the required rate is ballooning as a result.",
        "{batsman} is playing far too cautiously for the situation - the rate keeps rising.",
        "This passage of play has been painfully slow, and it's put {team} well behind the rate.",
        "{batsman} will need to accelerate soon - every dot ball is hurting the chase now."
    )

    private val OPENERS = listOf(
        "", "Well, ", "And ", "Look at that - ", "Would you believe it - ",
        "Right on cue, ", "Just like that, ", "Out of nowhere, "
    )

    private val CLOSERS = listOf(
        "", " Great scenes out there.", " The crowd is loving this.",
        " That's exactly the response needed.", " A moment to savour.",
        " You could sense that coming.", " No surprise there at all."
    )

    fun fillTemplate(template: String, ctx: CommentaryContext): String {
        return template
            .replace("{batsman}", ctx.batsman ?: "the batter")
            .replace("{bowler}", ctx.bowler ?: "the bowler")
            .replace("{team}", ctx.team ?: "the team")
            .replace("{fielder}", ctx.fielder ?: "the fielder")
            .replace("{keeper}", ctx.keeper ?: "the wicketkeeper")
            .replace("{shotType}", ctx.shotType ?: "shot")
            .replace("{shotZone}", ctx.shotZone ?: "the outfield")
            .replace("{runs}", (ctx.runs ?: 0).toString())
            .replace("{balls}", (ctx.balls ?: 1).toString())
            .replace("{rate}", ctx.rate ?: "0.00")
            .replace("{remaining_runs}", (ctx.remainingRuns ?: 0).toString())
            .replace("{remaining_balls}", (ctx.remainingBalls ?: 0).toString())
            .replace("{partnership_runs}", (ctx.partnershipRuns ?: 0).toString())
            .replace("{partnership_balls}", (ctx.partnershipBalls ?: 0).toString())
            .replace("{wickets_down}", (ctx.wicketsDown ?: 0).toString())
            .replace("{winner}", ctx.winner ?: "")
            .replace("{loser}", ctx.loser ?: "")
            .replace("{decision}", ctx.decision ?: "bat")
            .replace("{battingSkill}", (ctx.battingSkill ?: 50).toString())
            .replace("{bowlingSkill}", (ctx.bowlingSkill ?: 50).toString())
            .replace("{battingTeam}", ctx.battingTeam ?: "")
            .replace("{bowlingTeam}", ctx.bowlingTeam ?: "")
            .replace("{score}", (ctx.score ?: 0).toString())
            .replace("{wickets}", (ctx.wickets ?: 0).toString())
            .replace("{target}", (ctx.target ?: 0).toString())
            .replace("{overs}", ctx.overs ?: "")
            .replace("{resultText}", ctx.resultText ?: "")
            .replace("{potmName}", ctx.potmName ?: "")
            .replace("{topBatterName}", ctx.topBatterName ?: "")
            .replace("{topBatterRuns}", (ctx.topBatterRuns ?: 0).toString())
            .replace("{topBatterBalls}", (ctx.topBatterBalls ?: 0).toString())
            .replace("{topBowlerName}", ctx.topBowlerName ?: "")
            .replace("{topBowlerWickets}", (ctx.topBowlerWickets ?: 0).toString())
            .replace("{topBowlerRuns}", (ctx.topBowlerRuns ?: 0).toString())
            .replace("{suggestedBatter}", ctx.suggestedBatter ?: "")
            .replace("{otherBatter}", ctx.otherBatter ?: "")
    }

    fun getRandomExpandedLine(lines: List<String>, ctx: CommentaryContext, random: Random = Random.Default): String {
        if (lines.isEmpty()) return ""
        val base = lines[random.nextInt(lines.size)]
        val opener = OPENERS[random.nextInt(OPENERS.size)]
        val closer = CLOSERS[random.nextInt(CLOSERS.size)]
        return fillTemplate("$opener$base$closer".trim().replace(Regex("\\s+"), " "), ctx)
    }

    fun getCommentary(
        runs: Int,
        isOut: Boolean,
        batterName: String,
        bowlerName: String,
        extraType: String? = null,
        ctx: CommentaryContext = CommentaryContext(),
        random: Random = Random.Default
    ): String {
        val fullCtx = ctx.copy(
            batsman = batterName,
            bowler = bowlerName,
            runs = ctx.runs ?: runs
        )
        if (isOut) {
            val dType = fullCtx.dismissalType ?: "caught"
            val list = BALL_TEMPLATES[dType] ?: BALL_TEMPLATES["caught"].orEmpty()
            return fillTemplate(list[random.nextInt(list.size)], fullCtx)
        }
        if (extraType == "Wd") {
            val list = BALL_TEMPLATES.getValue("Wd")
            return fillTemplate(list[random.nextInt(list.size)], fullCtx)
        }
        if (extraType == "Nb") {
            val list = BALL_TEMPLATES.getValue("Nb")
            return fillTemplate(list[random.nextInt(list.size)], fullCtx)
        }
        if (fullCtx.isMilestoneHundred) return getRandomExpandedLine(MILESTONE_HUNDRED, fullCtx, random)
        if (fullCtx.isMilestoneFifty) return getRandomExpandedLine(MILESTONE_FIFTY, fullCtx, random)
        if (runs == 4) {
            return if (random.nextBoolean()) getRandomExpandedLine(SINGLE_FOUR, fullCtx, random)
            else fillTemplate(BALL_TEMPLATES.getValue("4").random(random), fullCtx)
        }
        if (runs == 6) {
            return if (random.nextBoolean()) getRandomExpandedLine(SINGLE_SIX, fullCtx, random)
            else fillTemplate(BALL_TEMPLATES.getValue("6").random(random), fullCtx)
        }
        val remRuns = fullCtx.remainingRuns
        val remBalls = fullCtx.remainingBalls
        if (runs < 4 && remRuns != null && remBalls != null && remBalls in 1..36 && random.nextFloat() < 0.25f) {
            val reqRate = ((remRuns.toDouble() / remBalls.toDouble()) * 6.0)
            val rateCtx = fullCtx.copy(rate = String.format(java.util.Locale.US, "%.2f", reqRate))
            return when {
                reqRate >= 11.0 && runs == 0 -> getRandomExpandedLine(RRR_HIGH, rateCtx, random)
                reqRate <= 5.5 -> getRandomExpandedLine(RRR_LOW, rateCtx, random)
                else -> getRandomExpandedLine(REMAINING_TARGET, rateCtx, random)
            }
        }
        val key = if (runs > 6) "6" else runs.toString()
        val list = BALL_TEMPLATES[key] ?: BALL_TEMPLATES.getValue("0")
        return fillTemplate(list[random.nextInt(list.size)], fullCtx)
    }
}
