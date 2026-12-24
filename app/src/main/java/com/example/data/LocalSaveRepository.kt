package com.example.data

import android.content.Context
import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.MatchRecordsBundle
import com.example.model.MatchResult
import com.example.model.NewsArticle
import com.example.model.Player
import com.example.model.PlayerSeasonEvaluation
import com.example.model.PressMemoryState
import com.example.model.SeasonAward
import com.example.model.SeasonHallOfFame
import com.example.model.SeasonTeamsOfTournament
import com.example.model.SeasonTransitionReport
import com.example.model.SikeShareState
import com.example.model.SkillProgressionSummary
import com.example.model.Sponsorship
import com.example.model.Standing
import com.example.model.Team
import com.example.model.TeamFormatLineups
import com.example.model.TransferMarketState
import com.example.model.WorldLeagueState
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.io.File

data class CareerSaveData(
    val userTeamId: String,
    val currentSeason: Int = 1,
    val currentFormat: Format = Format.T10,
    val popularity: Int = 50,
    val isDoubleRoundRobin: Boolean = true,
    val teams: List<Team> = emptyList(),
    val allPlayers: List<Player> = emptyList(),
    val schedule: Map<String, List<MatchFixture>> = emptyMap(),
    val currentMatchIndex: Map<String, Int> = emptyMap(),
    val standings: Map<String, List<Standing>> = emptyMap(),
    val playingXIs: Map<String, List<String>> = emptyMap(),
    val lineups: Map<String, Map<String, TeamFormatLineups>> = emptyMap(),
    val sponsorships: Map<String, Sponsorship> = emptyMap(),
    val news: List<NewsArticle> = emptyList(),
    val transferMarket: TransferMarketState? = null,
    val matchResults: Map<String, List<MatchResult>> = emptyMap(),
    val matchHistory: List<MatchResult> = emptyList(),
    val records: MatchRecordsBundle = MatchRecordsBundle(),
    val awardsHistory: List<SeasonAward> = emptyList(),
    val hallOfFameHistory: List<SeasonHallOfFame> = emptyList(),
    val teamOfTheSeasonHistory: Map<String, SeasonTeamsOfTournament> = emptyMap(),
    val skillProgressionHistory: Map<String, SkillProgressionSummary> = emptyMap(),
    val seasonTransitionReports: List<SeasonTransitionReport> = emptyList(),
    val seasonAppearances: Map<String, Int> = emptyMap(),
    val registeredMilestones: List<String> = emptyList(),
    val playerEvaluations: Map<String, PlayerSeasonEvaluation> = emptyMap(),
    val worldLeague: WorldLeagueState? = null,
    val sikeShareData: SikeShareState? = null,
    val pressMemory: PressMemoryState? = null,
    val savedAtMillis: Long = System.currentTimeMillis()
)

data class LoadingSnapshot(
    val isActive: Boolean = false,
    val label: String = "",
    val progress: Int? = null,
    val reason: String? = null
)

object LoadingManager {
    private val priorities = mapOf(
        "boot" to 5,
        "save-load" to 4,
        "match-prep" to 3,
        "cache-download" to 2,
        "async-wait" to 1
    )
    private data class Entry(val reason: String, val label: String, val progress: Int?)
    private val active = mutableMapOf<String, Entry>()

    private val _snapshot = MutableStateFlow(LoadingSnapshot())
    val snapshot: StateFlow<LoadingSnapshot> = _snapshot.asStateFlow()

    @Synchronized
    fun begin(reason: String, label: String, progress: Int? = null) {
        active[reason] = Entry(reason, label, progress)
        publish()
    }

    @Synchronized
    fun update(reason: String, progress: Int?, label: String? = null) {
        val prev = active[reason]
        if (prev != null) {
            active[reason] = prev.copy(
                label = label ?: prev.label,
                progress = progress?.coerceIn(0, 100)
            )
            publish()
        }
    }

    @Synchronized
    fun end(reason: String) {
        active.remove(reason)
        publish()
    }

    private fun publish() {
        val top = active.values.maxByOrNull { priorities[it.reason] ?: 0 }
        _snapshot.value = if (top == null) {
            LoadingSnapshot(isActive = false)
        } else {
            LoadingSnapshot(isActive = true, label = top.label, progress = top.progress, reason = top.reason)
        }
    }
}

class LocalSaveRepository(context: Context) {
    private val saveFile = File(context.filesDir, SAVE_FILENAME)
    private val moshi: Moshi = Moshi.Builder()
        .addLast(KotlinJsonAdapterFactory())
        .build()
    private val adapter = moshi.adapter(CareerSaveData::class.java)

    suspend fun saveCareer(data: CareerSaveData): Boolean = withContext(Dispatchers.IO) {
        runCatching {
            val stamped = data.copy(savedAtMillis = System.currentTimeMillis())
            val json = adapter.toJson(stamped)
            val tempFile = File(saveFile.parentFile, "$SAVE_FILENAME.tmp")
            tempFile.writeText(json, Charsets.UTF_8)
            if (saveFile.exists()) saveFile.delete()
            tempFile.renameTo(saveFile)
        }.getOrDefault(false)
    }

    suspend fun loadCareer(): CareerSaveData? = withContext(Dispatchers.IO) {
        runCatching {
            if (!saveFile.exists()) return@runCatching null
            adapter.fromJson(saveFile.readText(Charsets.UTF_8))
        }.getOrNull()
    }

    fun hasSave(): Boolean = saveFile.exists() && saveFile.length() > 0L

    suspend fun deleteSave(): Boolean = withContext(Dispatchers.IO) {
        runCatching {
            if (saveFile.exists()) saveFile.delete() else true
        }.getOrDefault(false)
    }

    companion object {
        private const val SAVE_FILENAME = "cricket_manager_26_save.json"
    }
}
