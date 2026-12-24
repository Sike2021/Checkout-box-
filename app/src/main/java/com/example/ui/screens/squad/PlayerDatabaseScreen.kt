package com.example.ui.screens.squad

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun PlayerDatabaseScreen(
    save: CareerSaveData,
    onViewPlayer: (Player) -> Unit,
    onEditPlayer: (Player) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var query by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("ALL") }
    var roleFilter by remember { mutableStateOf<PlayerRole?>(null) }
    var teamFilter by remember { mutableStateOf("ALL") }
    var onlyForeign by remember { mutableStateOf(false) }
    var sortBy by remember { mutableStateOf("skill") }

    val teamByPlayerId = remember(save.teams) {
        buildMap {
            save.teams.forEach { team ->
                team.squad.forEach { put(it.id, team) }
            }
        }
    }

    val soldCount = remember(save.allPlayers, teamByPlayerId) {
        save.allPlayers.count { teamByPlayerId.containsKey(it.id) || !it.teamName.isNullOrBlank() }
    }
    val unsoldCount = save.allPlayers.size - soldCount

    val filtered = remember(save.allPlayers, query, statusFilter, roleFilter, teamFilter, onlyForeign, sortBy, teamByPlayerId) {
        val q = query.trim().lowercase()
        save.allPlayers.filter { p ->
            val team = teamByPlayerId[p.id]
            val isSold = team != null || !p.teamName.isNullOrBlank()
            val matchesQ = q.isEmpty() || p.name.lowercase().contains(q) || p.nationality.lowercase().contains(q)
            val matchesStatus = when (statusFilter) {
                "SOLD" -> isSold
                "UNSOLD" -> !isSold
                else -> true
            }
            val matchesRole = roleFilter == null || p.role == roleFilter
            val matchesTeam = teamFilter == "ALL" || team?.id == teamFilter || p.teamName == teamFilter
            val matchesForeign = !onlyForeign || p.isForeign
            matchesQ && matchesStatus && matchesRole && matchesTeam && matchesForeign
        }.let { list ->
            if (sortBy == "skill") list.sortedByDescending { it.battingSkill + it.secondarySkill }
            else list.sortedBy { it.name }
        }
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("db_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.database_title).uppercase(),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.2.sp,
                        color = Color.White
                    )
                    Text(
                        text = "TOTAL ${save.allPlayers.size} · SOLD $soldCount · UNSOLD $unsoldCount",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
                Text(
                    text = "${filtered.size}",
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 24.sp,
                    color = BroadcastEmerald
                )
            }

            Spacer(Modifier.height(8.dp))

            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search name or country...", color = DarkMuted) },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = DarkMuted) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = BroadcastEmerald,
                    unfocusedBorderColor = BroadcastBorderSubtle,
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White
                ),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp)
                    .testTag("db_search_input")
            )

            Spacer(Modifier.height(6.dp))

            Column(
                modifier = Modifier.fillMaxWidth().widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf("ALL" to "All", "SOLD" to "Sold", "UNSOLD" to "Unsold").forEach { (id, label) ->
                        FilterChip(
                            selected = statusFilter == id,
                            onClick = { statusFilter = id },
                            label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastEmerald,
                                selectedLabelColor = Color(0xFF052E16)
                            )
                        )
                    }
                    FilterChip(
                        selected = onlyForeign,
                        onClick = { onlyForeign = !onlyForeign },
                        label = { Text("Overseas", fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Color(0xFFF43F5E),
                            selectedLabelColor = Color.White
                        )
                    )
                    FilterChip(
                        selected = sortBy == "skill",
                        onClick = { sortBy = if (sortBy == "skill") "name" else "skill" },
                        label = { Text(if (sortBy == "skill") "Sort: Skill" else "Sort: Name", fontSize = 11.sp) }
                    )
                }
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    FilterChip(
                        selected = roleFilter == null,
                        onClick = { roleFilter = null },
                        label = { Text("All Roles", fontSize = 11.sp) }
                    )
                    PlayerRole.entries.forEach { role ->
                        FilterChip(
                            selected = roleFilter == role,
                            onClick = { roleFilter = if (roleFilter == role) null else role },
                            label = { Text(role.code, fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                        )
                    }
                }
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    FilterChip(
                        selected = teamFilter == "ALL",
                        onClick = { teamFilter = "ALL" },
                        label = { Text("All Teams", fontSize = 10.sp) }
                    )
                    save.teams.forEach { t ->
                        FilterChip(
                            selected = teamFilter == t.id,
                            onClick = { teamFilter = t.id },
                            label = { Text(t.shortName.ifBlank { t.name }, fontSize = 10.sp) }
                        )
                    }
                }
            }

            Spacer(Modifier.height(6.dp))

            LazyColumn(
                modifier = Modifier.fillMaxWidth().weight(1f).widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(7.dp),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                items(filtered, key = { it.id }) { p ->
                    val team = teamByPlayerId[p.id]
                    BroadcastGlassCard(cornerRadius = 12.dp) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onViewPlayer(p) }
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            PlayerAvatar(player = p, size = 48.dp, kit = team?.kit)
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                    Text(p.name, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1)
                                    if (p.isForeign) TagBadge("OVS", Color(0xFFF43F5E))
                                    if (!p.imageUri.isNullOrBlank()) TagBadge("PHOTO", BroadcastEmerald)
                                }
                                Text(
                                    text = "${p.nationality} · ${team?.name ?: p.teamName ?: "Free Agent"}",
                                    fontSize = 11.sp,
                                    color = DarkMuted
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    RolePill(p.role)
                                    Text(
                                        text = "BAT ${p.battingSkill} · BWL ${p.secondarySkill} · AGE ${p.age}",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = 10.sp,
                                        color = BroadcastAmber
                                    )
                                }
                            }
                            IconButton(
                                onClick = { onEditPlayer(p) },
                                modifier = Modifier.testTag("db_edit_${p.id}")
                            ) {
                                Icon(
                                    Icons.Filled.Edit,
                                    contentDescription = "Edit ${p.name}",
                                    tint = BroadcastEmerald,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
